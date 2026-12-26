// The words of a mission, as somebody who plays it gets them: when each sentence is given, how long it can be read, when it is heard.
//
//   node --experimental-strip-types --no-warnings tools/lab/words.ts 04               One game alone, every sentence of it.
//   … words.ts 04 --crew 4 --seed 2                  The same with four, as the first of them hears it.
//   … words.ts all --seeds 3 --crews 1,4 --into <folder>     Many games, kept as one file each. What is there already is not played again.
//   … words.ts table <folder> [--worst 30] [--seeds 3]   One table out of all of them (--seeds: only the first ones, but what is never said is looked for in all), the worst places first, and what is said twice, late or never.
//   --rule    The same games as src/client/core/turns.ts would hand the lines out, if that file is there. See tests/needs/words/.
//   --minutes 25 (at most)
//
// People from person.ts play, as in curve.ts, and nothing is made easier. Whoever gets no further is helped after four minutes.
//
// How a line reaches somebody, after src/client/ui/index.ts and src/client/audio/cues.ts:
// - The screen has one line of text. It stands for 1.5 s and 0.055 s for each letter, or until the next one comes, and then it is gone.
// - Voices wait for each other. Five lines in one second are five subtitles that nobody can read, and then ten seconds of talk about it.
// - `player` is whoever of the friends is nearest, and never oneself. Whoever plays alone reads those lines and hears nobody.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { slug } from '../../src/client/audio/words.ts';
import { actOf, isComplete, isRestore, led, place } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { levelFor, ROOT } from './level.ts';
import { person } from './person.ts';
import { contender } from './plays.ts';
import { pool, worker } from './pool.ts';

export interface Job { mission: string; seed: number; crew: number; minutes: number; into?: string; /** Begins there. */ act?: string }
/** Something the mission has given to be said, with where it was in the game. Seconds. */
export interface Given {
  at: number; who: string; text: string; act: string;
  /** He cannot go on without it, if the mission says so. Only with the rule. */
  must?: true;
  /** Metres from the first player to the body that says it, if it has one in the simulation. */
  far?: number;
}
export interface Take extends Job {
  seconds: number; finished: boolean; helped: number[];
  /** The game itself has broken down here. What was said until then counts. */
  broken?: string;
  given: Given[];
  acts: [at: number, id: string][];
  /** Restarts: everybody falls silent, and what was still to be said is gone. */
  cuts: number[];
  /** Everything else the mission says about itself: its signals, and the steps of the big moment as `big/…`. */
  signals: [at: number, id: string][];
  downs: number[];
}

// ---- What the voices take. assets/built/audio is only there after tools/cloud/setup.sh --audio.
const BANK = join(ROOT, 'assets/built/audio/sounds.json');
const voices: Record<string, { v: [number, number, number] }> = existsSync(BANK) ? JSON.parse(readFileSync(BANK, 'utf8')).voice : {};
/** Measured over the 1426 lines that were spoken on 24 December: wrong by 0.22 s on average. */
export const spokenFor = (text: string) => 0.3 + 0.044 * text.length + 0.07 * (text.match(/[.!?…]/g)?.length ?? 0);
const recorded = (who: string, text: string) => voices[`line.${who === 'player' ? CHARACTERS[1] : who}.${slug(text)}`]?.v[2];
export const lengthOf = (who: string, text: string) => recorded(who, text) ?? spokenFor(text);
/** How long the screen keeps a line that nobody pushes off. */
export const stands = (text: string) => 1.5 + 0.055 * text.length;
/** What somebody needs who looks at something else at the same time: 17 letters a second is what subtitles for films allow, after a third of a second to get there. */
export const needs = (text: string) => Math.max(0.8, 0.33 + text.length / 17);

// ---- One game
/** Ticks without getting nearer until he is put at the goal. Longer than in curve.ts: a fight on one spot has lines as well, and here they count. */
const HELP = 7200;
/** `watch` sees every tick, for whoever asks more than what was said (speakers.ts). */
export async function play(job: Job, enough = 600 * job.crew, watch?: (game: Session['game'], s: Snapshot, events: SimEvent[]) => void): Promise<Take> {
  const who = CHARACTERS.slice(0, job.crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission: job.mission, seed: job.seed, players: who, ...(job.act && { act: job.act }) } as Recipe, (await levelFor(job.mission))()), { game } = session;
  const people = who.map((_, i) => person(game, job.seed + i * 31, i)), wins = who.map((_, i) => contender(game, i)), first = game.s, cpu = process.cpuUsage();
  const out: Take = { ...job, seconds: 0, finished: false, helped: [], given: [], acts: [], cuts: [], signals: [], downs: [] };
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as unknown as Snapshot, events: SimEvent[] = [];
  let act = '', least = Infinity, nearer = 0, was: Vec3 | null = null;
  const goals = new Set<string>();
  const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  while (session.tick < job.minutes * 1800) {
    if (session.tick % 300 === 0) { const used = process.cpuUsage(cpu); if ((used.user + used.system) / 1e6 > enough) break; }
    const to = led(game, s), frames = people.map((p, i) => { p.gaze = null; return wins[i](p.play(to), (yaw) => { p.gaze = [yaw, 0]; }); });
    try { ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look))); } catch (error) { out.broken = String((error as Error).stack).split('\n').slice(0, 3).join(' ').replaceAll(`file://${resolve(ROOT)}/`, ''); break; }
    const t = session.tick, at = t / 30, me = s.players[0];
    watch?.(game, s, events);
    if (actOf(s) !== act) { act = actOf(s); if (act) out.acts.push([at, act]); least = Infinity; nearer = t; goals.clear(); }
    for (const e of events) {
      if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
      else if (e.type === 'line') {
        const body = s.people?.find((p) => p.id === e.speaker) ?? s.players.find((p) => p.character === e.speaker);
        out.given.push({ at, who: e.speaker, text: e.id, act, ...(body && body !== me ? { far: Math.round(flat(body.position, me.position)) } : {}) });
      } else if (e.type === 'mission' && !/^(director|encounter|special|restore)/.test(e.phase)) out.signals.push([Math.round(at * 1000) / 1000, e.phase]);
      else if (e.type === 'playerDowned' && e.player === 0) out.downs.push(at);
    }
    if (isRestore(events)) out.cuts.push(at);
    out.seconds = at;
    if (isComplete(events) || !s.objective) { out.finished = true; break; }
    const goal = s.objective.target;
    if (!goal) { nearer = t; was = null; continue; }
    // As in curve.ts: a goal that is somewhere new is a new way to go, and one that walks is the same.
    if (!was || flat(goal, was) >= 3) { const key = goal.map((v) => Math.round(v / 3)).join(); if (!goals.has(key)) { goals.add(key); least = Infinity; nearer = t; } }
    was = [...goal];
    const d = Math.min(...s.players.map((p) => flat(p.position, goal)));
    if (d < least - 3) { least = d; nearer = t; }
    if (t - nearer === HELP) { s.players.forEach((_, i) => place(game, i, [goal[0] + (i % 2) * 1.2, goal[1], goal[2] + (i >> 1) * 1.2])); out.helped.push(at); }
    if (t - nearer > HELP * 1.6) { game.s.next = game.mission.acts?.[game.s.step + 1]?.id ?? 'complete'; out.helped.push(at); nearer = t; }
  }
  return out;
}

// ---- What arrives of it
export interface Word extends Given {
  /** Until when it can be read, and how much longer that would have to be. */
  read: number; short: number;
  /** When it is heard. `null`: nobody says it aloud, because he plays alone and it is a friend's. */
  heard: [from: number, to: number] | null;
  /** Said by one of the four who is not in this game. */
  absent: boolean;
  /** Seconds after it was given, beyond the fifth of a second everything takes. */
  late: number;
  /** By then this has happened: another act, a restart (he does not hear it at all). */
  gone: '' | 'another act' | 'another step' | 'restart';
  /** Given while somebody else was still speaking. */
  into: boolean;
  /** How often it was said before in this game. */
  again: number;
}
export const AHEAD = 0.22;
/** `given`: when each line is handed out, if somebody holds it back. A line that is never handed out is not in it. `ruled`: whoever shouts does not wait for a voice. */
export function arrive(take: Take, given: readonly Given[] = take.given, ruled = false): Word[] {
  const said = new Map<string, number>(), out: Word[] = [], next = (list: readonly number[], at: number) => list.find((t) => t > at) ?? Infinity;
  let busy = 0, cut = 0;
  const acts = take.acts.map(([t]) => t), steps = take.signals.flatMap(([t, id]) => (id.startsWith('big/') ? [t] : []));
  given.forEach((g, i) => {
    while (cut < take.cuts.length && take.cuts[cut] <= g.at) { busy = 0; cut++; }
    const read = Math.min(g.at + stands(g.text), given[i + 1]?.at ?? Infinity) - g.at, silent = g.who === 'player' && take.crew === 1;
    const from = ruled && /!$/.test(g.text) ? g.at + AHEAD : Math.max(g.at + AHEAD, busy), to = from + lengthOf(g.who, g.text), over = next(take.cuts, g.at), change = next(acts, g.at + 0.1), step = next(steps, g.at + 0.1);
    const into = busy - 0.15 > g.at + AHEAD;
    if (!silent) busy = Math.max(busy, to + 0.15);
    const again = said.get(g.text) ?? 0;
    said.set(g.text, again + 1);
    out.push({ ...g, read, short: Math.max(0, needs(g.text) - read), heard: silent ? null : [from, to], absent: take.crew < 4 && (CHARACTERS as readonly string[]).indexOf(g.who) >= take.crew, late: silent ? 0 : from - g.at - AHEAD, gone: silent ? '' : over < from ? 'restart' : change < from ? 'another act' : step < from ? 'another step' : '', into, again });
  });
  return out;
}
/** Stretches in which somebody speaks and nobody leaves a second free. Alone the friends' lines count as long as they can be read. */
export function talk(words: readonly Word[]): { from: number; to: number; lines: number }[] {
  const out: { from: number; to: number; lines: number }[] = [];
  const spans = words.filter((w) => w.gone !== 'restart').map((w) => w.heard ?? [w.at, w.at + Math.min(w.read, spokenFor(w.text))] as const).sort((a, b) => a[0] - b[0]);
  for (const [from, to] of spans) { const last = out.at(-1); if (last && from - last.to < 1) { last.to = Math.max(last.to, to); last.lines++; } else out.push({ from, to, lines: 1 }); }
  return out;
}

// ---- What there is to be said
/** Every sentence of a mission: what its lines.ts holds, and what the other files of its folder say themselves. */
export async function book(mission: string, must?: Set<string>): Promise<Map<string, string>> {
  const out = new Map<string, string>(), folder = join(ROOT, 'content/missions', mission), done = new Set<unknown>();
  const walk = (v: unknown): void => {
    if (!v || typeof v !== 'object' || done.has(v)) return;
    done.add(v);
    const { line, speaker } = v as Record<string, unknown>;
    if (typeof line === 'string' && typeof speaker === 'string') { out.set(line, speaker); if ((v as { must?: true }).must) must?.add(line); }
    for (const x of Object.values(v)) walk(x);
  };
  const lines = (await import(pathToFileURL(join(folder, 'lines.ts')).href)) as { list?: string[] };
  walk(lines);
  // The forty names of mission 10.
  for (const line of lines.list ?? []) out.set(line, 'reader');
  const text = (q: string) => q.replace(/\\(.)/g, '$1'), WORDS = `(?:'((?:[^'\\\\\\n]|\\\\.)*)'|"((?:[^"\\\\\\n]|\\\\.)*)")`;
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.ts') && f !== 'lines.ts')) {
    const code = readFileSync(join(folder, file), 'utf8');
    for (const [form, swap] of [[`speaker:\\s*${WORDS}\\s*,\\s*line:\\s*${WORDS}`, false], [`\\b(?:say|line)\\(\\s*${WORDS}\\s*,\\s*${WORDS}`, false], [`line:\\s*${WORDS}\\s*,\\s*speaker:\\s*${WORDS}`, true]] as const)
      for (const m of code.matchAll(new RegExp(form, 'g'))) { const a = text(m[1] ?? m[2]), b = text(m[3] ?? m[4]); if (swap) out.set(a, b); else out.set(b, a); if (/^\)?, must: true/.test(code.slice(m.index + m[0].length, m.index + m[0].length + 14))) must?.add(swap ? a : b); }
  }
  return out;
}

// ---- The rule, if it is there
type Turns = { turns(given: readonly Given[], take: Pick<Take, 'mission' | 'acts' | 'cuts' | 'signals'>): Given[] };
const rule = async (): Promise<Turns['turns']> => {
  const file = process.env.WORDS_RULE ?? join(ROOT, 'src/client/core/turns.ts');
  if (!existsSync(file)) throw new Error(`There is no ${file}. The patch that brings it is in tests/needs/words/.`);
  const { turns } = (await import(pathToFileURL(resolve(file)).href)) as Turns, marked = new Map<string, Set<string>>();
  for (const m of CAMPAIGN) { const must = new Set<string>(); await book(m, must); marked.set(m, must); }
  return (given, take) => turns(given.map((g) => (marked.get(take.mission)?.has(g.text) ? { ...g, must: true } : g)), take);
};

// ---- Telling
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
const sec = (v: number) => v.toFixed(1), noted = (w: Word) => [
  w.short > 0 ? `read ${sec(w.read)} of ${sec(needs(w.text))} s` : '', w.gone === 'restart' ? 'never heard: restart' : w.late > 1 ? `heard ${sec(w.late)} s late` : '', w.gone && w.gone !== 'restart' ? `by then ${w.gone}` : '',
  w.again ? `again (${w.again + 1})` : '', (w.far ?? 0) > 40 ? `from ${w.far} m` : ''].filter(Boolean).join(', ');
/** What the rule has kept back for good. */
export function unsaid(take: Take, ruled: readonly Given[]) {
  // The same words earlier, since the last restart, or in a moment: it is only a repetition, and nothing is lost.
  return take.given.filter((g) => !ruled.some((r) => r.text === g.text && r.at < g.at + 10 && !take.cuts.some((c) => c > r.at && c <= g.at)));
}
function script(take: Take, ruled?: Given[]) {
  const words = arrive(take, ruled, !!ruled), marks: [number, string][] = [...take.acts.map(([t, id]): [number, string] => [t, `== ${id}`]), ...take.cuts.map((t): [number, string] => [t, '<< restart']), ...take.signals.flatMap(([t, id]): [number, string][] => (id.startsWith('big/') ? [[t, `## ${id.slice(4)}`]] : [])), ...take.helped.map((t): [number, string] => [t, '^^ helped by the lab'])];
  marks.sort((a, b) => a[0] - b[0]);
  console.log(`${take.mission}, seed ${take.seed}, ${take.crew === 1 ? 'alone' : take.crew + ' players'}: ${clock(take.seconds)}${take.broken ? ` (broken: ${take.broken})` : take.finished ? '' : ' (not finished)'}\n given   read for  heard at      who           what`);
  for (const w of words) {
    while (marks.length && marks[0][0] <= w.at) console.log(`${clock(marks[0][0]).padStart(6)}  ${marks.shift()![1]}`);
    const heard = !w.heard ? 'silent' : w.gone === 'restart' ? 'never' : `${clock(w.heard[0])} ${sec(w.heard[1] - w.heard[0])} s`;
    console.log(`${clock(w.at).padStart(6)}   ${sec(w.read).padStart(4)} s   ${heard.padEnd(12)}  ${w.who.padEnd(13)} ${w.text}${noted(w) ? `   <- ${noted(w)}` : ''}`);
  }
  for (const [t, what] of marks) console.log(`${clock(t).padStart(6)}  ${what}`);
  const sum = total([[take, words]]), most = talk(words).sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  console.log(`\n${sum.lines} lines. ${sum.unread} cannot be read in the time they stand. ${sum.late} are heard more than a second late, ${sum.gone} never, or after another act or another step of the big moment has begun. ${sum.again} have been said before. ${sum.silent} have no voice, because he is alone, and ${sum.absent} are said by a friend who is not there.`);
  if (ruled) console.log(`Kept back: ${take.given.length - ruled.length} of ${take.given.length}. Not said at all: ${unsaid(take, ruled).map((g) => `${clock(g.at)} “${g.text}”`).join(' · ')}`);
  if (most) console.log(`Longest without a second of quiet: ${sec(most.to - most.from)} s, ${most.lines} lines, from ${clock(most.from)}.`);
}
export function total(games: readonly (readonly [Take, readonly Word[]])[]) {
  const sum = { games: games.length, minutes: 0, lines: 0, unread: 0, late: 0, gone: 0, into: 0, again: 0, silent: 0, absent: 0, longest: 0 };
  for (const [take, words] of games) {
    sum.minutes += take.seconds / 60;
    for (const w of words) { sum.lines++; if (w.short > 0) sum.unread++; if (w.late > 1) sum.late++; if (w.gone) sum.gone++; if (w.into) sum.into++; if (w.again) sum.again++; if (!w.heard) sum.silent++; if (w.absent) sum.absent++; }
    sum.longest = Math.max(sum.longest, ...talk(words).map((t) => t.to - t.from));
  }
  return sum;
}
export function takes(folder: string): Take[] {
  return readdirSync(folder).filter((f) => /^\d\d-.*\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(join(folder, f), 'utf8')) as Take);
}

/** Lines that lie on top of each other in one game. */
interface Heap { take: Take; words: Word[]; cost: number }
/** A place: the same heap in several games. What it costs is in seconds: reading time that was missing, and how late it was heard, for each game of the mission. */
export interface Place { mission: string; act: string; heaps: Heap[]; cost: number; of: number }
/** What a line lost: the reading time that was missing, and how late it came. One that is never heard at all counts as its whole length. */
const costOf = (w: Word) => w.short + (w.gone === 'restart' ? lengthOf(w.who, w.text) : Math.max(0, w.late - 0.5)) + (w.gone.startsWith('another') ? 2 : 0);
export function places(games: readonly (readonly [Take, readonly Word[]])[]): Place[] {
  const out: Place[] = [], count = new Map<string, number>();
  for (const [take, words] of games) {
    count.set(take.mission, (count.get(take.mission) ?? 0) + 1);
    let heap: Word[] = [], until = -1;
    const close = () => {
      const cost = heap.reduce((n, w) => n + costOf(w), 0);
      if (cost > 0.3) {
        const texts = new Set(heap.map((w) => w.text)), alike = (p: Place) => p.mission === take.mission && p.heaps.some((h) => { const n = h.words.filter((w) => texts.has(w.text)).length; return n >= Math.min(texts.size, h.words.length) / 2; });
        const at = out.find(alike) ?? (out.push({ mission: take.mission, act: heap[0].act, heaps: [], cost: 0, of: 0 }), out.at(-1)!);
        at.heaps.push({ take, words: heap, cost });
      }
      heap = [];
    };
    for (const w of words) { if (w.at > until && heap.length) close(); heap.push(w); until = Math.max(until, w.at + needs(w.text), w.heard?.[1] ?? 0); }
    if (heap.length) close();
  }
  for (const p of out) { p.of = count.get(p.mission)!; p.cost = p.heaps.reduce((n, h) => n + h.cost, 0) / p.of; }
  return out.sort((a, b) => b.cost - a.cost);
}

const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, wants = (name: string) => args.includes(`--${name}`);
const fileOf = (j: Job) => join(j.into!, `${j.mission}-s${j.seed}-c${j.crew}.json`);

async function table(folder: string) {
  const every = takes(folder), all = every.filter((t) => t.seed <= +option('seeds', '99')), hand = wants('rule') ? await rule() : null, games = all.map((t) => [t, arrive(t, hand?.(t.given, t), !!hand)] as const), n = +option('worst', '30');
  if (!games.length) throw new Error(`No games in ${folder}`);
  const row = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`, out: string[] = [], missions = [...new Set(all.map((t) => t.mission))];
  out.push(row(['Mission', 'Games', 'Lines a game', 'Cannot be read', 'Heard over 1 s late', 'Act or step over, or never heard', 'Said before', 'Alone: no voice', 'Alone: a friend who is not there', 'Longest talk']), `|${'---|'.repeat(10)}`);
  for (const m of [...missions, '']) {
    const part = games.filter(([t]) => !m || t.mission === m), s = total(part), of = (v: number) => `${Math.round((v / s.lines) * 100)} %`, alone = part.filter(([t]) => t.crew === 1).reduce((k, [, w]) => k + w.length, 0);
    out.push(row([m ? m.replace(/-/, ' ') : '**All**', s.games, Math.round(s.lines / s.games), of(s.unread), of(s.late), of(s.gone), of(s.again), ...[s.silent, s.absent].map((v) => (alone ? `${Math.round((v / alone) * 100)} %` : '-')), `${s.longest.toFixed(0)} s`]));
  }
  const odd = all.filter((t) => t.broken);
  if (odd.length) out.push('', `Broken down: ${odd.map((t) => `${t.mission} seed ${t.seed}, ${t.crew} (${clock(t.seconds)}: ${t.broken})`).join('; ')}`);
  out.push('', `Not finished in the time: ${all.filter((t) => !t.finished && !t.broken).map((t) => `${t.mission.slice(0, 2)} s${t.seed} c${t.crew}`).join(', ') || 'none'}. Helped at least once: ${all.filter((t) => t.helped.length).length} of ${all.length}.`);
  out.push('', `## The ${n} worst places`, '', row(['', 'Mission, act', 'When', 'In', 'Lost', 'What is said there (read for, heard late)']), `|${'---|'.repeat(6)}`);
  places(games).slice(0, n).forEach((p, i) => {
    const h = [...p.heaps].sort((a, b) => b.cost - a.cost)[0], when = `${clock(h.words[0].at)} (s${h.take.seed}, ${h.take.crew === 1 ? 'alone' : 'four'})`;
    const what = h.words.slice(0, 9).map((w) => `“${w.text}” ${sec(w.read)} s${w.gone === 'restart' ? ', never heard' : w.late > 1 ? `, ${sec(w.late)} s late` : ''}`).join(' · ') + (h.words.length > 9 ? ` · and ${h.words.length - 9} more` : '');
    out.push(row([i + 1, `${p.mission.slice(0, 2)} \`${p.act}\``, when, `${new Set(p.heaps.map((x) => x.take)).size} of ${p.of}`, `${sec(p.cost)} s`, what]));
  });
  if (hand) {
    const lost = new Map<string, number>(), given = all.reduce((k, t) => k + t.given.length, 0), gone = given - games.reduce((k, [, w]) => k + w.length, 0);
    for (const t of all) for (const g of unsaid(t, hand(t.given, t))) { const key = `${t.mission.slice(0, 2)} ${g.who} “${g.text}”`; lost.set(key, (lost.get(key) ?? 0) + 1); }
    const sum = [...lost.values()].reduce((a, b) => a + b, 0);
    out.push('', `## What the rule keeps back: ${sum} of ${given} sentences`, '', `And ${gone - sum} times something that had been said already.`, '', ...[...lost].sort((a, b) => b[1] - a[1]).map(([key, k]) => `- ${key}: in ${k} games`));
  }
  out.push('', '## Said more than once in a game', '');
  const twice = new Map<string, { mission: string; games: number; most: number }>();
  for (const [take, words] of games) for (const [text, k] of words.reduce((m, w) => m.set(w.text, (m.get(w.text) ?? 0) + 1), new Map<string, number>())) if (k > 1) { const key = `${take.mission.slice(0, 2)} “${text}”`, x = twice.get(key) ?? { mission: take.mission, games: 0, most: 0 }; twice.set(key, { ...x, games: x.games + 1, most: Math.max(x.most, k) }); }
  for (const [key, x] of [...twice].sort((a, b) => b[1].most * b[1].games - a[1].most * a[1].games)) out.push(`- ${key}: in ${x.games} games, up to ${x.most} times`);
  out.push('', '## Never said', '');
  for (const m of missions) {
    const mine = every.filter((t) => t.mission === m), said = new Set(mine.flatMap((t) => t.given.map((g) => g.text))), left = [...(await book(m))].filter(([text]) => !said.has(text));
    out.push(`**${m}**, ${mine.length} games, ${left.length} of ${(await book(m)).size}: ${left.map(([text, who]) => `${who} “${text}”`).join(' · ') || 'nothing'}`, '');
  }
  console.log(out.join('\n'));
}

async function main() {
  const [what] = args, minutes = +option('minutes', '25');
  if (!what) { console.log('Which mission? words.ts 04, words.ts all --into <folder>, or words.ts table <folder>'); process.exitCode = 1; return; }
  if (what === 'table') return table(args[1]);
  const ids = what === 'all' ? [...CAMPAIGN] : what.split(',').map((k) => { const id = CAMPAIGN.find((m) => m.startsWith(k)); if (!id) throw new Error(`No mission ${k}`); return id; });
  if (what !== 'all' && !wants('into')) {
    for (const mission of ids) { const take = await play({ mission, seed: +option('seed', '1'), crew: +option('crew', '1'), minutes }); script(take, wants('rule') ? (await rule())(take.given, take) : undefined); }
    return;
  }
  const into = resolve(option('into', 'reports/words')), seeds = Array.from({ length: +option('seeds', '3') }, (_, i) => i + 1), crews = option('crews', '1,4').split(',').map(Number);
  mkdirSync(into, { recursive: true });
  const jobs = crews.flatMap((crew) => seeds.flatMap((seed) => ids.map((mission) => ({ mission, seed, crew, minutes, into })))).filter((j) => !existsSync(fileOf(j)));
  console.log(`${jobs.length} games to play, into ${into}`);
  await pool<Job, Take>(fileURLToPath(import.meta.url), jobs, '', (j, t) => console.log(`${j.mission} seed ${j.seed}, ${j.crew} player${j.crew > 1 ? 's' : ''}: ${clock(t.seconds)}${t.broken ? `, BROKEN: ${t.broken}` : t.finished ? '' : ', not finished'}, ${t.given.length} lines, helped ${t.helped.length}`));
}
if (process.argv[2] === '--worker') worker<Job, Take>(import.meta.url, async (job) => { const take = await play(job); writeFileSync(fileOf(job), JSON.stringify(take)); return take; });
else if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();

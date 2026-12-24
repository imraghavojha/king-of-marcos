// npm run lab -- moments 09 [--game 8080] [--draw]   Can anybody miss the big moment? docs/SETPIECES.md, "The test".
// Every failure comes with a picture of what that player saw: from the real game, or with --draw only as a drawing, which needs no GPU.
// `npm run lab -- 09` and `all` play the same games and list the failures in LAB.md.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { Button as B, type InputFrame, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, acts as actsOf, guideOf, hasMoment, isComplete, mattersNow } from '../../src/lab/adapter.ts';
import { Session, type Recipe, type Recording } from '../../src/lab/session.ts';
import { REPORTS, saveReport } from '../../server/lab.ts';
import { levelFor, simBuild } from './level.ts';
import { person } from './person.ts';
import { flat } from './players.ts';
import { loaded, stage, until } from './stage.ts';
import { Audience, drawing, missed, type Seen } from './view.ts';

/** How somebody misses a film: the ways the document names, and one who does nothing wrong. */
export const HABITS = ['plays along', 'looks away', 'stops', 'runs back', 'shoots elsewhere', 'goes down', 'stays behind'] as const;
export type Habit = (typeof HABITS)[number];
export interface Miss { rule: 'moment missed' | 'moment never began'; what: string; step: string; player: number; tick: number; at: Vec3; act: string; picture: string }
export interface Watched { habit: Habit; misses: Miss[]; seen: Seen[]; recording: Recording; acts: string[] }

/** A person misbehaves for this long, and then goes on as people do. */
const SULK = 12 * 30, LONGEST = 7 * 1800;

const places = new Map<string, string>();
/** The first act in which something big begins soon. Pieces are often started by code, so the only way to know is to play. */
function placeOf(mission: string, level: () => SimOptions & { mission: Mission }): string {
  const known = places.get(mission);
  if (known !== undefined) return known;
  let found = '';
  for (const { id } of actsOf(level().mission)) {
    const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: id }, level()), who = person(session.game, 1), g = session.game.s;
    let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [];
    session.do({ do: 'god', on: true });
    while (session.tick < 150 * 30 && !isComplete(events) && !mattersNow(session.game).length) ({ snapshot: s, events } = session.step([who.play(s)], who.look));
    if (mattersNow(session.game).length) { found = id; break; }
  }
  places.set(mission, found);
  return found;
}

/** Plays from the act of the big moment, and misbehaves whenever a new part of it begins. */
export function watch(mission: string, level: () => SimOptions & { mission: Mission }, build: string, habit: Habit, seed = 1): Watched {
  const options = level(), act = placeOf(mission, level), crew = habit === 'stays behind' ? 2 : 1;
  const recipe: Recipe = { mission, seed, players: ([{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }] as Recipe['players']).slice(0, crew), ...(act && { act }) };
  const session = new Session(recipe, options), { game } = session, { world } = game, g = game.s, audience = new Audience(world), who = recipe.players.map((_, i) => person(game, seed + i * 31, i));
  const known = new Set<string>();
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [], began = -1, quiet = 0, away: [number, number] | null = null, back: Vec3 | null = null, elsewhere = 0, home = 0;
  const trail: Vec3[] = [], pictures = new Map<Seen, string>(), acts = [actOf(s)];
  session.do({ do: 'god', on: true });
  while (session.tick < LONGEST) {
    const t = session.tick, sulks = began >= 0 && t - began < SULK && habit !== 'plays along';
    if (t % 15 === 0) trail.push([...s.players[0].position]);
    const frames = who.map((w, i): InputFrame => {
      const misbehaves = sulks && (habit === 'stays behind' ? i === 1 : i === 0);
      const idle = habit === 'stays behind' && i === 1;
      w.gaze = null;
      // Whoever stands still or has looked away leaves the mouse alone. Only the game can bring them back.
      w.rest = idle || (misbehaves && (habit === 'stops' || (habit === 'looks away' && t - began >= 15)));
      if (!misbehaves) { /* As people play. */ }
      else if (habit === 'looks away' && t - began < 15) w.gaze = away;
      else if (habit === 'runs back' && back) { const p = s.players[0].position; if (flat(p, back) > 2) home = Math.atan2(p[0] - back[0], p[2] - back[2]); w.gaze = [home, 0]; }
      else if (habit === 'shoots elsewhere') w.gaze = [elsewhere, 0];
      const f = w.play(s);
      if (habit === 'stays behind' && i === 1) return { ...f, moveX: 0, moveY: 0, buttons: 0 };
      if (!misbehaves) return f;
      if (habit === 'stops' || habit === 'looks away') return { ...f, moveX: 0, moveY: 0, buttons: 0 };
      if (habit === 'shoots elsewhere') return { ...f, moveX: 0, moveY: 0, buttons: B.aim | (t % 12 < 3 ? B.fire : 0) };
      if (habit === 'runs back' && back) { const p = s.players[0].position, h = Math.atan2(p[0] - back[0], p[2] - back[2]) - f.yaw, on = flat(p, back) > 1 ? 1 : 0; return { ...f, moveX: -Math.sin(h) * on, moveY: Math.cos(h) * on, buttons: B.sprint | (t % 20 === 0 ? B.jump : 0) }; }
      return f;
    });
    ({ snapshot: s, events } = session.step(frames, ...who.map((w) => w.look)));
    const matters = mattersNow(game), fresh = matters.filter((m) => !known.has(m.step));
    audience.after(session.tick, s, events, who.map((w) => w.look), matters, guideOf(game));
    // What the worst picture looked like can only be drawn now.
    for (const seen of audience.watching) if (seen.worst?.tick === session.tick) pictures.set(seen, drawing(world, s, seen.worst.eye, matters.filter((m) => m.step === seen.step), `${habit}, "${seen.step}": ${Math.round(seen.worst.sight.reached * 100)}% of the rays arrive, ${Math.round(seen.worst.sight.height * 100)}% of the height`));
    if (fresh.length) {
      for (const m of fresh) known.add(m.step);
      const [m] = fresh, p = s.players[0].position, to = Math.atan2(p[0] - m.middle[0], p[2] - m.middle[2]);
      if (began < 0) session.do({ do: 'god', on: false });
      began = session.tick; away = [to + Math.PI, 0]; elsewhere = to + 1.9; back = trail.at(-17) ?? trail[0]; home = to + Math.PI;
      if (habit === 'goes down') session.do({ do: 'down', player: 0 });
    }
    if (actOf(s) !== acts.at(-1)) acts.push(actOf(s));
    quiet = matters.length ? 0 : quiet + 1;
    if (isComplete(events) || (began >= 0 && quiet > 45 * 30)) break;
  }
  const misses: Miss[] = [], add = (rule: Miss['rule'], what: string, step: string, player: number, tick: number, picture: string, at?: Vec3) => misses.push({ rule, what, step, player, tick, at: at ?? [...(s.players[player] ?? s.players[0]).position], act: acts.filter(Boolean).at(-1) ?? '', picture });
  // Pieces that begin together are one part of the moment. Seeing one of them well is seeing it.
  const parts = new Map<string, Seen[]>(), all = audience.finish().filter((x) => x.ticks > 5), firsts = new Map<string, number>();
  for (const x of all) firsts.set(x.step, Math.min(firsts.get(x.step) ?? Infinity, x.from));
  const starts = [...new Set([...firsts.values()].sort((a, b) => a - b))].filter((v, i, list) => !i || v - list[i - 1] >= 30), partOf = (x: Seen) => starts.filter((v) => v <= firsts.get(x.step)!).at(-1)!;
  for (const x of all) { const key = `${x.player} ${partOf(x)}`, list = parts.get(key); if (list) list.push(x); else parts.set(key, [x]); }
  for (const list of parts.values()) {
    // Whoever dies plays it again. What counts is whether he ever got to see it.
    const why = list.map((x) => ({ x, reason: missed(x) }));
    if (why.some((w) => !w.reason)) continue;
    const { x, reason } = why.reduce((a, b) => (b.x.good / b.x.ticks > a.x.good / a.x.ticks ? b : a));
    add('moment missed', `${habit}${x.player ? ', second player' : ''}: "${x.step}" ${reason}${list.length > 1 ? `, at best in ${list.length} tries` : ''}`, x.step, x.player, x.worst?.tick ?? x.to, pictures.get(x) ?? '', x.worst?.at);
  }
  // It has to move him or make him fight. Not in every part: the last look back is quiet on purpose. And only somebody who takes part can tell.
  const busy = all.reduce((n, x) => n + x.busy, 0), long = all.reduce((n, x) => n + x.ticks, 0);
  if (habit === 'plays along' && long && busy / long < 0.3) { const x = all[0]; add('moment missed', `${habit}: nothing asked this player to move or fight for ${Math.round((1 - busy / long) * 100)}% of the moment`, x.step, 0, x.to, pictures.get(x) ?? ''); }
  if (began < 0) add('moment never began', `${habit}: ${Math.round(session.tick / 30)} s of play from "${act || 'the beginning'}", and nothing moved`, '', 0, session.tick, '');
  return { habit, misses, seen: audience.done, recording: session.recording(build), acts };
}

/** The best look anybody got at each part, in order. */
function best(seen: Seen[]): string {
  const list = new Map<string, number>();
  for (const x of seen) if (x.ticks > 5) { const key = `${x.player ? '2nd: ' : ''}${x.step}`; list.set(key, Math.max(list.get(key) ?? 0, x.good / x.ticks)); }
  return [...list].map(([step, v]) => `${step} ${Math.round(v * 100)}%`).join(', ');
}

export async function moments(args: string[], project: string): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, all = !args[0] || args[0] === 'all' || args[0].startsWith('--');
  const build = simBuild(), wanted = (args[0] === 'yard-tower' ? ['yard-tower'] : CAMPAIGN).filter((id) => all || id === args[0] || id.startsWith(`${args[0].padStart(2, '0')}-`)), list: { id: string; mission: string; miss: Miss }[] = [];
  if (!wanted.length) { console.error('Which mission? npm run lab -- moments 09'); return 2; }
  let watched = 0;
  for (const mission of wanted) {
    const level = await levelFor(mission);
    if (!hasMoment(level().mission)) { if (!all) console.log(`${mission} has no big moment yet: its course has no piece that moves.`); continue; }
    watched++;
    console.log(`\n${mission}`);
    for (const habit of HABITS.filter((h) => !option('habit') || h === option('habit'))) {
      const w = watch(mission, level, build, habit, Number(option('seed', '1')));
      console.log(`${habit.padEnd(18)}${w.misses.length ? 'MISSED' : 'saw it'}  ${best(w.seen)}`);
      for (const [i, miss] of w.misses.entries()) {
        const id = `moment-${mission}-${habit.replace(/\W+/g, '-')}-${i + 1}`, row = 27 * w.recording.recipe.players.length, ticks = Math.min(w.recording.ticks, miss.tick);
        const recording = { ...w.recording, ticks, inputs: Buffer.from(w.recording.inputs, 'base64').subarray(0, ticks * row).toString('base64'), commands: w.recording.commands.filter(([t]) => t < ticks), marks: w.recording.marks.filter(([t]) => t <= ticks) };
        await saveReport({ meta: { id, by: habit, mission, act: miss.act, note: `${miss.rule}: ${miss.what}`, rule: miss.rule, ticks, build, at: miss.at.map((v) => +v.toFixed(2)), as: miss.player }, recording, picture: miss.picture ? `data:image/svg+xml;base64,${Buffer.from(miss.picture).toString('base64')}` : null });
        list.push({ id, mission, miss });
        console.log(`  ${miss.what}`);
      }
    }
  }
  if (!watched) { console.log('No mission has a big moment yet.'); return 0; }
  // ---- The same second in the real game ----
  const real = list.filter((x) => x.miss.picture).slice(0, 12);
  if (real.length && !args.includes('--draw')) {
    const scene = await stage(option('port') ? `http://localhost:${option('port')}` : '', project, false);
    try {
      for (const { id, mission, miss } of real) {
        await scene.page.goto(`${scene.url}/?lab&play&film&mission=${mission}&report=${id}&tier=${option('tier', 'high')}&as=${miss.player}&from=${Math.max(0, miss.tick - 150) / 30}`);
        await loaded(scene.page); await until(scene.page, miss.tick); scene.whole();
        await scene.page.screenshot({ path: join(REPORTS, id, 'real.jpg'), type: 'jpeg', quality: 82 });
        writeFileSync(join(REPORTS, id, 'saw.txt'), miss.what);
        console.log(`picture: ${join(REPORTS, id, 'real.jpg')}`);
      }
    } catch (error) { console.error(`No real picture: ${String(error).split('\n')[0]}. The drawings are in the reports.`); } finally { await scene.close(); }
  }
  return list.length ? 1 : 0;
}

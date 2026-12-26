// The shape of all missions against docs/GAMEPLAY.md, section 7: one row for each, with a cross at whatever misses the measure.
//
//   node --experimental-strip-types --no-warnings tools/lab/shape.ts              All of them. Four processors: ten to fifteen minutes.
//   ... shape.ts 05 06 09       Only these.
//   --seeds 2   --lanes 4   --out folder (shape.md, and shape.json with every curve in it)
//
// People from person.ts play alone, as in curve.ts. curve.ts helps whoever gets no further, and that costs minutes the mission does not
// have. So a game in which somebody was helped is played a second time without help. In all the others both would be the same game: it
// is played once, and numbers.ts watches it. No picture is made. Whether any of it is fun this cannot say.
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import { alike, play as withHelp, swing, type Curve } from './curve.ts';
import { levelFor, simBuild } from './level.ts';
import { play as alone, Watch, type Game } from './numbers.ts';
import { pool, worker } from './pool.ts';

// ---- What one does in each act. Nothing in a mission says so: this is read from its index.ts and NOTES.md, and its author knows better. ----

/** The nine of section 7. `pretending` is talking or pretending, `driving` is driving or riding. */
const NINE = ['sneaking', 'pretending', 'driving', 'climbing', 'sabotage', 'rescue', 'holding', 'escaping', 'duel'];
/** Whoever adds an act or renames one adds it here: tests/lab/shape.test.ts fails until then. Every act once: its main kind, then what else is in it. `fight` is an ordinary fight and none of the nine, `-` is nothing of all that. */
export const KINDS: Record<string, string> = {
  '01-quiet-hours': 'home -, run escaping, armed fight, truck holding, drive driving, overpass -',
  '02-toll-road': 'line driving, strip fight+driving, ines sneaking+pretending+rescue+escaping, batteries holding, fare pretending, gate driving+sabotage+climbing, stall rescue, out climbing+escaping+driving, motel -',
  '03-dine-in': 'among sneaking, kitchen pretending, supper pretending, house duel+rescue, keys sneaking+pretending, lane sneaking+escaping, ride driving, wash escaping, hide sneaking, call -, home -',
  '04-new-year': 'Below -, The bowl duel+sabotage, The tower climbing, Out rescue, The road sneaking+rescue',
  '05-still-water': 'shore -, coats pretending, hall sneaking+escaping, lake sabotage+driving, sky driving+sneaking, house rescue, reeds sneaking+escaping, far pretending, ride climbing+driving+rescue, call -, lamp -',
  '06-home-court': 'yard sneaking+pretending, doors sneaking, keys sneaking, pens rescue, out sneaking+rescue, missing rescue+sneaking, ready holding, board climbing+sabotage, dark holding, zero pretending, roof duel+climbing, star -',
  '07-high-water': 'rain sneaking, bed fight, dam sabotage+sneaking+pretending+driving, drum holding, water escaping, tide driving+pretending, lake rescue+driving, horse rescue+driving, drift driving, after -',
  '08-command-performance': 'queue sneaking, wardrobe pretending, call pretending, play rescue, storm pretending, wood pretending, battle pretending, swords sabotage, death pretending, herald duel, fall escaping, bridge rescue, page -',
  '09-top-down': 'roof holding, knocking fight, door sneaking+rescue, down -, lean escaping+climbing, cloth sabotage, lift climbing, ward rescue, saws sabotage+sneaking, last rescue, drive driving+pretending, out escaping, look -',
  '10-epiphany': 'market pretending, reader pretending, place climbing+sneaking, shot rescue, houses escaping, list rescue+sabotage, two rescue+sabotage, one rescue+sabotage, wire holding, drag holding+sabotage, power sabotage, star escaping+climbing, court duel+rescue, names -',
  '11-last-mile': 'load -, chase driving, garage escaping, run driving+rescue, wagons sneaking+sabotage, bed escaping, ride holding, gold driving, porch -',
  '12-quiet-floor': 'candles sneaking, quiet sneaking, dark sneaking, fire escaping+climbing, door holding+escaping+rescue, names -',
  '13-bus-loop': 'rain fight, queue rescue, tower holding+sabotage, out driving, counted -',
  '14-office-hours': 'site climbing, forge rescue+pretending+sabotage, store sabotage, gun holding, learned escaping, last -',
  '15-open-gym': 'stable sneaking, ready sabotage, stampede sabotage, ride driving, field driving, duel duel, officers fight, ridge -, last -',
  '16-first-day': 'wall holding, breach escaping+climbing+rescue, quad fight, hill -, king rescue, class -',
};

/** Section 7. Only ROOM has no number there: "room before and after it" is read as this many seconds. */
const SHORT = 600, LONG = 840, ACTS = 5, PLAY = 4, STRETCH = 180, SILENCE = 60, ROOM = 45, TWINS = 0.75, FLAT = 0.2;
/** Whoever is not through by the longest time allowed has missed it, however much longer it takes. */
const LIMIT = LONG / 60 + 1;

interface Turn { mission: string; seed: number }
interface Played { curve: Curve; game: Game; acts: string[] }
/** `idle`: seconds of it in which the player only waited for help. That is no fault of the mission's shape. */
interface Span { from: number; to: number; what: string; act: string; idle?: number }
export interface Row { mission: string; cells: string[]; misses: string[]; notes: string[] }

/** One game, with somebody from numbers.ts looking on. */
function both(turn: Turn, level: () => SimOptions & { mission: Mission }): Played {
  const { step } = Session.prototype, acts: string[] = [];
  let watch: Watch | undefined;
  Session.prototype.step = function (this: Session, frames, ...looks) { const out = step.call(this, frames, ...looks); (watch ??= new Watch(this, turn.seed)).after(out.snapshot, out.events, frames); return out; };
  let curve: Curve;
  try { curve = withHelp({ ...turn, crew: 1, minutes: 20 }, () => { const l = level(); acts.push(...(l.mission.acts ?? []).map((a) => a.id)); return l; }); } finally { Session.prototype.step = step; }
  return { curve, acts, game: curve.helped.length ? alone({ ...turn, crew: 1, minutes: LIMIT }, level, 420) : watch!.end() };
}

// ---- Reading a curve ----

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, seconds = (s: Span) => s.to - s.from, net = (s: Span) => seconds(s) - (s.idle ?? 0), longest = (l: Span[]) => l.reduce((a, b) => (net(b) > net(a) ? b : a), { from: 0, to: 0, what: '', act: '' });
/** An act that begins within this second counts as begun. */
const actAt = (c: Curve, s: number) => c.acts.filter(([t]) => t <= s + 1).at(-1)?.[1] ?? '';
function runs(c: Curve, l: number[]): Span[] { const out: Span[] = []; for (let i = 0; i < l.length; i++) if (l[i]) { let j = i; while (j < l.length && l[j]) j++; out.push({ from: i, to: j, what: '', act: actAt(c, i) }); i = j; } return out; }
/** The same kind of fight, by the rule of stretches() in curve.ts, but every one of them and not only what is too long. */
function fights(c: Curve): Span[] {
  const mostly = c.kind.map((_, i) => { const n: Record<string, number> = {}; for (const k of c.kind.slice(Math.max(0, i - 7), i + 8)) if (k) n[k] = (n[k] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''; }), out: Span[] = [];
  for (let i = 0; i < mostly.length; i++) {
    if (!mostly[i]) continue;
    let j = i, last = i;
    for (; j < mostly.length && (mostly[j] === mostly[i] || j - last <= 10); j++) if (mostly[j] === mostly[i]) last = j;
    out.push({ from: i, to: last, what: mostly[i], act: actAt(c, i) });
    i = last;
  }
  return out;
}
/** How long nobody got nearer before curve.ts helped: two minutes, and one more if that did not do and the act was ended for them. */
const waited = (c: Curve, from = 0, to = Infinity) => c.helped.reduce((n, t, i) => n + (t > from && t <= to ? Math.min(t - from, i && t - c.helped[i - 1] === 60 ? 60 : 120) : 0), 0);
export function kindsOf(mission: string): Map<string, string[]> {
  const out = new Map((KINDS[mission] ?? '').split(', ').filter(Boolean).map((e) => { const i = e.lastIndexOf(' '); return [e.slice(0, i), e.slice(i + 1).split('+')] as const; }));
  for (const k of [...out.values()].flat()) if (!NINE.includes(k) && k !== 'fight' && k !== '-') throw new Error(`${mission}: "${k}" is no kind of play. There are ${NINE.join(', ')}, fight and -`);
  return out;
}
/** Acts of the same main kind one after the other are one stretch of it. */
function same(c: Curve, kinds: Map<string, string[]>): Span[] {
  const out: Span[] = [];
  c.acts.forEach(([from, id], i) => {
    const to = c.acts[i + 1]?.[0] ?? c.seconds, what = kinds.get(id)?.[0] ?? '?', last = out.at(-1);
    if (last?.what === what) { last.to = to; if (!last.act.split(' + ').includes(id)) last.act += ` + ${id}`; } else out.push({ from, to, what, act: id });
  });
  return out.filter((s) => s.what !== '-' && s.what !== '?').map((s) => ({ ...s, idle: waited(c, s.from, s.to) }));
}

// ---- The row ----

export const HEAD = ['mission', 'without help', 'with help (of it waiting)', 'acts', 'kinds of play', 'longest of one kind of play (of it waiting)', 'longest of one fight', 'longest at one thing', 'longest silence', 'big moment'];
export function row(games: Played[]): Row {
  const { mission } = games[0].curve, { acts } = games[0], kinds = kindsOf(mission), misses: string[] = [], notes: string[] = [], curves = games.map((g) => g.curve);
  const miss = (cell: string, bad: string | false) => { if (!bad) return cell; misses.push(bad); return `✗ ${cell}`; }, each = <T>(l: T[], f: (x: T) => string) => l.map(f).join(' / ');
  const inAct = (s: Span) => (seconds(s) ? `${clock(seconds(s))}${s.idle ? ` (${clock(s.idle)})` : ''}${s.what && ` ${s.what}`}, ${s.act}` : '0:00'), worst = (l: Span[], most: number, name: string) => { const w = longest(l); return net(w) > most && `${clock(net(w))} of ${w.what || name} in ${w.act}${w.idle ? ', waiting not counted' : ''}`; };
  // A list by hand grows old. Better a question mark than a wrong number.
  const unknown = acts.filter((id) => !kinds.has(id)), gone = [...kinds.keys()].filter((id) => !acts.includes(id));
  if (unknown.length) notes.push(`not in the list of shape.ts, so not counted: ${unknown.join(', ')}`);
  if (gone.length) notes.push(`in the list of shape.ts and no longer in the mission: ${gone.join(', ')}`);
  const cut = curves.filter((c) => !c.finished);
  if (cut.length) notes.push(`with help not to the end either: seed ${cut.map((c) => `${c.seed} (${clock(c.seconds)})`).join(', ')}`);

  const through = games.map(({ game }) => (game.finished ? clock(game.seconds) : `not through (${game.act})`)), wrong = games.filter(({ game }) => !game.finished || game.seconds < SHORT || game.seconds > LONG);
  const played = [...new Set(acts.filter((id) => kinds.has(id)).flatMap((id) => kinds.get(id)!))].filter((k) => NINE.includes(k));
  const one = curves.map((c) => longest(same(c, kinds))), fight = curves.map((c) => longest(fights(c))), quiet = curves.map((c) => longest(runs(c, c.empty)));
  const thing = games.map((g) => g.game.longest).reduce((a, b) => (b.seconds > a.seconds ? b : a));
  const big = curves.map((c) => runs(c, c.big));
  const none = big.some((l) => !l.length), before = Math.min(...big.map((l) => l[0]?.from ?? 0)), after = Math.min(...big.map((l, i) => curves[i].seconds - (l.at(-1)?.to ?? 0)));
  const flat = curves.filter((c) => swing(c) < FLAT);
  if (flat.length === curves.length) notes.push(`flat: ${flat.map((c) => swing(c).toFixed(2)).join(' / ')} between its calm and its wild parts`);
  const cells = [mission,
    miss(through.join(' / '), wrong.length > 0 && `minutes: ${[...new Set(through.filter((_, i) => wrong.includes(games[i])))].join(' and ')}, wanted ${clock(SHORT)} to ${clock(LONG)}`),
    each(curves, (c) => clock(c.seconds) + (c.helped.length ? ` (${clock(waited(c))})` : '')),
    miss(String(acts.length), acts.length < ACTS && `${acts.length} acts of ${ACTS}`),
    miss(`${played.length}: ${played.join(', ')}`, played.length < PLAY && `${played.length} kinds of play of ${PLAY}`),
    miss(each(one, inAct), worst(one, STRETCH, '')),
    each(fight, (s) => (seconds(s) ? `${clock(seconds(s))}, ${s.act}` : '0:00')),
    `${thing.what} ${clock(thing.seconds)}, ${thing.act}`,
    miss(each(quiet, inAct), worst(quiet, SILENCE, 'nothing at all')),
    miss(each(big, (l) => l.map((s) => `${clock(s.from)}–${clock(s.to)} ${s.act}`).join(', ') || 'none'), none ? 'no big moment' : (before < ROOM || after < ROOM) && `big moment without room: ${[before < ROOM && `${clock(before)} before it`, after < ROOM && `${clock(after)} after it`].filter(Boolean).join(', ')}`)];
  return { mission, cells, misses, notes };
}

export async function shape(args: string[], project: string): Promise<number> {
  const option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--') && a !== 'all');
  const missions = CAMPAIGN.filter((id) => !names.length || names.some((n) => id === n || id.startsWith(`${n.padStart(2, '0')}-`))), seeds = Number(option('seeds', '2')), out = option('out', join(project, 'reports/shape'));
  if (!missions.length) { console.error(`Which missions? shape.ts, or shape.ts 05 06\n${CAMPAIGN.join('\n')}`); return 2; }
  missions.forEach(kindsOf);
  // On the Mac everybody shares the three places of tools/heavy.sh. A cloud machine belongs to whoever sits at it.
  const mac = process.platform === 'darwin', lanes = Number(option('lanes', String(mac ? 3 : Math.min(4, availableParallelism())))), begun = Date.now(), all: Played[] = [];
  // The long ones are late in the campaign. Begun first, nobody waits for one of them at the end.
  const turns: Turn[] = [...missions].reverse().flatMap((mission) => Array.from({ length: seeds }, (_, i) => ({ mission, seed: i + 1 })));
  await pool<Turn, Played>(fileURLToPath(import.meta.url), turns, simBuild(), (t, p) => { all.push(p); console.error(`${t.mission}, seed ${t.seed}: ${clock(p.curve.seconds)}${p.curve.helped.length ? `, helped on ${p.curve.helped.length} times` : ''}`); }, mac, lanes);
  const by = missions.map((m) => all.filter((p) => p.curve.mission === m)), rows = by.map(row);
  // Over all pairs of seeds: two games of one mission are often less alike than two missions with the same seed.
  const twins = by.flatMap((a, i) => by.slice(i + 1).map((b) => { const r = a.flatMap((p) => b.map((q) => alike(p.curve, q.curve))); return { a: a[0].curve.mission, b: b[0].curve.mission, r: r.reduce((x, y) => x + y, 0) / r.length }; })).sort((a, b) => b.r - a.r);
  const line = (l: string[]) => `| ${l.join(' | ')} |`, text = [
    line(HEAD), `|${'---|'.repeat(HEAD.length)}`, ...rows.map((r) => line(r.cells)), '',
    ...rows.map((r) => `- **${r.mission}** ${r.misses.length ? `✗ ${r.misses.join('; ')}` : 'meets the measure'}${r.notes.map((n) => `. Note: ${n}`).join('')}`), '',
    ...twins.slice(0, 3).map((t, i) => `${i ? 'Then' : 'Most alike'}: ${t.a} and ${t.b}, ${t.r.toFixed(2)}${t.r > TWINS ? ' ✗ the same curve' : ''}`), '',
    `Seeds 1 to ${seeds}, one player, build ${simBuild()}, ${clock((Date.now() - begun) / 1000)} on ${lanes} lanes. "not through": after ${LIMIT} minutes without help, and in which act. "waiting": the machine got no nearer to its goal until curve.ts helped it. ✗: misses section 7 of docs/GAMEPLAY.md. Room for the big moment is read as ${ROOM} s, which is not written there. The kinds of play are a list by hand in tools/lab/shape.ts.`].join('\n');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'shape.md'), `${text}\n`); writeFileSync(join(out, 'shape.json'), JSON.stringify({ rows, twins, games: all }));
  console.log(text);
  return 0;
}

let level: { id: string; load: ReturnType<typeof levelFor> } | undefined;
worker<Turn, Played>(import.meta.url, async (t) => { if (level?.id !== t.mission) level = { id: t.mission, load: levelFor(t.mission) }; return both(t, await level.load); });
if (process.argv[2] !== '--worker' && process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) process.exit(await shape(process.argv.slice(2), fileURLToPath(new URL('../../', import.meta.url))));

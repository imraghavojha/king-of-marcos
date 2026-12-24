// The arrow never lies: does the marker, and the few words above it, lead somebody who knows nothing else?
//
//   node --experimental-strip-types --no-warnings tools/lab/arrow.ts 05            One mission, seeds 1 to 3, alone and four together.
//   node --experimental-strip-types --no-warnings tools/lab/arrow.ts all --out reports/arrow
//   --seeds 3   --crews 1,4   --minutes 25 (at most)   --only <act>   --act <act to begin with>   --lanes 3   --long (every fault, not only the dear ones)   --judge (the games of the last time, judged again)
//
// person.ts plays, and gets the marker exactly as the screen shows it, never led(): that helps out after a minute, and nobody at home has it.
// Nobody dies here. What costs time is meant to be the marker, not the fight, and seconds with an enemy in view are not counted.
// A game is written down first (Trace) and judged afterwards (faults), so the judge can be tried on games that never took place.
// Whoever gets no further for two minutes is put at the marker, and a minute later the next act begins. Both are said.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button as B, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Game, Mission, SimOptions } from '../../src/sim/index.ts';
import { within } from '../../src/sim/population.ts';
import { isComplete, isRestore, place } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { levelFor, simBuild } from './level.ts';
import { person } from './person.ts';
import { pool, worker } from './pool.ts';
import { route } from './route.ts';

export interface Turn { mission: string; seed: number; crew: number; minutes: number; act?: string }
/** One player in one half second. */
export interface One {
  at: Vec3;
  /** Metres on foot to the marker, by a way there is. As the crow flies where none was found. */
  rem: number;
  flat: number;
  /** Nobody fights him, nothing carries him, he does not lie down: the marker is all he has. */
  free: boolean;
  /** Does something that takes time: holds the key, carries, drives. */
  works: boolean;
  drives: boolean;
}
export interface Sample { t: number; act: string; stay: number; /** Somebody speaks, or the mission has just answered. */ lively: boolean; who: One[] }
/** The marker in one place, from one jump to the next. */
export interface Stay {
  act: string; from: number; to: number;
  /** Where it stood at the end. A marker on a truck glides. */
  at: Vec3 | null; first: Vec3 | null;
  glides: boolean;
  /** What happened in the second before it came here: the act, a signal, somebody arrived at the one before. '' : nothing. */
  cause: string;
  /** Who arrived there. */
  by: number;
  names: string[];
  /** What is wrong with the place itself. */
  bad: string;
  /** The thing it stands on went away, and it stayed. */
  gone: { t: number; what: string } | null;
  /** Metres to go for each player just before, and just after. */
  before: number[]; after: number[];
}
/** How often it moves in an act, over all games. */
export interface Moves { act: string; jumps: number; reached: number; nothing: number; back: number }
export interface Words { act: string; t: number; goal: string; until: number; /** The thing was in view, or somebody had spoken of it. */ met: boolean; names: string[] }
export interface Prompt { act: string; t: number; use: string; thing: string; at: Vec3; taps: number; worked: boolean }
export interface Trace { turn: Turn; seconds: number; finished: boolean; samples: Sample[]; stays: Stay[]; words: Words[]; prompts: Prompt[]; helped: { t: number; act: string; at: Vec3 | null; how: string }[] }

export const KINDS = ['to and fro', 'changes for nothing', 'leads nowhere', 'stays behind', 'no nearer', 'arrives, and nothing', 'no marker', 'somebody else’s', 'work for one', 'more than four words', 'two goals in five seconds', 'a name nobody knows', 'words and marker differ', 'a prompt for nothing'] as const;
export type Kind = (typeof KINDS)[number];
export interface Fault { mission: string; act: string; what: Kind; at: Vec3 | null; /** When it came first, in seconds. */ second: number; /** Seconds that one player lost, on average over the crew. */ lost: number; times: number; note: string; seed: number; crew: number }

/** From here on the screen shows no marker any more (src/client/ui/index.ts). */
const THERE = 5;
const STEP = 15, flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]), far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Signals of the engine, and the small life beside the way. Neither is a reason for a marker to move. */
const SILENT = /^(director|habits|answer\/|encounter|goal\/|restore|special\/|life|horn)/;
const PLAIN = new Set('a an the to of in on at up out off by for with and or it them him her his their him your our is be get find go make do not don’t four three two last next real one again all everybody everyone whoever inside outside over into through around past until'.split(' '));
export const stems = (text: string) => text.toLowerCase().split(/[^a-zäöüß’']+/).filter((w) => w.length > 2 && !PLAIN.has(w) && !w.endsWith('ing')).map((w) => w.replace(/['’]s$/, '').replace(/(ies)$/, 'y').replace(/(es|s)$/, ''));
/** What a goal calls by name: the words after “the”, “his” or “four”, and names. “Make it hold” names nothing. */
export const nouns = (goal: string) => { const w = goal.trim().split(/\s+/), i = w.findIndex((x) => /^(the|a|an|his|her|their|my|two|three|four)$/i.test(x)); return stems([...(i < 0 ? [] : w.slice(i + 1)), ...w.slice(1).filter((x) => /^[A-Z]/.test(x))].join(' ')); };
const same = (a: string, b: string) => a === b || (a.length > 3 && b.includes(a)) || (b.length > 3 && a.includes(b));

// ---- The game ----

/** What stands where the marker points, by name. */
function thingsAt(g: Game, at: Vec3): { id: string; there: () => boolean }[] {
  const { s, mission } = g, out: { id: string; there: () => boolean }[] = [];
  s.props.forEach((p) => { if (p.active && far(p.position, at) < 2.6 && !p.id.startsWith('life')) out.push({ id: `prop ${p.id}`, there: () => s.props.some((q) => q.id === p.id && q.active) }); });
  for (const v of s.vehicles) if (v.health > 0 && flat(v.position, at) < 4 && Math.abs(v.position[1] - at[1]) < 3) out.push({ id: `car ${v.kind}`, there: () => s.vehicles.some((q) => q.id === v.id && q.health > 0) });
  for (const h of s.people) if (far(h.position, at) < 2.6) out.push({ id: `person ${h.id}`, there: () => s.people.some((q) => q.id === h.id && q.health !== 0) });
  for (const [name, a] of Object.entries(mission.areas)) if (far(a.center, at) < 1.5) out.push({ id: `area ${name}`, there: () => true });
  return out;
}
/** Where one has to be to be there: on the floor under a marker that hangs, and at the marker itself where people dive. */
export function footOf(w: Game['world'], at: Vec3): Vec3 {
  const y = w.groundHeight(at[0], at[2], at[1] + 0.6);
  if (!(Math.abs(at[1] - y) > 1.6) || (w.under && at[1] < w.waterHeight(at[0], at[2]) + 0.5)) return at;
  // At the very edge of a roof the floor is half a step beside it.
  for (const r of [0.6, 1.2]) for (let k = 0; k < 8; k++) { const x = at[0] + Math.cos(k * 0.785) * r, z = at[2] + Math.sin(k * 0.785) * r, h = w.groundHeight(x, z, at[1] + 0.6); if (Math.abs(at[1] - h) < 1) return [x, h, z]; }
  return Number.isFinite(y) ? [at[0], y, at[2]] : at;
}
const eye = (p: Vec3): Vec3 => [p[0], p[1] + 1.6, p[2]];

/** Can somebody stand within three metres of it, and get there? Says what is wrong, or ''. */
function wrongWith(g: Game, from: Vec3, at: Vec3): string {
  const w = g.world, water = w.waterHeight(at[0], at[2]), to = footOf(w, at);
  const hangs = at[1] - Math.max(to[1], water), wet = !!w.under && to === at && at[1] < water - 1, size = wet ? 25_000 : 90_000;
  const there = route(w, from, to, 3, size, 1.3, true);
  if (wet && !there.reached) return ''; // Under water the search is not good enough for a verdict.
  if (there.reached) return hangs > 2.4 ? `hangs ${hangs.toFixed(1)} m above the floor` : '';
  // Search from the other end as well: what can only be left by a jump can still be a place nobody gets into.
  let foot: Vec3 | null = null;
  for (let n = 0; n < 60 && !foot; n++) { const r = Math.sqrt(n) * 0.4, x = to[0] + Math.cos(n * 2.4) * r, z = to[2] + Math.sin(n * 2.4) * r, h = w.groundHeight(x, z, to[1] + 0.6); if (Math.abs(h - to[1]) < 1.7 && !w.blocked(x, h, z, 0.32, 1.72)) foot = [x, h, z]; }
  if (!foot) return 'inside something solid, no room to stand within three metres';
  const back = route(w, foot, from, 3, 90_000, 1.3, false);
  if (back.exhausted) return `closed in: only ${back.size} spots around it, and no way to the player`;
  if (there.exhausted) return `the player is closed in: ${there.size} spots, and none of them is there`;
  const end = there.points.at(-1)!;
  return back.reached ? `one gets from there to here, not from here to there (as far as ${end.map((v) => v.toFixed(0)).join()})` : '';
}

export function record(turn: Turn, level: () => SimOptions & { mission: Mission }, enough = 900): Trace {
  const who = CHARACTERS.slice(0, turn.crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission: turn.mission, seed: turn.seed, players: who, act: turn.act } as Recipe, level()), { game } = session, w = game.world, people = who.map((_, i) => person(game, turn.seed + i * 31, i)), cpu = process.cpuUsage();
  session.do({ do: 'god', on: true }); session.do({ do: 'ammo', on: true });
  const out: Trace = { turn, seconds: 0, finished: false, samples: [], stays: [], words: [], prompts: [], helped: [] }, first = game.s, zero = () => who.map(() => -9999);
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot, events: SimEvent[] = [];
  let act = '', target: Vec3 | null = null, stay: Stay | null = null, things: ReturnType<typeof thingsAt> = [], event = { t: -9999, id: '' }, speaks = 0, spoken = '', progress = 0, big = '', bigAt = -9999, nearest = Infinity, nearer = 0, bads = 0;
  const held = zero(), foe = zero(), works = zero(), rem = who.map(() => Infinity), counted = who.map(() => -9999), tapped = who.map(() => false), open: (Prompt & { last: number; was: Map<string, unknown>; before: Map<string, unknown> | null; hum: Set<string> } | null)[] = who.map(() => null), reached = zero();
  const seenThings = new Set<string>(), carrying: string[] = who.map(() => ''), riding: (number | null)[] = who.map(() => null);
  /** Everything a key can change. */
  const mark = (i: number): Map<string, unknown> => { const p = game.s.players[i], k = game.s.kit[i]; return new Map<string, unknown>([['hands', [p.carrying, p.vehicle, p.dragging, p.holding, k.guns.length, game.s.pickups.length].join()], ['props', game.s.used.length + game.s.props.map((q) => +q.active).join('')], ['signal', event.t], ...Object.entries(game.s.counters).filter(([id]) => !/^(big|habit)/.test(id))]); };
  /** What is different now. */
  const differs = (a: Map<string, unknown>, b: Map<string, unknown>) => [...b.keys()].filter((k) => a.get(k) !== b.get(k));
  while (session.tick < turn.minutes * 1800) {
    if (session.tick % 300 === 0) { const used = process.cpuUsage(cpu); if ((used.user + used.system) / 1e6 > enough) break; }
    const frames = people.map((p) => p.play(s));
    ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look)));
    const t = session.tick, players = s.players;

    // ---- What happens ----
    for (const e of events) {
      if (e.type === 'line') { speaks = Math.max(speaks, t) + 18 + 11 * e.id.split(/\s+/).length; spoken += ` ${e.id}`; }
      if (e.type === 'mission' && !SILENT.test(e.phase)) event = { t, id: e.phase };
      if (e.type === 'collapse') event = { t, id: 'something falls' };
      if (e.type === 'brought' || e.type === 'moved') { const i = players.findIndex((p) => p.id === e.player); held[i] = t; if (e.type === 'brought') people[i]?.brought(e.yaw); }
      if (e.type === 'playerHurt') foe[players.findIndex((p) => p.id === e.player)] = t;
    }
    if (isRestore(events)) event = { t, id: 'begun again' };
    if (game.runtime.big !== big) { big = game.runtime.big; bigAt = t; event = { t, id: `big ${big}` }; }
    const now = s.objective, id = now?.id ?? '';
    if ((now?.progress ?? 0) !== progress) progress = now?.progress ?? 0;
    players.forEach((p, i) => {
      if ((p.carrying ?? '') !== carrying[i]) { carrying[i] = p.carrying ?? ''; event = { t, id: carrying[i] ? `lifts ${carrying[i]}` : 'puts somebody down' }; }
      if (p.vehicle !== riding[i]) { riding[i] = p.vehicle; event = { t, id: p.vehicle === null ? 'gets out' : 'gets in' }; }
      if (people[i].seen.fighting) foe[i] = t;
      if ((p.use === 'work' && frames[i].buttons & B.use) || p.dragging !== undefined || p.stunt) works[i] = t;
    });

    // ---- The words ----
    const spot = now?.target ?? null;
    if (id !== act) {
      const last = out.words.at(-1); if (last && last.until < 0) last.until = t;
      if (now?.goal) out.words.push({ act: id, t, goal: now.goal, until: -1, met: false, names: [] });
      act = id; event = { t, id: `act ${id}` }; nearest = Infinity; nearer = t;
    }
    if (isComplete(events) || !now) { out.finished = true; break; }

    // ---- The marker ----
    const jump = !stay || stay.act !== id || !spot !== !target || (spot && target && far(spot, target) > 2.5);
    if (jump) {
      const by = target ? players.findIndex((p, i) => p.health > 0 && t - reached[i] < 60) : -1, cause = t - event.t < 36 ? event.id : by >= 0 ? 'reached' : '';
      if (stay) stay.to = t;
      const before = rem.slice();
      things = spot ? thingsAt(game, spot) : [];
      stay = { act: id, from: t, to: -1, at: spot && [...spot], first: spot && [...spot], glides: false, cause, by, names: things.map((q) => q.id), bad: '', gone: null, before, after: [] };
      out.stays.push(stay); counted.fill(-9999); reached.fill(-9999); bads = 0;
    } else if (spot && stay) { stay.at = [...spot]; if (stay.first && far(stay.first, spot) > 3) stay.glides = true; }
    target = spot && [...spot];
    if (stay && spot) {
      players.forEach((p, i) => { if (p.health > 0 && flat(p.position, spot) < (p.vehicle === null ? 6 : 25) && Math.abs(p.position[1] - spot[1]) < 3) reached[i] = t; });
      if (t % 10 === 0 && !stay.gone) { const lost = things.find((q) => !q.there()); if (lost) stay.gone = { t, what: lost.id }; }
    }
    const last = out.words.at(-1);
    if (last && last.act === id && !last.met && t - last.t < 150) {
      const list = nouns(last.goal), names = (stay?.names ?? []).flatMap((n) => stems(n.replace(/[^a-z]+/gi, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')));
      last.names = [...new Set([...last.names, ...(stay?.names ?? [])])];
      const heard = stems(spoken);
      if (list.some((x) => heard.some((y) => same(x, y)) || [...seenThings].some((y) => same(x, y)))) last.met = true;
      // In view from where he stands, whichever way he looks.
      else if (spot && players.some((p) => far(p.position, spot) < 90 && !w.covered(...eye(p.position), spot[0], spot[1] + 1.2, spot[2])) && (!names.length || list.some((x) => names.some((y) => same(x, y))))) last.met = true;
    }
    if (t % 30 === 0) for (const p of players) { for (const q of s.props ?? []) if (q.active && far(q.position, p.position) < 25 && !w.covered(...eye(p.position), q.position[0], q.position[1] + 0.3, q.position[2])) for (const x of stems(q.id.replace(/[^a-z]+/gi, ' '))) seenThings.add(x); for (const v of s.vehicles) if (far(v.position, p.position) < 40) seenThings.add(v.kind.toLowerCase()); for (const h of s.people ?? []) if (far(h.position, p.position) < 25) for (const x of stems(h.id.replace(/[^a-z]+/gi, ' '))) seenThings.add(x); }

    // ---- The prompts ----
    players.forEach((p, i) => {
      const use = p.use && !['help', 'free', 'pull'].includes(p.use) ? p.use : null, down = !!(frames[i].buttons & B.use), q = open[i];
      if (q && q.before && !q.worked && t - q.last < 75 && differs(q.before, mark(i)).some((k) => !q.hum.has(k))) q.worked = true;
      if (q && (q.use !== use || far(q.at, p.position) > 6) && (q.worked || !q.taps || t - q.last >= 75)) { if (q.taps) out.prompts.push({ act: q.act, t: q.t, use: q.use, thing: q.thing, at: q.at, taps: q.taps, worked: q.worked }); open[i] = null; }
      if (use && !open[i]) {
        const prop = use === 'work' ? game.s.props.filter((x) => x.active && far(x.position, p.position) < 4).sort((a, b) => far(a.position, p.position) - far(b.position, p.position))[0]?.id : use === 'carry' ? s.people?.slice().sort((a, b) => far(a.position, p.position) - far(b.position, p.position))[0]?.id : '';
        open[i] = { act: id, t, use, thing: prop ?? '', at: [...p.position], taps: 0, worked: false, last: -9999, was: mark(i), before: null, hum: new Set() };
      }
      const r = open[i];
      // Some counters run by themselves. What changed before he pressed proves nothing.
      if (r && !r.before) { const m = mark(i); if (down && r.t < t) r.before = r.was; else { for (const k of differs(r.was, m)) r.hum.add(k); r.was = m; } }
      if (r && use && down && !tapped[i]) { r.taps++; r.last = t; }
      tapped[i] = down;
    });

    // ---- Do they get on? ----
    if (spot) { const d = Math.min(...players.map((p) => far(p.position, spot))); if (d < nearest - 3) { nearest = d; nearer = t; } }
    const quiet = t - Math.max(nearer, event.t, bigAt);
    if (jump && t - event.t < 36) { nearest = Infinity; nearer = t; }
    if (quiet === 3600 && spot) { players.forEach((_, i) => { place(game, i, [spot[0] + (i % 2) * 1.2, spot[1], spot[2] + (i >> 1) * 1.2]); held[i] = t; }); out.helped.push({ t, act: id, at: [...spot], how: 'put at the marker' }); }
    if (quiet > 5400) {
      const next = game.s.step + 1;
      if (game.mission.acts?.length) game.s.next = game.mission.acts[next]?.id ?? 'complete'; else if (next < game.mission.objectives.length) game.runtime.begin(next); else break;
      out.helped.push({ t, act: id, at: spot && [...spot], how: 'next act begun' }); nearer = t;
    }

    // ---- Half a second ----
    if (t % STEP) continue;
    players.forEach((p, i) => {
      if (!spot) { rem[i] = Infinity; return; }
      // The way is dear to work out. Every two seconds for the first, every four for the others, and always just after a jump.
      if (t - counted[i] < (i ? 120 : 60) * (w.under ? 2 : 1)) return;
      counted[i] = t;
      const line = Math.hypot(flat(p.position, spot), p.position[1] - spot[1]), to = footOf(w, spot), way = line < 3 ? null : route(w, p.position, to, 2.5, w.under ? 5_000 : 20_000, w.under ? 2 : 1.4);
      let metres = line;
      if (way?.reached) { metres = 0; for (let k = 1; k < way.points.length; k++) metres += far(way.points[k], way.points[k - 1]); metres += 2; }
      rem[i] = Math.max(line, metres);
    });
    if (stay && !stay.after.length) stay.after = rem.slice();
    if (stay && spot && ((bads === 0 && t - stay.from >= 30) || (bads === 1 && t - Math.max(nearer, stay.from) > 240)) && players.some((p) => p.health > 0)) {
      bads++;
      const p = players.filter((q) => q.health > 0).sort((a, b) => far(a.position, spot) - far(b.position, spot))[0];
      stay.bad = p.vehicle !== null || p.stunt ? stay.bad : wrongWith(game, p.position, spot);
    }
    out.samples.push({ t, act: id, stay: out.stays.length - 1, lively: speaks > t || t - event.t < 150 || t - bigAt < 450 || (progress > 0 && progress < 1), who: players.map((p, i) => ({
      at: [...p.position], rem: rem[i], flat: spot ? Math.hypot(flat(p.position, spot), p.position[1] - spot[1]) : Infinity,
      free: p.health > 0 && t - foe[i] > 60 && t - held[i] > 90 && !game.s.openingHold && !p.stunt && p.hooked === undefined && !(p.vehicle !== null && s.vehicles.find((v) => v.id === p.vehicle)?.occupants[0] !== p.id),
      works: t - works[i] < 45 || !!p.carrying, drives: p.vehicle !== null })) });
  }
  if (stay) stay.to = session.tick;
  const last = out.words.at(-1); if (last && last.until < 0) last.until = session.tick;
  out.seconds = Math.round(session.tick / 30);
  return out;
}

// ---- The judge ----

/** The next point of the same way: the old one lies in front of the new one, seen from somebody it was meant for. Nobody even notices. */
const onwards = ({ stays, samples }: Trace) => stays.map((b, k) => {
  const a = stays[k - 1], x = samples.findLast((q) => q.t <= b.from && q.stay === k - 1);
  return !!x && !!a?.at && !!b.first && a.act === b.act && x.who.some((p) => { const u = [a.at![0] - p.at[0], a.at![2] - p.at[2]], v = [b.first![0] - a.at![0], b.first![2] - a.at![2]], w = Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]); return w < 1 || (u[0] * v[0] + u[1] * v[1]) / w > 0.6; });
});
/** Somebody has fallen down a stair or run off: the new place lies on his way to the old one, or on the storey where he is now
 *  and the old one does not. Then it is right to go back to it. */
const between = (a: Stay | undefined, b: Stay, i: number, samples: Sample[] = []) => {
  if (!a?.at || !b.first) return false;
  const was = b.before[i] ?? Infinity, now = b.after[i] ?? Infinity;
  if (was < 1e4 && now < 1e4 && was - now > Math.max(3, 0.6 * far(a.at, b.first))) return true;
  let lo = 0, hi = samples.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m].t < b.from) lo = m + 1; else hi = m; }
  const y = samples[lo]?.who[i]?.at[1];
  return y !== undefined && Math.abs(a.at[1] - y) > 3.5 && Math.abs(b.first[1] - y) < Math.abs(a.at[1] - y) - 2;
};
/** At least so many half seconds without getting nearer. Everybody looks around now and then. */
const PATIENCE = 12;
export function faults(tr: Trace): Fault[] {
  const { mission, seed, crew } = tr.turn, found = new Map<string, Fault>(), { stays, samples } = tr;
  const say = (act: string, what: Kind, at: Vec3 | null, t: number, lost: number, note: string, more = 1) => {
    const key = `${act}|${what}|${at ? `${Math.round(at[0] / 8)},${Math.round(at[1] / 4)},${Math.round(at[2] / 8)}` : ''}`, old = found.get(key);
    if (old) { old.lost += lost / crew; old.times += more; if (note && !old.note.includes(note) && old.note.length < 220) old.note += `; ${note}`; } else found.set(key, { mission, act, what, at, second: Math.round(t / 30), lost: lost / crew, times: more, note, seed, crew });
  };
  // Stays at the same spot are the same place.
  const spots: Vec3[] = [], placeOf = stays.map((s, k) => { if (!s.at) return -1; if (s.glides) return 10_000 + k; const i = spots.findIndex((p) => far(p, s.first!) < 3); return i < 0 ? spots.push(s.first!) - 1 : i; });
  const reason = (s: Stay) => s.cause !== '' && s.cause !== 'reached';

  const onward = onwards(tr);

  // ---- Jumps ----
  const spent = Array.from({ length: crew }, () => new Set<number>()), detours = stays.map(() => false);
  // He has been there already, and it calls him back because one of the others has not.
  if (crew > 1) for (let i = 0; i < crew; i++) {
    const been = new Set<string>();
    let q = 0;
    stays.forEach((b, k) => {
      const key = `${b.act} ${placeOf[k]}`, again = been.has(key) && !reason(b) && stays[k - 1]?.act === b.act && !between(stays[k - 1], b, i, samples);
      let lost = 0;
      for (; q < samples.length && samples[q].stay <= k; q++) { const x = samples[q], me = x.who[i]; if (x.stay < k) continue; if (me.flat < 6) been.add(key); else if (again && me.free && !me.works) { spent[i].add(q); lost += STEP / 30; } }
      if (lost > 1 && b.at) say(b.act, 'somebody else’s', b.at, b.from, lost, `from ${where(stays[k - 1].at ?? b.at)}, where ${b.by === i || b.by < 0 ? 'somebody' : `player ${b.by + 1}`} was`, 1 / crew);
    });
  }
  stays.forEach((b, k) => {
    const a = stays[k - 1];
    if (!a?.at || !b.at || a.act !== b.act) return;
    const helps = Array.from({ length: crew }, (_, i) => between(a, b, i, samples));
    if (!b.cause && !onward[k] && !helps.some(Boolean)) say(b.act, 'changes for nothing', b.at, b.from, 0, `from ${where(a.at)}`);
    // Back where it was, and nothing has happened in between.
    let j = k - 1;
    while (j >= 0 && stays[j].act === b.act && !reason(stays[j + 1]) && b.from - stays[j].to < 1350) { if (placeOf[j] === placeOf[k] && j < k - 1) break; j--; }
    if (j >= 0 && j < k - 1 && placeOf[j] === placeOf[k] && stays[j].act === b.act && !reason(b) && !helps.every(Boolean)) {
      let lost = 0;
      for (let i = 0; i < crew; i++) if (!helps[i]) {
        const had = Math.min(Infinity, ...samples.filter((x) => x.stay === j).map((x) => x.who[i].rem));
        // From the first wrong word until he is as near again as he had been.
        for (let q = samples.findIndex((x) => x.t > stays[j].to); q >= 0 && q < samples.length; q++) { const x = samples[q]; if (x.act !== b.act || (x.t >= b.from && (x.who[i].rem <= had + 1 || x.stay > k))) break; if (x.who[i].free && !x.who[i].works && !spent[i].has(q)) { spent[i].add(q); lost += STEP / 30; } }
      }
      for (let q = j + 1; q < k; q++) detours[q] = true;
      say(b.act, 'to and fro', b.at, stays[j].to, lost, `with ${where(stays[k - 1].at!)}`);
    }
  });

  // ---- Seconds in which it does not help ----
  for (let i = 0; i < crew; i++) {
    const best = new Map<string, { rem: number; flat: number }>();
    let run: number[] = [], was = true;
    const end = () => {
      if (run.length >= PATIENCE) {
        const count = new Map<string, { what: Kind; n: number; q: number; note: string }>();
        for (const q of run) {
          const x = samples[q], st = stays[x.stay], me = x.who[i], near = me.flat < THERE, busy = crew > 1 && x.who.some((o, k) => k !== i && o.works && o.flat < 6);
          const what: Kind = !st.at ? 'no marker' : st.gone && x.t - st.gone.t > 60 ? 'stays behind' : st.bad && !near ? 'leads nowhere' : detours[x.stay] ? 'to and fro' : near && busy ? 'work for one' : near ? 'arrives, and nothing' : 'no nearer';
          const note = what === 'stays behind' ? `${st.gone!.what} is gone` : what === 'leads nowhere' ? st.bad : what === 'no nearer' && me.drives ? 'in a car' : '', key = what + x.stay, c = count.get(key);
          if (c) c.n++; else count.set(key, { what, n: 1, q, note });
          spent[i].add(q);
        }
        for (const c of count.values()) { const x = samples[c.q], st = stays[x.stay]; if (c.n > 3) say(x.act, c.what, st.at ?? x.who[i].at, x.t, (c.n * STEP) / 30, c.note || `stands at ${where(x.who[i].at)}`, 1 / crew); }
      }
      run = [];
    };
    samples.forEach((x, q) => {
      const me = x.who[i], st = stays[x.stay], key = `${x.act} ${placeOf[x.stay]}`, b = best.get(key), goal = tr.words.some((v) => v.act === x.act);
      const idle = me.free && !me.works && !spent[i].has(q) && !(me.flat < THERE && x.lively) && (st.at ? true : goal && !x.lively);
      if (!idle) { end(); was = false; return; }
      // After a fight he stands somewhere else. What he had before does not count.
      const gained = !b || !was || me.rem < b.rem - 0.5 || me.flat < b.flat - 0.5 || (st.glides && q > 0 && flat(me.at, samples[q - 1].who[i].at) > 1);
      if (!b || !was) best.set(key, { rem: me.rem, flat: me.flat }); else { b.rem = Math.min(b.rem, me.rem); b.flat = Math.min(b.flat, me.flat); }
      was = true;
      if (gained && st.at) { end(); return; }
      if (run.length && samples[run.at(-1)!].act !== x.act) end();
      run.push(q);
    });
    end();
  }
  // A place that is wrong costs nothing if they never believed it. It is still wrong.
  for (const st of stays) if (st.bad && st.at && st.to - st.from > 60) say(st.act, 'leads nowhere', st.at, st.from, 0, st.bad, 0);
  for (const st of stays) if (st.gone && st.at && st.to - st.gone.t > 90) say(st.act, 'stays behind', st.at, st.gone.t, 0, `${st.gone.what} is gone, it stays for ${Math.round((st.to - st.gone.t) / 30)} s`, 0);

  // ---- Words ----
  tr.words.forEach((v, k) => {
    const at = stays.find((q) => q.act === v.act)?.at ?? null, n = v.goal.trim().split(/\s+/).length, next = tr.words[k + 2];
    if (n > 4) say(v.act, 'more than four words', at, v.t, 0, `“${v.goal}”`);
    if (next && next.t - tr.words[k + 1].t < 150) say(next.act, 'two goals in five seconds', at, next.t, 0, `“${v.goal}”, “${tr.words[k + 1].goal}”, “${next.goal}”`);
    if (!v.met && nouns(v.goal).length && v.until - v.t > 60) say(v.act, 'a name nobody knows', at, v.t, 0, `“${v.goal}”`);
    const list = stems(v.goal), names = v.names.flatMap((q) => stems(q.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^a-z]+/gi, ' ')));
    if (at && names.length && list.length && !list.some((x) => names.some((y) => same(x, y)))) say(v.act, 'words and marker differ', at, v.t, 0, `to be read: “${v.goal}” at ${v.names.slice(0, 5).join(', ')}`);
  });
  for (const p of tr.prompts) if (!p.worked && p.taps > 1) say(p.act, 'a prompt for nothing', p.at, p.t, p.taps * 0.3, `${p.use} ${p.thing}`.trim());
  return [...found.values()].map((f) => ({ ...f, lost: +f.lost.toFixed(1), times: Math.max(1, Math.round(f.times)) }));
}
/** Every jump within an act: with a reason, because somebody was there, for nothing. And how many of them went back to where it had been. */
export function moves(traces: Trace[]): Moves[] {
  const out = new Map<string, Moves>();
  for (const tr of traces) { const { stays } = tr, onward = onwards(tr); stays.forEach((b, k) => {
    const m = out.get(b.act) ?? { act: b.act, jumps: 0, reached: 0, nothing: 0, back: 0 }, a = stays[k - 1];
    out.set(b.act, m);
    if (!a?.at || !b.first || a.act !== b.act) return;
    m.jumps++; if (b.cause === 'reached') m.reached++; const helps = b.before.some((_, i) => between(a, b, i, tr.samples)); if (!b.cause && !onward[k] && !helps) m.nothing++;
    if (!helps && stays.slice(0, k - 1).some((o) => o.act === b.act && o.first && far(o.first, b.first!) < 3)) m.back++;
  }); }
  return [...out.values()];
}
const where = (p: Vec3) => p.map((v) => v.toFixed(0)).join(' ');

// ---- All games of a mission together ----

export interface Row extends Omit<Fault, 'seed' | 'crew'> { /** In how many games. */ games: number; of: number; alone: number; four: number; most: number; example: string }
/** The same fault in several games is one line. `lost` is what it costs a player in an average game. */
export function rows(list: Fault[], traces: Pick<Trace, 'turn'>[]): Row[] {
  const out: (Row & { all: Fault[] })[] = [], solo = Math.max(1, traces.filter((t) => t.turn.crew === 1).length), crews = Math.max(1, traces.filter((t) => t.turn.crew > 1).length);
  for (const f of list) {
    const old = out.find((r) => r.act === f.act && r.what === f.what && r.mission === f.mission && (!r.at || !f.at || far(r.at, f.at) < 9 || f.what === 'no marker' || f.what === 'no nearer' && far(r.at, f.at) < 14));
    if (old) old.all.push(f); else out.push({ ...f, games: 0, of: 0, alone: 0, four: 0, most: 0, example: '', all: [f] });
  }
  return out.map(({ all, ...r }) => {
    const top = all.slice().sort((a, b) => b.lost - a.lost)[0], sum = (l: Fault[]) => l.reduce((n, f) => n + f.lost, 0), alone = sum(all.filter((f) => f.crew === 1)) / solo, four = sum(all.filter((f) => f.crew > 1)) / crews;
    const both = traces.some((t) => t.turn.crew === 1) && traces.some((t) => t.turn.crew > 1);
    return { mission: r.mission, act: r.act, what: r.what, at: top.at, second: top.second, lost: +(both ? (alone + four) / 2 : alone + four).toFixed(1), times: all.reduce((n, f) => n + f.times, 0), note: top.note, games: new Set(all.map((f) => `${f.seed}/${f.crew}`)).size, of: traces.length, alone: +alone.toFixed(1), four: +four.toFixed(1), most: top.lost, example: `seed ${top.seed}, ${top.crew === 1 ? 'alone' : `${top.crew} together`}` };
  }).sort((a, b) => b.lost - a.lost || b.games - a.games);
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const line = (r: Row) => `${r.lost.toFixed(0).padStart(4)} s  ${r.mission.slice(0, 2)} ${r.act.padEnd(10)} ${r.what.padEnd(26)} ${(r.at ? where(r.at) : '').padEnd(18)} ${clock(r.second).padStart(5)}  ${`${r.games}/${r.of}`.padStart(4)}  ${`${r.alone.toFixed(0)}|${r.four.toFixed(0)}`.padStart(7)}  ${r.note}`.slice(0, 210);

const levels = new Map<string, Awaited<ReturnType<typeof levelFor>>>();
worker<Turn, Trace>(import.meta.url, async (turn, extra) => {
  let level = levels.get(turn.mission);
  if (!level) { levels.clear(); levels.set(turn.mission, (level = await levelFor(turn.mission))); }
  return record(turn, level, Number(extra));
});

export async function arrow(args: string[], project = fileURLToPath(new URL('../../', import.meta.url))): Promise<number> {
  const option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, named = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--') || a === 'all');
  const missions = named.includes('all') ? CAMPAIGN : CAMPAIGN.filter((id) => named.some((n) => id.startsWith(n))), out = option('out', join(project, 'reports/arrow')), only = option('only', '');
  if (!missions.length) { console.error('Which mission? For example: arrow.ts 05'); return 2; }
  const crews = option('crews', '1,4').split(',').map(Number), seeds = Array.from({ length: Number(option('seeds', '3')) }, (_, i) => i + 1);
  const turns: Turn[] = missions.flatMap((mission) => crews.flatMap((crew) => seeds.map((seed) => ({ mission, seed, crew, minutes: Number(option('minutes', '25')), act: option('act', '') || undefined }))));
  const build = simBuild(), traces: Trace[] = [], all: Row[] = [], began = Date.now(), per = turns.length / missions.length;
  mkdirSync(out, { recursive: true });
  console.log(`${turns.length} games on build ${build}`);
  const tell = (tr: Trace) => {
    const { turn } = tr;
    traces.push(tr);
    const mine = traces.filter((t) => t.turn.mission === turn.mission);
    if (mine.length < per) return;
    const list = rows(mine.flatMap(faults), mine).filter((r) => !only || r.act === only), done = mine.filter((t) => t.finished).length, helped = mine.flatMap((t) => t.helped), hops = moves(mine);
    all.push(...list);
    writeFileSync(join(out, `${turn.mission}.json`), JSON.stringify({ build, mission: turn.mission, games: mine.map((t) => ({ ...t.turn, seconds: t.seconds, finished: t.finished, helped: t.helped })), moves: hops, rows: list }, null, 1));
    console.log(`\n${turn.mission}: ${done} of ${per} games to the end, ${clock(mine.reduce((n, t) => n + t.seconds, 0) / per)} each, helped on ${helped.length} times${helped.length ? ` (${[...new Set(helped.map((h) => `${h.act}: ${h.how}`))].join(', ')})` : ''}`);
    console.log(`  marker: ${hops.filter((m) => m.jumps).map((m) => `${m.act} ${m.jumps} jumps, ${m.nothing} for nothing, ${m.back} back`).join(' | ') || 'never jumps'}`);
    for (const r of list) if (args.includes('--long') || r.lost >= 2 || !['words and marker differ', 'changes for nothing', 'no nearer', 'arrives, and nothing', 'no marker'].includes(r.what)) console.log(line(r));
  };
  // Every game is kept, so that a better judge need not wait for the games again: --judge
  const file = (t: Turn) => join(out, `${t.mission}-${t.seed}-${t.crew}.trace.gz`);
  if (args.includes('--judge')) for (const t of turns) { try { tell(JSON.parse(gunzipSync(readFileSync(file(t))).toString(), (k, v) => (v === null && (k === 'rem' || k === 'flat') ? Infinity : v))); } catch (e) { console.log(`no game kept for ${t.mission}, seed ${t.seed}, ${t.crew}: ${String((e as Error).message).slice(0, 80)}`); } }
  else await pool<Turn, Trace>(fileURLToPath(import.meta.url), turns, option('budget', '900'), (turn, tr) => { writeFileSync(file(turn), gzipSync(JSON.stringify(tr))); tell(tr); }, false, Number(option('lanes', '3')));
  if (missions.length > 1) { console.log('\nThe dearest of all'); for (const r of all.sort((a, b) => b.lost - a.lost).slice(0, 40)) console.log(line(r)); }
  console.log(`\n${traces.length} games, ${Math.round(traces.reduce((n, t) => n + t.seconds, 0) / 60)} minutes of play in ${Math.round((Date.now() - began) / 1000)} s. Lists: ${out}`);
  return traces.length ? 0 : 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] !== '--worker') process.exit(await arrow(process.argv.slice(2)));

import type { Stream } from '../../../src/shared/stream.ts';
import type { Block, Piece } from '../../../src/shared/course.ts';
import { GRAVITY } from '../../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cue, flat, move, on, up, violence, type C } from '../06-home-court/small.ts';
import { along, DECK, LAKE, LAST, LONG, ROTTEN, STRINGS, walk, WALK_WAY } from './places.ts';
import { SWIM_TIME } from './house.ts';
import { bruise } from './pit.ts';
import { pull } from './pulled.ts';
import { say } from './talk.ts';

// The boardwalk. Strings across it with a bell at each end, men who hold them and do not dare to turn round, planks that no longer
// hold, and under it something that goes wherever a bell rings. Its last forty metres go under behind whoever runs.

const WIDE = 0.95, THIN = 0.08, wood = { surface: 'wood', look: 'wood' } as const;
/** Where one plank ends and the next begins: at every corner, at every rotten one, and every four or five metres. */
const corners = WALK_WAY.map(([x, z]) => Math.round(along([x, 0, z]).s * 100) / 100);
const cuts = [...new Set([...corners, ...ROTTEN.flatMap((s) => [s - 0.75, s + 0.75])])].sort((a, b) => a - b);
interface Plank { from: number; to: number; rotten: boolean }
export const planks: Plank[] = cuts.slice(1).flatMap((to, k) => {
  const from = cuts[k], rotten = ROTTEN.some((s) => s > from && s < to), n = rotten ? 1 : Math.max(1, Math.round((to - from) / 4.4));
  return Array.from({ length: n }, (_, i) => ({ from: from + ((to - from) * i) / n, to: from + ((to - from) * (i + 1)) / n, rotten }));
});
/** Steps out of the water: where along it, and on which side. */
const STEPS = [[3, 1], [23.6, -1], [42, 1], [62.2, 1], [76, -1], [104.2, 1], [111, -1]] as const;
const AT = 0.95;
/** A handrail on both sides, open where there are steps, and long gone beside the planks that do not hold. */
const rails = (from: number, to: number): Block[] => ([1, -1] as const).flatMap((side) => {
  const gaps = STEPS.filter((q) => q[1] === side).map(([s]) => [s - 0.4, s + 3.8] as const).filter(([a, b]) => b > from && a < to), parts: [number, number][] = [];
  let s = from;
  for (const [a, b] of gaps) { if (a > s + 0.4) parts.push([s, a]); s = Math.max(s, b); }
  if (to > s + 0.4) parts.push([s, to]);
  // Its own metres run backwards from the far end.
  return parts.flatMap(([a, b]): Block[] => [{ at: [side * (WIDE - 0.04), AT, to - (a + b) / 2], half: [0.04, 0.05, (b - a) / 2], ...wood }, { at: [side * (WIDE - 0.04), AT / 2, to - b + 0.05], half: [0.05, AT / 2, 0.05], ...wood }]);
});
const plank = ({ from, to, rotten }: Plank, i: number): Piece => {
  const long = to - from, { yaw } = walk((from + to) / 2), { at } = walk(to - 0.001);
  return {
    // Earlier boards hinge into ramps. The final run tears off completely
    // so that a swimmer cannot be wedged underneath the next ramp.
    id: 'plank' + i, at, yaw,
    blocks: [{ at: [0, -THIN, long / 2], half: [WIDE, THIN, long / 2 + (rotten ? 0 : 0.02)], ...wood }, ...(rotten ? [] : rails(from, to))],
    keys: rotten || to > LAST - 6
      ? [{ t: 0.12, move: [0, -0.12, 0], turn: [0, 0.05, 0.12], ease: 'slam' }, { t: 0.9, move: [0, -3, 0], turn: [0, 0.5, 0.4], ease: 'fall' }]
      : [{ t: 0.25, turn: [0, 0.04, 0.04], ease: 'slam' }, { t: 1.2, turn: [0, Math.asin(Math.min(Math.sin(0.42), 1.75 / long)), 0], ease: 'fall' }],
    cues: [{ t: 0, what: 'crack', at: [0, 0, long / 2], energy: rotten ? 0.3 : 0.45, dust: 0.05 }, { t: rotten ? 0.8 : 1.1, what: 'hit', at: [0, 0, long], energy: 0.4, dust: 0 }],
  };
};
/** What does not move: a platform at every corner, steps out of the water, and a small stand of its own for each man in the reeds. */
export const SIDE = STRINGS.map((_, i) => (i % 2 ? -1 : 1));
export const stand = (i: number, side = 3.7) => walk(STRINGS[i] + 1.4, SIDE[i] * side, LAKE + 0.3);
const steps = (s: number, side: number): Block[] => [-1.2, -0.84, -0.48, -0.12, 0.24, 0.5].map((top, k) => { const { at, yaw } = walk(s + k * 0.6, side * (WIDE + 0.45), LAKE + top - 0.14); return { at, yaw, half: [0.45, 0.14, 0.32], ...wood }; });
const posts: Piece = {
  id: 'posts', at: [0, 0, 0], yaw: 0, keys: [],
  blocks: [
    ...WALK_WAY.map((_, i): Block => { const { at, yaw } = walk(corners[i], 0, DECK - THIN); return { at, yaw, half: [1.15, THIN, 1.15], ...wood }; }),
    ...STRINGS.map((_, i): Block => { const { at, yaw } = stand(i); return { at: [at[0], at[1] - 0.12, at[2]], yaw, half: [1, 0.12, 1], ...wood }; }),
    ...STEPS.flatMap(([s, side]) => steps(s, side)),
    // From the bank up, and down to the other one.
    ...[[-0.9, 0.42], [-1.6, 0.1]].map(([s, top]): Block => { const { at, yaw } = walk(0), f: Vec3 = [-Math.sin(yaw), 0, -Math.cos(yaw)]; return { at: [at[0] + f[0] * s, LAKE + top - 0.3, at[2] + f[2] * s], yaw, half: [WIDE, 0.3, 0.5], ...wood }; }),
  ],
};
export const boards: Piece[] = [posts, ...planks.map(plank)];
/** Whoever is in the water when it is all over is washed ashore. */
export const ashore: Stream = { id: 'ashore', kind: 'water', speed: 8, width: 7, force: 2, rough: 0.06, level: 2.3, points: [...[LAST - 6, LAST + 8, LAST + 20, LONG - 6].map((s) => walk(s, 0, LAKE - 1.2).at), [634, LAKE - 0.6, -186.4]] };

const planksAt = (s: number, t: number) => planks.findIndex((p) => s >= p.from && s < p.to && t > 0);
const falls = (c: C, i: number) => { if (i >= 0 && mark(c, 'plank/' + i)) c.act({ piece: 'plank' + i, do: 'start' }); };
const onIt = (y: number) => y > DECK - 0.35 && y < DECK + 0.6;

/** One man for each string. What they do is in reeds.ts. The fourth of a crew brings no more of them. */
export function reedmen(c: C) {
  if (!mark(c, 'reedmen')) return;
  const units: UnitId[] = ['lantern', c.players.length > 1 ? 'crossbowman' : 'lantern', 'lantern', c.players.length > 2 ? 'netter' : 'lantern'];
  STRINGS.forEach((_, i) => {
    const { at, yaw } = walk(i ? STRINGS[i - 1] + 3 : 2.5, SIDE[i] * 4.3, LAKE - 1.24);
    c.act({ spawn: { unit: units[i], at, group: 'reed' + i, pose: 'guard', wakes: 'seen', fixed: true, yaw, contingent: 'lantern' } });
  });
}
export const cut = (c: C, i: number) => c.used('string' + i) || c.counters['string/' + i] !== undefined;
/** Slowly one gets over it, or cuts it. Whoever runs into it has rung for all of them, and for something else. */
export function strings(c: C) {
  const k = c.counters;
  STRINGS.forEach((s, i) => {
    on(c, 'string' + i, !cut(c, i) && c.big === '');
    if (c.used('string' + i) && k['string/' + i] === undefined && mark(c, 'string/cut/' + i)) cue(c, 'string/cut/' + i);
    const { at } = walk(s);
    if (!cut(c, i)) for (const p of up(c)) {
      const w = along(p.position);
      if (Math.abs(w.s - s) > 0.4 || w.off > WIDE + 0.3 || !onIt(p.position[1]) || p.position[1] > DECK + 0.32) continue;
      if (p.stance === 'crouch' || Math.hypot(p.velocity[0], p.velocity[2]) < fit(2.3)) continue;
      rings(c, i);
      break;
    }
    // A shot or a blade does the same.
    if (!cut(c, i) && violence(c, at, 14)) rings(c, i);
    const t = since(c, 'string/' + i);
    if (t < 0) return;
    // It hears that. He knows it as well, and has just time to turn round.
    if (t > 0.9 && mark(c, 'string/turns/' + i)) cue(c, 'deep/turns');
    if (t > 2.6 && mark(c, 'string/ram/' + i)) {
      // He holds the other end, and it comes for him, wherever he is by now.
      const his = k['string/at/' + i] ?? s, spot = walk(k['string/at/' + i] ?? k['reed/' + i] ?? s, SIDE[i] * 3.7, LAKE + 0.3).at;
      c.act({ moveProp: 'taken', at: spot });
      cue(c, 'walk/ram');
      const { army } = host(c).s, n = army.groups.indexOf('reed' + i);
      const ids = Array.from({ length: army.view.count }, (_, j) => j).filter((j) => n > 0 && army.group[j] === n && army.hp[j] > 0).map((j) => army.view.id[j]);
      if (ids.length) cue(c, 'deep/takes');
      for (const id of ids) pull(c, id);
      for (const back of [2, 6]) falls(c, planksAt(his - back, 1));
      for (const p of up(c)) if (flat(p.position, walk(his).at) < 4.5) { bruise(c, p, 18, 15, spot); if (!p.stunt) p.velocity[1] = 3; }
      mark(c, 'rammed');
    }
  });
}
/** Seconds from the first bell that nobody has touched to the first plank that goes. */
const TOUCHED = 3.4;
/** By a leg, or by his own hand at `his` metres. */
export function rings(c: C, i: number, his?: number) { if (mark(c, 'string/' + i)) { if (his !== undefined) c.counters['string/at/' + i] = his; cue(c, 'string/rings/' + i); } }
/** Half a second on one of these, and it is gone. */
export function rotten(c: C) {
  const k = c.counters;
  planks.forEach((q, i) => {
    if (!q.rotten || k['plank/' + i] !== undefined) return;
    const there = up(c).some((p) => { const w = along(p.position); return w.s > q.from + 0.1 && w.s < q.to - 0.1 && w.off < WIDE && onIt(p.position[1]) && p.position[1] < DECK + 0.15; });
    if (there && mark(c, 'creaks/' + i)) cue(c, 'walk/creaks');
    if (since(c, 'creaks/' + i) > 0.1) falls(c, i);
  });
}

// ---- The end of it
/** Where the men are who have come out of the reeds behind them. */
const wet = (c: C) => [0, 1, 2, 3, 4, 5].filter((j) => c.counters['wet/' + j] !== undefined && c.counters[`wet/${j}/done`] === undefined && c.alive('wet' + j)).map((j) => c.counters['wet/' + j]);
/** How far behind the last of them it begins, and how near it comes: as fast as he is, within these metres a second. So nobody outruns it, and it catches only who stops. */
const LEAD = 13, NEAREST = 3.6, SLOW = 3, FAST = 9;
/** So far along it everything is gone, or -1. */
export const front = (c: C) => (since(c, 'walk/breaks') < 0 ? -1 : c.counters['walk/front']);
export const over = (c: C) => front(c) > LONG + 4;
export function breaks(c: C) {
  const k = c.counters, there = up(c).map((p) => ({ p, ...along(p.position) })).filter((w) => w.off < 6);
  const lead = Math.max(-1, ...there.map((w) => w.s));
  // Nobody touches it. It comes up under the posts, and all of them ring.
  if (lead > LAST - 9 && mark(c, 'walk/last')) cue(c, 'walk/rings');
  if (since(c, 'walk/last') > 0.4 && k['walk/breaks'] === undefined) say(c, 'all', { fresh: 1 });
  if (since(c, 'rammed') > 0.8 && k['walk/last'] === undefined) say(c, 'ram', { fresh: 4 });
  if (since(c, 'walk/breaks') >= 0) say(c, 'run', { shout: true, fresh: 1.5 });
  if (since(c, 'walk/last') > TOUCHED && mark(c, 'walk/breaks')) { k['walk/from'] = Math.max(0, Math.min(...there.map((w) => w.s), lead, ...wet(c).map((s) => s + LEAD - 2)) - LEAD); k['walk/front'] = k['walk/from']; k['walk/gap'] = Math.max(LEAD, lead - k['walk/from']); cue(c, 'walk/breaks'); }
  if (front(c) < 0) return;
  const runs = there.filter((w) => w.s < LONG - 1), last = Math.min(LONG + 20, ...runs.map((w) => w.s)), gap = Math.max(NEAREST, k['walk/gap'] - 3 * since(c, 'walk/breaks'));
  const at = (k['walk/front'] += Math.max(SLOW, Math.min(FAST, (last - gap - k['walk/front']) * 1.5 + SLOW)) / 30);
  planks.forEach((q, i) => { if (q.from >= k['walk/from'] - 0.1 && q.from < at) falls(c, i); });
  if (at < LONG + 14 && c.tick % 3 === 0) c.act({ moveProp: 'taken', at: walk(Math.min(at, LONG - 2), 0, LAKE).at.map((v) => Math.round(v * 100) / 100) as Vec3 });
  // The wave belongs to the breaking planks. A swimmer can be between
  // strokes or still on a sinking plank when its crest passes.
  if (at > LAST - 6 && mark(c, 'wave/start')) {
    cue(c, 'walk/wave');
    c.act({ stream: 'ashore', do: 'start', lasts: 22 });
  }
  for (const { p, s, off } of there) if (p.swimming && !p.stunt && s < at + 2 && off < 6 && s > LAST - 8 && c.tick % 20 === 0) {
    if (mark(c, 'ashore/' + p.id)) bruise(c, p, 20, 15, walk(at, 0, LAKE).at);
  }
}
/** The last bank: somebody stands on it, and nothing moves any more. */
export function across(c: C) {
  if (c.counters['walk/last'] === undefined) return c.inside('landing');
  if (!over(c)) return false;
  // The wash can land a swimmer on either side of the last plank.
  return c.inside('landing') || up(c).some(p => !p.swimming && !p.stunt && p.vehicle === null &&
    p.position[1] > LAKE && flat(p.position, walk(LONG).at) < 9);
}

/** Where the arrow points. Whoever has gone in sees the next steps out of the water, and not a bank behind eighty metres of reeds. */
export function wayWalk(c: C, end: Vec3): Vec3 {
  // First of all up onto it. From down here the bank on the other side looks nearer than it is.
  if (c.counters['walk/up'] === undefined && c.players.some((p) => along(p.position).s < 16)) return walk(1.5).at;
  const all = up(c), wet = all.map((p) => along(p.position)).filter((w, i) => all[i].swimming && (!all[i].stunt || all[i].stunt!.kind === 'borne') && w.off < 16 && w.s < LAST);
  if (!all.length || wet.length < all.length || front(c) >= 0) return end;
  const last = all.reduce((a, b) => (along(a.position).s < along(b.position).s ? a : b)), s = along(last.position).s, next = STEPS.find(([at]) => at > s - 3);
  if (!next) return end;
  // Line up in the water before the first tread. Coming from under the planks,
  // turning too soon leaves his shoulder under the deck when he tries to stand.
  const spot = (m: number, y: number) => walk(next[0] + m, next[1] * (WIDE + 0.45), LAKE + y).at, foot = spot(-1, -0.6);
  const linedUp = s >= next[0] - 1.4 && flat(last.position, spot(s - next[0], 0)) < 0.18;
  return linedUp ? spot(3.4, 0.5) : foot;
}

// ---- The one who comes with them
const BENCH: Vec3 = [596, 0, -158];
/** She walks two steps behind whoever is in front, and stays on the bank when they go for the lamp. */
export function swimmer(c: C) {
  const k = c.counters;
  // On foot round the lake they never went down to the grate. Remember that through the ride and the ferry.
  if (c.id === 'far' && k['house/free'] === undefined && k['she/s'] === undefined) mark(c, 'shore/round');
  if (k['shore/round'] !== undefined || (k['house/free'] === undefined && c.id === 'house')) return;
  const lead = [...up(c)].sort((a, b) => along(b.position).s - along(a.position).s)[0];
  if (!lead) return;
  const { world } = host(c);
  // She comes up out of the water beside the first plank, where the current has let go of her.
  const comes = k['she/s'] === undefined, carried = since(c, 'house/current');
  // In a split crew somebody may already be at the boardwalk.
  if (comes && carried >= 0 && carried < SWIM_TIME) return;
  if (comes) { k['she/s'] = 0; [k['she/x'], , k['she/z']] = walk(0.5, 2).at; k['she/y'] = LAKE - (carried >= 0 ? 1.15 : 3); }
  let to: Vec3, pace = 4.6;
  if (c.id === 'far' || c.id === 'ride' || c.id === 'call' || c.id === 'lamp' || c.inside('landing')) { k['she/s'] = Math.min(LONG, k['she/s'] + pace / 30); to = k['she/s'] < LONG - 0.1 ? walk(k['she/s']).at : BENCH; }
  else { const s = along(lead.position), goal = s.off < 6 ? Math.max(0, s.s - 1.9) : 0, d = goal - k['she/s']; pace = Math.abs(d) > 4 ? 4.75 : 4; k['she/s'] += Math.sign(d) * Math.min(Math.abs(d), pace / 30); to = walk(k['she/s'], 0.35).at; }
  const dx = to[0] - k['she/x'], dz = to[2] - k['she/z'], d = Math.hypot(dx, dz);
  const u = Math.min(1, (pace * 1.15) / 30 / Math.max(d, 1e-6));
  // She climbs beside a plank and then steps onto it. She came up through the boards.
  const nx = k['she/x'] + dx * u, nz = k['she/z'] + dz * u;
  const onto = d > 1e-6 ? world.groundHeight(k['she/x'] + (dx / d) * Math.min(d, 0.45), k['she/z'] + (dz / d) * Math.min(d, 0.45), DECK + 0.4) : -Infinity;
  const climbs = onto > (k['she/y'] ?? LAKE - 1) + 0.35;
  if (!climbs) { k['she/x'] = nx; k['she/z'] = nz; }
  // Over a gap she jumps, and only a wide one lets her down into the water. Up onto the planks she climbs. From one step to the next she was two metres lower and up again.
  const x = k['she/x'], z = k['she/z'], under = Math.max(LAKE - 1, world.groundHeight(x, z, DECK + 0.4)), y = k['she/y'] ?? under;
  if (climbs || under >= y - 0.02) {
    delete k['she/vy'];
    k['she/y'] = Math.min(climbs ? onto : under, y + 3 / 30);
  } else {
    // Push off only for a gap she can clear. A missing run of boards
    // sends her into the water instead of leaving her walking on air.
    if (k['she/vy'] === undefined) {
      const across = 1.9 / Math.max(d, 1e-6);
      const lip = y >= DECK - 0.2 && d > 0.01 && world.groundHeight(x + dx * across, z + dz * across, DECK + 0.4) >= DECK - 0.2;
      k['she/vy'] = lip ? 2.15 : 0;
      if (lip) cue(c, 'walk/jump');
    }
    k['she/vy'] += GRAVITY / 30;
    k['she/y'] = Math.max(under, y + k['she/vy'] / 30);
  }
  if (comes || c.tick % 3 === 0) move(c, 'swimmer', [x, k['she/y'], z]);
}

import { fit } from '../../../src/shared/stride.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from './host.ts';
import { cue, on, pressed, rest, up, type C } from './small.ts';
import { another, came, COMPANY, crew, halt, open, type Plan } from './people.ts';
import { growls } from './life.ts';
import { holds } from './ready.ts';
import { seat } from './places.ts';
import { CLOCK } from './board.ts';

// Eighty seconds in the dark. Whoever comes in at a door has to cross the whole court, with a torch, in front of a gun: that is what one shoots at.
// The others have no light either. The stand is hollow. Three times somebody comes through underneath it, each time from another side, and one
// only hears him: the chain of a dog, a shield along the seats, a prayer right under one's own feet. At the foot of the block it is quiet
// for a breath. Then they are there.
interface Band { id: string; at: number; from: Vec3; to: Vec3; speed: number; around: number[]; units: UnitId[]; count: [number, number, number, number]; sound: string; every: number }
/** On the steps to the upper rows: at their left edge, in the middle, at their right edge. */
const LEFT: Vec3 = [577.5, -30.5, 86.8], FRONT: Vec3 = [579.5, -31.5, 91.4], RIGHT: Vec3 = [577.5, -30.5, 97];
export const BANDS: Band[] = [
  { id: 'night/dog', at: 4, from: [568.4, -36.1, 65.5], to: LEFT, speed: 3, around: [180, 150, 210, 120, 240, 270], units: ['dog', 'dog', 'manAtArms', 'dog', 'spearman'], count: [4, 5, 5, 6], sound: 'dark/chain', every: 1.4 },
  { id: 'night/shield', at: 25, from: [568.4, -36.1, 104.5], to: RIGHT, speed: 3, around: [0, 30, -30, 60, -60, 90, -90], units: ['manAtArms', 'spearman', 'manAtArms', 'spearman', 'hookman', 'manAtArms'], count: [4, 5, 6, 7], sound: 'dark/scrape', every: 1.1 },
  { id: 'night/prayer', at: 49, from: [568.4, -36.1, 90.5], to: FRONT, speed: 3, around: [20, 160, -20, 200, 50, 130, 90], units: ['penitent', 'penitent', 'penitent', 'penitent', 'penitent', 'knight'], count: [4, 5, 6, 7], sound: 'dark/prayer', every: 2.2 },
  // With three or four of us somebody has to look the other way each time.
  { id: 'night/dog/two', at: 6, from: [568.4, -36.1, 107.5], to: RIGHT, speed: 3, around: [0, 30, -30, 60, -60, 90, -90], units: ['penitent', 'dog', 'penitent', 'dog'], count: [0, 0, 3, 4], sound: 'dark/prayer', every: 2.2 },
  { id: 'night/shield/two', at: 27, from: [568.4, -36.1, 62.5], to: LEFT, speed: 3, around: [180, 150, 210, 120, 240, 270], units: ['dog', 'spearman', 'dog', 'manAtArms'], count: [0, 0, 3, 4], sound: 'dark/chain', every: 1.4 },
  { id: 'night/prayer/two', at: 50, from: [568.4, -36.1, 110.5], to: RIGHT, speed: 3, around: [0, 30, -30, 60, -60, 90, -90], units: ['manAtArms', 'spearman', 'manAtArms', 'spearman'], count: [0, 0, 3, 4], sound: 'dark/scrape', every: 1.1 },
];
/** So long nothing can be heard of them. So near they jump up, wherever they are. */
const BREATH = 1.4, NEAR = 9, BLOCK = 15, HIDDEN = 18, ARM = 3.1, CLOSING = 7, UNDER = -35.2, WALK = 1, APART = 1.25;
/** The telephones: so long they burn, so long until one dares again. */
export const GLOWS = 7, AGAIN = 16;
export const GLOW: Vec3 = seat(-24.2, 14.2).map((v, i) => v + (i === 1 ? 1 : 0)) as Vec3;
export const lit = (c: C) => since(c, 'glow/at') >= 0 && since(c, 'glow/at') < GLOWS;

const far = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** So many metres down a way of corners x, y, z. Null past its end. */
function along(way: number[], metres: number): Vec3 | null {
  for (let k = 3; k < way.length; k += 3) {
    const d = Math.hypot(way[k] - way[k - 3], way[k + 2] - way[k - 1]);
    if (metres <= d) return [0, 1, 2].map((j) => way[k - 3 + j] + (way[k + j] - way[k - 3 + j]) * (d ? metres / d : 0)) as Vec3;
    metres -= d;
  }
  return null;
}
/** From where, behind the stand, and to where. Always the same floor, so it is only looked for once, and nothing of it is saved. */
const ways = new WeakMap<object, Map<string, number[]>>();
function wayOf(c: C, b: Band, from: Vec3): number[] {
  const { land } = host(c), known = ways.get(land) ?? new Map<string, number[]>(), key = b.id + from;
  ways.set(land, known);
  let way = known.get(key);
  if (!way) {
    const start = land.near(from, 3), goal = land.near(b.to, 3);
    if (start >= 0 && goal >= 0) land.spread(start, 400, goal);
    known.set(key, (way = [...((start >= 0 && goal >= 0 && land.route(goal)) || [])]));
  }
  return way;
}
/** The engine's patrols stop for every shot and are slow. These have heard shots for four days. `going` stays empty, so nobody else moves them. */
function creep(c: C, b: Band) {
  const k = c.counters, { s, world } = host(c), a = s.army, v = a.view, t = since(c, 'night'), many = b.count[crew(c) - 1];
  if (t < b.at || !many) return;
  if (mark(c, b.id + '/goes')) {
    // Out of sight and out of reach, or by one of the other passages.
    const clear = (p: Vec3) => up(c).every((q) => far(q.position, p) > HIDDEN), n = [b, ...BANDS].findIndex((o) => clear(o.from)), from = [b, ...BANDS][Math.max(0, n)].from;
    [k[b.id + '/x'], k[b.id + '/z']] = [from[0], from[2]];
    for (let i = 0; i < many; i++) c.act({ spawn: { at: [from[0] + (i % 2) * 0.8, from[1], from[2] + (i >> 1) * 0.8], unit: b.units[i % b.units.length], group: b.id, fixed: true, pose: 'guard', wakes: 'hurt' } });
    k[b.id + '/done'] = 0;
    return;
  }
  const code = a.groups.indexOf(b.id), men: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0) men.push(i);
  if (!men.length || k[b.id + '/runs'] !== undefined) return;
  const at: Vec3 = [v.x[men[0]], v.y[men[0]], v.z[men[0]]], woken = men.some((i) => !v.pose[i]);
  // Hit while they are still under the stand: whoever got up there would look for a way through the ceiling. They go on.
  if (woken && at[1] < UNDER) { rest(c, b.id); c.act({ group: b.id, pose: 'guard' }); }
  else if (woken) { mark(c, b.id + '/runs'); cue(c, 'dark/up'); c.act({ group: b.id, pose: 'join' }); return; }
  const p = [...up(c)].sort((m, n) => far(m.position, at) - far(n.position, at))[0], way = wayOf(c, b, [k[b.id + '/x'], b.from[1], k[b.id + '/z']]);
  /** One step of one man. How far he still has to go. */
  const steps = (i: number, to: Vec3, pace: number) => {
    const x = to[0] - v.x[i], z = to[2] - v.z[i], d = Math.hypot(x, z), step = d ? Math.min(1, pace / d) : 0, y = world.groundHeight(v.x[i] + x * step, v.z[i] + z * step, Math.max(v.y[i], to[1]) + 0.5);
    if (v.y[i] > UNDER && v.y[i] - y > 1.4) return 0;
    v.x[i] += x * step;
    v.z[i] += z * step;
    v.y[i] = y;
    if (d > 0.02) v.yaw[i] = Math.atan2(-x, -z);
    v.anim[i] = d > 0.1 ? WALK : 0;
    v.phase[i] = (v.phase[i] + 0.04) % 1;
    return d;
  };
  if (k[b.id + '/still'] !== undefined) {
    if (since(c, b.id + '/still') < (lit(c) ? 0 : BREATH)) return;
    mark(c, b.id + '/runs');
    cue(c, 'dark/up');
    c.act({ group: b.id, pose: 'join' });
    return;
  }
  // Everybody in the hall can see where the light is.
  const pace = (fit(b.speed) * (lit(c) ? 1.6 : 1)) / 30, was = Math.floor(since(c, b.id + '/goes') / b.every), done = (k[b.id + '/done'] += pace);
  const onWay = (n: number) => (done < n * APART ? null : along(way, done - n * APART));
  // At the edge of the block he is further from the end of the way than elsewhere.
  if (p && far(p.position, at) < (along(way, done) ? NEAR : BLOCK) && at[1] > UNDER) mark(c, b.id + '/closes');
  if (k[b.id + '/closes'] !== undefined && p) {
    // The last steps. Who comes up the rows behind another one gets there after him, and from below nobody reaches anybody: they go apart, along his own row.
    let there = 0;
    const each = up(c).filter((o) => far(o.position, p.position) < NEAR);
    men.forEach((i, n) => {
      // Whoever is still far down comes up by the way first. Straight on there is the ledge of the block, or the ceiling.
      if (v.y[i] < p.position[1] - 2.2 && along(way, Math.max(0, done - n * APART))) { const to = onWay(n); if (to) steps(i, to, pace * 1.4); return; }
      const o = each[n % each.length].position;
      const spots = b.around.map((_, j): Vec3 => { const turn = (b.around[(n + j) % b.around.length] * Math.PI) / 180, x = o[0] + Math.sin(turn) * ARM, z = o[2] + Math.cos(turn) * ARM; return [x, world.groundHeight(x, z, o[1] + 1.8), z]; });
      // Not beside the block, where it goes down six metres, and not into a wall.
      const spot = spots.find((w) => Math.abs(w[1] - o[1]) < 1.7 && !world.blocked(w[0], w[1], w[2], 0.25, 1.6));
      if (!spot || steps(i, spot, pace) < 0.4) there++;
    });
    if (there === men.length || since(c, b.id + '/closes') > CLOSING) { mark(c, b.id + '/still'); cue(c, 'dark/still'); }
    return;
  }
  if (!along(way, done) && mark(c, b.id + '/still')) cue(c, 'dark/still');
  men.forEach((i, n) => { const to = onWay(n); if (to) steps(i, to, pace * 1.4); });
  if (Math.floor((since(c, b.id + '/goes') + 1 / 30) / b.every) !== was) cue(c, b.sound);
}
/** What they got back from him shines. One corner of the hall can be seen, and from every corner one can see which. */
function glow(c: C) {
  if (c.counters['phones/have'] === undefined) return;
  const t = since(c, 'glow/at');
  on(c, 'glow', t < 0 || t > GLOWS + AGAIN);
  if (pressed(c, 'glow') && (t < 0 || t > GLOWS)) { c.counters['glow/at'] = c.tick; cue(c, 'glow/up'); }
  if (t >= GLOWS && t < GLOWS + 0.03) cue(c, 'glow/down');
}

/** By the doors, with torches. They take turns, and with more of us there are more doors at once. */
const doors: { at: number; from: 'lobby' | 'northGate' | 'weights'; units: UnitId[] | Plan[]; crew?: number }[] = [
  { at: 2, from: 'weights', units: ['levy', 'levy', 'sergeant'] },
  { at: 10, from: 'northGate', units: ['penitent', 'penitent'], crew: 2 },
  { at: 17, from: 'northGate', units: ['levy', 'crossbowman', 'manAtArms'] },
  // They try the front once, and find it locked: by now the janitor from the north-east pen is always free. The rest take the other doors.
  { at: 25, from: 'lobby', units: ['levy', 'levy'] },
  { at: 28, from: 'weights', units: ['shields', 'hooks'], crew: 3 },
  { at: 31, from: 'northGate', units: ['drum', 'hooks', 'shields'] },
  { at: 40, from: 'weights', units: ['climber', 'climber'], crew: 2 },
  { at: 43, from: 'weights', units: ['spearman', 'crossbowman', 'levy', 'manAtArms', 'levy', 'crossbowman'] },
  { at: 47, from: 'northGate', units: ['crossbowman', 'spearman', 'crossbowman'], crew: 3 },
  { at: 54, from: 'northGate', units: ['hooks', 'shields', 'drum'], crew: 4 },
  { at: 58, from: 'lobby', units: ['bearer', 'levy', 'manAtArms', 'levy', 'sergeant'] },
  { at: 66, from: 'northGate', units: ['knight', 'levy'], crew: 2 },
];
export function blind(c: C) {
  mark(c, 'night');
  const t = since(c, 'night');
  glow(c);
  for (const b of BANDS) creep(c, b);
  // The last second they look at the clock, all of them. Nobody shoots into the silence.
  if (t > CLOCK - 1 && mark(c, 'night/last')) halt(c, 1.2);
  doors.forEach((w, i) => {
    if (t > w.at - 3 && (w.crew ?? 1) <= crew(c) && !(w.from === 'lobby' && w.at < 45) && mark(c, 'growls/' + i)) growls(c, w.from);
    if (t < w.at || (w.crew ?? 1) > crew(c) || !mark(c, 'night/' + i)) return;
    // Nine thousand times. It holds for as long as he said.
    if (w.from === 'lobby' && w.at < 45 && open(c, 'NE')) { cue(c, 'front/locked'); return; }
    if (holds(c, w.from)) return;
    cue(c, 'door/' + ['lobby', 'northGate', 'weights'].indexOf(w.from));
    const plan = w.units[0] in COMPANY ? another(c, ...(w.units as Plan[])) : null;
    if (plan) came(c, plan);
    c.act({ send: plan ? COMPANY[plan] : (w.units as UnitId[]), from: w.from, group: 'night' + i, ...(plan && { plan }) });
  });
}

import { STEP } from '../../../src/shared/over.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import type { Game } from '../../../src/sim/index.ts';
import { hidden } from '../../../src/sim/director.ts';
import { anim } from '../../../src/sim/state.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { flat, slots } from './trial.ts';
import { offSeat, ontoSeat } from '../../../src/sim/stage-set.ts';

// Men with something to do before they see anybody. A situation is a list of steps for each man in it: from this second
// on, this, there, looking that way. He walks from one place to the next himself, so nothing jumps after a restart, and
// whoever is hit belongs to the engine from that tick on. All memory is in the saved army and the counters.
type C = MissionContext;
const FOREVER = 4e9;

/** What a man does where he stands: the pose the picture knows, and the movement under it. */
const DO = {
  stand: [8, anim.idle], work: [8, anim.operate], kneel: [8, anim.kneel], pray: [8, anim.pray], shout: [8, anim.shout], point: [8, anim.point],
  cheer: [8, anim.cheer], salute: [8, anim.brace], carry: [8, anim.carry], duck: [8, anim.cower], sit: [1, anim.idle], eat: [2, anim.kneel], talk: [5, anim.idle], sleep: [1, anim.idle], chalk: [8, anim.operate],
  drink: [8, anim.cheer], laces: [8, anim.operate], tend: [8, anim.operate],
  bet: [5, anim.idle], argue: [5, anim.idle], answer: [5, anim.idle],
} as const;
/** Those of them that have a movement of their own, with whatever belongs into the hands. See src/sim/gesture.ts. */
const OWN = ['sleep', 'chalk', 'pray', 'drink', 'laces', 'tend', 'bet', 'argue', 'answer'] as const;
const own = (does: Doing) => OWN.find((k) => k === does) ?? null;
export type Doing = keyof typeof DO;
/** From second `t` on he does this at `at`, facing `to`. Without a place he stays where he was. */
export type Step = [t: number, does: Doing, at?: Vec3, to?: Vec3];

export const one = (group: string, unit: UnitId, at: Vec3, yaw = 0): Action => ({ spawn: { at, unit, pose: 'guard', group, fixed: true, yaw } });

/** They hear and see nothing but what this mission tells them. */
export function engage(c: C, group: string) {
  const a = host(c).s.army;
  for (const i of slots(c, group)) if (a.hp[i] > 0 && a.view.pose[i]) { pose(host(c), i, 'patrol'); [a.steady[i], a.calm[i]] = [FOREVER, 1]; }
}
/** Those of a group who still follow their steps. */
export const cast = (c: C, group: string) => { const a = host(c).s.army; return slots(c, group).filter((i) => a.hp[i] > 0 && a.view.pose[i] > 0); };
/** One of them has been hurt, or is up and fighting. */
export const hurt = (c: C, group: string) => { const a = host(c).s.army; return slots(c, group).some((i) => a.hp[i] < a.max[i] || (a.hp[i] > 0 && !a.view.pose[i])); };

/** Which way he tries when the straight one is shut, in radians, and how much room he wants there: shoulders first, sideways through a gap last. */
const TURNS = [0, 0.35, -0.35, 0.75, -0.75, 1.15, -1.15, 1.6, -1.6];
/**
 * One step in this direction, or past whatever stands there: a wall, a parked car, the edge of a stage, and other people if `taken` knows them.
 * False: nothing is free, and he stays where he is. Nobody is let through (docs/CONTACT.md).
 */
export function tread(g: Game, i: number, ux: number, uz: number, step: number, taken?: (x: number, z: number, room: number) => boolean): boolean {
  const { world: w } = g, v = g.s.army.view, x = v.x[i], y = v.y[i], z = v.z[i];
  // Whoever is in something already, because it fell on his place, may leave it.
  const caught = w.blocked(x, y + 0.03, z, 0.1, 1.5);
  const up = offSeat(g, [x, y, z], ux, uz, step * 30, 0.13);
  // placed: the step offSeat() has tried, up from a chair or away from its edge.
  if (up && !taken?.(up[0], up[2], 0.36)) { [v.x[i], v.y[i], v.z[i]] = up; return true; }
  for (const [wide, room] of taken ? [[0.24, 0.58], [0.24, 0.45], [0.24, 0.36], [0.13, 0.36]] : [[0.24, 0], [0.13, 0]])
    for (const a of TURNS) {
      const c = Math.cos(a), s = Math.sin(a), X = x + (ux * c - uz * s) * step, Z = z + (ux * s + uz * c) * step, h = w.groundHeight(X, Z, y + 0.5);
      if (Math.abs(h - y) > 0.55 || (!caught && w.blocked(X, Math.max(h, y) + 0.03, Z, wide, 1.5)) || taken?.(X, Z, room)) continue;
      // placed: this is the step of tread() itself; walls, edges and people were asked above.
      [v.x[i], v.z[i]] = [X, Z];
      v.y[i] += Math.max(-0.14, Math.min(0.14, h - y));
      return true;
    }
  return false;
}
const SLIDES = [0, 0.6, -0.6, 1.1, -1.1, 1.5, -1.5];
/** One step that way, or along the wall that is in it. What he may not walk through stops him anyway (src/sim/authority.ts). */
function past(c: C, i: number, dx: number, dz: number): [number, number] {
  const { world } = host(c), v = host(c).s.army.view, to = (a: number): [number, number] => [v.x[i] + dx * Math.cos(a) + dz * Math.sin(a), v.z[i] + dz * Math.cos(a) - dx * Math.sin(a)];
  const free = ([x, z]: [number, number]) => !(world.blocked(x, world.groundHeight(x, z, v.y[i] + 0.6), z, 0.3, 1.7) && world.stopped >= 0);
  return to((free([v.x[i], v.z[i]]) && SLIDES.find((s) => free(to(s)))) || 0);
}
/** One step towards a place, over the ground as it is. True when he is there. `seat`: it is a chair, and he is going to sit down on it. */
export function towards(c: C, i: number, at: Vec3, pace = 1.35, seat = false): boolean {
  const g = host(c), v = g.s.army.view, dx = at[0] - v.x[i], dz = at[2] - v.z[i], d = Math.hypot(dx, dz);
  if (d < 0.12) return true;
  if (seat && ontoSeat(g, i, at, pace)) return false;
  // Up from a chair he steps out of it on the floor and not over its seat. Not when he is going to something he is to stay in.
  const inIt = g.world.inThing(v.x[i], v.y[i] + 0.1, v.z[i]), up = inIt && !g.world.inThing(at[0], v.y[i] + 0.1, at[2]) ? offSeat(g, [v.x[i], v.y[i], v.z[i]], dx, dz, pace) : undefined,
    k = Math.min(1, (inIt ? Math.max(pace, 1.8) : pace) / 30 / d), [x, z] = up ? [up[0], up[2]] : past(c, i, dx * k, dz * k), y = up ? up[1] : g.world.groundHeight(x, z, v.y[i] + (inIt ? 0.2 : 0.6));
  [v.x[i], v.z[i]] = [x, z];
  v.y[i] += Math.max(-0.12, Math.min(0.12, y - v.y[i]));
  turn(c, i, -dx, -dz);
  v.pose[i] = 8;
  v.anim[i] = pace > 2.4 ? anim.run : anim.walk;
  v.phase[i] = (v.phase[i] + (0.65 + pace * 0.3) / 30) % 1;
  return false;
}
function turn(c: C, i: number, dx: number, dz: number) {
  const { yaw } = host(c).s.army.view, t = Math.atan2(dx, dz) - yaw[i];
  yaw[i] += Math.atan2(Math.sin(t), Math.cos(t)) * 0.2;
}
export function doing(c: C, i: number, does: Doing, to?: Vec3) {
  const v = host(c).s.army.view;
  if (!own(does) && !gesture(host(c), i, null)) return;
  [v.pose[i], v.anim[i]] = DO[does];
  if (to) turn(c, i, v.x[i] - to[0], v.z[i] - to[2]);
}
/** Does anybody sit at this place, at any time of the list? Then it is a chair. */
export function seats(steps: readonly Step[], at: Vec3) {
  let where = steps[0][2];
  return steps.some((s) => { where = s[2] ?? where; return s[1] === 'sit' && where === at; });
}
/** The k-th man of a group does what his list says for this second. */
export function play(c: C, group: string, k: number, steps: readonly Step[], t: number, pace?: number) {
  const i = slots(c, group)[k], a = host(c).s.army;
  if (i === undefined || a.hp[i] <= 0 || !a.view.pose[i] || a.stun[i] || a.vy[i]) return;
  let now = steps[0], at = steps[0][2];
  for (const s of steps) { if (s[0] > t) break; now = s; at = s[2] ?? at; }
  // Whoever sleeps lies down for it, and nobody walks before he is on his feet again.
  const there = !at || Math.hypot(at[0] - a.view.x[i], at[2] - a.view.z[i]) < 0.12;
  if (!gesture(host(c), i, there ? own(now[1]) : null)) return;
  if (!at || towards(c, i, at, pace, seats(steps, at))) doing(c, i, now[1], now[3]);
}
/** Nothing in the way of somebody who walks straight there. */
export function straight(g: Game, x: number, y: number, z: number, X: number, Z: number) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.35);
  // A railing is thinner than the distance between two looks, and lower than where they look.
  if (g.world.ground?.fenced(x, y, z, X, y, Z, STEP, 1.6)) return false;
  for (let k = 1; k <= n; k++) if (g.world.blocked(x + ((X - x) * k) / n, y + 0.5, z + ((Z - z) * k) / n, 0.2, 0.9)) return false;
  return true;
}
/** On foot to any place, round whatever stands in between, one square of the land after another. True when he is there. */
export function seek(c: C, key: string, i: number, to: ArrayLike<number>, pace = 1.35): boolean {
  const { counters } = c, g = host(c), v = g.s.army.view, { land } = g;
  if (flat([v.x[i], 0, v.z[i]], to) < 0.5) return true;
  // Not all of them in the same tick.
  if ((c.tick + i) % 9 === 0 || counters[key + '/x'] === undefined) {
    const from = land.near([v.x[i], v.y[i], v.z[i]], 3), goal = from < 0 ? -1 : land.near([to[0], to[1], to[2]], 4, land.part[from]);
    if (goal < 0) return true;
    if (goal === from) [counters[key + '/x'], counters[key + '/z']] = [to[0], to[2]];
    else {
      land.spread(from, 70, goal);
      const way = land.route(goal);
      if (!way) return true;
      const n = way.length > 3 ? 3 : 0;
      [counters[key + '/x'], counters[key + '/z']] = [way[n], way[n + 2]];
    }
  }
  towards(c, i, [counters[key + '/x'], v.y[i], counters[key + '/z']], pace);
  return false;
}
/** They have had enough of being looked at: from now on they are soldiers. */
export function rise(c: C, group: string, only?: number) {
  const a = host(c).s.army;
  for (const i of only === undefined ? cast(c, group) : [only]) { a.steady[i] = 0; pose(host(c), i, 'join'); }
}
/** Three abreast, the next three behind them. */
const ABREAST = 0.95, BEHIND = 1.15, /** From here on the engine leads him away, out of sight (src/sim/entrance.ts). */ LOST = 28, /** So near somebody has to be for them to run from him and not only on. */ SCARES = 14;
/** His own place at a point of the way, where there is room for one beside it: a door is passed one after the other. */
function beside(g: Game, k: number, way: readonly Vec3[], leg: number): Vec3 {
  const to = way[leg], [a, b] = leg ? [way[leg - 1], to] : [to, way[1] ?? to], { world: w } = g, d = Math.hypot(b[0] - a[0], b[2] - a[2]);
  if (k % 9 === 0 || d < 0.1) return to;
  const ux = (b[0] - a[0]) / d, uz = (b[2] - a[2]) / d, side = [0, 1, -1][k % 3] * ABREAST, back = Math.floor((k % 9) / 3) * BEHIND;
  const X = to[0] - uz * side - ux * back, Z = to[2] + ux * side - uz * back, low = w.groundHeight(to[0], to[2], to[1] + 0.8), h = w.groundHeight(X, Z, low + 0.6);
  return Math.abs(h - low) > 0.5 || w.blocked(X, h + 0.05, Z, 0.3, 1.7) || !straight(g, to[0], low, to[2], X, Z) ? to : [X, h, Z];
}
/** On to the next point of the way: straight, as its author drew it. He may set out from anywhere, and whoever does not get on finds the way round on the map: two ran on the spot against the side of a flight of steps and shut the door beside it. */
function onward(c: C, i: number, id: number, to: Vec3, pace: number): boolean {
  const g = host(c), v = g.s.army.view, { counters } = c, round = 'round/' + id, far = 'far/' + id, d = Math.hypot(to[0] - v.x[i], to[2] - v.z[i]);
  if ((c.tick + i) % 9 === 0) {
    const k = Math.min(1, 3 / Math.max(d, 0.1)), X = v.x[i] + (to[0] - v.x[i]) * k, Z = v.z[i] + (to[2] - v.z[i]) * k;
    if (counters[round]) { if (straight(g, v.x[i], v.y[i], v.z[i], X, Z)) counters[round] = 0; }
    else if (d > 0.6 && counters[far] - d < pace * 0.1) counters[round] = 1;
    counters[far] = d;
  }
  // No way there on the map either: then as it was drawn.
  return counters[round] && !seek(c, round, i, to, pace) ? false : towards(c, i, to, pace);
}
/** Off they go, each on his own line, and on from the end of the way until nobody can see them. Then they are gone. */
export function leave(c: C, group: string, way: readonly Vec3[], pace = 3.2) {
  const g = host(c), a = g.s.army, v = a.view, men = cast(c, group), end = way.length - 1;
  for (const i of men) {
    if (a.stun[i] || a.vy[i]) continue;
    // The way is walked one point after another.
    const id = v.id[i], next = 'leg/' + id, on = 'runs-on/' + id, leg = Math.min(end, c.counters[next] ?? 0), fast = Math.max(pace * 0.65, pace - (id % 4) * 0.25);
    if (c.counters[on] === undefined) {
      if (onward(c, i, id, beside(g, id, way, leg), fast)) { if (leg < end) c.counters[next] = leg + 1; else c.counters[on] = 0; }
    } else if (c.tick >= c.counters[on]) {
      const from = way[end - 1] ?? way[end], near = c.players.reduce<{ d: number; x: number; z: number }>((n, p) => { const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2], d = Math.hypot(x, z); return d < n.d ? { d, x, z } : n; }, { d: Infinity, x: 0, z: 0 });
      const long = Math.hypot(way[end][0] - from[0], way[end][2] - from[2]) || 1, flees = near.d < SCARES ? 1.5 / Math.max(0.3, near.d) : 0;
      let x = (way[end][0] - from[0]) / long + near.x * flees, z = (way[end][2] - from[2]) / long + near.z * flees;
      const d = Math.hypot(x, z);
      if (d > 0.05) { x /= d; z /= d; }
      if (d > 0.05 && tread(g, i, x, z, fast / 30, (X, Z, room) => men.some((j) => j !== i && a.hp[j] > 0 && Math.abs(v.y[j] - v.y[i]) < 1 && Math.hypot(v.x[j] - X, v.z[j] - Z) < Math.min(room, Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]))))) {
        turn(c, i, -x, -z);
        [v.pose[i], v.anim[i]] = [8, fast > 2.4 ? anim.run : anim.walk];
        v.phase[i] = (v.phase[i] + (0.65 + fast * 0.3) / 30) % 1;
      } else c.counters[on] = c.tick + 45;
    } else doing(c, i, pace > 2.4 ? 'duck' : 'stand');
    if (c.tick % 15 === 0 && (leg > 0 || !end) && (hidden(g, v.x[i], v.y[i], v.z[i]) || (c.counters[on] !== undefined && c.players.every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > LOST)))) g.runtime.retire(id);
  }
}
export const dismiss = (c: C, group: string) => { const g = host(c); for (const i of slots(c, group)) if (g.s.army.hp[i] > 0) g.runtime.retire(g.s.army.view.id[i]); };

// ---- What reaches them
/** A shot or worse in this tick, within so many metres. */
export const bang = (c: C, at: Vec3, r: number) => host(c).events.some((e) => (e.type === 'shot' && flat(e.origin, at) < r) || (e.type === 'explosion' && flat(e.position, at) < r + 10));
/** Somebody on his feet close by, on the same floor, with nothing in between. */
export function seen(c: C, at: Vec3, r: number) {
  const w = host(c).world;
  return c.players.find((p) => {
    const [x, y, z] = p.position, dx = at[0] - x, dy = at[1] - y, dz = at[2] - z, d = Math.hypot(dx, dy, dz);
    if (p.health <= 0 || Math.hypot(dx, dz) > r || Math.abs(dy) > 2.6) return false;
    return d < 1 || w.ray(x, y + 1.5, z, dx / d, dy / d, dz / d, d - 0.6) < 0;
  });
}
/** The same, and there is something in their hands. Somebody with a hood and nothing else is one of four hundred. */
export const caught = (c: C, at: Vec3, r: number) => (host(c).s.weaponsLowered ? undefined : seen(c, at, r));
/** Seconds of a round that has gone on since the mission began, and how many rounds there have been. */
export function round(c: C, key: string, long: number): [t: number, n: number] {
  mark(c, key);
  const s = since(c, key);
  return [s % long, Math.floor(s / long)];
}
/** Something the picture has to know, said once. */
export const tell = (c: C, signal: string) => { if (mark(c, signal)) c.act({ signal }); };

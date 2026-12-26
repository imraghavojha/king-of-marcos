import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import type { Game } from '../../../src/sim/index.ts';
import { hidden } from '../../../src/sim/director.ts';
import { anim } from '../../../src/sim/state.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { flat, slots } from './trial.ts';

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
  for (const [wide, room] of taken ? [[0.24, 0.45], [0.24, 0.36], [0.13, 0.36]] : [[0.24, 0], [0.13, 0]])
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
/** One step towards a place, over the ground as it is. True when he is there. */
export function towards(c: C, i: number, [X, , Z]: Vec3, pace = 1.35): boolean {
  const g = host(c), v = g.s.army.view, dx = X - v.x[i], dz = Z - v.z[i], d = Math.hypot(dx, dz);
  if (d < 0.12) return true;
  const k = Math.min(1, pace / 30 / d), x = v.x[i] + dx * k, z = v.z[i] + dz * k, y = g.world.groundHeight(x, z, v.y[i] + 0.6);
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
/** The k-th man of a group does what his list says for this second. */
export function play(c: C, group: string, k: number, steps: readonly Step[], t: number, pace?: number) {
  const i = slots(c, group)[k], a = host(c).s.army;
  if (i === undefined || a.hp[i] <= 0 || !a.view.pose[i] || a.stun[i] || a.vy[i]) return;
  let now = steps[0], at = steps[0][2];
  for (const s of steps) { if (s[0] > t) break; now = s; at = s[2] ?? at; }
  // Whoever sleeps lies down for it, and nobody walks before he is on his feet again.
  const there = !at || Math.hypot(at[0] - a.view.x[i], at[2] - a.view.z[i]) < 0.12;
  if (!gesture(host(c), i, there ? own(now[1]) : null)) return;
  if (!at || towards(c, i, at, pace)) doing(c, i, now[1], now[3]);
}
/** Nothing in the way of somebody who walks straight there. */
export function straight(g: Game, x: number, y: number, z: number, X: number, Z: number) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.35);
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
/** Off they go, and once nobody can see them they are gone. */
export function leave(c: C, group: string, way: readonly Vec3[], pace = 3.2) {
  const g = host(c), a = g.s.army, v = a.view;
  cast(c, group).forEach((i, n) => {
    if (a.stun[i] || a.vy[i]) return;
    // The way is walked one point after another.
    const next = 'leg/' + v.id[i], leg = Math.min(way.length - 1, c.counters[next] ?? 0);
    if (towards(c, i, way[leg], pace - n * 0.25)) {
      if (leg < way.length - 1) c.counters[next] = leg + 1;
      // At the end of it, and somebody still looks: on into the dark.
      else if (c.players.every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > 28)) { g.runtime.retire(v.id[i]); return; }
      else doing(c, i, 'salute');
    }
    if (c.tick % 15 === 0 && (leg > 0 || way.length === 1) && hidden(g, v.x[i], v.y[i], v.z[i])) g.runtime.retire(v.id[i]);
  });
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

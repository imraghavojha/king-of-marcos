import type { Block, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hall } from './places.ts';

// Forty-four horses. Where each of them is follows from its number, the way out and the seconds since the herd broke loose,
// so the simulation and every screen agree and nothing about it has to be sent. They have no bodies, so nothing keeps them apart but this:
// each has a stall of its own, goes out into the aisle before it, and has one place in one of two files. No two ever want to be where the other is.

export type Way = 'front' | 'court' | 'east';
export const WAYS: Way[] = ['front', 'court', 'east'];
export const COUNT = 44;
/** Metres per second at full gallop. */
const PACE = 10.5;

// Outside, these follow the walkable ground. They were baked from the real collision, with room for the whole herd and not only for the middle of it (tests/missions/herd-15.test.ts); the hall is measured.
const front: Vec3[] = [
  hall(-32, 3.6), hall(-40.6, 3.6), hall(-40.2, -7.2), [-1111, 21.09, 45.4], [-1106.4, 20.9, 40.7], [-1100, 20, 30], [-1106.5, 19.5, 23.5], [-1119.5, 19.7, 10.5], [-1133, 19.8, -2],
  [-1145, 19.9, -8], [-1164, 20.1, -8.6], [-1183, 21.3, -9.4], [-1196.5, 21.4, -7], [-1221.5, 21.6, 4], [-1242, 21.9, 10], [-1255, 21.8, -3], [-1275.6, 22.1, -20.4], [-1290, 22, -28.6], [-1311.5, 21.9, -44.5], [-1345, 22, -60],
];
const court: Vec3[] = [
  hall(-4.1, -13.5), [-1089.2, 21.09, 72.2], [-1082.6, 20.7, 65.5], [-1076.1, 20.4, 59], [-1068.5, 20.2, 53], [-1053.4, 19.1, 42.2], [-1040, 18.1, 29.8], [-1026.5, 17.3, 15.2], [-1007.4, 17, -3.2], [-997.4, 16.8, -8], [-981, 16.1, -13.8],
];
const east: Vec3[] = [
  hall(32.5, 4), [-1072.6, 21.09, 115.5], [-1064, 21.09, 119.5], [-1058.2, 20.8, 125.2], [-1039, 20, 131.8], [-1018, 19.4, 127.2], [-988.5, 19.9, 115.8], [-962, 19.8, 104.5], [-950, 19.7, 102],
];
export const WAY: Record<Way, Vec3[]> = { front, court, east };
/** The captain uses the same tall lobby opening as the herd. The short
 * pedestrian door from the lobby to the courts is only 2.5 m high. */
export const THROUGH: Vec3[] = [
  // He turns in as soon as he is a metre from a corner. In the lobby that is the door jamb: a little further on, and then straight at the opening.
  [-1105.5, 20.5, 35], ...front.slice(2, 7).reverse(), hall(-41, 4.5), hall(-32, 3.6), hall(0, 0),
  ...east.slice(1, 5), [-1040.5, 20.4, 109.5],
];
export const LENGTH = Object.fromEntries(WAYS.map((w) => [w, WAY[w].slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - WAY[w][i][0], p[2] - WAY[w][i][2]), 0)])) as Record<Way, number>;

const noise = (k: number, salt: number) => { const x = Math.sin(k * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
type Flat = [u: number, v: number];
/** Metres from the walls that a horse stands in its stall, and metres from the middle of one stall to the next. They stand with their heads to the aisle, between the partitions. */
const DEEP = 13.3, STALL = 2.152;
const home = (k: number): Flat => {
  if (k < 9) return [-27.5 + k * STALL, -DEEP];
  if (k < 18) return [2.7 + (k - 9) * STALL, -DEEP];
  if (k < 24) return [-25.35 + (k - 18) * STALL, DEEP];
  if (k < 33) return [-5.98 + (k - 24) * STALL, DEEP];
  return [(k < 39 ? -21 : -26) + ((k - 33) % 6) * 8.4 + noise(k, 2) * 2, (k < 39 ? -6 : 6.5) + noise(k, 3) * 2];
};
/** From a course in the metres of the hall to the angle of a horse. */
const heading = (du: number, dv: number) => { const a = hall(0, 0), b = hall(du, dv); return Math.atan2(a[0] - b[0], a[2] - b[2]); };
/** Where it stands until then: most in the stalls along both sides, the others loose in the middle. */
export function stall(k: number): { at: Vec3; yaw: number } {
  const [u, v] = home(k);
  return { at: hall(u, v), yaw: k < 33 ? heading(0, -v) + (noise(k, 1) - 0.5) * 0.12 : noise(k, 4) * 6.28 };
}
const between = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const long = (way: Vec3[]) => way.slice(1).reduce((n, p, i) => n + flat(p, way[i]), 0);
/** So many metres along a way, and straight on behind its end. */
function along(way: Vec3[], d: number): Vec3 {
  for (let i = 1; i < way.length; i++) {
    const l = flat(way[i - 1], way[i]);
    if (d < l || i === way.length - 1) return between(way[i - 1], way[i], l ? d / l : 0);
    d -= l;
  }
  return way[0];
}
/** Round a corner, not over it: the mean of what lies `r` metres before and behind. */
function round(way: Vec3[], d: number, r: number): Vec3 {
  const out: Vec3 = [0, 0, 0];
  for (let i = -3; i <= 3; i++) { const p = along(way, d + (i / 3) * r); for (let j = 0; j < 3; j++) out[j] += p[j] / 7; }
  return out;
}

// ---- In the hall
/** Metres to both sides of the middle of the way out, one file on each. */
const FILE = 1;
/** The aisles in front of the stalls, on to the way out: from the north side and from the south, and to the court from all four corners. */
const AISLE = 10.3;
const AISLES: Record<Way, Flat[][]> = {
  front: [[[26, -AISLE], [-18, -AISLE], [-24.5, -4], [-28, 1.6]], [[26, AISLE], [-17, AISLE], [-26, 6.2]]],
  court: [[[-29, -AISLE], [-9, -AISLE], [-5.6, -12]], [[26, -AISLE], [1, -AISLE], [-2.7, -12]], [[-29, AISLE], [-13, AISLE], [-6.4, 3], [-5.1, -4]], [[26, AISLE], [4, AISLE], [-1.5, 4], [-3.1, -4]]],
  east: [[[-29, -AISLE], [20, -AISLE], [26, -5.5], [28, -0.5]], [[-29, AISLE], [19, AISLE], [26, 6]]],
};
/** Which aisle a horse goes by, and which of the two files it leads to: -1 left of the middle, 1 right of it. */
const aisle = (way: Way, [u, v]: Flat): [n: number, side: number] => way === 'court' ? [(v > 0 ? 2 : 0) + (u > -4 ? 1 : 0), u > -4 ? 1 : -1] : [v > 0 ? 1 : 0, (v > 0) === (way === 'east') ? 1 : -1];
/** Beside the middle of the way out, with room for whoever goes abreast. The further out, the wider the bends: in a tight one the inner file would run up on itself. */
export function beside(way: Vec3[], d: number, side: number): Vec3 {
  const r = Math.min(12, 5 + Math.max(0, d) * 0.4), p = round(way, d, r), a = round(way, d - 1, r), b = round(way, d + 1, r), l = flat(a, b) || 1;
  return [p[0] - ((b[2] - a[2]) / l) * side, p[1], p[2] + ((b[0] - a[0]) / l) * side];
}
interface Place { /** From where it stands to where the way out begins. */ path: Vec3[]; long: number; side: number; /** Seconds after which it goes. */ goes: number; /** Metres to the side out in the field, more than its file has. */ wide: number }
/** From nose to nose in one file, metres: a horse is 2.4 long. And seconds until one is at full gallop. */
const AHEAD = 4.2, RISES = 1.5;
/** Every horse its place, once for each way. Whoever is nearest to the way out has the first one. */
const places = Object.fromEntries(WAYS.map((w) => {
  const list: Place[] = Array.from({ length: COUNT }, (_, k) => {
    const h = home(k), [n, side] = aisle(w, h), trunk = AISLES[w][n], [u0, v0] = trunk[0], [u1] = trunk[1], at = Math.max(0, Math.min(Math.abs(u1 - u0), (h[0] - u0) * Math.sign(u1 - u0))) + 4.5;
    const gate = beside(WAY[w], 0, side), way = [...trunk.map(([u, v]) => hall(u, v)), gate], join: Vec3[] = [];
    // Into the aisle a little further on, and then with it.
    let d = at; const rest = way.slice(1).filter((p, i) => { const l = flat(way[i], p); d -= l; return d < -0.8; });
    join.push(along(way, at), ...rest);
    const path = [hall(...h), ...(k < 33 ? [hall(h[0], Math.sign(v0) * 12)] : []), ...join];
    return { path, long: long(path), side, goes: 0, wide: noise(k, 7) };
  });
  for (const side of [-1, 1]) list.filter((p) => p.side === side).sort((a, b) => a.long - b.long).forEach((p, i) => { p.goes = ((i + (side > 0 ? 0.5 : 0)) * AHEAD - p.long) / PACE; });
  const first = Math.min(...list.map((p) => p.goes));
  for (const p of list) p.goes += 0.3 - first;
  return [w, list];
})) as Record<Way, Place[]>;
const turned = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
/** One horse, `t` seconds after the herd broke loose. Null once it is over the hills. */
export function horse(k: number, way: Way, t: number): { at: Vec3; yaw: number; speed: number } | null {
  const rest = stall(k), p = places[way][k], run = t - p.goes;
  // It comes round before it goes, and all of them get away alike: so the one behind never catches up.
  const come = Math.max(0, Math.min(1, (run + 1) / 1.3)), ease = come * come * (3 - 2 * come);
  const went = run <= 0 ? 0 : run < RISES ? (PACE * run * run) / (2 * RISES) : PACE * (run - RISES / 2), speed = run <= 0 ? 0 : Math.min(1, run / RISES) * PACE, d = went - p.long;
  if (d >= LENGTH[way]) return null;
  const spot = (went: number): Vec3 => {
    const d = went - p.long;
    if (d < 0) return round(p.path, went, Math.min(2, went, -d));
    // Two files through a door, and a little looser over the grass, as far as there is no tree in it.
    return beside(WAY[way], d, p.side * (FILE + p.wide * Math.min(1.1, Math.max(0, d - 66) * 0.07)));
  };
  const a = spot(Math.max(0, went - 1)), b = spot(went + 1);
  return { at: spot(went), yaw: turned(rest.yaw, Math.atan2(a[0] - b[0], a[2] - b[2]), ease), speed };
}
/** Seconds until the last of them has left the hall. */
export const EMPTY = 12.6;

// ---- As long as they stand
/** Nobody walks through a horse, sees through it from inside or climbs on to its back. */
export const solid = (from: Vec3, { at, yaw }: { at: Vec3; yaw: number }): Block[] => {
  const o: Vec3 = [at[0] - from[0], at[1] - from[1] + 0.78, at[2] - from[2]];
  return [{ at: o, half: [0.26, 0.72, 1.02], yaw, look: 'none', surface: 'dirt' }, { at: [o[0], o[1] + 0.2, o[2]], half: [0.36, 0.95, 1.14], yaw, look: 'none', holds: true }];
};
/** Gone in the tick in which they go. */
export const standing: Piece = { id: 'herd', at: hall(0, 0), blocks: Array.from({ length: COUNT }, (_, k) => solid(hall(0, 0), stall(k))).flat(), keys: [] };

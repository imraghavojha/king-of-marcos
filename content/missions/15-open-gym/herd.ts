import type { Vec3 } from '../../../src/shared/types.ts';
import { hall } from './places.ts';

// Forty-four horses. Where each of them is follows from its number, the way out and the seconds since the herd broke loose,
// so the simulation and every screen agree and nothing about it has to be sent.

export type Way = 'front' | 'court' | 'east';
export const WAYS: Way[] = ['front', 'court', 'east'];
export const COUNT = 44;
/** Metres per second at full gallop. */
const PACE = 10.5;

// Outside, these follow the walkable ground. They were baked from the real collision, the hall is measured.
const front: Vec3[] = [
  hall(4, -1), [-1115.4, 21.09, 73.4], [-1125.9, 21.09, 63.5], [-1127.5, 21.09, 60.5], [-1120, 21.09, 53], [-1111.3, 21.09, 45.1], [-1106.7, 20.9, 40.4], [-1100, 20, 30], [-1106.5, 19.5, 23.5], [-1119.5, 19.7, 10.5], [-1132.5, 19.8, -2.5],
  [-1145, 19.9, -8], [-1164, 20.1, -8], [-1183, 21.3, -8], [-1196.5, 21.4, -5.5], [-1221.5, 21.6, 4], [-1242, 21.9, 10], [-1255, 21.8, -3], [-1277, 22.1, -18.5], [-1290, 22, -28], [-1311.5, 21.9, -44.5], [-1345, 22, -60],
];
const court: Vec3[] = [
  hall(-3, 6), hall(-4, -6), [-1089.2, 21.09, 72.2], [-1082.6, 20.7, 65.5], [-1076.1, 20.4, 59], [-1070, 20.2, 52], [-1055.5, 19.1, 40.5], [-1042, 18.1, 28], [-1028.5, 17.3, 13.5], [-1009, 17, -6], [-1000, 16.8, -10],
];
const east: Vec3[] = [
  hall(-6, 0), hall(26, 2.6), [-1072.6, 21.09, 115.5], [-1064, 21.09, 119.5], [-1057.8, 20.8, 124], [-1046, 20, 136], [-1048, 21.8, 154], [-1040, 21.4, 165], [-1025.7, 21.6, 177.3], [-1020, 20.8, 190],
];
export const WAY: Record<Way, Vec3[]> = { front, court, east };
/** The captain uses the same tall lobby opening as the herd. The short
 * pedestrian door from the lobby to the courts is only 2.5 m high. */
export const THROUGH: Vec3[] = [
  [-1105.5, 20.5, 35], ...front.slice(1, 7).reverse(), hall(0, 0),
  ...east.slice(1, 5), [-1040.5, 20.4, 109.5],
];
export const LENGTH = Object.fromEntries(WAYS.map((w) => [w, WAY[w].slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - WAY[w][i][0], p[2] - WAY[w][i][2]), 0)])) as Record<Way, number>;

const noise = (k: number, salt: number) => { const x = Math.sin(k * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Where it stands until then: most in the stalls along both sides, the others loose in the middle. */
export function stall(k: number): { at: Vec3; yaw: number } {
  const turn = 0.777 + (noise(k, 1) - 0.5) * 0.5;
  if (k < 9) return { at: hall(-26 + k * 2.1, -15), yaw: turn };
  if (k < 18) return { at: hall(9 + (k - 9) * 2.1, -15), yaw: turn };
  if (k < 24) return { at: hall(-26 + (k - 18) * 2.3, 15), yaw: turn + Math.PI };
  if (k < 33) return { at: hall(-5 + (k - 24) * 2.3, 15), yaw: turn + Math.PI };
  const u = -21 + ((k - 33) % 6) * 8.4 + noise(k, 2) * 2, v = k < 39 ? -6 : 6.5;
  return { at: hall(u, v + noise(k, 3) * 2), yaw: noise(k, 4) * 6.28 };
}
function along(way: Vec3[], d: number): { at: Vec3; yaw: number; end: boolean } {
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (d < long) { const t = d / long; return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], yaw: Math.atan2(a[0] - b[0], a[2] - b[2]), end: false }; }
    d -= long;
  }
  const a = way[way.length - 2], b = way[way.length - 1];
  return { at: [...b], yaw: Math.atan2(a[0] - b[0], a[2] - b[2]), end: true };
}
/** One horse, `t` seconds after the herd broke loose. Null once it is over the hills. */
export function horse(k: number, way: Way, t: number): { at: Vec3; yaw: number; speed: number } | null {
  const home = stall(k), first = WAY[way][0];
  // Those nearest to the way out go first, and the rest press after them.
  const far = Math.hypot(home.at[0] - first[0], home.at[2] - first[2]), wait = 0.05 + noise(k, 5) * 0.45, run = t - wait;
  if (run <= 0) return { ...home, speed: 0 };
  const join = 1.6 + far * 0.11, d = run < join ? 0 : (run - join) * PACE * (0.94 + noise(k, 6) * 0.12), p = along(WAY[way], d);
  if (p.end) return null;
  // Round a corner, not over it.
  const a = along(WAY[way], Math.max(0, d - 2.4)).at, b = along(WAY[way], d + 2.4).at;
  p.yaw = Math.atan2(a[0] - b[0], a[2] - b[2]);
  // Four metres wide through a door, twelve over a field.
  const wide = d < 46 ? 1.35 : Math.min(6, 1.35 + (d - 46) * 0.07), side = (noise(k, 7) - 0.5) * 2 * wide, at: Vec3 = [p.at[0] + Math.cos(p.yaw) * side, p.at[1], p.at[2] - Math.sin(p.yaw) * side];
  if (run >= join) return { at, yaw: p.yaw, speed: PACE };
  const s = run / join, ease = s * s * (3 - 2 * s);
  // From the north stalls, turn around the head of the line of saddled
  // horses before crossing the court. The east file passes on the other side.
  if ((k >= 9 && k < 18) || (k >= 37 && k < 39)) {
    const turn = hall(3, -6), a = 1 - ease;
    const part = (j: number) => a * a * home.at[j] + 2 * a * ease * turn[j] + ease * ease * at[j];
    const back = (j: number) => a * (home.at[j] - turn[j]) + ease * (turn[j] - at[j]);
    const dx = back(0), dz = back(2);
    return { at: [part(0), at[1], part(2)], yaw: Math.atan2(dx, dz), speed: Math.hypot(dx, dz) * 12 * s * (1 - s) / join };
  }
  return { at: [home.at[0] + (at[0] - home.at[0]) * ease, at[1], home.at[2] + (at[2] - home.at[2]) * ease], yaw: Math.atan2(home.at[0] - at[0], home.at[2] - at[2]), speed: (far / join) * 6 * s * (1 - s) };
}
/** Seconds until the last of them has left the hall. */
export const EMPTY = 11;

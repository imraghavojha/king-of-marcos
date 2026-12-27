import type { Vec3 } from '../../../shared/types.ts';
import { lashing } from '../bowl/ropes.ts';
import { Build, rand } from './build.ts';

// The siege tower, nineteen metres to its roof. Origin in the middle of its foot, its bridge towards -z. Every measure that somebody
// walks on or runs into comes from content/missions/13-bus-loop/bridge.ts: posts at (2.05, 2.35), floors at 0.9, 4, 8, 11.95 and 15.2,
// the bridge out to z -11.55. What is drawn beyond that hangs on the outside, where nobody stands.
const oak = 0x5a4029, dark = 0x33241a, raw = 0x7c603f, grey = 0x5b5145, iron = 0x35322e, rope = 0x6f5d40;
/** From sand to dark brown. */
const HIDES = [0xb0966c, 0x8a6a44, 0x9c7e55, 0x6d4d30, 0x523824, 0x7a5a3a, 0xa38a63];
const wine = 0x5a1518, linen = 0x857659;
export const TOP = 11.95;
/** Where men climb up the back, and where they stand to look over the hides at the top. */
export const BACK = [-0.95, 0.95], STEP = 15.98;
/** Height of the floor of a scaffold on wheels. */
export const SCAFFOLD = 11.8;
/** Wheels taller than a man. */
export const WHEELS: { at: Vec3; r: number }[] = [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ at: [x * 2.95, 1.08, z * 1.7] as Vec3, r: 1.08 })));

type Draw = (b: Build) => void;
/** Boards from a to b with gaps, some missing, some slipped. `lie` is the direction the wall goes on in. */
export function boards(b: Build, seed: number, count: number, at: (i: number, t: number) => Vec3, { w = 0.27, h = 0.05, miss = 0.1, joints = 2, lean = 0 }: { w?: number; h?: number; miss?: number; joints?: number; lean?: number } = {}) {
  const r = rand(seed), n = b.fine === 2 ? 1 : joints;
  for (let i = 0; i < count; i++) {
    let from = 0;
    for (let j = 0; j < n; j++) {
      const to = j === n - 1 ? 1 : (j + 1) / n + (r() - 0.5) * 0.24, gone = r() < miss, slip = (r() - 0.5) * 0.09;
      const color = [oak, 0x47331f, 0x67502f, 0x54483a, 0x503925][Math.floor(r() * 5)];
      if (!gone) { const p = at(i, from + 0.004), q = at(i, to - 0.004); p[1] += slip * r(); q[1] += slip; b.beam('wood', color, p, q, h, w * (0.86 + 0.2 * r()), lean + (r() - 0.5) * 0.09, b.fine ? 0 : 0.09); }
      from = to;
    }
  }
}
const both = [-1, 1];
export const log = (b: Build, color: number, p: Vec3, q: Vec3, d: number) => b.rod('wood', color, b.fine === 2 ? [p, q] : [p, [(p[0] + q[0]) / 2 + d * 0.16, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 - d * 0.12], q], d, 0.86);
/** Rope round an upright post, `d` a little wider than the post. Laid in strands only where somebody's eye comes up to it: that costs twenty times as much. */
export const lash = (b: Build, [x, y, z]: Vec3, d: number, near = false) => lashing(b, [[[x, y, z], [x, y + 1, z], d]], y, { d: 0.036, turns: near ? 4 : 3, near });
export function ladder(b: Build, a: Vec3, c: Vec3, wide: Vec3) {
  for (const s of both) log(b, raw, [a[0] + wide[0] * s, a[1], a[2] + wide[2] * s], [c[0] + wide[0] * s, c[1], c[2] + wide[2] * s], 0.085);
  if (b.fine === 2) return;
  const n = Math.round((c[1] - a[1]) / 0.34);
  for (let i = 1; i < n; i++) { const t = i / n, m: Vec3 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t]; b.rod('wood', i % 5 ? oak : raw, [[m[0] - wide[0] * 1.15, m[1], m[2] - wide[2] * 1.15], [m[0] + wide[0] * 1.15, m[1] + 0.012 * (i % 3), m[2] + wide[2] * 1.15]], 0.05, 1, b.fine ? 3 : 5); }
}
/** Rows of skins like tiles, the lowest first. `miss` of them have been shot or torn away. */
export function hides(b: Build, seed: number, top: (u: number, y: number) => Vec3, right: Vec3, down: Vec3, rows: number[], columns: number, wide: number, miss: number, more: Parameters<Build['sheet']>[8] = {}, long = 2.5) {
  const r = rand(seed);
  rows.slice().sort((x, y) => x - y).forEach((y, row) => {
    for (let i = 0; i < columns; i++) {
      const keep = r() >= miss, u = (i + 0.5 - columns / 2) / columns + (r() - 0.5) * 0.05 + (row % 2 ? 0.04 : -0.04), w = (wide / columns) * (1.1 + 0.2 * r()), h = long * (1 + r() * 0.3), color = HIDES[Math.floor(r() * HIDES.length)];
      if (keep) b.sheet('hide', color, top(u * wide, y + (r() - 0.5) * 0.25), right, down, w, h, seed * 97 + row * 11 + i, { bulge: 0.08 + r() * 0.08, curl: 0.12 + r() * 0.2, ragged: 0.07 + r() * 0.08, ...more });
    }
  });
}
export function arrow(b: Build, at: Vec3, dir: Vec3) {
  if (b.fine === 2) return;
  const q: Vec3 = [at[0] + dir[0] * 0.72, at[1] + dir[1] * 0.72, at[2] + dir[2] * 0.72];
  b.rod('wood', raw, [at, q], 0.018, 1, 3);
  if (!b.fine) for (const a of [0, 1.57]) b.plate('cloth', 0x9a917c, [q[0] - dir[0] * 0.07, q[1] - dir[1] * 0.07, q[2] - dir[2] * 0.07], dir, [Math.sin(a), Math.cos(a), 0.01], [[-0.08, -0.035], [0.05, -0.045], [0.07, 0.045], [-0.08, 0.035]], 0.003);
}
export const poly = (n: number, r: number, turn = 0): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832 + turn) * r, Math.sin((i / n) * 6.2832 + turn) * r]);

/** One name for each part that can come off by itself, in the order in which they are built. */
export const PARTS: Record<string, Draw> = {
  foot(b) {
    for (const x of both) { log(b, dark, [x * 2.35, 0.9, -3.1], [x * 2.35, 0.9, 3.1], 0.46); if (b.fine < 2) log(b, oak, [x * 1.2, 0.78, -2.7], [x * 1.2, 0.78, 2.7], 0.3); }
    for (const z of [-1.7, 1.7]) { log(b, dark, [-3.35, 1.08, z], [3.35, 1.08, z], 0.32); for (const x of both) lash(b, [x * 2.35, 0.95, z], 0.5); }
    for (const z of [-2.75, 0, 2.75]) log(b, oak, [-2.5, 1.02, z], [2.5, 1.02, z], 0.34);
    boards(b, 3, 9, (i, t) => [-2.4 + 4.8 * t, 1.14, -2.4 + i * 0.6], { w: 0.05, h: 0.5, miss: 0.08, joints: 1 });
    // Push bars at the back, a towing beam in front.
    for (const y of [1.15, 1.5]) log(b, raw, [-3.4, y, 3.5], [3.4, y + 0.05, 3.55], 0.13);
    for (const x of [-2.2, 0, 2.2]) log(b, oak, [x, 1, 2.6], [x, 1.3, 3.65], 0.14);
    if (!b.fine) for (const x of both) b.rod('iron', iron, [[x * 1.6, 0.9, -3.05], [x * 1.6, 0.7, -3.4], [x * 1.6, 0.95, -3.5], [x * 1.6, 1.1, -3.25]], 0.07, 1, 5);
  },
  frameLow(b) {
    for (const x of both) for (const z of both) { log(b, dark, [x * 2.05, 0.6, z * 2.35], [x * 2.05, 9.7, z * 2.35], 0.36); lash(b, [x * 2.05, 3.8, z * 2.35], 0.42); lash(b, [x * 2.05, 7.8, z * 2.35], 0.42); }
    for (const y of [3.86, 7.86]) {
      for (const z of both) log(b, oak, [-2.45, y - 0.12, z * 2.3], [2.45, y - 0.12, z * 2.3], 0.25);
      for (const x of both) log(b, oak, [x * 2.05, y - 0.16, -2.7], [x * 2.05, y - 0.16, 2.7], 0.24);
      boards(b, y * 5, 10, (i, t) => [-2 + 0.44 * i, y + 0.1, -2.25 + (i > 6 ? 2.7 : 4.5) * t], { w: 0.05, h: 0.4, miss: 0.07, joints: 1 });
    }
    // The open back: crossed poles, and ladders from floor to floor.
    for (const [y, h] of [[1.1, 2.6], [4.1, 3.6]] as const) { log(b, grey, [-2.1, y, 2.5], [2.1, y + h, 2.5], 0.15); log(b, raw, [2.1, y, 2.6], [-2.1, y + h, 2.6], 0.15); }
    ladder(b, [1.45, 1.1, 0.4], [1.45, 5, 1.9], [0.27, 0, 0]); ladder(b, [-1.3, 4, 1.9], [-1.3, 9, 0.3], [0.27, 0, 0]);
    if (b.fine < 2) for (const x of both) log(b, grey, [x * 2.1, 1.1, x * 2.2], [x * 2.1, 7.6, -x * 2.2], 0.17);
  },
  frameHigh(b) {
    for (const x of both) for (const z of both) { log(b, dark, [x * 2.05, 9.5, z * 2.35], [x * 2.05, 18.75, z * 2.35], 0.33); lash(b, [x * 2.05, 11.45, z * 2.35], 0.4); lash(b, [x * 2.05, 14.9, z * 2.35], 0.4, true); }
    for (const z of both) { log(b, oak, [-2.5, 11.6, z * 2.45], [2.5, 11.6, z * 2.45], 0.3); log(b, oak, [-2.6, 15.02, z * 2.5], [2.6, 15.02, z * 2.5], 0.25); }
    for (const x of both) { log(b, dark, [x * 2.2, 11.66, -2.9], [x * 2.2, 11.66, 2.9], 0.27); log(b, oak, [x * 2.25, 15, -2.9], [x * 2.25, 15, 2.9], 0.24); }
    boards(b, 21, 11, (i, t) => [-2.28 + 0.456 * i, TOP - 0.03, -2.6 + 5.2 * t], { w: 0.055, h: 0.43, miss: 0, joints: 2 });
    boards(b, 22, 11, (i, t) => [-2.4 + 0.48 * i, 15.27, -2.7 + 5.4 * t], { w: 0.05, h: 0.45, miss: 0.05, joints: 2 });
    ladder(b, [-1.75, 8, 2], [-1.75, 12.9, 2.2], [0.2, 0, 0]); ladder(b, [1.75, TOP, 1.9], [1.75, 16.2, 1.3], [0.2, 0, 0]);
    // The beam with the iron eye.
    b.beam('wood', dark, [-2.15, TOP + 1.42, 2.4], [2.15, TOP + 1.42, 2.4], 0.3, 0.26, 0, 0.1);
    for (const x of both) if (b.fine < 2) { log(b, grey, [x * 2.05, 12.2, -2.3], [x * 2.05, 14.8, -1.2], 0.14); log(b, grey, [x * 2.05, 14.8, 2.3], [x * 2.05, 13.2, 1.1], 0.13); }
  },
  /** The little winch on the fighting floor, for the iron eye. Its drum is drawn by itself, because it turns. */
  winch(b) {
    if (b.fine === 2) return;
    for (const x of [-1.84, -1.4]) { log(b, dark, [x, TOP, 0.08], [x, TOP + 0.98, 0.34], 0.1); log(b, dark, [x, TOP, 0.64], [x, TOP + 0.98, 0.36], 0.1); b.beam('wood', oak, [x, TOP + 0.06, 0.04], [x, TOP + 0.06, 0.68], 0.12, 0.1); }
    b.chain([-1.62, TOP + 0.75, 0.5], [-1.62, 14.88, 2.34], 0.05, 0.05); b.chain([-1.62, 14.92, 2.38], [0, 15.02, 2.12], 0.05, 0.04);
    for (const [x, z] of [[-1.62, 2.38], [0, 2.1]]) { b.rod('iron', iron, [[x - 0.05, 14.95, z], [x + 0.05, 14.95, z]], 0.24, 1, 9); b.rod('iron', iron, [[x, 14.95, z], [x, 15.14, z]], 0.05, 1, 5); }
  },
  sideL(b) {
    boards(b, 31, 30, (i, t) => { const y = 1.35 + i * 0.335, out = 2.38 + 0.62 * Math.max(0, 1 - y / 6.2); return [-out, y, -2.5 + 5 * t]; }, { miss: 0.12 });
    hides(b, 32, (u, y) => [-2.52 - 0.62 * Math.max(0, 1 - (y - 1) / 6.2), y, -u], [0, 0, 1], [-0.07, -1, 0], [11.5, 10, 8.4, 6.8, 5.2, 3.6], 3, 5, 0.1, {}, 1.95);
    // The winch that has held the bridge up all the way: two men and a wheel with handles, on a shelf outside.
    for (const z of [-0.9, 0.9]) { log(b, oak, [-2.2, 9.2, z], [-3.9, 9.2, z], 0.18); log(b, grey, [-2.35, 7.6, z], [-3.75, 9.1, z], 0.13); }
    boards(b, 33, 4, (i, t) => [-2.65 - i * 0.37, 9.33, -1.1 + 2.2 * t], { w: 0.05, h: 0.34, miss: 0, joints: 1 });
    log(b, dark, [-2.4, 10.3, 0], [-3.75, 10.3, 0], 0.3); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; log(b, raw, [-3.6, 10.3, 0], [-3.6, 10.3 + Math.sin(a) * 0.95, Math.cos(a) * 0.95], 0.075); }
    if (b.fine < 2) b.rod('wood', oak, Array.from({ length: 17 }, (_, i) => [-3.6, 10.3 + Math.sin((i / 16) * 6.283) * 0.78, Math.cos((i / 16) * 6.283) * 0.78] as Vec3), 0.09, 1, 5);
    b.rope(rope, [-3, 10.42, -0.1], [-2.7, 16.3, -2.6], 0.06, 0.05);
  },
  sideR(b) {
    boards(b, 41, 30, (i, t) => { const y = 1.35 + i * 0.335, out = 2.38 + 0.62 * Math.max(0, 1 - y / 6.2); return [out, y, -2.5 + 5 * t]; }, { miss: 0.17, w: 0.24 });
    hides(b, 42, (u, y) => [2.52 + 0.62 * Math.max(0, 1 - (y - 1) / 6.2), y, u], [0, 0, -1], [0.07, -1, 0], [11.5, 9.9, 6.6, 5], 3, 5, 0.45, {}, 1.95);
    if (b.fine === 2) return;
    // The town, used as armour: a stop sign, a speed limit, a car door, the street it came up.
    b.plate('paint', 0x8d1d1b, [2.62, 8.3, 0.9], [0, 0.12, -1], [0.02, 1, 0.1], poly(8, 0.42, 0.39), 0.02, 0x9b9b98);
    b.plate('paint', 0xb98a1e, [2.7, 5.2, -1.3], [0, -0.2, -1], [0.06, 1, -0.2], poly(4, 0.52), 0.02, 0x9b9b98);
    b.plate('paint', 0x1d4a3a, [2.6, 9.6, -0.8], [0, 0.06, -1], [0, 1, 0.05], [[-0.95, -0.14], [0.95, -0.14], [0.95, 0.14], [-0.95, 0.14]], 0.02);
    b.plate('paint', 0x2c3c52, [2.86, 3.6, 0.8], [0, 0.1, -1], [0.1, 1, 0.1], [[-0.6, -0.65], [0.55, -0.65], [0.6, 0.05], [0.35, 0.5], [-0.35, 0.52], [-0.6, 0.05]], 0.07, 0x1d2430);
    b.plate('paint', 0x8f8e88, [2.95, 2.4, -1.5], [0, -0.15, -1], [0.1, 1, -0.1], [[-0.4, -0.55], [0.4, -0.55], [0.4, 0.55], [-0.4, 0.55]], 0.03, 0x55534f);
  },
  front(b) {
    boards(b, 51, 24, (i, t) => { const y = 1.4 + i * 0.4; return [-2.2 + 4.4 * t, y, -2.62 - 0.75 * Math.max(0, 1 - y / 5.4)]; }, { miss: 0.1, w: 0.33 });
    hides(b, 52, (u, y) => [u, y, -2.76 - 0.75 * Math.max(0, 1 - (y - 1) / 5.4)], [-1, 0, 0], [0, -1, -0.09], [11.3, 9.9, 8.4, 6.9, 5.4, 3.9], 4, 4.8, 0.04, {}, 1.95);
    // Its skirt: an apron of split logs, so that nobody gets at the wheels.
    if (b.fine < 2) for (let i = 0; i < 17; i++) log(b, i % 3 ? oak : grey, [-2.5 + i * 0.3125, 2.75 + 0.25 * Math.sin(i * 2), -3.15], [-2.6 + i * 0.325, 0.28 + 0.08 * Math.sin(i * 5), -4.05], 0.29);
  },
  back(b) {
    // Two long ladders up the outside. Against the bright sky one sees them climb through the open floor, from the other side.
    for (const x of BACK) ladder(b, [x, 0.6, 3.35], [x, 16.9, 3.02], [0.24, 0, 0]);
    // A shop's awning over the way in, and whatever cloth there was.
    b.sheet('cloth', 0x31543d, [0, 5.4, 2.75], [1, 0, 0], [0, -0.45, 1], 4.4, 1.7, 61, { stripe: 9, ragged: 0.06, sway: 0.12, curl: 0.05 });
    b.sheet('cloth', linen, [-1, 11.3, 2.7], [1, 0, 0], [0, -1, 0.03], 2.1, 2.9, 62, { ragged: 0.16, sway: 0.16 });
    b.sheet('hide', HIDES[1], [1.2, 11.4, 2.72], [1, 0, 0], [0, -1, 0.05], 2, 2.3, 63, { ragged: 0.12 });
    boards(b, 64, 3, (i, t) => [-2.4 + 4.8 * t, 12.2 + i * 0.4, 2.6], { w: 0.36, miss: 0.05 });
    if (b.fine === 2) return;
    for (const [x, c] of [[-1.55, wine], [-0.5, 0x6d5a35], [0.6, 0x24394f], [1.6, wine]] as const) { b.plate('paint', c, [x, 12.65, 2.72], [1, 0.04, 0], [0, 1, 0.12], [[0, -0.62], [0.36, -0.1], [0.38, 0.4], [0, 0.5], [-0.38, 0.4], [-0.36, -0.1]], 0.05, dark); b.rod('iron', iron, [[x, 12.7, 2.74], [x, 12.7, 2.86]], 0.17, 0.5, 6); }
  },
  bridge(b) {
    for (const x of both) b.beam('wood', dark, [x * 1.55, 11.55, -2.3], [x * 1.55, 11.55, -7.4], 0.26, 0.3, 0, 0.1);
    boards(b, 71, 13, (i, t) => [-1.92 + 3.84 * t, TOP - 0.035, -2.75 - i * 0.375], { w: 0.06, h: 0.355, miss: 0, joints: 1 });
    if (b.fine < 2) for (let i = 0; i < 6; i++) b.beam('wood', raw, [-1.5, TOP + 0.012, -3.1 - i * 0.8], [1.5, TOP + 0.012, -3.1 - i * 0.8], 0.09, 0.05);
  },
  bridgeTip(b) {
    for (const x of both) b.beam('wood', dark, [x * 1.55, 11.55, -7.4], [x * 1.55, 11.55, -11.2], 0.26, 0.3, 0, 0.16);
    boards(b, 72, 11, (i, t) => [-1.92 + 3.84 * t, TOP - 0.035, -7.65 - i * 0.375], { w: 0.06, h: 0.355, miss: 0, joints: 1 });
    // The one shield that is left on it, as high as a man's belt, on the right side beside the wall. Solid in `blocks`.
    boards(b, 73, 3, (i, t) => [1.84, TOP + 0.19 + i * 0.345, -10.62 + 2.75 * t], { w: 0.33, miss: 0, joints: 1 });
    for (const z of [-10.35, -9.25, -8.1]) b.beam('wood', dark, [1.76, TOP - 0.1, z], [1.76, TOP + 1.08, z], 0.09, 0.1, 0, 0.05);
    if (b.fine === 2) return;
    for (let i = 0; i < 5; i++) b.beam('wood', raw, [-1.5, TOP + 0.012, -7.9 - i * 0.8], [1.5, TOP + 0.012, -7.9 - i * 0.8], 0.09, 0.05);
    // Iron claws that bite into the parapet, and a splintered end.
    for (const x of [-1.6, -0.55, 0.55, 1.6]) b.rod('iron', iron, [[x, 11.72, -10.6], [x, 11.75, -11.75], [x, 11.45, -12.1], [x, 10.95, -12]], 0.13, 0.4, 6);
    for (let i = 0; i < 12; i++) b.beam('wood', raw, [-1.85 + i * 0.335, TOP - 0.06, -11.3], [-1.85 + i * 0.335 + 0.05 * Math.sin(i * 3), TOP - 0.05, -11.65 - 0.3 * Math.abs(Math.sin(i * 1.9))], 0.24, 0.06, 0, 0.12);
  },
  headFront(b) {
    boards(b, 81, 4, (i, t) => [-2.45 + 4.9 * t, 15.5 + i * 0.4, -2.78], { w: 0.35, miss: 0.08 });
    hides(b, 82, (u, y) => [u, y, -2.88 - (17.2 - y) * 0.05], [-1, 0, 0], [0, -1, -0.05], [17.2, 16.35, 15.45], 5, 5.1, 0.03, { ragged: 0.12, curl: 0.2, bulge: 0.12, sway: 0.03 }, 1.35);
    b.sheet('cloth', 0x43201a, [-2.02, 14.5, -3.05], [-1, 0, 0], [0, -1, 0], 0.62, 2.3, 83, { ragged: 0.16, sway: 0.16, bulge: 0.05 }); b.sheet('cloth', linen, [2.05, 14.5, -3.05], [-1, 0, 0], [0, -1, 0], 0.55, 1.8, 84, { ragged: 0.18, sway: 0.18, bulge: 0.05 });
  },
  headSides(b) {
    // A step all round behind the hides. Whoever stands on it looks over them.
    boards(b, 97, 2, (i, t) => [-2.2 + 4.4 * t, STEP - 0.04, -2.35 + i * 0.36], { w: 0.05, h: 0.33, miss: 0, joints: 1 }); boards(b, 98, 2, (i, t) => [-2.2 + 4.4 * t, STEP - 0.04, 2.35 - i * 0.36], { w: 0.05, h: 0.33, miss: 0, joints: 1 });
    if (b.fine < 2) for (const x of [-2, 0, 2]) for (const z of [-2.2, 2.2]) log(b, grey, [x, 15.28, z], [x, STEP - 0.06, z], 0.12);
    for (const x of both) { boards(b, 85 + x, 4, (i, t) => [x * 2.48, 15.5 + i * 0.4, -2.7 + 5.4 * t], { w: 0.35, miss: 0.12 }); hides(b, 88 + x, (u, y) => [x * (2.58 + (17.2 - y) * 0.05), y, x * u], [0, 0, -x], [0.05 * x, -1, 0], [17.15, 16.2, 15.4], 5, 5.6, 0.07, { ragged: 0.12, curl: 0.2 }, 1.35); boards(b, 95 + x, 2, (i, t) => [x * 2.36, 12.25 + i * 0.42, -1.3 + 3.8 * t], { w: 0.36, miss: 0, joints: 1 }); }
    boards(b, 91, 4, (i, t) => [-2.45 + 4.9 * t, 15.5 + i * 0.4, 2.78], { w: 0.35, miss: 0.1 });
    hides(b, 92, (u, y) => [u, y, 2.88 + (17.1 - y) * 0.05], [1, 0, 0], [0, -1, 0.05], [17.1, 16.1], 4, 5, 0.14, { ragged: 0.12, curl: 0.2 }, 1.5);
  },
  roof(b) {
    for (const x of both) { log(b, oak, [x * 2.3, 18.65, -3.1], [x * 2.3, 18.65, 3.1], 0.24); for (const z of [-2.9, -1, 1, 2.9]) log(b, grey, [x * 3.05, 18.35, z], [0, 20.15, z], 0.13); }
    log(b, dark, [0, 20.1, -3.2], [0, 20.15, 3.3], 0.22);
    for (const x of both) { boards(b, 101 + x, 6, (i, t) => { const u = i / 5; return [x * (3.05 - 2.9 * u), 18.45 + 1.7 * u, -3.1 + 6.2 * t]; }, { w: 0.05, h: 0.46, miss: 0.08, lean: -x * 0.52 }); for (const z of [-1.95, 0.1, 2]) if (x + z !== 1.1) b.sheet('hide', HIDES[Math.floor(z + 3) % 6], [x * 0.12, 20.28, z], [0, 0, x], [x * 0.86, -0.51, 0], 2.15, 3.3 + 0.25 * z, 105 + z * 3 + x, { ragged: 0.12, curl: 0.22, sway: 0.1 }); }
    log(b, raw, [0, 20.1, 0], [0.06, 22.9, 0], 0.11); b.sheet('cloth', wine, [0.95, 22.7, 0], [1, 0.04, 0.12], [0, -1, 0], 1.75, 1.25, 111, { nails: false, sway: 0.34, ragged: 0.2, bulge: 0.16 });
  },
  shot(b) {
    // Everything the town has thrown at it.
    const r = rand(121), n = [54, 20, 0][b.fine];
    for (let i = 0; i < n; i++) {
      const y = 3 + r() * 14, side = i % 5;
      if (side < 3) arrow(b, [(r() - 0.5) * 4.6, y, -2.82 - 0.75 * Math.max(0, 1 - y / 5.4)], [(r() - 0.5) * 0.7, 0.35 + r() * 0.4, -0.8]);
      else { const x = side === 3 ? 1 : -1; arrow(b, [x * (2.6 + 0.62 * Math.max(0, 1 - y / 6.2)), y, (r() - 0.5) * 4.6], [x * 0.8, 0.3 + r() * 0.4, (r() - 0.7) * 0.6]); }
    }
    // Lanterns between the floors.
    for (const [x, y, z] of [[0.9, 3.2, -1.2], [-1.1, 6.9, -1], [0.7, 10.6, -1.4], [-1.6, 14.5, 1.6]]) { b.beam('wood', 0xff9b3c, [x, y, z], [x, y + 0.2, z], 0.12, 0.12, 0, 0, 60); if (b.fine < 2) { b.rod('iron', iron, [[x, y + 0.2, z], [x, y + 0.75, z]], 0.02, 1, 3); b.beam('iron', iron, [x, y + 0.2, z], [x, y + 0.24, z], 0.18, 0.18); } }
  },
  // What the bridge hangs from. Each by itself: nailed to the bridge they stood up into the sky like two bars once it lay on the ground.
  chainL(b) { b.chain([-2.5, 16.1, -3], [-2.02, 11.9, -7.4], 0.09, 0.14); },
  chainR(b) { b.chain([2.5, 16.1, -3], [2.02, 11.9, -7.4], 0.09, 0.14); },
};
/** A scaffold on a wagon, as high as the wall: what they had time for besides the towers. Its front towards -z, 4 m wide. */
export function scaffold(b: Build) {
  for (const x of both) for (const z of both) { log(b, dark, [x * 1.85, -1.6, z * 1.05], [x * 1.75, SCAFFOLD + (z < 0 ? 1.1 : 0.2), z * 0.95], 0.24); if (b.fine < 2) for (const y of [3.6, 7.4, 11.3]) lash(b, [x * 1.8, y, z], 0.3); }
  for (const y of [3.7, 7.5, SCAFFOLD - 0.2]) { for (const z of both) log(b, oak, [-2.15, y, z], [2.15, y, z], 0.2); for (const x of both) log(b, oak, [x * 1.8, y, -1.3], [x * 1.8, y, 1.3], 0.18); }
  for (const [y, h] of [[0, 3.5], [3.9, 3.4], [7.7, 3.6]] as const) { log(b, grey, [-1.8, y, -1.05], [1.8, y + h, -1.05], 0.13); log(b, raw, [1.8, y, 1.05], [-1.8, y + h, 1.05], 0.13); for (const x of both) log(b, grey, [x * 1.85, y, -1], [x * 1.85, y + h, 1], 0.12); }
  boards(b, 201, 6, (i, t) => [-2.1 + 4.2 * t, SCAFFOLD - 0.03, -1.05 + i * 0.42], { w: 0.055, h: 0.39, miss: 0, joints: 2 });
  boards(b, 202, 3, (i, t) => [-2.05 + 4.1 * t, SCAFFOLD + 0.25 + i * 0.33, -1.12], { w: 0.3, miss: 0.12 });
  hides(b, 203, (u, y) => [u, y, -1.22], [-1, 0, 0], [0, -1, -0.04], [SCAFFOLD + 1.05, SCAFFOLD - 0.6, SCAFFOLD - 2.3], 4, 4.1, 0.12, {}, 1.7);
  for (const x of [-1.2, 1.2]) ladder(b, [x, -0.4, 1.9], [x, SCAFFOLD + 0.9, 1.15], [0.22, 0, 0]);
  if (b.fine < 2) for (const [x, c] of [[-1.5, wine], [1.55, linen]] as const) { log(b, raw, [x, SCAFFOLD, 0.9], [x, SCAFFOLD + 4.4, 0.95], 0.06); b.sheet('cloth', c, [x + 0.5, SCAFFOLD + 4.2, 0.95], [1, 0.03, 0.1], [0, -1, 0], 0.95, 1.5, 204 + x * 2, { nails: false, sway: 0.3, ragged: 0.18, bulge: 0.12 }); }
}
/** The iron eye: a ring as wide as a head, on a swivel. Origin where the chain ends, it hangs down from there. */
export function eye(b: Build) {
  b.rod('iron', 0x6b5a48, Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * 6.2832) * 0.19, -0.36 + Math.sin((i / 16) * 6.2832) * 0.19, 0] as Vec3), 0.075, 1, 8);
  b.rod('iron', iron, [[-0.05, -0.02, 0], [-0.07, -0.14, 0], [0, -0.2, 0], [0.07, -0.14, 0], [0.05, -0.02, 0]], 0.045, 1, 6); b.rod('iron', iron, [[0, 0.05, 0], [0, -0.05, 0]], 0.09, 1, 8);
}
/** Origin on its axle, which lies along x. The crank is on the side of the man. */
export function drum(b: Build) {
  b.rod('wood', oak, [[-0.2, 0, 0], [0.16, 0, 0]], 0.3, 1, 10); b.rod('iron', iron, [[-0.27, 0, 0], [0.3, 0, 0]], 0.06, 1, 6);
  for (let i = 0; i < 6; i++) b.rod('iron', 0x2a2725, Array.from({ length: 11 }, (_, k) => [-0.16 + i * 0.05, Math.sin((k / 10) * 6.283) * 0.17, Math.cos((k / 10) * 6.283) * 0.17] as Vec3), 0.045, 1, 4);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283; b.rod('wood', raw, [[0.26, 0, 0], [0.28, Math.sin(a) * 0.36, Math.cos(a) * 0.36]], 0.05, 0.9, 6); }
}
export const BURNT: [Vec3, number][] = [[[1.6, 9.6, -2.9], 1.7], [[-1.2, 5, -3.2], 1.3], [[2.6, 5.6, -0.4], 1.5], [[-2.6, 10, 1.3], 1.4], [[0.6, 16.4, -3], 1.1], [[-1.8, 19.4, 1], 1.4]];
export function wheel(b: Build) {
  // Three thick planks, held by battens, with an iron tyre. Lies in the plane of y and z, its axle along x.
  const r = 1.08, n = b.fine === 2 ? 10 : b.fine ? 14 : 22;
  for (let k = 0; k < 5; k++) { const z = -0.86 + k * 0.43, h = Math.sqrt(Math.max(0.01, (r - 0.04) ** 2 - z * z)); b.beam('wood', [oak, dark, raw, dark, oak][k], [0, -h, z], [0, h, z], 0.2, 0.42); }
  if (b.fine === 2) return;
  for (const s of [-1, 1]) for (const y of [-0.5, 0.5]) b.beam('wood', raw, [s * 0.13, y, -0.82], [s * 0.13, y, 0.82], 0.07, 0.16);
  b.rod('iron', iron, Array.from({ length: n + 1 }, (_, i) => [0, Math.sin((i / n) * 6.2832) * r, Math.cos((i / n) * 6.2832) * r] as Vec3), 0.13, 1, 6);
  b.rod('wood', dark, [[-0.34, 0, 0], [0.34, 0, 0]], 0.42, 1, 9); b.rod('iron', iron, [[0.3, 0, 0], [0.42, 0, 0]], 0.2, 1, 7); b.rod('iron', iron, [[-0.42, 0, 0], [-0.3, 0, 0]], 0.2, 1, 7);
}

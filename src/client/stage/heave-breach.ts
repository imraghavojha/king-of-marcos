import type { Vec3 } from '../../shared/types.ts';
import { box, Frame, hex, layerOf, type MeshSink, polygon, tube, type Look } from '../world/buildings/mesh.ts';
import { lies, splinters } from './heave-look.ts';

// Mission 16, drawn as `dress` of its pieces: the fighting walk of boards on beams, its stair, and the heap in the gap once the gate has gone.
// The heap is not a pattern: every timber is let down on what lies there already, so nothing of it hangs in the air.

type Put = (a: Vec3, b: Vec3, l: Look) => void;
type Random = () => number;
const look = (layer: string, color: string, dirt = 0.5): Look => ({ layer: layerOf(layer), tint: hex(color), dirt, glow: 0 });
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const any = <T>(r: Random, list: readonly T[]) => list[Math.floor(r() * list.length)];

// ---- The walk. x north along the wall, z out into the field, its foot at 0. Its floor is at 2.7
const FLOOR = 2.7;
const boards = () => ['#8b6c47', '#7b5f40', '#96774f', '#6d5437', '#85694a'].map((c) => look('planks', c, 0.6));
/** The head of a nail, driven in a little deeper than the wood is high: a small dark square with a rim of rust round it. Two triangles each. */
const NAIL = look('steel', '#2c2723', 0.9), nail = (s: MeshSink, f: Frame, x: number, y: number, z: number, d = 0.011) => polygon(s, f, [[x - d, y, z - d], [x - d, y, z + d], [x + d, y, z + d], [x + d, y, z - d]], [0, 1, 0], NAIL, [[x - d, z - d], [x - d, z + d], [x + d, z + d], [x + d, z - d]]);
const beams = () => ['#6b5338', '#5d4830', '#765d40'].map((c) => look('lumber', c, 0.6));
/** Where it tears in two when the powder goes: between two posts, every board at a place of its own. Until then nobody sees a seam. */
const TEAR = 0.65, tears = (k: number) => TEAR + 0.42 * Math.sin(k * 2.7 + 0.6);
/** `south`: the long part, x -4 to the tear. The other one reaches from there to 4 and has its pivot in its own middle, NORTH_PART along the first. */
export const NORTH_PART = 2.3;
function deck(south: boolean, r: Random, s: MeshSink, f0: Frame) {
  const B = boards(), T = beams(), f = south ? f0 : new Frame(f0.point(-NORTH_PART, 0, 0), Math.atan2(f0.direction(0, 0, 1)[0], f0.direction(0, 0, 1)[2]));
  /** Ends a timber where it tears, with slivers on it. `null`: all of it belongs to the other part. */
  const cut = (x: number, X: number, y: number, z: number, wide: number, high: number, at: number): [number, number] | null => {
    if (south ? x >= at : X <= at) return null;
    if (south ? X <= at : x >= at) return [x, X];
    const yaw = Math.atan2(f.direction(south ? 1 : -1, 0, 0)[0], f.direction(south ? 1 : -1, 0, 0)[2]);
    splinters(s, new Frame(f.point(at, y, z), yaw), [0, 0, 0], wide, high, r);
    return south ? [x, at] : [at, X];
  };
  // Boards along it, butted where a joist is. No two lie at the same height, and one is newer.
  for (let k = 0; k < 8; k++) {
    const z0 = -2.29 + k * 0.262; let x = -4;
    for (let n = 0; x < 3.98; n++) {
      const X = x < -3.9 ? x + 1.3 * (1 + (k % 3)) : Math.min(4, x + 2.6 + (k % 2) * 1.3), end = 4 - X < 0.7 ? 4 : X, y = FLOOR - 0.006 * (1 + Math.sin(k * 5.3 + n * 2.9)), part = cut(x + 0.004, end - 0.004, y - 0.022, z0 + 0.125, 0.235, 0.045, tears(k));
      if (part) {
        // Both parts of one board have one colour.
        box(s, f, [part[0], y - 0.045, z0 + 0.006], [part[1], y, z0 + 0.244], B[(k * 7 + n * 3) % B.length]);
        // Two nails wherever it crosses a joist.
        for (let j = -3.9; j <= 3.91; j += 1.3) if (j > part[0] + 0.02 && j < part[1] - 0.02) for (const w of [0.06, 0.19]) nail(s, f, j + (r() - 0.5) * 0.04, y + 0.002, z0 + w + (r() - 0.5) * 0.02);
      }
      x = end;
    }
  }
  const mine = (x: number) => south === x < TEAR;
  for (let x = -3.9; x <= 3.91; x += 1.3) if (mine(x)) box(s, f, [x - 0.05, FLOOR - 0.22, -2.36 - r() * 0.12], [x + 0.05, FLOOR - 0.048, -0.16], any(r, T));
  for (const z of [-0.42, -2.12]) { const at = TEAR + (z < -1 ? 0.16 : -0.12), part = cut(-4.08, 4.08, FLOOR - 0.31, z, 0.14, 0.18, at)!; box(s, f, [part[0], FLOOR - 0.4, z - 0.07], [part[1], FLOOR - 0.22, z + 0.07], T[0]); }
  // Round posts, a wedge under each, and braces crosswise between them.
  for (const x of [-3.8, -1.25, 1.3, 3.85]) if (mine(x)) for (const z of [-0.42, -2.12]) { const d = 0.09 + r() * 0.025; tube(s, f, [x + r() * 0.05, -0.5, z + (z < -1 ? -0.05 : 0.03)], [x, FLOOR - 0.4, z], d, any(r, T), 9); }
  if (south) for (const e of [0, 1]) tube(s, f, [-3.8, e ? 2 : 0.3, -2.23 - e * 0.05], [-1.25, e ? 0.3 : 2, -2.23 - e * 0.05], 0.04, any(r, T), 6);
  // The braces of the middle one are nailed to a post on each side, and stay with one of them.
  else tube(s, f, [1.3, 2, -2.23], [-1.1, 0.35, -2.23], 0.04, any(r, T), 6);
  // A kerb so that nobody steps off it backwards, and the ropes that hold the beams.
  const kerb = cut(-3.95, 2.3, FLOOR + 0.045, -2.285, 0.09, 0.09, TEAR + 0.2)!; box(s, f, [kerb[0], FLOOR, -2.33], [kerb[1], FLOOR + 0.09, -2.24], T[1]);
  const rope = look('canvas', '#8a7a58', 0.6);
  for (const x of [-3.8, -1.25, 1.3, 3.85]) if (mine(x)) for (let k = 0; k < 3; k++) box(s, f, [x - 0.13, FLOOR - 0.36 + k * 0.045, -2.23], [x + 0.13, FLOOR - 0.33 + k * 0.045, -2.01], rope);
}
export const boardwalk = (_put: Put, r: Random, s: MeshSink, f: Frame) => deck(true, r, s, f);
export const boardwalkNorth = (_put: Put, r: Random, s: MeshSink, f: Frame) => deck(false, r, s, f);
const STEPS = 8, RISE = 0.27, TREAD = 0.42;
export function boardStair(_put: Put, r: Random, s: MeshSink, f: Frame) {
  const B = boards(), T = beams(), WORN = look('planks', '#b59a72', 0.3), run = STEPS * TREAD, drop = STEPS * RISE;
  for (let n = 0; n < STEPS; n++) {
    const top = FLOOR - RISE * (n + 1), z = -2.3 - TREAD * (n + 0.5), slip = (r() - 0.5) * 0.05;
    for (const e of [-1, 1]) box(s, f, [2.36 + slip, top - 0.05, z + e * 0.1 - 0.1], [3.94 + slip, top - r() * 0.008, z + e * 0.1 + 0.092], any(r, B));
    // Everybody steps on the front edge: there it is paler, rounded off and lower in the middle. And nobody has pulled out a nail.
    box(s, f, [2.62 + slip, top - 0.03, z - 0.216], [3.62 + slip, top - 0.006, z - 0.206], WORN); box(s, f, [2.75 + slip, top - 0.004, z - 0.206], [3.5 + slip, top + 0.001, z - 0.16], WORN);
    for (const x of [2.5, 3.8]) for (const e of [-0.1, 0.08]) nail(s, f, x + slip + (r() - 0.5) * 0.03, top + 0.002, z + e);
    // The post under every second step.
    if (n % 3 === 1) for (const x of [2.5, 3.8]) tube(s, f, [x, -0.3, z], [x, top - 0.12, z], 0.06, any(r, T), 7);
  }
  // The two beams they are nailed to, sawn along the slope.
  const pitch = Math.atan2(drop, run), long = Math.hypot(drop, run) / 2;
  for (const x of [2.5, 3.8]) box(s, new Frame(f.point(x, FLOOR - 0.29 - drop / 2, -2.3 - run / 2), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), -pitch), [-0.045, -0.13, -long - 0.1], [0.045, 0.1, long + 0.05], T[1]);
}

// ---- The heap. x out into the field, z south, its foot at 0. Its top, where they fight, is at 2, between x -1.4 and 1.4; from there it goes down in steps
const TOP = 2, WIDE = 1.4, LONG = 5.1, CELL = 0.1;
/** What the feet stand on, smoothed: the steps of the simulation without their edges. */
function envelope(x: number, z: number) {
  const out = x - WIDE, north = -LONG - z, down = (d: number) => (d <= 0 ? TOP : TOP - 0.2 - d * 0.533);
  return Math.min(down(out), down(north));
}
const wave = (x: number, z: number, k = 1) => Math.sin(x * 2.3 * k + z * 1.1) * Math.sin(z * 1.7 * k - x * 0.6 + 1.2) * 0.6 + Math.sin(x * 5.9 * k - z * 4.3) * Math.sin(z * 6.7 * k + 0.4) * 0.4;
export function breachHeap(_put: Put, r: Random, s: MeshSink, f: Frame) {
  const x0 = -2.2, x1 = 5.4, z0 = -9, z1 = 6, nx = Math.round((x1 - x0) / CELL), nz = Math.round((z1 - z0) / CELL), high = new Float32Array(nx * nz);
  const cell = (x: number, z: number) => clamp(Math.floor((x - x0) / CELL), 0, nx - 1) + nx * clamp(Math.floor((z - z0) / CELL), 0, nz - 1);
  // What fills it: earth and brick crushed to grit, thrown up under the wall. Highest in the middle, a hand's breadth under the timber. Towards the
  // yard it ends behind the logs: it ran down in front of them, and all of their lower half was one smooth brown wall.
  const fill = (x: number, z: number) => {
    const south = clamp((z - 4.7) / 0.9, 0, 1), west = clamp((-0.92 - x) / 0.3, 0, 1), base = envelope(x, z) - 0.2 + 0.09 * wave(x, z);
    return Math.max(-0.35, base * (1 - south * 0.9) - west * 2.4);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) high[i + nx * j] = fill(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL);
  const DIRT = [look('concreteBroken', '#4b3d31', 0.8), look('concreteBroken', '#5a4838', 0.8), look('concreteBroken', '#3a3028', 0.9)], step = 0.36;
  const ground = (x: number, z: number): Vec3 => [x + 0.07 * wave(z, x, 2), fill(x, z), z + 0.07 * wave(x, z, 2)];
  for (let x = -1.6; x < x1 - 0.1; x += step) for (let z = -8.8; z < 5.7; z += step) {
    const q = [ground(x, z), ground(x + step, z), ground(x + step, z + step), ground(x, z + step)];
    if (q.every((p) => p[1] <= -0.34)) continue;
    for (const t of [[0, 3, 2], [0, 2, 1]]) {
      const [a, b, c] = t.map((k) => q[k]), u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]), n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      polygon(s, f, [a, b, c], n.map((k) => (k / l) * Math.sign(n[1] || 1)) as Vec3, DIRT[Math.floor((wave(x, z, 0.7) + 1) * 1.49)], [a, b, c].map(([p, y, w]): [number, number] => (Math.abs(n[1]) > 0.55 * l ? [p * 2.3, w * 2.3] : [w * 2.3, (y + p * 0.4) * 2.3])));
    }
  }

  const HEWN = ['#7a6248', '#5f4d3a', '#8a755a', '#6d573f', '#4c3f31'].map((c) => look('lumber', c, 0.6)), SOOT = look('charred', '#3a332d', 0.5), PALE = look('lumber', '#b3976b', 0.25), PLANK = ['#8a6d49', '#79603f', '#9a7c55'].map((c) => look('planks', c, 0.55));
  const IRON = look('steel', '#4b4a48', 0.75), RUSTY = look('steel', '#5a4030', 0.85), wood = () => (r() < 0.16 ? SOOT : any(r, HEWN));
  /**
   * Lets something long down on the heap: its middle over x, z, `yaw` from north, `long` half its length, `thick` half its height. It comes to rest on the two highest
   * points under it, one on each side of its middle, or is pressed into the grit where it would stand higher than anybody could walk over.
   */
  const rest = (x: number, z: number, yaw: number, long: number, thick: number, most = 0.09): { y: number; pitch: number } | null => {
    const at = (t: number): [number, number] => [x + Math.sin(yaw) * t, z + Math.cos(yaw) * t], best = [[-long, -1], [long, -1]];
    for (let t = -long; t <= long; t += CELL * 0.7) { const [u, w] = at(t), h = high[cell(u, w)], k = t < 0 ? 0 : 1, arm = 0.4 + 0.6 * Math.abs(t) / long; if (best[k][1] < 0 || h * arm > best[k][1]) best[k] = [t, h * arm]; }
    const [a, b] = best.map(([t]) => ({ t, h: high[cell(...at(t))] })), slope = clamp((b.h - a.h) / Math.max(0.3, b.t - a.t), -1.1, 1.1);
    let y = a.h - slope * a.t + thick * Math.hypot(1, slope);
    // Nowhere higher over the steps than a hand, and no end far out over the yard, where he hangs and the lens is.
    let over = 0;
    for (let t = -long; t <= long; t += 0.2) { const [u, w] = at(t); if (u < -1.75) return null; if (u < 4.4 && w > -8.1 && w < 5.1) over = Math.max(over, y + slope * t + thick - envelope(u, w) - most); }
    if (over > thick * 2.2) return null;
    y -= over;
    for (let t = -long; t <= long; t += CELL * 0.5) for (const e of [-1, 0, 1]) { const [u, w] = at(t), i = cell(u + Math.cos(yaw) * e * thick * 0.8, w - Math.sin(yaw) * e * thick * 0.8); high[i] = Math.max(high[i], y + slope * t + thick * (e ? 0.7 : 1)); }
    return { y, pitch: -Math.atan(slope) };
  };
  /** Forward along the timber is local +z; pitch lifts the -z end. */
  const lay = (x: number, y: number, z: number, yaw: number, pitch: number) => new Frame(f.point(x, y, z), yaw, pitch);
  const stake = (at: Frame, long: number, d: number, l: Look, point = true, torn = true, fine = true) => {
    // Those in the steep face show one side and one end, between others: one length is enough for them.
    const n = fine ? 8 : d > 0.1 ? 9 : 7;
    if (!fine) tube(s, at, [0, 0, -long], [0, 0, long], d, l, n); else {
    // Two lengths that do not quite run on into each other: it grew, nobody turned it.
    const bend = (r() - 0.5) * 0.09, mid = (r() - 0.5) * long * 0.6;
    tube(s, at, [0, 0, -long], [bend, bend * 0.4, mid], d, l, n); tube(s, at, [bend, bend * 0.4, mid], [0, 0, long], d * 0.95, l, n);
    }
    if (point) { tube(s, at, [0, 0, long], [0, 0, long + d * 1.1], d * 0.72, PALE, n); tube(s, at, [0, 0, long + d * 1.1], [0, 0, long + d * 2.1], d * 0.36, PALE, 5); }
    // The other end tore.
    if (torn) for (let k = 0; k < (fine ? 4 : 3); k++) { const a = k * 1.571 + r(), u = Math.cos(a) * d * 0.55, w = Math.sin(a) * d * 0.55; tube(s, at, [u, w, -long + 0.03], [u * 1.2, w * 1.2, -long - 0.06 - r() * 0.3], 0.018 + r() * 0.02, k % 2 ? PALE : l, 3); }
  };
  const board = (at: Frame, long: number, a: number, b: number, l: Look, ends = 2) => {
    box(s, at, [-a, -b, -long], [a, b, long], l, { skip: ends > 1 ? ['z0', 'z1'] : ['z1'] });
    splinters(s, new Frame(at.point(0, 0, long), Math.atan2(at.direction(0, 0, 1)[0], at.direction(0, 0, 1)[2]), -Math.asin(clamp(at.direction(0, 0, 1)[1], -1, 1))), [0, 0, 0], 2 * a, 2 * b, r);
    if (ends > 1) splinters(s, new Frame(at.point(0, 0, -long), Math.atan2(-at.direction(0, 0, 1)[0], -at.direction(0, 0, 1)[2]), Math.asin(clamp(at.direction(0, 0, 1)[1], -1, 1))), [0, 0, 0], 2 * a, 2 * b, r);
  };
  const tries = (n: number, make: () => boolean) => { for (let k = 0, done = 0; k < n * 14 && done < n; k++) if (make()) done++; };
  // Lumps of the brick houses on both sides, at the two ends and rolled down in front. Their face is the brick of those houses, their break is not.
  const FACE = ['#d0b9a2', '#c6ae9a', '#c6ae98'].map((c) => look('brickTan', c, 0.5)), BROKE = ['#8a6a58', '#775a4a', '#9c8a78'].map((c) => look('concreteBroken', c, 0.7));
  tries(17, () => {
    const north = r() < 0.6, x = -0.9 + r() * 5.2, z = north ? -8 + r() ** 1.4 * 5 : 2.6 + r() * 2.5, k = 0.12 + r() ** 2 * 0.34, i = cell(x, z), y = high[i];
    if (y < -0.3 || y > envelope(x, z) - 0.02) return false;
    lies(s, new Frame(f.point(x, y - 0.05, z), r() * 6.28, (r() - 0.5) * 0.7), k, k * (0.55 + r() * 0.4), 0.11 + r() * 0.1, any(r, FACE), r, BROKE, 6, 1.05);
    for (let u = -k; u < k; u += CELL) for (let w = -k; w < k; w += CELL) { const c = cell(x + u, z + w); high[c] = Math.max(high[c], y + 0.09); }
    return true;
  });
  // The posts and the beam of the gate, then stakes, then boards on top of them. Mostly along the heap and across it, as they fell: from the field towards the yard.
  const down = (spread: number) => (r() < 0.62 ? Math.PI / 2 + (r() < 0.5 ? Math.PI : 0) : r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * spread;
  tries(4, () => { const x = 0.4 + r() * 2.4, z = -5.5 + r() * 9, yaw = (r() - 0.5) * 1.1, long = 1.1 + r() * 0.8, p = rest(x, z, yaw, long, 0.15); if (!p) return false; board(lay(x, p.y, z, yaw, p.pitch), long, 0.15, 0.15, wood()); return true; });
  tries(24, () => { const x = -0.6 + r() * 4.4, z = -7.4 + r() * 12, yaw = down(0.9), long = 0.6 + r() * 1.25, d = 0.1 + r() * 0.035, p = rest(x, z, yaw, long, d); if (!p) return false; stake(lay(x, p.y, z, yaw, p.pitch), long, d, wood(), r() < 0.65); return true; });
  tries(38, () => { const x = -0.8 + r() * 5, z = -7.8 + r() * 12.6, yaw = down(1.6), long = 0.35 + r() * 0.95, a = 0.07 + r() * 0.06, p = rest(x, z, yaw, long, 0.026, 0.07); if (!p) return false; board(lay(x, p.y, z, yaw, p.pitch), long, a, 0.024, r() < 0.14 ? SOOT : r() < 0.7 ? any(r, PLANK) : any(r, HEWN)); return true; });
  // Iron: the bands of the gate leaves, bent once or twice, with a piece of board still nailed to one of them.
  tries(7, () => {
    const x = -0.5 + r() * 3.8, z = -5 + r() * 9.4, yaw = r() * 6.28, p = rest(x, z, yaw, 0.5, 0.012, 0.06); if (!p) return false;
    const at = lay(x, p.y, z, yaw, p.pitch), up = 0.12 + r() * 0.3, l = r() < 0.5 ? IRON : RUSTY; box(s, at, [-0.04, -0.006, -0.5], [0.04, 0.006, 0.22], l);
    box(s, new Frame(at.point(0, 0, 0.22), yaw, p.pitch - up * 2.4), [-0.04, -0.006, 0], [0.04, 0.006, 0.45], l);
    for (const t of [-0.4, -0.15, 0.1]) box(s, at, [-0.014, 0.004, t - 0.014], [0.014, 0.018, t + 0.014], RUSTY);
    return true;
  });
  // Crumbs of the same brick, from a fist down to a thumb, thickest round the lumps and in the hollows.
  for (let k = 0; k < 170; k++) {
    const x = -1.1 + r() * 5.3, z = r() < 0.7 ? (r() < 0.6 ? -8 + r() ** 1.4 * 5.5 : 2.2 + r() * 3.2) : -4 + r() * 8, y = high[cell(x, z)], d = 0.016 + r() ** 3 * 0.075; if (y < -0.3) continue;
    box(s, new Frame(f.point(x, y + d * 0.35, z), r() * 6.28, (r() - 0.5) * 0.9), [-d, -d * 0.6, -d * 0.7], [d * (0.6 + r() * 0.5), d * 0.6, d * 0.8], r() < 0.45 ? any(r, FACE) : any(r, BROKE), { skip: ['y0'] });
  }
  // Splinters as long as a finger or an arm.
  for (let k = 0; k < 90; k++) { const x = -1.2 + r() * 5.6, z = -8 + r() * 13, y = high[cell(x, z)], long = 0.05 + r() ** 2 * 0.3; if (y < -0.3) continue; box(s, new Frame(f.point(x, y + 0.012, z), r() * 6.28, (r() - 0.5) * 0.5), [-0.012 - r() * 0.012, -0.008, -long], [0.012, 0.008, long], r() < 0.6 ? PALE : any(r, HEWN)); }

  // The side towards the yard is as steep as a wall, two metres: there he hangs. Logs lie in it one on the other, wedged with boards, and between them it is dark.
  const DARK = look('paint', '#17120e', 0.7);
  box(s, f, [-1.2, -0.6, -LONG + 0.1], [-1.05, TOP - 0.22, LONG - 0.1], DARK);
  // It slid down in several lots, so no layer runs through from end to end, and each lot leans its own way.
  const lots = [-LONG - 0.15, -4.2, -2.75, -1.75, -0.2, 0.75, 2.3, 3.2, 4.35, LONG + 0.15];
  for (let k = 0; k < lots.length - 1; k++) {
    const a = lots[k], b = lots[k + 1], lean = (k % 2 ? 1 : -1) * (0.1 + r() * 0.3), out = (r() - 0.5) * 0.22;
    for (let y = -0.1 + r() * 0.12; y < TOP - 0.2; ) {
      const d = 0.06 + r() ** 1.5 * 0.1, whole = r() < 0.75, cut = a + (b - a) * (0.3 + r() * 0.4);
      for (const [from, to] of whole ? [[a, b]] : [[a, cut - 0.04], [cut + 0.04, b]]) {
        const long = (to - from) / 2 + (r() - 0.4) * 0.36, z = (from + to) / 2 + (r() - 0.5) * 0.3, tilt = lean + (r() - 0.5) * 0.24, x = -1.24 + out * 0.5 + (r() - 0.5) * 0.16;
        // Lower where its end would come up through the edge.
        const top = Math.min(y + d, TOP - 0.24 - d - Math.abs(Math.sin(tilt)) * long);
        stake(lay(x, top, z, (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.34, tilt), long, d, wood(), r() < 0.3, r() < 0.5, false);
      }
      y += d * 1.75;
    }
  }
  // The edge he holds on to: logs right under the fingers, none of them as long as the wall was, none quite level, and torn where they end.
  const rim = [-5.05, -3.35, -2.2, -0.55, 1.15, 2.05, 3.7, 5.05];
  for (let k = 0; k < rim.length - 1; k++) { const a = rim[k], b = rim[k + 1], d = 0.075 + r() * 0.035, tilt = (r() < 0.5 ? -1 : 1) * [0.05, 0.13, 0.06, 0.07, 0.24, 0.09, 0.16][k]; stake(lay(-1.28 + (r() - 0.5) * 0.1, TOP - d - 0.01 - Math.abs(tilt) * (b - a) * 0.5 - [0, 0.1, 0, 0, 0.16, 0, 0.05][k], (a + b) / 2, (k % 2 ? Math.PI : 0) + (r() - 0.5) * 0.1, tilt), (b - a) / 2 - 0.05 + r() * 0.12, d, wood(), false, r() < 0.7, false); }
  // Boards of the leaves that came down across the edge, flat on top and broken off a hand's breadth out over the yard.
  for (const z of [-4.5, -3.6, -1.35, 0.35, 2.55, 4.2]) { const long = 0.3 + r() * 0.35; board(lay(-1.3 + long * 0.8, TOP + 0.012 + r() * 0.012, z, -Math.PI / 2 + (r() - 0.5) * 0.9, (r() - 0.5) * 0.03), long, 0.07 + r() * 0.06, 0.02, r() < 0.2 ? SOOT : any(r, PLANK)); }
  // Brick of the two houses, caught in it where the lots do not meet, half in the dark.
  for (const z of lots.slice(1, -1)) { const k = 0.1 + r() * 0.16; lies(s, new Frame(f.point(-1.27, r() * 1.35, z), r() * 6.28, (r() - 0.5) * 0.9), k, k * (0.6 + r() * 0.4), 0.1 + r() * 0.12, any(r, FACE), r, BROKE, 6, 1.05); }
  // What leans against it, beside the places where somebody hangs, foot on the ground and head on the logs. And ends that stick out, no longer than an arm.
  for (const z of [-4.75, -3.5, -2.85, -0.75, 1.3, 1.65, 3.5, 4.75]) {
    const head = 0.8 + r() * 1.05, foot = 0.3 + r() * 0.5, long = Math.hypot(head, foot) / 2 + 0.1, slant = (r() - 0.5) * 1.1, at = lay(-1.4 - foot / 2, head / 2 - 0.02, z, Math.PI / 2 + slant, -Math.atan2(head, foot));
    if (r() < 0.5) stake(at, long, 0.085 + r() * 0.03, wood(), r() < 0.5); else board(at, long, 0.1 + r() * 0.03, 0.025, any(r, PLANK));
  }
  for (const z of [-4.3, -3.1, -0.95, 0.95, 1.7, 3.7]) { const long = 0.4 + r() * 0.2, y = 0.5 + r() * 1.1; board(lay(-1.35, y, z, -Math.PI / 2 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.4), long, 0.05 + r() * 0.05, 0.03 + r() * 0.03, wood(), 1); }
  // Six that did not lie down: posts and stakes of the wall, rammed into it and standing out over the edge, each its own way, so that against the fire its top is no line.
  // No higher than his hips: in the hold the lens looks over them. Only drawn, and between the four places where somebody is pulled up (z -3.7, -1.9, 0.3 and 2.5): nobody climbs or stands in them.
  for (const [z, slant, rise, long, kind] of [[-4.85, -0.3, 0.75, 0.85, 0], [-2.8, 0.08, 1.05, 0.6, 1], [-0.8, 0.05, 0.5, 0.8, 2], [1.4, 0.1, 1.15, 0.6, 0], [3.7, 0.5, 0.62, 0.9, 1], [4.85, 0.1, 0.95, 0.7, 0]] as const) {
    const yaw = -Math.PI / 2 + slant, flat = Math.cos(rise) * long, at = lay(-0.95 + Math.sin(yaw) * flat, TOP - 0.45 + Math.sin(rise) * long, z + Math.cos(yaw) * flat, yaw, -rise);
    if (kind === 1) board(at, long, 0.13, 0.13, z < 0 ? SOOT : HEWN[1]); else stake(at, long, kind ? 0.09 : 0.115, kind ? SOOT : HEWN[z > 4 ? 0 : 3], kind === 0);
  }
  // Rubble between the timber and over the grit: what was a wall is not swept. No higher than an ankle.
  for (let k = 0; k < 330; k++) {
    const x = -1.05 + r() ** 1.2 * 4.6, z = -5.6 + r() * 10.7, y = fill(x, z), d = 0.035 + r() ** 2 * 0.085; if (y < -0.2) continue;
    box(s, new Frame(f.point(x, y + d * 0.35, z), r() * 6.28, (r() - 0.5) * 1.1), [-d, -d * 0.7, -d * 0.8], [d * (0.6 + r() * 0.7), d * 0.6, d * 0.8], r() < 0.3 ? any(r, FACE) : r() < 0.75 ? any(r, BROKE) : any(r, HEWN), { skip: ['y0'] });
  }
}

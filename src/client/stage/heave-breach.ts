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
const beams = () => ['#6b5338', '#5d4830', '#765d40'].map((c) => look('lumber', c, 0.6));
export function boardwalk(_put: Put, r: Random, s: MeshSink, f: Frame) {
  const B = boards(), T = beams();
  // Boards along it, butted where a joist is. No two lie at the same height, and one is newer.
  for (let k = 0; k < 8; k++) {
    const z0 = -2.29 + k * 0.262; let x = -4;
    while (x < 3.98) {
      const X = x < -3.9 ? x + 1.3 * (1 + (k % 3)) : Math.min(4, x + 2.6 + (k % 2) * 1.3), end = 4 - X < 0.7 ? 4 : X, y = FLOOR - r() * 0.012;
      box(s, f, [x + 0.004, y - 0.045, z0 + 0.006], [end - 0.004, y, z0 + 0.25 - r() * 0.012], any(r, B));
      x = end;
    }
  }
  for (let x = -3.9; x <= 3.91; x += 1.3) box(s, f, [x - 0.05, FLOOR - 0.22, -2.36 - r() * 0.12], [x + 0.05, FLOOR - 0.048, -0.16], any(r, T));
  for (const z of [-0.42, -2.12]) box(s, f, [-4.08, FLOOR - 0.4, z - 0.07], [4.08, FLOOR - 0.22, z + 0.07], T[0]);
  // Round posts, a wedge under each, and braces crosswise between them.
  for (const x of [-3.8, -1.25, 1.3, 3.85]) for (const z of [-0.42, -2.12]) { const d = 0.09 + r() * 0.025; tube(s, f, [x + r() * 0.05, -0.5, z + (z < -1 ? -0.05 : 0.03)], [x, FLOOR - 0.4, z], d, any(r, T), 9); }
  for (const [a, b] of [[-3.8, -1.25], [-1.25, 1.3]]) for (const e of [0, 1]) tube(s, f, [a, e ? 2 : 0.3, -2.23 - e * 0.05], [b, e ? 0.3 : 2, -2.23 - e * 0.05], 0.04, any(r, T), 6);
  // A kerb so that nobody steps off it backwards, and the ropes that hold the beams.
  box(s, f, [-3.95, FLOOR, -2.33], [2.3, FLOOR + 0.09, -2.24], T[1]);
  const rope = look('canvas', '#8a7a58', 0.6);
  for (const x of [-3.8, -1.25, 1.3, 3.85]) for (let k = 0; k < 3; k++) box(s, f, [x - 0.13, FLOOR - 0.36 + k * 0.045, -2.23], [x + 0.13, FLOOR - 0.33 + k * 0.045, -2.01], rope);
}
const STEPS = 8, RISE = 0.27, TREAD = 0.42;
export function boardStair(_put: Put, r: Random, s: MeshSink, f: Frame) {
  const B = boards(), T = beams(), run = STEPS * TREAD, drop = STEPS * RISE;
  for (let n = 0; n < STEPS; n++) {
    const top = FLOOR - RISE * (n + 1), z = -2.3 - TREAD * (n + 0.5), slip = (r() - 0.5) * 0.05;
    for (const e of [-1, 1]) box(s, f, [2.36 + slip, top - 0.05, z + e * 0.1 - 0.1], [3.94 + slip, top - r() * 0.008, z + e * 0.1 + 0.092], any(r, B));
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
  // What fills it: earth and brick crushed to grit, thrown up under the wall. Highest in the middle, a hand's breadth under the timber.
  const fill = (x: number, z: number) => {
    const south = clamp((z - 4.7) / 0.9, 0, 1), west = clamp((-1.12 - x) / 0.35, 0, 1), base = envelope(x, z) - 0.2 + 0.09 * wave(x, z);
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
      polygon(s, f, [a, b, c], n.map((k) => (k / l) * Math.sign(n[1] || 1)) as Vec3, DIRT[Math.floor((wave(x, z, 0.7) + 1) * 1.49)], [a, b, c].map(([p, , w]): [number, number] => [p, w]));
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
    // Nowhere higher over the steps than a hand.
    let over = 0;
    for (let t = -long; t <= long; t += 0.2) { const [u, w] = at(t); if (u > -1.35 && u < 4.4 && w > -8.1 && w < 5.1) over = Math.max(over, y + slope * t + thick - envelope(u, w) - most); }
    if (over > thick * 2.2) return null;
    y -= over;
    for (let t = -long; t <= long; t += CELL * 0.5) for (const e of [-1, 0, 1]) { const [u, w] = at(t), i = cell(u + Math.cos(yaw) * e * thick * 0.8, w - Math.sin(yaw) * e * thick * 0.8); high[i] = Math.max(high[i], y + slope * t + thick * (e ? 0.7 : 1)); }
    return { y, pitch: -Math.atan(slope) };
  };
  /** Forward along the timber is local +z; pitch lifts the -z end. */
  const lay = (x: number, y: number, z: number, yaw: number, pitch: number) => new Frame(f.point(x, y, z), yaw, pitch);
  const stake = (at: Frame, long: number, d: number, l: Look, point = true) => {
    // Two lengths that do not quite run on into each other: it grew, nobody turned it.
    const bend = (r() - 0.5) * 0.09, mid = (r() - 0.5) * long * 0.6;
    tube(s, at, [0, 0, -long], [bend, bend * 0.4, mid], d, l, 9); tube(s, at, [bend, bend * 0.4, mid], [0, 0, long], d * 0.95, l, 9);
    if (point) { tube(s, at, [0, 0, long], [0, 0, long + d * 1.1], d * 0.72, PALE, 9); tube(s, at, [0, 0, long + d * 1.1], [0, 0, long + d * 2.1], d * 0.36, PALE, 7); }
    // The other end tore.
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + r(), u = Math.cos(a) * d * 0.55, w = Math.sin(a) * d * 0.55; tube(s, at, [u, w, -long + 0.03], [u * 1.2, w * 1.2, -long - 0.06 - r() * 0.3], 0.018 + r() * 0.02, k % 2 ? PALE : l, 4); }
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
  // Splinters as long as a finger or an arm.
  for (let k = 0; k < 90; k++) { const x = -1.2 + r() * 5.6, z = -8 + r() * 13, y = high[cell(x, z)], long = 0.05 + r() ** 2 * 0.3; if (y < -0.3) continue; box(s, new Frame(f.point(x, y + 0.012, z), r() * 6.28, (r() - 0.5) * 0.5), [-0.012 - r() * 0.012, -0.008, -long], [0.012, 0.008, long], r() < 0.6 ? PALE : any(r, HEWN)); }

  // The side towards the yard is as steep as a wall, two metres: there he hangs. Logs lie in it one on the other, wedged with boards, and between them it is dark.
  const DARK = look('paint', '#17120e', 0.7);
  box(s, f, [-1.2, -0.6, -LONG + 0.1], [-1.05, TOP - 0.22, LONG - 0.1], DARK);
  for (let y = -0.02; y < TOP - 0.12; ) {
    const d = 0.095 + r() * 0.04; let z = -LONG - 0.15 + r() * 0.5;
    while (z < LONG - 0.2) {
      const long = Math.min(0.7 + r() * 1.15, (LONG + 0.15 - z) / 2), tilt = (r() - 0.5) * 0.07, x = -1.26 + (r() - 0.5) * 0.1;
      if (long > 0.25) stake(lay(x, y + d, z + long, r() < 0.5 ? 0.02 : Math.PI - 0.02, tilt), long, d, wood(), r() < 0.35);
      z += long * 2 + 0.03 + r() * 0.12;
    }
    y += d * 1.8;
  }
  // The edge he holds on to: one good log, right under the fingers, broken in two places.
  for (const [a, b] of [[-5.05, -2.75], [-2.7, 1.45], [1.5, 5.05]]) stake(lay(-1.29, TOP - 0.105, (a + b) / 2, 0, 0), (b - a) / 2, 0.105, any(r, HEWN), false);
  // What leans against it, beside the places where somebody hangs, foot on the ground and head on the logs. And ends that stick out, no longer than an arm.
  for (const z of [-4.75, -2.85, -0.75, 1.3, 3.5, 4.75]) {
    const head = 1.1 + r() * 0.75, foot = 0.35 + r() * 0.4, long = Math.hypot(head, foot) / 2 + 0.1, slant = (r() - 0.5) * 0.5, at = lay(-1.4 - foot / 2, head / 2 - 0.02, z, Math.PI / 2 + slant, -Math.atan2(head, foot));
    if (r() < 0.5) stake(at, long, 0.085 + r() * 0.03, wood(), r() < 0.5); else board(at, long, 0.1 + r() * 0.03, 0.025, any(r, PLANK));
  }
  for (const z of [-4.3, -3.1, -0.95, 0.95, 1.7, 3.7]) { const long = 0.4 + r() * 0.2, y = 0.5 + r() * 1.1; board(lay(-1.35, y, z, -Math.PI / 2 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.4), long, 0.05 + r() * 0.05, 0.03 + r() * 0.03, wood(), 1); }
}

import type { Vec3 } from '../../../shared/types.ts';
import type { Build } from '../siege/build.ts';

// Rope for whoever stands beside it: three strands laid round each other, 2 to 3 cm in all, every end tucked in. Further off one round
// line will do, and in the haze none.
const TONES = [0x78684a, 0x6b593d, 0x5e4e36], WHOLE = 0x6a5a3f;
/** A post that something is tied to: from, to and thickness, as `log` takes them. */
export type Post = readonly [Vec3, Vec3, number];

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };

/** Rope `d` thick along `path`, a point for every quarter turn of its strands. */
function laid(b: Build, path: Vec3[], d: number, sides = 4) {
  let side: Vec3 = [0, 0, 0];
  const strands: Vec3[][] = [[], [], []];
  path.forEach((p, i) => {
    const axis = unit(minus(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    // Carried along from point to point, so that the strands never jump.
    if (!i) side = cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const k = side[0] * axis[0] + side[1] * axis[1] + side[2] * axis[2]; side = unit([side[0] - axis[0] * k, side[1] - axis[1] * k, side[2] - axis[2] * k]);
    const top = cross(axis, side);
    strands.forEach((s, n) => { const a = (i * Math.PI) / 2 + n * 2.0944, x = Math.cos(a) * d * 0.25, y = Math.sin(a) * d * 0.25; s.push([p[0] + side[0] * x + top[0] * y, p[1] + side[1] * x + top[1] * y, p[2] + side[2] * x + top[2] * y]); });
  });
  strands.forEach((s, n) => b.rod('cloth', TONES[n], s, d * 0.53, 1, sides));
}

/** Middle and radius of an upright post at height `y`, the way `log` bends and thins it. */
function girth([p, q, d]: Post, y: number) {
  const t = Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1]))), bend = 1 - Math.abs(2 * t - 1);
  return { x: p[0] + (q[0] - p[0]) * t + d * 0.16 * bend, z: p[2] + (q[2] - p[2]) * t - d * 0.12 * bend, r: (d / 2) * (1 - 0.14 * t) };
}
/**
 * Turns of rope round one or more upright posts, close beside each other and close to the wood, the lowest at `y`. It begins under its
 * own turns and goes back under them. `near` is for lashings that somebody's eye can come up to.
 */
export function lashing(b: Build, posts: Post[], y: number, { d = 0.028, turns = 5, near = true } = {}) {
  if (b.fine) return;
  const at = posts.filter(([p, q]) => y >= Math.min(p[1], q[1]) - 0.05 && y <= Math.max(p[1], q[1]) + 0.05).map((p) => girth(p, y));
  if (!at.length) return;
  const x = at.reduce((s, g) => s + g.x, 0) / at.length, z = at.reduce((s, g) => s + g.z, 0) / at.length, r = Math.max(...at.map((g) => Math.hypot(g.x - x, g.z - z) + g.r)) + d * 0.42;
  const pitch = d * 1.04, step = near ? Math.min(d * 1.35, r * 0.31) : 0.09, n = Math.ceil((turns * 2 * Math.PI * r) / step), start = x * 3 + z * 5 + y, tuck = 0.24;
  const path = Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const turn = (i / n) * turns, end = Math.max(0, 1 - Math.min(turn, turns - turn) / tuck), under = end * end * (3 - 2 * end), a = start + turn * 2 * Math.PI, R = r - d * 0.4 * under;
    // The last hand's breadth slips in below the turn beside it, and the cut lies inside that one.
    return [x + Math.cos(a) * R, y + (turn + (turn < turns / 2 ? 1 : -1) * under) * pitch, z + Math.sin(a) * R];
  });
  if (near) laid(b, path, d, r > 0.1 ? 4 : 5); else b.rod('cloth', WHOLE, path, d, 1, 7);
}

/** Rope from `a` to `c` that hangs through by `sag`, and stands off along z by `out`. Both ends belong inside wood, or in a `knot`. */
export function line(b: Build, a: Vec3, c: Vec3, d = 0.026, sag = 0.1, out = 0) {
  const n = b.fine ? [0, 4, 1][b.fine] : Math.max(8, Math.ceil(Math.hypot(...minus(c, a)) / (d * 1.8)));
  const path = Array.from({ length: n + 1 }, (_, i): Vec3 => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (c[2] - a[2]) * t + 4 * out * t * (1 - t)]; });
  if (b.fine) b.rod('cloth', WHOLE, path, d, 1, 4); else laid(b, path, d);
}
/** What a rope that ends in the air ends in. */
export function knot(b: Build, [x, y, z]: Vec3, d = 0.026) {
  if (b.fine) return;
  for (const [r, h] of [[1.05, 0.5], [1.05, -0.5]] as const) laid(b, Array.from({ length: 13 }, (_, i): Vec3 => { const a = (i / 12) * 2 * Math.PI * 1.15; return [x + Math.cos(a) * d * r * 0.75, y + d * (h + 0.3 * Math.sin(a)), z + Math.sin(a) * d * r * 0.75]; }), d * 0.95);
  b.rod('cloth', TONES[2], [[x, y - d * 1.2, z], [x, y - d * 0.6, z], [x, y + d * 0.6, z], [x, y + d * 1.2, z]], Math.max(0.051, d * 1.5), 0.8, 8);
}

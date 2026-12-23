import type { Vec3 } from '../../../shared/types.ts';
import { clamp, qblend, qmul, qturn, smooth, type Flat } from '../../characters/players/maths.ts';

/** A value at a moment, in seconds from the start of the scene. */
export type Key<T> = readonly [at: number, value: T];

/** Which two keys surround a moment, and how far between them it is. */
function between<T>(keys: readonly Key<T>[], t: number): [i: number, u: number] {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  if (keys.length < 2) return [0, 0];
  return [i, clamp((t - keys[i][0]) / Math.max(keys[i + 1][0] - keys[i][0], 1e-4))];
}

export function number(keys: readonly Key<number>[], t: number): number {
  const [i, u] = between(keys, t);
  return keys.length < 2 ? keys[0][1] : keys[i][1] + (keys[i + 1][1] - keys[i][1]) * smooth(0, 1, u);
}

/** Through the points without stopping at each. Two equal keys in a row are a hold. */
export function point(keys: readonly Key<Vec3>[], t: number): Vec3 {
  if (keys.length < 2) return [...keys[0][1]];
  const [i, u] = between(keys, t), a = keys[i], b = keys[i + 1], span = b[0] - a[0];
  const slope = (n: number, axis: number) => {
    const before = keys[n - 1], after = keys[n + 1];
    if (!before || !after) return 0;
    const p = (keys[n][1][axis] - before[1][axis]) / (keys[n][0] - before[0]), q = (after[1][axis] - keys[n][1][axis]) / (after[0] - keys[n][0]);
    // Turning points and holds have no speed, so nothing overshoots.
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  };
  const u2 = u * u, u3 = u2 * u;
  return [0, 1, 2].map((k) => (2 * u3 - 3 * u2 + 1) * a[1][k] + (u3 - 2 * u2 + u) * span * slope(i, k) + (3 * u2 - 2 * u3) * b[1][k] + (u3 - u2) * span * slope(i + 1, k)) as Vec3;
}

/** Facing one way with another way up. */
export type Facing = readonly [forward: Vec3, up: Vec3];
const FORWARD = [0, 0, -1], UP = [0, 1, 0];
const from = new Float32Array(4), to = new Float32Array(4);
export function facing(out: Flat, keys: readonly Key<Facing>[], t: number, forward: ArrayLike<number> = FORWARD, up: ArrayLike<number> = UP) {
  const [i, u] = between(keys, t), a = keys[i][1], b = (keys[i + 1] ?? keys[i])[1];
  qturn(from, 0, forward, up, ...a[0], ...a[1]);
  qturn(to, 0, forward, up, ...b[0], ...b[1]);
  qblend(out, 0, from, 0, to, 0, smooth(0, 1, u));
}

/** Slow wandering between -1 and 1 that never repeats visibly. */
export const drift = (t: number, seed: number) =>
  (Math.sin(t * 0.83 + seed * 7.1) + Math.sin(t * 1.47 + seed * 3.3) * 0.7 + Math.sin(t * 2.61 + seed * 5.7) * 0.4) / 2.1;

export { qmul };

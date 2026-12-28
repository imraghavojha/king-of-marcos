import type { Leaf } from '../../core/leaves.ts';
import { WHEELS } from './recipe.ts';

/** The four wheels of a standing tower as upright boards for the lens, see core/leaves.ts. `e`: where it stands, a column-major matrix. Across a wheel one sees past its rim: the board is as wide as the wheel is at hip height. */
export function rims(e: ArrayLike<number>): Leaf[] {
  return WHEELS.map(({ at: [x, y, z], r }) => { const half = r * 0.9, from = z - half, put = (i: number) => e[i] * x + e[4 + i] * (y - r) + e[8 + i] * from + e[12 + i], l = Math.hypot(e[8], e[10]) || 1; return { x: put(0), y: put(1), z: put(2), ux: e[8] / l, uz: e[10] / l, w: 2 * half, h: 2 * r }; });
}

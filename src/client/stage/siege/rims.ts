import type { Leaf } from '../../core/leaves.ts';
import { WHEELS } from './recipe.ts';

/** The four wheels of a standing tower as upright boards for the lens, see core/leaves.ts. `e`: where it stands, a column-major matrix. Across a wheel one sees past its rim: the board is as wide as the wheel is at hip height. */
export function rims(e: ArrayLike<number>): Leaf[] {
  return WHEELS.map(({ at: [x, y, z], r }) => { const half = r * 0.9, from = z - half, put = (i: number) => e[i] * x + e[4 + i] * (y - r) + e[8 + i] * from + e[12 + i], l = Math.hypot(e[8], e[10]) || 1; return { x: put(0), y: put(1), z: put(2), ux: e[8] / l, uz: e[10] / l, w: 2 * half, h: 2 * r }; });
}

/** What else of it hides him near the ground and has no body, [x, y, z] of one lower end, the way along (x or z), length and height in its own measures: the apron of split logs before it, which leans out by 0.9 m and is three upright steps here, and the boards of its flanks, which stand out over the wheels (`front`, `sideL` and `sideR` in recipe.ts). */
export const PLANKS: readonly (readonly [x: number, y: number, z: number, along: 'x' | 'z', w: number, h: number])[] = [
  [-2.6, 0.2, -3.95, 'x', 5.2, 0.75], [-2.6, 0.95, -3.65, 'x', 5.2, 0.85], [-2.55, 1.8, -3.3, 'x', 5.1, 1],
  ...([-1, 1].flatMap((x) => [[x * 2.85, 1.25, -2.5, 'z', 5, 1.4], [x * 2.68, 2.65, -2.5, 'z', 5, 1.4]] as const)),
];
/** Those boards for a tower that stands at `e`. Only for one that stands upright. */
export function planks(e: ArrayLike<number>): Leaf[] {
  return PLANKS.map(([x, y, z, along, w, h]) => { const put = (i: number) => e[i] * x + e[4 + i] * y + e[8 + i] * z + e[12 + i], a = along === 'x' ? 0 : 8, l = Math.hypot(e[a], e[a + 2]) || 1; return { x: put(0), y: put(1), z: put(2), ux: e[a] / l, uz: e[a + 2] / l, w, h }; });
}

import { leansAt, slender, trunkRows, type Trunks as Rows } from '../../../shared/trunks.ts';
import type { Variant } from './data.ts';
export { breakEnergy } from '../../../shared/trunks.ts';
/** What the picture asks about trunks. What is solid, and which stem breaks, is decided in src/shared/trunks.ts and src/sim/trees.ts. */
export interface Trunks extends Rows { cells: Map<number, number[]> }
/** As slender() wants it, by the numbers of place.py. */
export const toughOf = (name: string) => (name === 'sabal' ? 0.7 : name === 'liveoak' ? 1.35 : 1);
/** How much of its width the bark of this tree keeps, 1 for most: a low tree has no trunk like a grown one. See materials.ts. */
export const slim = (v: Pick<Variant, 'tree' | 'name' | 'height' | 'trunk'>, wide: number, tall: number) => (v.tree && wide > 0 ? Math.min(1, slender(v.height * tall, toughOf(v.name)) / (v.trunk * wide)) : 1);
/** Radius of its trunk as it is drawn, metres. */
export const girthOf = (v: Variant, wide: number, tall: number) => v.trunk * Math.min(wide * slim(v, wide, tall), Math.sqrt(wide * tall));
const CELL = 16, UPRIGHT = [0, 0] as const;
const key = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 16384 + Math.floor(z / CELL) + 4096;

export function readTrunks(buffer: ArrayBuffer): Trunks {
  const { count, data, lean } = trunkRows(buffer), cells = new Map<number, number[]>();
  for (let i = 0; i < count; i++) { const k = key(data[i * 6], data[i * 6 + 2]); const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
  return { count, data, lean, cells };
}

/** Calls back with every trunk whose centre is within `radius` of the point, plus the trunk's own radius. `y`: at this height of the world, where one that stands at a slant is not over its place. */
export function nearTrunks(t: Trunks, x: number, z: number, radius: number, visit: (index: number, distance: number) => void, y?: number): void {
  const r = Math.ceil((radius + 3) / CELL);
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    for (const k of t.cells.get(key(x + i * CELL, z + j * CELL)) ?? []) {
      const [a, b] = y === undefined ? UPRIGHT : leansAt(t, k, y), d = Math.hypot(t.data[k * 6] + a - x, t.data[k * 6 + 2] + b - z); if (d < radius + t.data[k * 6 + 3]) visit(k, d);
    }
  }
}

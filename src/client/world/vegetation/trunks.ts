import { slender, trunkRows, type Trunks as Rows } from '../../../shared/trunks.ts';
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
const CELL = 16;
const key = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 16384 + Math.floor(z / CELL) + 4096;

export function readTrunks(buffer: ArrayBuffer): Trunks {
  const { count, data } = trunkRows(buffer), cells = new Map<number, number[]>();
  for (let i = 0; i < count; i++) { const k = key(data[i * 6], data[i * 6 + 2]); const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
  return { count, data, cells };
}

/** Calls back with every trunk whose centre is within `radius` of the point, plus the trunk's own radius. */
export function nearTrunks(t: Trunks, x: number, z: number, radius: number, visit: (index: number, distance: number) => void): void {
  const r = Math.ceil((radius + 1.5) / CELL);
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    for (const k of t.cells.get(key(x + i * CELL, z + j * CELL)) ?? []) {
      const d = Math.hypot(t.data[k * 6] - x, t.data[k * 6 + 2] - z); if (d < radius + t.data[k * 6 + 3]) visit(k, d);
    }
  }
}

/** First trunk hit by a ray, or null. */
export function rayTrunks(t: Trunks, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): { index: number; distance: number } | null {
  const flat = Math.hypot(dx, dz); if (flat < 1e-4) return null; let hit = -1, near = max;
  const seen = new Set<number>();
  for (let s = 0; s <= max * flat + CELL; s += CELL * 0.5) {
    const px = ox + (dx / flat) * s, pz = oz + (dz / flat) * s;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(px + i * CELL, pz + j * CELL); if (seen.has(k)) continue; seen.add(k);
      for (const q of t.cells.get(k) ?? []) {
        const cx = t.data[q * 6] - ox, cz = t.data[q * 6 + 2] - oz, r = t.data[q * 6 + 3], along = (cx * dx + cz * dz) / flat, off = Math.abs(cx * dz - cz * dx) / flat;
        if (along < 0 || off > r) continue; const d = (along - Math.sqrt(r * r - off * off)) / flat, y = oy + dy * d - t.data[q * 6 + 1];
        if (d >= 0 && d < near && y > -0.3 && y < t.data[q * 6 + 4] * 0.6) { near = d; hit = q; }
      } }
    if (hit >= 0 && near * flat < s - CELL) break;
  }
  return hit < 0 ? null : { index: hit, distance: near };
}

import { clearSteps } from './alkek.ts';

/** Trunk collision. Plain data and maths with no three.js or DOM, so the simulation can use it as it is. */
export interface Trunks {
  count: number;
  /** Per trunk: x, ground y, z, radius, height, strength (1 is a typical hardwood). */
  data: Float32Array;
  cells: Map<number, number[]>;
}
const CELL = 16;
const key = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 16384 + Math.floor(z / CELL) + 4096;

export function readTrunks(buffer: ArrayBuffer): Trunks {
  const [magic, count, stride] = new Uint32Array(buffer, 0, 4);
  if (magic !== 0x54474556 || stride !== 6) throw new Error('Not a trunk file');
  const data = new Float32Array(buffer, 16, count * stride), cells = new Map<number, number[]>();
  clearSteps(data, 6);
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

/** Energy in joules that snaps a trunk. Grows with the cube of its width, as bending strength does. */
export const breakEnergy = (radius: number, strength: number) => 4.2e7 * strength * radius ** 3;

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

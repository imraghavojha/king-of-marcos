import { materials, type HeightField } from '../../../shared/height.ts';

const spokes = Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)]);

/** Reserve headroom under junipers over a paved walk. The renderer uses the
 * reciprocal height in the spare fourth component of the plant scale.
 * The root and the top stay put. No instance or collision data is changed. */
export function walkCrowns(rows: Float32Array, trees: number, variants: readonly { name: string; boundHeight: number; boundRadius: number }[], ground?: Pick<HeightField, 'materialAt'>) {
  const lift = new Float32Array(trees);
  if (!ground) return lift;
  const paved = (x: number, z: number) => {
    const m = materials[ground.materialAt(x, z)];
    return m === 'concrete' || m === 'brick' || m === 'limestone' || m === 'tile';
  };
  for (let i = 0; i < trees; i++) {
    const o = i * 8, v = variants[rows[o + 7]];
    if (v.name !== 'juniper') continue;
    const height = v.boundHeight * rows[o + 5], radius = v.boundRadius * rows[o + 4];
    // Leave saplings and suppressed plants alone.
    if (height < 4 || radius <= 0) continue;
    const x = rows[o], z = rows[o + 2];
    if (paved(x, z) || spokes.some(([dx, dz]) => paved(x + dx * radius * 0.45, z + dz * radius * 0.45) || paved(x + dx * radius * 0.85, z + dz * radius * 0.85))) lift[i] = 1 / height;
  }
  return lift;
}

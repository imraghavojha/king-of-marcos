// Where a plant has its leaves, as far up as a lens gets: square metres of leaf in a cubic metre, by the way from the trunk and the height. In the middle of them one sees nothing else.
import type { Variant } from './data.ts';

/** Metres of one cell, how many of them upwards, and from how much leaf on a lens there sees nothing but that. A plant lower than LOW reaches no lens. */
const CELL = 0.5, UP = 14, DENSE = 0.8;
export const LOW = 1.4;
export class Leafage {
  private readonly rings: number[] = []; private readonly dense: Float32Array[] = [];
  constructor(variants: readonly Variant[], at: ArrayLike<number>, index: ArrayLike<number>) {
    for (const v of variants) {
      const rings = Math.ceil(v.boundRadius / CELL) + 1, area = new Float32Array(rings * UP); this.rings.push(rings); this.dense.push(area); if (v.boundHeight < LOW || !v.lods[0]) continue; const [from, count] = v.lods[0].leaf;
      for (let i = from; i < from + count; i += 3) {
        const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3, x = (at[a] + at[b] + at[c]) / 3, y = (at[a + 1] + at[b + 1] + at[c + 1]) / 3, z = (at[a + 2] + at[b + 2] + at[c + 2]) / 3, h = Math.floor(y / CELL), r = Math.floor(Math.hypot(x, z) / CELL); if (h < 0 || h >= UP || r >= rings) continue;
        const ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2], vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2]; area[h * rings + r] += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      }
      for (let h = 0; h < UP; h++) for (let r = 0; r < rings; r++) area[h * rings + r] /= Math.PI * (2 * r + 1) * CELL ** 3;
    }
  }
  /** Is a place so far from the trunk and so high in the leaves (2), right beside them (1), or neither (0)? In the plant's own measure, before it is made larger or smaller. */
  at(variant: number, away: number, high: number): 0 | 1 | 2 {
    const rings = this.rings[variant], area = this.dense[variant], r = Math.floor(away / CELL), h = Math.floor(high / CELL); if (r > rings || h < -1 || h > UP) return 0;
    let beside = false; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const R = r + i, H = h + k; if (R < 0 || R >= rings || H < 0 || H >= UP || area[H * rings + R] < DENSE) continue; if (!i && !k) return 2; beside = true; } return beside ? 1 : 0;
  }
}

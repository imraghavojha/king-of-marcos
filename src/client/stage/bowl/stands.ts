// The stands of the stadium as they are drawn, for the lens. The simulation knows them as a bare slope: no parapet, no benches, no walls beside the four ways in,
// so a lens that asks only the simulation looks at the back of a bench. Sizes from tools/city/heroes/stadium/{model,kit,finish}.mjs, metres of the model.
import { local } from '../../../../content/missions/04-new-year/places.ts';

/** First row, how long each block of rows is, and how many there are; a way in goes through after block 1 and block 5, the others have stairs between them. */
const FRONT = 40, MIDDLE = 26.5, PITCH = 13, BLOCKS = 7, DEEP = 27.2, FLOOR = 0.18, ROW = 0.38 / 0.8;
/** Underside and top over the turf of what is drawn at a place, null on the field, on the stairs and in the ways in. Under the rows one can walk. */
export function rows(x: number, z: number): readonly [number, number] | null {
  const out = Math.abs(x) - FRONT; if (out < -0.27 || out > DEEP) return null;
  const along = (z - MIDDLE) * -Math.sign(x), block = Math.round(along / PITCH) + 3; if (block < 0 || block >= BLOCKS) return null;
  // The walls of a way in, 1.55 m to both sides of its middle, 18 m long.
  for (const j of [1, 5]) { const off = Math.abs(along - (j - 3) * PITCH - PITCH / 2); if (off < 1.7) return off > 1.4 && out > -0.1 && out < 18 ? [-1, 4.2] : null; }
  if (Math.abs(along - (block - 3) * PITCH) > (PITCH - (block === 1 || block === 5 ? 4 : 2.5)) / 2) return null;
  // The parapet is a board square to the slope, so it leans over the field, and a rail stands behind it, a little higher.
  return out < 0.12 ? [-1, FLOOR + (out < -0.05 ? 1.08 : 1.15)] : [FLOOR + ROW * out - 0.4, FLOOR + ROW * out + 0.38 + 0.32];
}
/** The same in the world, for core/surface.ts. */
export function stands(X: number, Z: number): readonly [number, number] | null { const [x, y, z] = local([X, 0, Z]), at = rows(x, z); return at && [at[0] - y, at[1] - y]; }

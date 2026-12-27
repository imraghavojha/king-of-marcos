import type { HeightField } from '../../../src/shared/height.ts';
import type { Flood } from '../../../src/shared/height.ts';

/**
 * The park as a lake. Everything the army put into its river goes down it in one piece and stops at the next bridge, two bends
 * further on, where nobody sees it, and behind that the water stands: over both lawns, the tables and the road, up to the
 * steps of the river centre.
 *
 * The ground knows water only where the river is. This gives the meadows beside it the same water, at the same height. As long
 * as the river stands where it always does that is under the grass and changes nothing. Host and screen both do it, once.
 */
type P = readonly [x: number, z: number];
/** The river as it always stands, and as it stands behind the jam. */
export const RIVER = -42.36, LAKE = -39.6, RISE = LAKE - RIVER;
/** North of the road and south of the bend. Both ends are behind something, or in the rain. */
export const NORTH = -60, SOUTH = 306;
const BOX = [330, NORTH + 2, 566, SOUTH - 2] as const, HIGHEST = LAKE + 0.5, DRY = -32768;
export const lake = (up: number): Flood => ({ startZ: NORTH, endZ: SOUTH, frontZ: NORTH + 1, crest: 0, drawdown: -up });

/** What a ground was given. Whoever comes to the picture later than the host still has to draw it: a boat floated above dry lawns for everybody who came in after the water. */
const given = new WeakMap<HeightField, Map<number, number>>();
/** Which squares of the ground are lake, and what they stand at while it is none. */
export function squares(h: HeightField): Map<number, number> {
  const had = given.get(h);
  if (had) return had;
  const { fine: g, water } = h, i0 = Math.ceil((BOX[0] - g.x) / g.step), i1 = Math.floor((BOX[2] - g.x) / g.step), j0 = Math.ceil((BOX[1] - g.z) / g.step), j1 = Math.floor((BOX[3] - g.z) / g.step);
  const level = new Int16Array(j1 - j0 + 1).fill(DRY), found = new Map<number, number>(), open: number[] = [];
  // Each row has its own height of water. The river falls a little on its way.
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = i + j * g.width; if (water[k] !== DRY) { level[j - j0] = Math.max(level[j - j0], water[k]); open.push(k); } }
  for (let j = 1; j < level.length; j++) if (level[j] === DRY) level[j] = level[j - 1];
  for (let j = level.length - 2; j >= 0; j--) if (level[j] === DRY) level[j] = level[j + 1];
  // From the river outwards, as water goes. A cellar that is only as low is not part of it.
  const seen = new Set(open);
  while (open.length) {
    const k = open.pop()!, i = k % g.width, j = (k - i) / g.width;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + a, y = j + b, n = x + y * g.width;
      if (x < i0 || x > i1 || y < j0 || y > j1 || seen.has(n) || g.values[n] * 0.01 > HIGHEST) continue;
      seen.add(n);
      open.push(n);
      if (water[n] === DRY) found.set(n, level[y - j0]);
    }
  }
  return found;
}
/** Gives the meadows their water. Asked again it does nothing. */
export function spread(h: HeightField) {
  if (wet(h)) return;
  const found = squares(h);
  given.set(h, found);
  for (const [k, level] of found) h.water[k] = level;
}
/** One square in the middle of the east lawn, where no river has ever been. */
const LAWN: P = [494, 176];
const at = (h: HeightField, [x, z]: P) => Math.round((x - h.fine.x) / h.fine.step) + Math.round((z - h.fine.z) / h.fine.step) * h.fine.width;
export const wet = (h: HeightField) => h.water[at(h, LAWN)] !== DRY;
/**
 * The water over the meadows as a surface: corners, the ground under each of them, and triangles. The river itself is drawn already,
 * so this ends where that begins.
 */
export function meadows(h: HeightField): { position: number[]; bed: number[]; index: number[] } {
  const g = h.fine, w = g.width, found = squares(h), position: number[] = [], bed: number[] = [], index: number[] = [], ids = new Map<number, number>(), done = new Set<number>();
  const corner = (k: number, level: number) => {
    let n = ids.get(k);
    if (n === undefined) { ids.set(k, (n = bed.length)); position.push(g.x + (k % w) * g.step, (h.water[k] !== DRY ? h.water[k] : found.get(k) ?? level) * 0.01, g.z + Math.floor(k / w) * g.step); bed.push(g.values[k] * 0.01); }
    return n;
  };
  for (const [k, level] of found) for (const s of [k, k - 1, k - w, k - w - 1]) {
    if (done.has(s)) continue;
    done.add(s);
    const at = [s, s + 1, s + w, s + w + 1];
    if (at.some((q) => h.water[q] !== DRY && !found.has(q))) continue;
    const [a, b, c, d] = at.map((q) => corner(q, level));
    index.push(a, c, b, b, c, d);
  }
  return { position, bed, index };
}

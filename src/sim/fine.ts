import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { shutOn } from './tread.ts';

// The map of a mission has squares of a metre. Between the chairs of a full room, or past a post beside a wall, there is a way for somebody's shoulders and no square for it.
// Then the next two and a half metres are looked at once more, with his own body, on a net of a quarter of a metre: the same that the mark does for a player (way.ts).
// It costs about a millisecond or two, so whoever asks remembers the answer until he is there.
const SIDE = 10, GRAIN = 0.25, WIDE = SIDE * 2 + 1, MOST = SIDE * 4 + 1, TALL = 1.6, CLIMB = 0.42, DROP = 0.55, DEEP = 0.7, NEXT = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, -1, 1, 1, -1, -1, -1];
const from = new Int16Array(MOST * MOST), level = new Float32Array(MOST * MOST), line = new Int16Array(MOST * MOST), gone = new Float32Array(MOST * MOST);
/**
 * How far towards it he can go straight from here. `rest`: metres still to go from a place, or nothing. The metres to that place are added: without them he swapped one way round a chair
 * for the other with every new plan, and stood between them. Both are counted along the squares, as the map does. Nothing when no such place is in reach, or when he stands at the best already.
 */
export const finely = (g: Game, here: Vec3, wide: number, rest: (x: number, y: number, z: number) => number | undefined): [x: number, z: number] | undefined =>
  // A centimetre more than his step asks for, or he brushes what is beside the place and is led off it again. A gap that falls between two knots of the net gets a second look,
  // and at last one that is just as wide as he is.
  look(g, here, wide + 0.01, rest, SIDE, GRAIN) ?? look(g, here, wide + 0.01, rest, SIDE * 2, GRAIN / 2) ?? look(g, here, wide, rest, SIDE * 2, GRAIN / 2);
function look(g: Game, [x, y, z]: Vec3, wide: number, rest: (x: number, y: number, z: number) => number | undefined, side: number, grain: number): [x: number, z: number] | undefined {
  const w = g.world, wet = Math.max(DEEP, w.waterHeight(x, z) - y), width = side * 2 + 1, start = side * width + side, place = (i: number): Vec3 => [x + ((i % width) - side) * grain, level[i], z + (Math.floor(i / width) - side) * grain];
  from.fill(-1, 0, width * width);
  from[start] = start; level[start] = y; line[0] = start; gone[start] = 0;
  let best = -1, least = Infinity;
  for (let h = 0, n = 1; h < n; h++) {
    const i = line[h], [X, Y, Z] = place(i), v = rest(X, Y, Z);
    if (v !== undefined && v + gone[i] < least - 0.01) { best = i; least = v + gone[i]; }
    for (let d = 0; d < 16; d += 2) {
      const a = (i % width) + NEXT[d], b = Math.floor(i / width) + NEXT[d + 1], j = b * width + a;
      if (a < 0 || b < 0 || a >= width || b >= width || from[j] >= 0) continue;
      const u = x + (a - side) * grain, q = z + (b - side) * grain, floor = w.groundHeight(u, q, Y + CLIMB);
      if (Y - floor > DROP || floor - Y > CLIMB || w.waterHeight(u, q) - floor > wet || w.blocked(u, floor, q, wide, TALL)) continue;
      from[j] = i; level[j] = floor; line[n++] = j; gone[j] = gone[i] + (d < 8 ? grain : grain * 2);
    }
  }
  if (best < 0 || best === start) return;
  let to = best;
  while (from[to] !== start && shutOn(g, [x, y, z], place(to), Infinity, wide) !== undefined) to = from[to];
  const [X, , Z] = place(to);
  return [X, Z];
}
/** Does it go on from here, two metres in any direction? Between chairs there are gaps in which one can stand and from which one gets nowhere. */
export function leadsOn(w: Game['world'], x: number, y: number, z: number, wide: number, far = 2): boolean {
  const start = SIDE * WIDE + SIDE, least = (far / GRAIN) ** 2;
  from.fill(-1, 0, WIDE * WIDE);
  from[start] = start; level[start] = y; line[0] = start;
  for (let h = 0, n = 1; h < n; h++) {
    const i = line[h], c = (i % WIDE) - SIDE, r = Math.floor(i / WIDE) - SIDE, Y = level[i];
    if (c * c + r * r >= least) return true;
    for (let d = 0; d < 8; d += 2) {
      const a = c + SIDE + NEXT[d], b = r + SIDE + NEXT[d + 1], j = b * WIDE + a;
      if (a < 0 || b < 0 || a >= WIDE || b >= WIDE || from[j] >= 0) continue;
      const u = x + (a - SIDE) * GRAIN, q = z + (b - SIDE) * GRAIN, floor = w.groundHeight(u, q, Y + CLIMB);
      if (Y - floor > DROP || floor - Y > CLIMB || w.blocked(u, floor, q, wide, TALL)) continue;
      from[j] = i; level[j] = floor; line[n++] = j;
    }
  }
  return false;
}

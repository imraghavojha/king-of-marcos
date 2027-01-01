import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { Piece } from '../../../src/shared/course.ts';
import { building, FENCE, fenceAt, gateAt, HALL, pens, mess, sides, slide, type Side } from './places.ts';
import { solid } from './solid.ts';

// What keeps eight people in. One opens a gate with a key, so it slides aside in its own boards. Until 1 January it burst like a wall that is blown up, and so did every fence
// at the first bullet of a pistol, while beside each gate two metres of the front were open.
export const SLIDES = 1.3;
export const gatePiece = (s: Side) => 'gate' + s;
export const GATES: Piece[] = sides.map((s) => ({
  id: gatePiece(s), at: gateAt(s), yaw: HALL + Math.PI / 2, from: { building, boxes: [{ at: gateAt(s), half: [0.2, 0.3, 0.2] }] }, whole: true, gentle: true,
  blocks: [{ at: [0, 0, 0], half: [2.07, 1.29, 0.075], surface: 'wood', look: 'none' }],
  // It sticks, and then it runs.
  keys: [{ t: 0.25 }, { t: 0.5, move: slide(s).map((v) => v * 0.07) as [number, number, number], ease: 'fall' }, { t: SLIDES, move: slide(s), ease: 'stop' }],
  cues: [{ t: 0.25, what: 'creak', energy: 0.2, dust: 0 }, { t: SLIDES, what: 'hit', energy: 0.12, dust: 0.05 }],
}));
export const fences: CompiledBuilding = solid(30991, 'Pen fronts', 'wood', sides.map((s) => ({ at: fenceAt(s), half: [FENCE / 2, 1.29, 0.075], yaw: HALL + Math.PI / 2 })));
/** One bullet felled four metres of fence. A ram, a charge and the falling board still bring all of it down. */
export const stout = [{ building, panels: [...pens, ...mess], health: 900 }];

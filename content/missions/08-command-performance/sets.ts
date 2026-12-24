import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { stagePoint, TURN } from './machines.ts';

// What hangs over the stage and comes down on ropes: wood, canvas and paint. All of it is solid, as wood is. The big
// pieces of the evening are here, with what they do and when. Nothing in this file knows why.

/** Metres above the boards at which nobody sees them. */
const LOFT = 9;
const down = (land: number, from = LOFT): Key[] => [{ t: 0.03, move: [0, from, 0] }, { t: land, move: [0, 0, 0], ease: 'slam' }];
const wood = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, surface: 'wood', look: 'wood', ...more });

/** The front of a castle, five metres wide, with a gate nobody can open because it is painted on. He hides behind it. */
const wall = (w: number, h: number): Block[] => [
  wood([0, h / 2, 0], [w, h / 2, 0.09], { look: 'brick' }),
  // Teeth.
  ...Array.from({ length: 5 }, (_, i) => wood([(i - 2) * (w / 2.4), h + 0.25, 0], [w / 6.5, 0.25, 0.09], { look: 'brick' })),
  // The gate, and what holds it up from behind.
  wood([0, 0.95, 0.11], [0.75, 0.95, 0.03]), ...[-1, 1].map((x) => wood([x * (w - 0.35), 0.8, -0.45], [0.05, 0.8, 0.4])),
];
/** Where he stands behind it, and where it comes down. */
export const HIDE = stagePoint(0, -4.55), CASTLE = stagePoint(0, -3.75);
const castle = (id: string): Piece => ({
  id, at: CASTLE, yaw: TURN, late: true, blocks: wall(2.6, 2.7), keys: down(1.1),
  cues: [{ t: 0.77, what: 'hit', energy: 0.5, dust: 0.2 }],
  then: { keys: [{ t: 0.4, move: [0, 0.15, 0] }, { t: 2.2, move: [0, LOFT + 2, 0] }], cues: [{ t: 0, what: 'creak', energy: 0.3, dust: 0 }] },
});

export const course: CourseDef = { pieces: [castle('castle/1'), castle('castle/2')] };

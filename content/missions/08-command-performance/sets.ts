import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { stagePoint, TURN } from './machines.ts';

// What hangs over the stage and comes down on ropes: wood, canvas and paint. All of it is solid, as wood is. The big
// pieces of the evening are here, with what they do and when. Nothing in this file knows why.

/** Metres above the boards at which nobody sees them. Everything is built up there, so that it is never for a moment where it lands. */
const LOFT = 9.5;
const up = (at: Vec3): Vec3 => [at[0], at[1] + LOFT, at[2]];
const wood = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, surface: 'wood', look: 'wood', ...more });
/** Slowly, on ropes, as sets come in while somebody is speaking. It stops just above the boards, and then stands. */
const lowered = (t: number, wait = 0): Key[] => [{ t: wait + 0.05 }, { t: wait + t * 0.86, move: [0, -LOFT + 0.25, 0] }, { t: wait + t, move: [0, -LOFT, 0], ease: 'fall' }];
const hauled = (t = 2.4): Piece['then'] => ({ keys: [{ t: 0.4, move: [0, -LOFT + 0.12, 0] }, { t, move: [0, 0.5, 0] }], cues: [{ t: 0, what: 'creak', energy: 0.25, dust: 0 }] });

/** The front of a castle, with a gate nobody can open because it is painted on. */
const wall = (w: number, h: number): Block[] => [
  wood([0, h / 2, 0], [w, h / 2, 0.09], { look: 'brick' }),
  // Teeth.
  ...Array.from({ length: 5 }, (_, i) => wood([(i - 2) * (w / 2.4), h + 0.25, 0], [w / 6.5, 0.25, 0.09], { look: 'brick' })),
  // The gate, and what holds it up from behind.
  wood([0, 0.95, 0.11], [0.75, 0.95, 0.03]), ...[-1, 1].map((x) => wood([x * (w - 0.35), 0.8, -0.45], [0.05, 0.8, 0.4])),
];
/** Where he stands behind it, and where it comes down. */
export const HIDE = stagePoint(0, -4.55), CASTLE = stagePoint(0, -3.75);
/** Not lowered: let go. */
const castle = (id: string): Piece => ({
  id, at: up(CASTLE), yaw: TURN, late: true, blocks: wall(2.6, 2.7),
  keys: [{ t: 0.05 }, { t: 1.1, move: [0, -LOFT, 0], ease: 'slam' }], cues: [{ t: 0.77, what: 'hit', at: [0, 0, 0], energy: 0.5, dust: 0.2 }], then: hauled(),
});

/** Storm. A mast with a sail, and a ship's side, that roll as one for as long as anybody looks. */
const ship: Piece = {
  id: 'ship', at: up(stagePoint(0, -4.1)), yaw: TURN, late: true,
  blocks: [
    wood([0, 3, 0], [0.13, 3, 0.13]), wood([0, 5.2, 0], [2.5, 0.07, 0.07]), wood([0, 2.7, 0], [2.3, 0.06, 0.06]),
    wood([0, 3.95, 0.06], [2.2, 1.2, 0.03], { look: 'wall' }),
    ...[-1, 1].flatMap((x) => [wood([x * 3.3, 0.42, 0.2], [2.1, 0.42, 0.05]), wood([x * 3.3, 0.9, 0.2], [2.2, 0.06, 0.1])]),
  ],
  keys: [...lowered(3.6), ...Array.from({ length: 34 }, (_, i): Key => ({ t: 5.6 + i * 1.9, move: [0, -LOFT + 0.05, 0], turn: [0, 0, (i % 2 ? 1 : -1) * (0.05 + 0.02 * Math.sin(i * 1.7))] }))],
  cues: [{ t: 3.6, what: 'hit', energy: 0.3, dust: 0.1 }, ...Array.from({ length: 8 }, (_, i) => ({ t: 8 + i * 7.6, what: 'creak' as const, energy: 0.3, dust: 0 }))],
  then: hauled(3),
};
/** A wood. Every tree is a trunk and three boards. None of them stands where the light goes. */
const TREES: [number, number][] = [[-5.7, -2.6], [-1.9, -4.2], [2.4, -4.1], [6, -1.8]];
const tree = ([u, v]: [number, number], n: number): Piece => ({
  id: 'tree/' + n, at: up(stagePoint(u, v)), yaw: TURN + 0.3 * (n - 1.5), late: true,
  blocks: [wood([0, 1.7, 0], [0.16, 1.7, 0.1]), wood([0, 2.7, 0.05], [1, 0.42, 0.03], { look: 'wall' }), wood([0.12, 3.4, -0.05], [0.78, 0.42, 0.03], { look: 'wall' }), wood([-0.06, 4.05, 0.04], [0.5, 0.36, 0.03], { look: 'wall' }), wood([0, 0.06, 0], [0.5, 0.06, 0.4])],
  keys: [...lowered(3, n * 0.7), ...Array.from({ length: 24 }, (_, i): Key => ({ t: 6 + n * 0.7 + i * 2.7, move: [0, -LOFT, 0], turn: [(i % 2 ? 0.05 : -0.05), 0, 0] }))],
  cues: [{ t: n * 0.7 + 3, what: 'hit', energy: 0.25, dust: 0.1 }], then: hauled(2 + n * 0.3),
});
/** A battle. Two towers, and between them everybody who has ever wanted to be in one. */
const tower = (x: number): Piece => ({
  id: 'tower/' + (x < 0 ? 0 : 1), at: up(stagePoint(x * 4.9, -4.1)), yaw: TURN - x * 0.35, late: true, blocks: wall(1.5, 3.4),
  keys: lowered(3.2, x < 0 ? 0 : 0.8), cues: [{ t: x < 0 ? 3.2 : 4, what: 'hit', energy: 0.4, dust: 0.15 }], then: hauled(),
});

export const course: CourseDef = { pieces: [ship, ...TREES.map(tree), tower(-1), tower(1), castle('castle/1'), castle('castle/2')] };

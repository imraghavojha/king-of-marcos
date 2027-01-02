import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { areas, leaves } from './places.ts';
import { polygon } from '../../../src/sim/region.ts';

// The open middle of the library, and what comes down through it when it burns. fire.ts says when, 12-fire.ts draws the flames.
//
// The house is turned by eight degrees. Here u is metres east and v metres south of a point over the open stair, along its walls.
// On 5, 6 and 7 the slab over that stair is closed: two fields of 4.4 by 7 metres on each floor. These are what falls.
export const TURN = 0.14;
const C = Math.cos(TURN), S = Math.sin(TURN);
export const at = (u: number, v: number, y: number): Vec3 => [-396 + u * C + v * S, y, 17 - u * S + v * C];
export const inWell = ([x, , z]: ArrayLike<number> & Iterable<number>): [u: number, v: number] => [(x + 396) * C - (z - 17) * S, (x + 396) * S + (z - 17) * C];
export const SEVEN = 26.2, SIX = 21.8, FIVE = 17.4, FOUR = 13;
/** The hole, once both fields are gone. */
export const HOLE = { west: -1.31, east: 3.11, north: -7.31, middle: -0.18, south: 6.95 };
const HOUSE = 26, MID = 0.9;
const far = 3.38, near = -3.74;

// ---- Where one stands
const four = (list: [number, number][], y: number) => list.map(([u, v]) => at(u, v, y));
export const STANDS = {
  list: four([[-16.6, -5.2], [-15.6, -5.6], [-17.8, -5.4], [-16.4, -4.2]], SEVEN),
  door: four([[-16, -10.2], [-15, -10.6], [-17, -10.6], [-15.6, -11.6]], SEVEN),
  brink: four([[0.4, -9.8], [1.8, -10], [-1, -10.2], [0.8, -11.2]], SEVEN),
  five: four([[-0.8, 9.6], [0.4, 9.8], [-1.6, 10.6], [-0.4, 11]], FIVE),
  corner: four([[-2.2, 13.6], [-1.4, 13.3], [-2.6, 14.2], [-1.4, 14.3]], FIVE),
  between: four([[-7.6, 12.6], [-7.2, 13.4], [-8, 13.4], [-7.6, 14.2]], FIVE),
  ledge: four([[-2.3, 2.8], [-2.8, 1.8], [-3.1, 2.8], [-3.5, 2]], FIVE),
  four: four([[0.6, 9.4], [1.9, 9.8], [-0.7, 9.8], [0.6, 10.8]], FOUR),
};
const field = (u0: number, u1: number, v0: number, v1: number, y: number, height = 2) => polygon([at(u0, v0, y), at(u1, v0, y), at(u1, v1, y), at(u0, v1, y)].map((p): [number, number] => [p[0], p[2]]), y + 0.8, height);
export const fireAreas = {
  scribes: field(-27, -5.4, -7.8, 4, SEVEN),
  doorway: field(-18.5, -14, -9.4, -6.4, SEVEN),
  passage: field(-24, -6, -14.4, -8.4, SEVEN),
  west: field(-33, -18.6, -16, -8.4, SEVEN),
  brink: field(-3.4, 5.4, -14.4, HOLE.north, SEVEN),
  upstairs: field(-33, 6, -20, 32, SEVEN, 2.6),
  landed: field(-4, 5.4, HOLE.south, 12.2, FIVE),
  corner: field(-9, -0.8, 12.4, 16, FIVE),
  ledge: field(-3.6, HOLE.west, 0.6, 5.4, FIVE),
  fifth: field(-33, 6, -20, 40, FIVE, 2.4),
};

// ---- The line on which the pages dry. The flame runs along it: over their heads, out of the only door, and along the passage.
const HIGH = SEVEN + 2.5;
export const DESK = at(-9.7, -5.4, SEVEN + 0.8);
const LINE_IN: Vec3[] = [DESK, at(-10, -5.6, HIGH), at(-13, -6.2, HIGH), at(-16.2, -7.4, HIGH), at(-16.1, -9, HIGH)];
const LINE_OUT: Vec3[] = [at(-16.1, -9, HIGH), at(-15.2, -10.5, HIGH), at(-8, -10.8, HIGH), at(-2, -9.9, HIGH), at(0.4, -9.2, HIGH)];
export const DRYING = [...LINE_IN, ...LINE_OUT.slice(1)];
/** Keys that take something along a line at a steady pace, in metres from where it began. */
const run = (from: Vec3, line: Vec3[], pace: number, wait = 0): Key[] => {
  let t = wait;
  return line.map((p, i) => {
    if (i) t += Math.hypot(...p.map((n, k) => n - line[i - 1][k])) / pace;
    return { t: Math.max(0.01, t), move: p.map((n, k) => n - from[k]) as Vec3, ease: 'linear' };
  });
};
export const lasts = (keys: Key[]) => keys[keys.length - 1].t;

// ---- The blind man's way through the smoke on five, and nobody else knows it
export const LEADS = 2.5;
const PASS = 1.15;
export const CANE_IN: Vec3[] = [at(-2.1, 19, FIVE), at(-1.8, 14.6 + PASS, FIVE), at(-3.4, 14.4 + PASS, FIVE)];
export const CANE_ON: Vec3[] = [at(-3.4, 14.4 + PASS, FIVE), at(-7.6, 14.4, FIVE), at(-7.6, 1.9, FIVE), at(-4.4, 2, FIVE)];
// The crew approaches from the north. Keep the meeting point on their
// side of the turn while the guide and his line pass on the outside.
// The marker still arrives and leaves at the same instant as the guide.
const meet = (keys: Key[], ...turn: number[]) => {
  for (const i of turn) {
    const move = keys[i].move!;
    move[0] -= PASS * S;
    move[2] -= PASS * C;
  }
  return keys;
};
/** And on, to the stair in the north-east, past where the floor breaks off behind them. */
export const CANE_OUT: Vec3[] = [at(-4.4, 2, FIVE), at(-4.6, 0.6, FIVE), at(-4.7, -8.5, FIVE), at(-2, -13, FIVE), at(-1.6, -14.8, FIVE)];
/** All of it, as one way, for those who hold on to each other behind him. */
export const CANE: Vec3[] = [at(-2.1, 33, FIVE), ...CANE_IN, ...CANE_ON.slice(1), ...CANE_OUT.slice(1)];

// ---- The banner, from under the roof down to five, and the sheet on four
export const CLOTH: Vec3[] = [at(0.7, -7.6, 26.5), at(0.8, -6.7, 26.6), at(0.9, -5.7, 24.6), at(0.8, -3.4, 22.3), at(0.5, 0.4, 20.4), at(0, 4.4, 18.9), at(-0.6, 8.4, FIVE + 0.05), at(-0.8, 9.6, FIVE)];
export const SHEET = at(1, 3.8, FOUR + 0.95);
// As the sheet gives, they roll out towards the bell. Turn across the
// cloth gradually so the outside jumper does not swing through his neighbour.
const JUMP: Vec3[] = [
  at(-2.7, 3, FIVE), at(-1.1, 3, FIVE + 0.4), at(-0.35, 3.18, FIVE + 0.2),
  at(0.12, 3.36, FIVE - 0.6), at(0.49, 3.63, FOUR + 2.4), at(0.77, 4, FOUR + 0.75),
  at(0.94, 4.52, FOUR + 0.47), at(1, 5.2, FOUR + 0.39), at(1, 6, FOUR + 0.35), at(0.8, 8.6, FOUR),
];

// ---- What falls
const wood = (a: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at: a, half, surface: 'wood', look: 'wood', ...more });
/** Two rows of books back to back, on oak. Everything that they have finished copying stands here, in the middle, to be near the light. */
export const STACK = { long: 1.9, high: 2.1, deep: 0.3 };
const stack: Block[] = [
  wood([0, STACK.high / 2, 0], [STACK.long, STACK.high / 2, 0.03]), ...[-1, 0, 1].map((x) => wood([x * (STACK.long - 0.03), STACK.high / 2, 0], [0.03, STACK.high / 2, STACK.deep])),
  ...[0.06, 0.55, 1.04, 1.53, 2.08].map((y) => wood([0, y, 0], [STACK.long, 0.025, STACK.deep])),
];
const slab: Block = { at: [0, 0, 0], half: [2.18, 0.12, 3.5], look: 'floor', torn: ['x0', 'x1', 'z0', 'z1'], litter: true };
const taken = (v: number, y: number): Piece['from'] => ({ building: HOUSE, boxes: [{ at: at(MID, v, y - 0.12), half: [1.2, 0.3, 1.2], yaw: TURN }] });
const FALLS = 4.4;
/** One field of a floor: it sags, tears off, tips towards whoever looks from the north, strikes the next one and takes it along. */
const falls = (id: string, v: number, y: number, first: number, tip: number): Piece => {
  const down = (n: number, t: number, turn: number, ease: Key['ease'] = 'fall'): Key => ({ t: first + t, move: [0, -FALLS * n, 0], turn: [0.05 * n, tip * turn, 0.06 * n], ease });
  const storeys = Math.round((y - FOUR) / FALLS), keys: Key[] = [];
  if (first > 0) keys.push({ t: 0.4, move: [0, -0.16, 0], turn: [0, tip * 0.12, 0.01], ease: 'slam' }, { t: first, move: [0, -0.3, 0], turn: [0, tip * 0.25, 0.02], ease: 'linear' });
  for (let n = 1; n <= storeys; n++) keys.push(down(n - 0.06, 0.8 * n, 0.55 + 0.3 * n, n === 1 ? 'fall' : 'linear'));
  const end = keys[keys.length - 1].t;
  return {
    id, at: at(MID, v, y - 0.12), yaw: TURN, from: taken(v, y), blocks: [slab], keys,
    cues: [
      ...(first > 0 ? [{ t: 0.05, what: 'creak' as const, at: [0, 0, -3] as Vec3, energy: 0.7, dust: 0.3 }, { t: 0.4, what: 'crack' as const, at: [0, 0, 3] as Vec3, energy: 0.6, dust: 0.2 }] : []),
      ...Array.from({ length: storeys - 1 }, (_, n) => ({ t: first + 0.8 * (n + 1), what: 'hit' as const, energy: 0.75, dust: 0.25 })), { t: end, what: 'break' as const, energy: 0.9, dust: 0.3 },
    ],
  };
};
const ON = 0.8;
export const T = {
  /** Seconds of the field with the shelves on it until it tears off, and until the next two go with it. */
  far: 1.7, near: 0.9, six: ON, five: 2 * ON, bottom: 3 * ON,
};
const FAR = falls('far7', far, SEVEN, T.far, -0.42), NEAR = falls('near7', near, SEVEN, T.near, 0.3);
/** They go over like men in a row, the last one first, and slide with the floor. */
const stacks: Piece[] = [-2.3, 0.1, 2.5].map((v, k) => ({
  id: 'stack' + k, on: 'far7', at: [0, 0.12, v], blocks: stack,
  keys: [{ t: 0.5 + 0.3 * (2 - k) }, { t: 1 + 0.35 * (2 - k), turn: [0, -0.34, 0], ease: 'fall' }, { t: T.far + 0.75, move: [0, 0, -0.5], turn: [0, -0.9, 0], ease: 'fall' }],
  cues: [{ t: 1 + 0.35 * (2 - k), what: 'hit', at: [0, 1.8, -0.4], energy: 0.35, dust: 0.1 }, { t: T.far + T.bottom - 0.1, what: 'break', energy: 0.5, dust: 0.15 }],
}));
/** The real rows on five, south of the lifts. They topple northwards, one after another, up to the way that the blind man takes. */
export const ROWS = [[-403.13, 45.83], [-403.48, 43.36], [-403.82, 40.88], [-404.17, 38.4], [-404.51, 35.93]] as const;
const rows: Piece[] = ROWS.map(([x, z], k) => ({
  id: 'row' + k, at: [x, FIVE, z], yaw: TURN, from: { building: HOUSE, boxes: [{ at: [x, FIVE + 1.11, z], half: [0.6, 0.6, 0.6], yaw: TURN }] },
  blocks: [wood([0, 1.11, 0], [3.96, 1.11, 0.31])],
  // The last one lies flat. The others lean on the one in front.
  keys: [{ t: 0.15, turn: [0, -0.08, 0] }, { t: 0.95, turn: [0, k < 4 ? -1.12 : -1.45, 0], ease: 'slam' }],
  cues: [{ t: 0.1, what: 'creak', at: [0, 2.2, 0], energy: 0.4, dust: 0.1 }, { t: 0.7, what: 'hit', at: [0, 2, -1], energy: 0.55, dust: 0.25 }],
}));
export const DOMINO = 0.62;
/** Out of the roof, over the passage to the north-west stair, and one across the top of the other stair. */
const beam: Piece = {
  id: 'beam', at: at(-19.7, -11.2, SEVEN + 0.3), yaw: TURN, late: true,
  blocks: [wood([0, 0, 0], [0.22, 0.24, 3.5]), wood([-0.7, 0.55, 0.6], [0.18, 0.2, 3.2], { yaw: 0.5, pitch: 0.22 }), wood([0.5, 1, -0.4], [0.14, 0.14, 3], { yaw: -0.35, pitch: -0.3 }), wood([-0.2, 1.4, 0], [0.6, 0.9, 3], { look: 'none' })],
  keys: [{ t: 0.05, move: [0, 4.6, 0], turn: [0, 0.3, 0] }, { t: 0.85, move: [0, 0, 0], turn: [0, 0, 0], ease: 'slam' }],
  cues: [{ t: 0.6, what: 'hit', at: [0, 0, 0], energy: 0.7, dust: 0.25 }],
};
const shut: Piece = {
  id: 'shut', at: at(-1.4, -14.6, SEVEN), yaw: TURN, late: true,
  blocks: [wood([0, 0.9, 0], [2.9, 0.2, 0.2], { pitch: 0, yaw: 0.12 }), wood([0.4, 1.7, 0.1], [2.8, 0.16, 0.18], { yaw: -0.16 }), wood([0, 0.35, 0], [2.7, 0.35, 0.35]), wood([0, 1.4, 0], [2.9, 1.4, 0.2], { look: 'none' })],
  keys: [{ t: 0.05, move: [0, 4, 0] }, { t: 0.6, ease: 'slam' }], cues: [{ t: 0.45, what: 'hit', energy: 0.5, dust: 0.2 }],
};
const marker = (id: string, from: Vec3, keys: Key[], then?: Key[]): Piece => ({ id, at: from, blocks: [], keys, ...(then && { then: { keys: then } }) });
/** Last of all: what still hung up there, and the bell with it. */
const roof: Piece = {
  id: 'roof', at: at(0.7, -3, 28.2), yaw: TURN, late: true,
  blocks: [wood([0, 0, 0], [0.25, 0.25, 3.4]), wood([0.9, 0.5, 0.4], [0.2, 0.2, 3], { yaw: 0.6 }), wood([-0.6, 0.9, -0.5], [1.9, 0.12, 0.9], { yaw: 0.3, pitch: 0.4 })],
  keys: [{ t: 0.02 }, { t: 1.45, move: [0, -14, 0], turn: [0.3, 0.5, 0.2], ease: 'fall' }, { t: 2.5, move: [0, -25, 0], turn: [0.5, 1.1, 0.5], ease: 'linear' }],
  cues: [{ t: 1.4, what: 'hit', energy: 0.9, dust: 0.2 }, { t: 2.45, what: 'break', energy: 1, dust: 0.4 }],
};
/** Where the last of them has gone through, the ceiling comes down behind him. */
const gap: Piece = {
  id: 'gap5', at: at(-4.4, -0.4, FIVE), yaw: TURN, late: true,
  blocks: [wood([0, 0.4, 0], [3, 0.4, 0.4]), wood([0.4, 1, 0.1], [2.8, 0.18, 0.2], { yaw: 0.14 }), wood([-0.3, 1.7, 0], [3, 0.14, 0.18], { yaw: -0.12 }), wood([0, 1.4, 0], [3.1, 1.4, 0.2], { look: 'none' })],
  keys: [{ t: 0.05, move: [0, 3.2, 0] }, { t: 0.55, ease: 'slam' }], cues: [{ t: 0.4, what: 'hit', energy: 0.5, dust: 0.2 }],
};
export const fireCourse: CourseDef = {
  pieces: [
    FAR, falls('far6', far, SIX, 0, -0.42), falls('far5', far, FIVE, 0, -0.42), NEAR, falls('near6', near, SIX, 0, 0.3), falls('near5', near, FIVE, 0, 0.3), ...stacks, ...rows, beam, shut, gap, roof, ...leaves,
    // The lawn bench is a stage prop. Back its five boards with their actual footprint.
    { id: 'readingBench', at: areas.bench.center, keys: [],
      blocks: [{ at: [0, -0.55, 0], half: [0.30, 0.25, 1.2], look: 'none', surface: 'wood', holds: true }] },
    marker('spark', DESK, run(DESK, LINE_IN, 4.2), run(DESK, LINE_OUT, 4.4)),
    marker('cane', CANE_IN[0], meet(run(CANE_IN[0], CANE_IN, 1.9), 1, 2), meet(run(CANE_IN[0], CANE_ON, LEADS), 0)),
  ],
  lines: [
    // The banner is two metres across. Four lanes at 62 cm put the
    // outer two 93 cm from its centre, even when two catch it together.
    { id: 'cloth', kind: 'sweep', points: CLOTH, speed: 5.6, width: 1.24, apart: true },
    { id: 'jump', kind: 'sweep', points: JUMP, speed: 5.4, width: 1.24, apart: -1 },
  ],
};

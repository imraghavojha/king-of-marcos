import type { Block, CourseDef, Key, Loose, Piece } from '../../../src/shared/course.ts';
import type { Action, Mission } from '../../../src/sim/mission.ts';
import { polygon } from '../../../src/sim/region.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The first example of a big moment, to be copied from: the seventh floor of an office tower that leans over until its
// neighbour is within a jump, and then goes down past the window. After the collapsing hotel in Uncharted 2.
// Never shown to players. ?mission=yard-tower

/** Foot of the tower's front, 16 m from the neighbour. Everything below is in metres from here. */
const FOOT: Vec3 = [1458, -37.1, -248], GAP = 16.2, FLOOR = 24, NEXT = 21.4, STOREY = 3.6;
const at = (x: number, y: number, z: number): Vec3 => [FOOT[0] + x, FOOT[1] + y, FOOT[2] + z];
const QUARTER = Math.PI / 2;

const desks: Loose[] = [
  ...[-5.6, -2.3, 2.3, 5.6].flatMap((x, i): Loose[] => [3.6, 8.2, 12.8].flatMap((z, k): Loose[] => [
    { model: 'desk', at: [x, FLOOR, z + (i % 2) * 0.7], half: [0.8, 0.38, 0.38], yaw: (i + k) % 3 ? 0 : 0.2, grip: 0.2 + ((i * 3 + k) % 4) * 0.035 },
    { model: 'chair', at: [x + 0.2, FLOOR, z + 1 + (i % 2) * 0.7], half: [0.25, 0.5, 0.25], yaw: i + k * 2, grip: 0.09 + (k % 2) * 0.04 },
  ])),
  { model: 'cabinet', at: [-7.3, FLOOR, 6.2], half: [0.24, 0.66, 0.31], yaw: -QUARTER, grip: 0.3 }, { model: 'cabinet', at: [-7.3, FLOOR, 6.9], half: [0.24, 0.66, 0.31], yaw: -QUARTER, grip: 0.33 },
  { model: 'cabinet', at: [7.3, FLOOR, 14.5], half: [0.24, 0.66, 0.31], yaw: QUARTER, grip: 0.31 }, { model: 'copier', at: [6.9, FLOOR, 16.4], half: [0.42, 0.5, 0.35], yaw: QUARTER, grip: 0.18 },
  { model: 'sofa', at: [-3.8, FLOOR, 18.6], half: [0.95, 0.42, 0.42], grip: 0.24 },
  // The first thing that moves: a ball rolls past his feet, all by itself.
  { model: 'ball', at: [0.9, FLOOR, 14.2], half: [0.07, 0.07, 0.07], grip: 0.004 }, { model: 'ball', at: [-1.6, FLOOR, 11], half: [0.07, 0.07, 0.07], grip: 0.009 },
];
/** Ten seconds in which only small things are wrong. Then every hit is a jerk that stops dead, each bigger than the last. */
const lean: Key[] = [
  { t: 3, turn: [0, -0.007, 0], ease: 'linear' }, { t: 9.9, turn: [0, -0.022, 0.003], ease: 'linear' },
  { t: 10.4, turn: [0, -0.12, 0.03], ease: 'slam' }, { t: 13, turn: [0, -0.135, 0.025], ease: 'linear' },
  { t: 13.6, turn: [0, -0.25, -0.035], ease: 'slam' }, { t: 16.2, turn: [0, -0.27, -0.03], ease: 'linear' },
  { t: 16.9, turn: [0, -0.41, 0.02], ease: 'slam' }, { t: 19, turn: [0, -0.44, 0.01], ease: 'linear' },
  { t: 19.4, turn: [0, -0.475, 0], ease: 'slam' }, { t: 27, turn: [0, -0.505, 0], ease: 'linear' },
];
/** An open storey as one sees it going past: floor, pillars, back wall, and what stood in it. */
const storey = (y: number): Block[] => [
  { at: [0, y - 0.3, 11], half: [8, 0.3, 11], look: 'floor', torn: ['z0'] },
  ...[-4, 4].flatMap((x) => [2.6, 11].map((z) => ({ at: [x, y + 1.5, z] as Vec3, half: [0.28, 1.5, 0.28] as Vec3 }))),
  ...[-7.85, 7.85].map((x) => ({ at: [x, y + 1.5, 11] as Vec3, half: [11, 1.5, 0.15] as Vec3, yaw: QUARTER, look: 'window' as const })),
  { at: [0, y + 1.5, 14], half: [8, 1.5, 0.12], look: 'wall' },
];
const above = [1, 2, 3].map((n) => FLOOR + n * STOREY + 0.6);
const tower: Piece = {
  id: 'tower', at: FOOT,
  blocks: [
    { at: [0, 11.6, 11], half: [8, 11.6, 11], look: 'facade' },
    { at: [0, 23.7, 11], half: [8, 0.3, 11], look: 'floor', surface: 'carpet', torn: ['z0'], litter: true },
    ...[-4, 4].flatMap((x) => [5.5, 11, 16.5].map((z) => ({ at: [x, 25.8, z] as Vec3, half: [0.28, 1.8, 0.28] as Vec3 }))),
    ...[-7.85, 7.85].map((x) => ({ at: [x, 25.8, 11] as Vec3, half: [11, 1.8, 0.15] as Vec3, yaw: QUARTER, look: 'window' as const })),
    ...[-6.4, 6.4].map((x) => ({ at: [x, 25.8, 0.2] as Vec3, half: [1.6, 1.8, 0.15] as Vec3, look: 'window' as const })),
    { at: [0, 25.8, 21.85], half: [8, 1.8, 0.15], look: 'wall' },
    ...above.flatMap(storey),
    { at: [0, above[2] + 3.3, 11], half: [8, 0.3, 11], torn: ['z0'] },
  ],
  dress: [{ model: 'tank', at: [2.5, FLOOR, 13.1] as Vec3, yaw: 0.1 }, ...above.flatMap((y, n) => [[-5, 2.4, 0.3], [1.5, 3.4, 2.9], [5.6, 2.2, 0], [-1.8, 6, 1.4]].flatMap(([x, z, yaw], k) => [{ model: k % 2 ? 'cabinet' : 'desk', at: [x + n * 0.6, y, z] as Vec3, yaw: yaw + n }, { model: 'chair', at: [x + 1, y, z + 0.9 - n * 0.4] as Vec3, yaw: yaw * 3 + n }]))],
  loose: desks,
  swings: [
    ...[-2, 2.2].flatMap((x) => [4, 9, 14].map((z) => ({ model: 'lamp' as const, at: [x, FLOOR + STOREY - 0.35, z] as Vec3, yaw: 0 }))),
    ...above.flatMap((y) => [-3, 3.4].map((x) => ({ model: 'lamp' as const, at: [x, y + 2.9, 2] as Vec3 }))),
    { model: 'door', at: [-7.6, FLOOR, 17.4], yaw: 0 },
    { model: 'water', at: [2.5, FLOOR + 1.16, 13.1], yaw: 0.1 },
  ],
  // What a person would notice, one thing after the other: a plant walks off its shelf, dust comes down in lines, the water
  // in the tank slops, and then a crack runs along the floor and stops at his feet.
  signs: [
    { t: 2, dust: [[-1.9, 27.45, 12.4], [-1.9, 27.45, 6.6]], lasts: 3.4 }, { t: 3.4, model: 'plant', at: [-1.95, FLOOR + 0.75, 13.4], to: [-1.45, FLOOR + 0.75, 13.25], floor: FLOOR },
    { t: 4.8, dust: [[-4.5, 27.45, 9.7], [4.5, 27.45, 9.7]], lasts: 5 }, { t: 5, model: 'mug', at: [2.7, FLOOR + 0.75, 8.5], to: [2.3, FLOOR + 0.75, 9.3], floor: FLOOR },
    { t: 6.3, crack: [[1.1, FLOOR, 0.4], [-0.4, FLOOR, 3.2], [0.9, FLOOR, 6], [0, FLOOR, 9.2], [0.75, FLOOR, 11.4], [0.1, FLOOR, 13.6]], takes: 2.7 },
    { t: 7.4, crack: [[0, FLOOR, 9.2], [-2.2, FLOOR, 10.6], [-3.9, FLOOR, 10.9]], takes: 1 }, { t: 8.6, dust: [[1.8, 27.45, 13], [1.8, 27.45, 4]], lasts: 3 },
  ],
  jets: [{ t: 13.6, at: [6.6, FLOOR + 3, 9], dir: [-5, -2.2, 1.2] }, { t: 16.9, at: [-6.4, FLOOR + 3.1, 4], dir: [3.5, -3, 2], lasts: 12 }],
  // Two of them get hold of a pillar. For a while.
  cling: [{ at: [-4, FLOOR, 5.5], until: 18.1 }, { at: [4, FLOOR, 11], until: 17.5 }],
  keys: lean,
  cues: [
    { t: 1.2, what: 'creak', at: [0, 27.5, 12], energy: 0.25 }, { t: 3.4, what: 'creak', at: [-3, 27.5, 9], energy: 0.35 }, { t: 5.6, what: 'crack', at: [5, 27.4, 13], energy: 0.15, dust: 0.1 }, { t: 6.3, what: 'crack', at: [0.8, 24, 2], energy: 0.2, dust: 0.1 }, { t: 7.6, what: 'crack', at: [0.4, 24, 7.5], energy: 0.24, dust: 0.1 }, { t: 8.9, what: 'crack', at: [0.1, 24, 13], energy: 0.28, dust: 0.12 },
    { t: 10.3, what: 'hit', at: [0, 24.2, 2], energy: 0.7, dust: 0 }, { t: 11.8, what: 'creak', at: [-2, 27.5, 8], energy: 0.6 },
    { t: 13.45, what: 'hit', at: [4, 26.5, 8], energy: 0.85, dust: 0 }, { t: 14.9, what: 'crack', at: [0, 24.1, 13], energy: 0.5, dust: 0 },
    { t: 16.7, what: 'hit', at: [0, 24.2, 0], energy: 1, dust: 0.2 }, { t: 18, what: 'crack', at: [-4, 27.4, 11], energy: 0.5 },
    { t: 19.3, what: 'hit', at: [0, 28, 0], energy: 0.95, dust: 0.3 }, { t: 21, what: 'creak', at: [0, 24, 2], energy: 0.9 }, { t: 23.5, what: 'crack', at: [2, 24, 0], energy: 0.7 },
  ],
  // Its foot gives way. It rights itself, close enough to touch, and goes down floor after floor in front of them.
  then: {
    keys: [{ t: 1.15, turn: [0, -0.045, 0], move: [0, -1.4, -13.8], ease: 'smooth' }, { t: 4.1, turn: [0.02, -0.03, 0.03], move: [0, -46, -13.7], ease: 'fall' }],
    cues: [{ t: 0.1, what: 'crack', at: [0, 27.5, 0], energy: 0.8, dust: 0.2 }, { t: 1.15, what: 'hit', at: [0, 12, 0], energy: 1 }, { t: 1.8, what: 'hit', at: [-6, 27, 0], energy: 0.7, dust: 0.15 }, { t: 2.4, what: 'hit', at: [5, 33, 0], energy: 0.8, dust: 0.15 }, { t: 3.1, what: 'hit', at: [0, 38, 4], energy: 1, dust: 0.2 }, { t: 3.9, what: 'break', at: [0, 40, 6], energy: 1, dust: 0.3 }],
  },
};
/** Always the same accident. */
const dice = (() => { let n = 20261224; return () => (n = (Math.imul(n, 48271) >>> 0) % 2147483647) / 2147483647; })();
/**
 * What is left of it, leaning against the neighbour: the floors they were standing on. The big pieces are placed by hand, close
 * to the edge, each with one thing that says what it was. Below them it gets smaller and more, down to the street.
 */
const ruin: Piece = {
  id: 'ruin', at: FOOT, late: true, keys: [],
  blocks: [
    // Carpet up, desks still on it. Then one that shows its ceiling, and one on its edge.
    { at: [-4.4, 20.5, -11.4], half: [4.2, 0.3, 3.8], pitch: 0.4, yaw: 0.18, look: 'floor', torn: ['x0', 'x1', 'z0', 'z1'] },
    { at: [6.6, 20.4, -9.2], half: [3.4, 0.3, 3.4], pitch: 1.05, yaw: -0.35, look: 'floor', torn: ['x0', 'x1', 'z0', 'z1'] },
    { at: [-8.6, 18.6, -6.2], half: [3.6, 0.3, 3.4], pitch: 1.25, yaw: 0.6, look: 'floor', torn: ['x0', 'x1', 'z0', 'z1'] },
    { at: [1.6, 17.2, -7.4], half: [5, 0.3, 4], pitch: 0.3, yaw: -0.25, look: 'floor', torn: ['x0', 'x1', 'z0', 'z1'] },
    // Beams and a pillar that still holds up nothing.
    { at: [1.5, 20.9, -10.6], half: [0.3, 0.4, 4.6], pitch: 0.3, yaw: 1.05, torn: ['z0', 'z1'] }, { at: [-6.4, 21.8, -9.6], half: [0.14, 0.2, 5], pitch: 0.55, yaw: -0.4, look: 'steel' },
    { at: [3.4, 20.6, -8.8], half: [0.28, 2.4, 0.28], pitch: 0.3, yaw: 0.4 }, { at: [4.6, 20.8, -10.2], half: [0.14, 0.2, 3.8], pitch: 0.45, yaw: 1.9, look: 'steel' },
    ...Array.from({ length: 30 }, (_, i): Block => {
      const down = i / 30, y = 16 - down * 15, wide = 3 + down * 9;
      return { at: [(dice() * 2 - 1) * (wide + 1), y + dice(), -5 + (dice() * 2 - 1) * wide], half: [1.2 + dice() * 2.6, 0.24, 1.1 + dice() * 2], pitch: (dice() - 0.5) * 1.9, yaw: dice() * 6.2, look: i % 3 === 0 ? 'floor' : i % 5 === 1 ? 'wall' : 'concrete', torn: i % 5 === 1 ? [] : ['x0', 'z1'] };
    }),
  ],
  dress: [
    { model: 'desk', at: [-5.1, 20.92, -11.7], yaw: 0.35, pitch: 0.4 }, { model: 'chair', at: [-2.7, 21.2, -11.4], yaw: 2.2, pitch: 1.3 }, { model: 'cabinet', at: [-6.9, 21.5, -12.4], yaw: 1, pitch: -1.2 },
    { model: 'desk', at: [1.2, 18.9, -9.2], yaw: 2.4, pitch: -0.9 }, { model: 'sofa', at: [-1.4, 18.6, -8.6], yaw: 0.9, pitch: 0.8 }, { model: 'copier', at: [3, 18.3, -7.6], yaw: 0.5, pitch: 0.6 }, { model: 'chair', at: [0.2, 18.8, -10.2], yaw: 4, pitch: -1.4 }, { model: 'desk', at: [2.2, 17.9, -5], yaw: 1.1, pitch: 2.6 },
  ],
};
const course: CourseDef = {
  pit: FOOT[1] + 5,
  pieces: [
    tower,
    // A wall beside the player that does not survive the first hit: nothing here is safe.
    { id: 'partition', at: FOOT, keys: lean, cues: [{ t: 10.35, what: 'break', at: [3.4, 25.8, 17], energy: 0.4, dust: 0 }], blocks: [{ at: [3.4, 25.8, 18.4], half: [0.1, 1.8, 3.4], look: 'wall', surface: 'drywall' }] },
    ruin,
    {
      id: 'next', at: at(0, 0, -GAP - 8), keys: [],
      blocks: [
        { at: [0, 10.25, 0], half: [9, 10.25, 8], look: 'facade' },
        { at: [0, NEXT - 0.3, 0], half: [9, 0.3, 8], look: 'floor', surface: 'carpet', torn: ['z1'], litter: true },
        { at: [0, NEXT + 3.9, 0], half: [9, 0.3, 8], look: 'floor', torn: ['z1'] },
        { at: [0, NEXT + 7.2, -1], half: [9, 3, 7], look: 'facade' },
        ...[-5, 5].flatMap((x) => [-3, 4].map((z) => ({ at: [x, NEXT + 1.8, z] as Vec3, half: [0.28, 1.8, 0.28] as Vec3 }))),
        ...[-8.85, 8.85].map((x) => ({ at: [x, NEXT + 1.8, 0] as Vec3, half: [8, 1.8, 0.15] as Vec3, yaw: QUARTER, look: 'window' as const })),
        { at: [0, NEXT + 1.8, -7.85], half: [9, 1.8, 0.15], look: 'window' },
      ],
      // One of them has come half out of the ceiling at the torn edge, and goes on swinging in the wind.
      swings: [...[-3, 3].map((x) => ({ model: 'lamp' as const, at: [x, NEXT + 3.25, 1] as Vec3 })), { model: 'lamp', at: [-2.2, NEXT + 3.3, 7.7], yaw: 0.5 }],
      loose: [{ model: 'desk', at: [-6, NEXT, -2], half: [0.8, 0.38, 0.38], yaw: 0.7 }, { model: 'chair', at: [-4.6, NEXT, -4], half: [0.25, 0.5, 0.25], yaw: 2 }, { model: 'desk', at: [6.4, NEXT, -5], half: [0.8, 0.38, 0.38], yaw: 1.4 }, { model: 'cabinet', at: [8.4, NEXT, 1], half: [0.24, 0.66, 0.31], yaw: QUARTER }],
    },
  ],
  edges: [{ id: 'lip', on: 'next', a: [-8, NEXT, 8], b: [8, NEXT, 8], out: [0, 1], hand: 'aadin', reach: 2.4 }],
  // The wind that comes before the dust throws them off their feet, away from the edge.
  lines: [{ id: 'gust', kind: 'sweep', on: 'next', points: [[0, NEXT, 6.7], [1.9, NEXT, 4.4]], speed: 6, width: 6 }],
};
const man = (unit: 'levy' | 'manAtArms' | 'spearman', x: number, z: number, group = 'men', yaw = 0): Action => ({ spawn: { unit, at: at(x, FLOOR, z), yaw, count: 1, fixed: true, group, pose: 'guard' } });
const room = { on: 'tower', at: [0, 25.4, 1] as Vec3 };

export const tower_: Mission = {
  id: 'yard-tower', start: at(0, FLOOR, 17.6), yaw: 0,
  weapons: ['carbine', 'pumpShotgun', 'pistol'],
  areas: {
    room: polygon([[FOOT[0] - 8, FOOT[2]], [FOOT[0] + 8, FOOT[2]], [FOOT[0] + 8, FOOT[2] + 22], [FOOT[0] - 8, FOOT[2] + 22]], FOOT[1] + FLOOR, 3),
    ledge: polygon([[FOOT[0] - 9, FOOT[2] - GAP - 16], [FOOT[0] + 9, FOOT[2] - GAP - 16], [FOOT[0] + 9, FOOT[2] - GAP], [FOOT[0] - 9, FOOT[2] - GAP]], FOOT[1] + NEXT, 1.5),
    around: { center: FOOT, radius: 60 },
  },
  course,
  setup: [
    { weather: 'clear', hour: 16.6 }, { person: 'aadin', kind: 'student', at: at(0.5, NEXT, -GAP - 3) },
    // They stand at the broken front and look over the town. Two are by the pillars.
    man('levy', -3, 2.2), man('spearman', 0.6, 1.8), man('levy', 2.4, 2.6), man('manAtArms', -1.2, 3.4), man('levy', 5.8, 1.9), man('levy', -6.2, 2.3), man('levy', 3.2, 5.6), man('spearman', -1, 7.4),
    man('levy', -4.6, 6, 'cling'), man('levy', 4.6, 11.4, 'cling'),
  ],
  objectives: [],
  acts: [{
    id: 'floor', region: ['around'], beacon: null, quiet: true, done: () => false,
    big: {
      place: 'room',
      steps: [
        { id: 'warning', matters: { ...room, half: [7, 2.6, 6], pull: 0.35, wider: 0, back: 0 }, lost: 30, stand: [0, -1.6, 1.6, -3].map((x) => ({ on: 'tower', at: [x, FLOOR, 16.5] as Vec3 })), actions: [{ piece: 'tower', do: 'start' }, { piece: 'partition', do: 'start' }], men: 'busy' },
        // Somebody stops talking and looks up. Then all of them see what runs along the floor.
        { id: 'they look up', after: 4.6, matters: { on: 'tower', at: [0, 27.3, 8], half: [4, 0.4, 3], pull: 0.3, wider: 2, back: 0 }, men: 'look' },
        { id: 'the crack', after: 1.7, matters: { on: 'tower', at: [0.4, 24.2, 7], half: [1.4, 0.3, 6], pull: 0.65, wider: 3, back: 0 }, men: 'look' },
        { id: 'first hit', after: 4.1, matters: { ...room, half: [7, 2.8, 7], pull: 0.55 }, actions: [{ group: 'men', pose: 'join' }] },
        { id: 'second hit', after: 3.2, stand: [0, -1.4, 1.4, -2.8].map((x) => ({ on: 'tower', at: [x, FLOOR, 15] as Vec3 })), matters: { ...room, half: [7, 2.8, 7], pull: 0.55, wider: 7 }, men: 'busy' },
        { id: 'slide', after: 3.1, stand: [0, -1.4, 1.4, -2.8].map((x) => ({ on: 'tower', at: [x, FLOOR, 13.5] as Vec3 })), matters: { on: 'next', at: [0, NEXT + 0.95, 7.4], half: [5, 0.8, 0.5], pull: 0.7, wider: 10, back: 0.5 }, men: 'busy' },
        { id: 'fall', after: 1, when: (c) => c.inside('ledge'), atMost: 12, matters: { at: at(0, 23.6, -14.2), half: [6, 2.6, 0.4], pull: 1, wider: 10, back: 0.2 }, stand: [0, -2, 2, 4].map((x) => ({ on: 'next', at: [x, NEXT, 5.6] as Vec3 })), actions: [{ piece: 'tower', do: 'then' }] },
        { id: 'dust', after: 4.1, matters: { at: at(0, 24, 2), half: [6, 5, 5], pull: 0.8, wider: 4 }, actions: [{ sweep: 'gust' }, { signal: 'dust/wave' }, { piece: 'ruin', do: 'start', in: 0.8 }] },
        { id: 'look back', after: 3.4, matters: { at: at(-1, 17.4, -6), half: [6, 2.6, 4], pull: 0.8, wider: 8, back: 0.5 }, lasts: 4 },
      ],
    },
  }],
};

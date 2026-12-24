import type { CourseDef, Key, Loose } from '../../../src/shared/course.ts';
import type { Action, Mission } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The first example of a big moment, to be copied from: the seventh floor of an office tower that leans over until its
// neighbour is within a jump. After the collapsing hotel in Uncharted 2. Never shown to players. ?mission=yard-tower

/** Foot of the tower's front, 14.5 m from the neighbour. Everything below is in metres from here. */
const FOOT: Vec3 = [1458, -37.1, -248], GAP = 14.5, FLOOR = 24, NEXT = 20.5;
const at = (x: number, y: number, z: number): Vec3 => [FOOT[0] + x, FOOT[1] + y, FOOT[2] + z];
const QUARTER = Math.PI / 2;

const desks: Loose[] = [
  ...[-5.6, -2.3, 2.3, 5.6].flatMap((x, i): Loose[] => [3.6, 8.2, 12.8].flatMap((z, k): Loose[] => [
    { model: 'desk', at: [x, FLOOR, z + (i % 2) * 0.7], half: [0.8, 0.38, 0.38], yaw: (i + k) % 3 ? 0 : 0.2, grip: 0.24 + ((i * 3 + k) % 4) * 0.03 },
    { model: 'chair', at: [x + 0.2, FLOOR, z + 1 + (i % 2) * 0.7], half: [0.25, 0.5, 0.25], yaw: i + k * 2, grip: 0.12 + (k % 2) * 0.04 },
  ])),
  { model: 'cabinet', at: [-7.3, FLOOR, 6.2], half: [0.24, 0.66, 0.31], yaw: -QUARTER, grip: 0.3 }, { model: 'cabinet', at: [-7.3, FLOOR, 6.9], half: [0.24, 0.66, 0.31], yaw: -QUARTER, grip: 0.33 },
  { model: 'cabinet', at: [7.3, FLOOR, 14.5], half: [0.24, 0.66, 0.31], yaw: QUARTER, grip: 0.31 }, { model: 'copier', at: [6.9, FLOOR, 16.4], half: [0.42, 0.5, 0.35], yaw: QUARTER, grip: 0.2 },
  { model: 'sofa', at: [-3.8, FLOOR, 18.6], half: [0.95, 0.42, 0.42], grip: 0.27 },
];
// Each step is bigger than the last, with a breath between them in which something still creeps.
const lean: Key[] = [
  { t: 0.6, turn: [0, -0.012, 0], ease: 'fall' }, { t: 3.6, turn: [0, -0.02, 0], ease: 'linear' },
  { t: 4.3, turn: [0, -0.15, 0.03], ease: 'fall' }, { t: 7.4, turn: [0, -0.18, 0.02], ease: 'linear' },
  { t: 8.6, turn: [0, -0.39, -0.03], ease: 'fall' }, { t: 11.2, turn: [0, -0.43, -0.02], ease: 'linear' },
  { t: 11.9, turn: [0, -0.47, 0], ease: 'fall' }, { t: 17, turn: [0, -0.5, 0], ease: 'linear' },
  { t: 20.6, turn: [0.05, -0.66, 0.1], move: [0, -36, 4], ease: 'fall' },
];
const course: CourseDef = {
  pit: FOOT[1] + 5,
  pieces: [
    {
      id: 'tower', at: FOOT,
      blocks: [
        { at: [0, 11.6, 11], half: [8, 11.6, 11], look: 'facade' },
        { at: [0, 23.7, 11], half: [8, 0.3, 11], look: 'floor', surface: 'carpet', torn: ['z0'] },
        { at: [0, 27.9, 11], half: [8, 0.3, 11], look: 'floor', torn: ['z0'] },
        { at: [0, 32.2, 12], half: [8, 4, 10], look: 'facade' },
        ...[-4, 4].flatMap((x) => [5.5, 11, 16.5].map((z) => ({ at: [x, 25.8, z] as Vec3, half: [0.28, 1.8, 0.28] as Vec3 }))),
        ...[-7.85, 7.85].map((x) => ({ at: [x, 25.8, 11] as Vec3, half: [11, 1.8, 0.15] as Vec3, yaw: QUARTER, look: 'window' as const })),
        ...[-6.4, 6.4].map((x) => ({ at: [x, 25.8, 0.2] as Vec3, half: [1.6, 1.8, 0.15] as Vec3, look: 'window' as const })),
        { at: [0, 25.8, 21.85], half: [8, 1.8, 0.15], look: 'wall' },
      ],
      loose: desks,
      keys: lean,
      cues: [
        { t: 0, what: 'creak', at: [0, 27.5, 9], energy: 0.4 }, { t: 0.6, what: 'crack', at: [-5, 27.4, 4], energy: 0.35 }, { t: 2.4, what: 'creak', at: [3, 27.5, 6], energy: 0.5 },
        { t: 3.6, what: 'crack', at: [4, 24.2, 5.5], energy: 0.45 }, { t: 4.3, what: 'hit', at: [0, 24.2, 1], energy: 0.7 }, { t: 6, what: 'creak', at: [-2, 27.5, 8], energy: 0.6 },
        { t: 7.4, what: 'crack', at: [0, 24.1, 14], energy: 0.6 }, { t: 8.6, what: 'hit', at: [0, 24.2, 0], energy: 0.95 }, { t: 10, what: 'crack', at: [-4, 27.4, 11], energy: 0.5 },
        { t: 11.9, what: 'hit', at: [0, 28, 0], energy: 0.8 }, { t: 14, what: 'creak', at: [0, 24, 2], energy: 0.8 }, { t: 15.8, what: 'crack', at: [2, 24, 0], energy: 0.6 },
        { t: 17, what: 'hit', at: [0, 3, 0], energy: 1 }, { t: 18.4, what: 'hit', at: [0, 20, 0], energy: 1 }, { t: 19.6, what: 'hit', at: [0, 28, 4], energy: 1 }, { t: 20.6, what: 'break', at: [0, 34, 6], energy: 1 },
      ],
    },
    // A wall beside the player that does not survive the first hit: nothing here is safe.
    { id: 'partition', at: FOOT, keys: lean, cues: [{ t: 4.3, what: 'break', at: [3.4, 25.8, 17], energy: 0.4 }], blocks: [{ at: [3.4, 25.8, 18.4], half: [0.1, 1.8, 3.4], look: 'wall', surface: 'drywall' }] },
    {
      id: 'next', at: at(0, 0, -GAP - 8), keys: [],
      blocks: [
        { at: [0, 9.8, 0], half: [9, 9.8, 8], look: 'facade' },
        { at: [0, 20.2, 0], half: [9, 0.3, 8], look: 'floor', surface: 'carpet', torn: ['z1'] },
        { at: [0, 24.4, 0], half: [9, 0.3, 8], look: 'floor', torn: ['z1'] },
        { at: [0, 27.7, -1], half: [9, 3, 7], look: 'facade' },
        ...[-5, 5].flatMap((x) => [-3, 4].map((z) => ({ at: [x, 22.3, z] as Vec3, half: [0.28, 1.8, 0.28] as Vec3 }))),
        ...[-8.85, 8.85].map((x) => ({ at: [x, 22.3, 0] as Vec3, half: [8, 1.8, 0.15] as Vec3, yaw: QUARTER, look: 'window' as const })),
        { at: [0, 22.3, -7.85], half: [9, 1.8, 0.15], look: 'window' },
      ],
      loose: [{ model: 'desk', at: [-6, NEXT, -2], half: [0.8, 0.38, 0.38], yaw: 0.7 }, { model: 'chair', at: [-4.6, NEXT, -4], half: [0.25, 0.5, 0.25], yaw: 2 }, { model: 'desk', at: [6.4, NEXT, -5], half: [0.8, 0.38, 0.38], yaw: 1.4 }, { model: 'cabinet', at: [8.4, NEXT, 1], half: [0.24, 0.66, 0.31], yaw: QUARTER }],
    },
    {
      // Their marksmen stand on what is left of a stair tower beside it.
      id: 'stairs', at: at(-17, 0, -GAP - 6), keys: [],
      blocks: [{ at: [0, 9.5, 0], half: [3.5, 9.5, 4], look: 'facade' }, { at: [0, 19.2, 0], half: [3.5, 0.2, 4], torn: ['x1', 'z1'] }, { at: [-3.3, 20.6, 0], half: [0.2, 1.2, 4], look: 'brick' }],
    },
  ],
  edges: [{ id: 'lip', on: 'next', a: [-8, NEXT, 8], b: [8, NEXT, 8], out: [0, 1], hand: 'aadin', reach: 2.4 }],
};
const man = (unit: 'levy' | 'manAtArms' | 'spearman' | 'crossbowman', x: number, y: number, z: number): Action => ({ spawn: { unit, at: at(x, y, z), yaw: Math.PI, count: 1, fixed: true, group: 'yard' } });

export const tower: Mission = {
  id: 'yard-tower', start: at(0, FLOOR, 16.5), yaw: 0,
  weapons: ['carbine', 'pumpShotgun', 'pistol'],
  areas: { here: { center: at(0, FLOOR, 0), radius: 60 } },
  course,
  setup: [{ weather: 'clear', hour: 16.6 }, { person: 'aadin', kind: 'neighbour', at: at(0.5, NEXT, -GAP - 3) }],
  objectives: [{
    id: 'yard-tower', kind: 'survive', seconds: 100000,
    start: [
      man('levy', -3.4, FLOOR, 2.6), man('levy', 0.2, FLOOR, 4), man('spearman', 3.4, FLOOR, 2.4), man('manAtArms', 1.6, FLOOR, 6.4), man('levy', -1.2, FLOOR, 7), man('levy', -6.6, FLOOR, 4.6), man('levy', 6.4, FLOOR, 8),
      man('levy', -4.6, FLOOR, 9.6), man('spearman', 4.4, FLOOR, 10), man('levy', -0.4, FLOOR, 1.6), man('levy', 2.6, FLOOR, 1.4),
      man('crossbowman', -16, 19.4, -GAP - 3.4), man('crossbowman', -18, 19.4, -GAP - 4), man('crossbowman', -16.6, 19.4, -GAP - 6),
      { alert: true },
    ],
    triggers: [{ after: 5, actions: [{ piece: 'tower', do: 'start' }, { piece: 'partition', do: 'start' }, { gaze: { on: 'tower', at: [0, FLOOR + 1.4, 0], pull: 0.35 } }] }],
    update(c) {
      const t = c.piece('tower'), once = (key: string, when: boolean, ...actions: Action[]) => {
        if (!when || c.counters[key]) return;
        c.counters[key] = 1;
        for (const a of actions) c.act(a);
      };
      const over = c.players.some((p) => p.health > 0 && p.position[1] > FOOT[1] + NEXT - 0.5 && p.position[2] < FOOT[2] - GAP);
      once('gaze/next', t > 7.6, { gaze: { at: at(0, NEXT + 0.6, -GAP - 1), pull: 0.6, wider: 9, back: 0.5 } });
      once('gaze/back', over, { gaze: { on: 'tower', at: [0, 30, 6], pull: 1, wider: 7, back: 0.6 } });
      once('gaze/dust', over && t > 20.6, { gaze: { at: at(0, 8, 6), pull: 0.5, wider: 3 } });
      once('gaze/end', over && t > 27, { gaze: null });
    },
  }],
};

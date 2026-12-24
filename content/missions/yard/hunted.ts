import type { Block, CourseDef } from '../../../src/shared/course.ts';
import type { Mission } from '../../../src/sim/mission.ts';
import { polygon } from '../../../src/sim/region.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// A big moment in which nothing collapses, to be copied from: they are right behind him, he gets into a store, holds his
// breath while two of them search it, and then holds the door until help comes. Never shown to players. ?mission=yard-hunted

/** The middle of the store's threshold. Everything below is in metres from here, and he comes running towards -z. */
const HERE: Vec3 = [1452, -37.1, -286];
const at = (x: number, y: number, z: number): Vec3 => [HERE[0] + x, HERE[1] + y, HERE[2] + z];
const QUARTER = Math.PI / 2;
const wall = (x: number, z: number, half: number, turned = false): Block => ({ at: [x, 1.5, z], half: [half, 1.5, 0.12], yaw: turned ? QUARTER : 0, look: 'brick', surface: 'brick' });
/** Boards on both sides of a thin back: nobody sees or walks through it, and it does not look like a wall. */
const shelf = (x: number, z: number): Block[] => [
  { at: [x, 1, z], half: [0.03, 1, 1.9], look: 'wood', surface: 'wood' },
  ...[0.12, 0.75, 1.38, 1.97].map((y): Block => ({ at: [x, y, z], half: [0.35, 0.03, 1.9], look: 'wood', surface: 'wood' })),
  ...[-1.87, 0, 1.87].map((d): Block => ({ at: [x, 1, z + d], half: [0.35, 1, 0.03], look: 'steel', surface: 'metal' })),
  ...[[-1.3, 0.36, 0.2], [-0.5, 0.99, 0.2], [0.6, 0.33, 0.17], [1.2, 1.58, 0.16], [1.3, 0.96, 0.17]].map(([d, y, h]): Block => ({ at: [x, y, z + d], half: [0.28, h, 0.3], look: 'wood', surface: 'wood' })),
];

const course: CourseDef = {
  pieces: [
    {
      id: 'store', at: HERE, keys: [],
      blocks: [
        wall(-3.3, 0, 2.7), wall(3.3, 0, 2.7), wall(0, -11, 6), wall(-6, -5.5, 5.5, true), wall(6, -5.5, 5.5, true), { at: [0, 2.7, 0], half: [0.62, 0.3, 0.12], look: 'brick' },
        { at: [0, 3.15, -5.5], half: [6.3, 0.15, 5.8], look: 'floor' }, { at: [0, 0, -5.5], half: [5.9, 0.03, 5.4] },
        ...shelf(-2.3, -3.4), ...shelf(2.3, -3.4), ...shelf(-2.3, -8.6), ...shelf(2, -8.6),
        // What he hides behind. Their eyes go over it, and he is lower.
        { at: [5.02, 0.6, -8], half: [0.92, 0.6, 0.4], look: 'wood', surface: 'wood' }, { at: [4.16, 0.6, -9], half: [0.06, 0.6, 0.6], look: 'wood', surface: 'wood' },
      ],
      dress: [{ model: 'crate', at: [-5.2, 0, -9.9] }, { model: 'crate', at: [-4.3, 0, -10.2], yaw: 0.4 }, { model: 'barrel', at: [-5.3, 0, -8.7] }, { model: 'barrel', at: [-5.2, 0, -7.9] }, { model: 'crate', at: [5.1, 0, -1.2], yaw: 0.2 }, { model: 'desk', at: [-4.4, 0, -1.3], yaw: 0.1 }],
      swings: [{ model: 'lamp', at: [0, 2.9, -3] }, { model: 'lamp', at: [0, 2.9, -7.5] }],
    },
    // It opens inwards, towards whoever leans on it.
    { id: 'door', at: at(-0.6, 0, 0), hinge: 1.6, keys: [], blocks: [{ at: [0.6, 1.18, 0], half: [0.6, 1.18, 0.05], look: 'wood', surface: 'wood' }] },
    // Things in the way of somebody who runs.
    { id: 'yard', at: HERE, keys: [], blocks: [[-3, 14], [2.6, 20], [-1.5, 28], [4, 33], [-4.4, 38], [1, 42]].map(([x, z]): Block => ({ at: [x, 0.5, z], half: [1.5, 0.5, 0.6], yaw: x * 0.3, look: 'wood', surface: 'wood' })) },
  ],
};

export const hunted: Mission = {
  id: 'yard-hunted', start: at(0, 0, 50), yaw: Math.PI,
  weapons: [], sidearm: false,
  areas: {
    lot: polygon([[HERE[0] - 40, HERE[2] - 20], [HERE[0] + 40, HERE[2] - 20], [HERE[0] + 40, HERE[2] + 60], [HERE[0] - 40, HERE[2] + 60]], HERE[1], 4),
    inside: polygon([[HERE[0] - 5.8, HERE[2] - 10.8], [HERE[0] + 5.8, HERE[2] - 10.8], [HERE[0] + 5.8, HERE[2] - 1], [HERE[0] - 5.8, HERE[2] - 1]], HERE[1], 2.5),
    corner: { center: at(4.4, 0, -8), radius: 2.2, height: 2 },
  },
  course,
  setup: [
    { piece: 'door', do: 'open' },
    { weather: 'overcast', hour: 17.2 },
    { spawn: { unit: 'manAtArms', at: at(0, 0, 58), count: 5, group: 'hunters', fixed: true } }, { spawn: { unit: 'levy', at: at(-14, 0, 14), count: 2, group: 'seekers', fixed: true, pose: 'talk' } },
  ],
  objectives: [],
  acts: [{
    id: 'hunted', region: ['lot'], beacon: (c) => (c.big === 'run' || c.big === 'quiet' || c.big === 'door' ? 'inside' : null), quiet: true, done: (c) => c.big === 'over',
    big: {
      place: at(0, 0, 50),
      steps: [
        // He sees who is coming before he has them behind him.
        { id: 'they come', men: 'busy', matters: { at: at(0, 1.1, 55.5), half: [2.4, 1, 1], pull: 1 }, stand: [0, 1.4, -1.4, 2.8].map((x) => at(x, 0, 50)) },
        { id: 'run', after: 2.8, play: { kind: 'chase', group: 'hunters', to: 'inside', gap: [1.7, 4.5] }, matters: { at: at(0, 1.7, 0), half: [6, 1.7, 0.4], pull: 0.7, wider: 6 }, stand: [0, 1.4, -1.4, 2.8].map((x) => at(x, 0, 50)) },
        { id: 'quiet', play: { kind: 'hide', group: 'seekers', place: 'inside', path: [at(0, 0, -5.9), at(2.9, 0, -6.2), at(2.85, 0, -8.2), at(2.9, 0, -6.2), at(0, 0, -5.9), at(0, 0, 3)] }, after: 0, matters: { at: at(3, 1.4, -7.6), half: [0.6, 0.5, 0.4], pull: 0.6, wider: 4 }, stand: [[4.62, -8.9], [5.3, -9], [4.65, -9.6], [5.4, -9.8]].map(([x, z]) => at(x, 0, z)), actions: [{ group: 'hunters', pose: 'flee' }] },
        { id: 'door', play: { kind: 'hold', door: 'door', seconds: 16, group: 'mob' }, after: 0, actions: [{ group: 'seekers', pose: 'flee' }, { spawn: { unit: 'levy', at: at(-13, 0, 7), count: 6, group: 'mob', fixed: true } }], matters: { at: at(0, 1.3, 0), half: [1.8, 1.3, 0.3], pull: 0.9, wider: 6 }, lost: 7, stand: [[0, -1.2], [0.8, -1.6], [-0.8, -1.6], [0, -2.4]].map(([x, z]) => at(x, 0, z)) },
        { id: 'silence', after: 0, matters: { at: at(0, 1.4, 0), half: [2.4, 1.3, 0.3], pull: 0.9, wider: 6 }, men: 'flee', actions: [{ group: 'mob', pose: 'flee' }], lasts: 8 },
      ],
    },
  }],
};

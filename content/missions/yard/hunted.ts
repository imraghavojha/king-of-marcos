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
const shelf = (x: number, z: number): Block => ({ at: [x, 1, z], half: [0.35, 1, 1.9], look: 'wood', surface: 'wood' });

const course: CourseDef = {
  pieces: [
    {
      id: 'store', at: HERE, keys: [],
      blocks: [
        wall(-3.3, 0, 2.7), wall(3.3, 0, 2.7), wall(0, -11, 6), wall(-6, -5.5, 5.5, true), wall(6, -5.5, 5.5, true), { at: [0, 2.7, 0], half: [0.62, 0.3, 0.12], look: 'brick' },
        { at: [0, 3.15, -5.5], half: [6.3, 0.15, 5.8], look: 'floor' }, shelf(-2.3, -4.2), shelf(2.3, -4.2), shelf(-2.3, -8), shelf(2.6, -8.2),
      ],
      dress: [{ model: 'crate', at: [-5.2, 0, -9.9] }, { model: 'crate', at: [-4.3, 0, -10.2], yaw: 0.4 }, { model: 'barrel', at: [5, 0, -9.8] }, { model: 'barrel', at: [4.3, 0, -10.2] }, { model: 'crate', at: [5.1, 0, -1.2], yaw: 0.2 }, { model: 'desk', at: [-4.4, 0, -1.3], yaw: 0.1 }],
      swings: [{ model: 'lamp', at: [0, 2.9, -3] }, { model: 'lamp', at: [0, 2.9, -7.5] }],
    },
    // It opens inwards, towards whoever leans on it.
    { id: 'door', at: at(-0.6, 0, 0), hinge: 1.6, keys: [], blocks: [{ at: [0.6, 1.18, 0], half: [0.6, 1.18, 0.05], look: 'wood', surface: 'wood' }] },
    // Things in the way of somebody who runs.
    { id: 'yard', at: HERE, keys: [], blocks: [[-3, 14], [2.6, 20], [-1.5, 28], [4, 33], [-4.4, 38], [1, 42]].map(([x, z]): Block => ({ at: [x, 0.5, z], half: [1.5, 0.5, 0.6], yaw: x * 0.3, look: 'wood', surface: 'wood' })) },
  ],
};

export const hunted: Mission = {
  id: 'yard-hunted', start: at(0, 0, 50), yaw: 0,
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
    { spawn: { unit: 'manAtArms', at: at(0, 0, 61), count: 5, group: 'hunters', fixed: true } }, { spawn: { unit: 'levy', at: at(-14, 0, 14), count: 2, group: 'seekers', fixed: true, pose: 'talk' } },
  ],
  objectives: [],
  acts: [{
    id: 'hunted', region: ['lot'], beacon: 'inside', quiet: true, done: (c) => c.big === 'over',
    big: {
      place: at(0, 0, 50),
      steps: [
        { id: 'run', play: { kind: 'chase', group: 'hunters', to: 'inside', gap: [2.4, 6] }, matters: { at: at(0, 1.4, 0), half: [1.4, 1.4, 0.4], pull: 0.35, wider: 9 }, stand: [0, 1.4, -1.4, 2.8].map((x) => at(x, 0, 50)) },
        { id: 'quiet', play: { kind: 'hide', group: 'seekers', place: 'inside', path: [at(0, 0, 1.6), at(0, 0, -3.5), at(3.7, 0, -6.4), at(0, 0, -9.8), at(-4, 0, -6), at(0, 0, 3)] }, after: 0, matters: { at: at(0, 1.2, -3), half: [1, 1.2, 2], pull: 0.45, wider: 0, back: -0.6 }, stand: [[4.6, -9], [4.8, -7.8], [3.6, -9.4], [5, -6.8]].map(([x, z]) => at(x, 0, z)), actions: [{ group: 'hunters', pose: 'flee' }] },
        { id: 'door', play: { kind: 'hold', door: 'door', seconds: 16, group: 'hunters' }, after: 0, matters: { at: at(0, 1.3, 0), half: [0.8, 1.3, 0.3], pull: 0.8, wider: 4 }, stand: [[0, -1.2], [0.8, -1.6], [-0.8, -1.6], [0, -2.4]].map(([x, z]) => at(x, 0, z)) },
        { id: 'silence', after: 0, matters: { at: at(0, 1.4, 0), half: [1, 1.4, 0.4], pull: 0.4 }, men: 'flee', lasts: 5 },
      ],
    },
  }],
};

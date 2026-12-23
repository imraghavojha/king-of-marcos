import type { Mission } from '../../src/sim/mission.ts';
import { polygon } from '../../src/sim/region.ts';

export default {
  id: 'example',
  start: [0, 0.2, 0],
  weapons: [],
  contingent: 'pilgrims',
  objectives: [],
  areas: {
    house: { center: [0, 1.5, 0], radius: 9, height: 2 },
    yard: polygon([[-60, -110], [60, -110], [60, 12], [-60, 12]], 1.5, 4),
    field: polygon([[-60, -230], [60, -230], [60, -110], [-60, -110]], 1.5, 4),
    door: { center: [0, 0.2, 5], radius: 1.5 },
    shed: { center: [-30, 0, -50], radius: 3 },
    gate: { center: [0, 0, -106], radius: 6 },
    chapel: { center: [20, 0, -215], radius: 6 },
  },
  setup: [{ weather: 'fog', hour: 6.7 }, { reward: 'huntingRifle', at: 'shed' }],
  props: [{ id: 'winch', at: 'gate', via: 'use', radius: 3, work: 20, actions: [{ signal: 'gate/open' }] }],
  acts: [
    {
      id: 'home',
      region: ['house'],
      beacon: 'door',
      quiet: true,
      pace: 'walk',
      beats: [
        { id: 'bell', when: (c) => c.elapsed > 20, actions: [{ signal: 'bell' }] },
        { id: 'riders', gap: 3, when: (c) => !!c.looks('gate', 130), actions: [{ line: 'riders', speaker: 'aadin' }] },
      ],
      settle: [{ weather: 'overcast', hour: 7 }],
      done: (c) => c.inside('door'),
    },
    {
      id: 'yard',
      goal: 'Open the gate',
      region: ['yard'],
      beacon: 'gate',
      arrive: [{ weather: 'overcast', hour: 7 }],
      population: [
        { id: 'fire', kind: 'camp', at: [10, 0, -70], count: [5, 7, 9, 11] },
        { id: 'post', kind: 'guard', at: 'gate' },
        { kind: 'patrol', groups: 2 },
        { kind: 'prisoners', at: 'shed', count: 3 },
      ],
      pressure: { limit: 12 },
      beats: [
        { id: 'half', when: (c) => c.work('winch') > 0.5, actions: [{ send: ['cavalry', 'cavalry'], from: 'field', horn: true }] },
      ],
      nudge: (c) => (c.near('gate', 25) ? [{ line: 'winch', speaker: 'mohit' }] : [{ line: 'gate', speaker: 'mohit' }]),
      settle: [{ setProp: 'winch', active: false }],
      done: (c) => c.used('winch'),
    },
    {
      id: 'field',
      goal: 'The chapel',
      region: ['field'],
      beacon: 'chapel',
      breath: 35,
      population: [{ id: 'last', kind: 'guard', at: 'chapel', count: 4 }],
      done: (c) => c.inside('chapel'),
    },
  ],
} satisfies Mission;

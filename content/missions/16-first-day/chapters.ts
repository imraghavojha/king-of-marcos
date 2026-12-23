import type { Objective } from '../../../src/sim/mission.ts';
import { truce } from './roof.ts';
import { inNorthwestTower } from './places.ts';

export const reversal: Objective[] = [
  {
    id: 'Lift the wounded bearer',
    kind: 'interact',
    area: 'foyer',
    checkpoint: true,
    start: [{ person: 'boy', kind: 'wounded', at: 'foyer', hideAt: 'shelter' }, { signal: 'hall/red-hand' }],
    finish: [{ person: 'boy', mode: 'carry' }],
  },
  {
    id: 'Take him down alive',
    kind: 'reach',
    area: 'booth',
    start: [{ signal: 'hall/turn-back' }, { group: 'guide', pose: 'sit' }],
    triggers: [
      { enter: 'south', actions: [{ signal: 'host/split' }, { spawn: { unit: 'hookman', at: 'fork', fixed: true } }] },
    ],
    finish: [{ person: 'boy', mode: 'hide' }, { signal: 'bus/blanket' }, { reward: 'heal', at: 'booth' }],
  },
  {
    id: 'Circle to the east',
    kind: 'reach',
    area: 'east',
    start: [
      { signal: 'hill/south-closed' },
      { spawn: { unit: 'pavise', at: 'bend', fixed: true } },
      { spawn: { unit: 'dog', at: 'regroup', count: 2 } },
    ],
  },
  {
    id: 'Get past the lances',
    kind: 'reach',
    area: 'service',
    checkpoint: true,
    start: [
      { spawn: { unit: 'spearman', at: 'bend', count: 3 } },
      { spawn: { unit: 'crossbowman', at: 'service', fixed: true } },
    ],
    finish: [{ signal: 'hill/fallen-lances' }],
  },
  {
    id: 'Open the west entrance',
    kind: 'interact',
    area: 'west',
    start: [{ signal: 'hall/lock' }, { reward: 'ammo', at: 'west' }],
  },
  {
    id: 'Enter the west foyer',
    checkpoint: true,
    kind: 'reach',
    area: 'arch',
    start: [
      { spawn: { unit: 'knight', at: 'eastStair', fixed: true } },
      { spawn: { unit: 'looter', at: 'hall', fixed: true } },
    ],
  },
];
export const attic: Objective[] = [
  {
    id: 'Find the lecture room',
    kind: 'interact',
    area: 'lecture',
    start: [{ signal: 'hall/torn-lectern' }, { spawn: { unit: 'lantern', at: 'westOffice', fixed: true } }],
  },
  { id: 'Take the attic stair', kind: 'reach', area: 'atticStair', finish: [{ signal: 'hall/stair-falls' }] },
];
export const towers: Objective[] = [
  {
    id: 'Climb the northwest tower',
    kind: 'interact',
    area: 'northwest',
    start: [
      { signal: 'roof/batten' },
      { setProp: 'roof/return-cord', active: true },
      { spawn: { unit: 'climber', at: 'westTower', fixed: true } },
    ],
  },
  {
    id: 'Cross the catwalk',
    kind: 'reach',
    area: 'walk',
    // The northwest lookout and catwalk are separate structures. Show
    // the steel stair below the lookout until someone reaches the nave.
    update(c) {
      const inTower = c.players.every((p) => !p.health || inNorthwestTower(p.position));
      c.act({ target: inTower ? 'steelFoot' : 'walk' });
    },
    start: [
      { setProp: 'roof/return-cord', active: false },
      { signal: 'roof/split' },
      { spawn: { unit: 'hookman', at: 'studio', fixed: true } },
    ],
  },
  {
    id: 'Loose the southeast line',
    kind: 'interact',
    area: 'southeast',
    start: [
      { setProp: 'roof/anchor', active: true },
      { signal: 'roof/guy' },
      { spawn: { unit: 'knight', at: 'dormerEast', fixed: true } },
    ],
    finish: [{ signal: 'roof/hatch' }],
  },
  {
    id: 'Return to the catwalk',
    start: [{ setProp: 'roof/anchor', active: false }],
    kind: 'reach',
    area: 'walk',
    finish: [{ ladder: 1, state: 'enable' }],
  },
];

export const morning: Objective[] = [
  {
    id: 'Meet the first bus',
    kind: 'reach',
    area: 'booth',
    update: truce,
    checkpoint: true,
    start: [{ signal: 'class/first-run' }, { person: 'incoming', kind: 'student', at: 'booth' }],
  },
  {
    id: 'Hold the door',
    kind: 'interact',
    area: 'booth',
    update: truce,
    finish: [{ person: 'incoming', mode: 'follow' }, { signal: 'class/backpack' }],
  },
  { id: 'Show her the stairs', kind: 'reach', area: 'south', update: truce, finish: [{ signal: 'class/crossing' }] },
  { id: 'Go in together', kind: 'interact', area: 'southDoors', update: truce, finish: [{ signal: 'class/door' }] },
];

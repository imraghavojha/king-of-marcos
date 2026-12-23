import type { Plan } from './b-pilot.ts';

/** What the bots do in each beat beyond walking to its marker. Shared by b-runs.ts and the browser check b-eye.js. */
export const plans: Record<number, Plan> = {
  6: {
    'Get inside': { go: ['front', 'dock', 'passage'] },
    'Open the pens': { props: ['cell/NW', 'cell/SW', 'cell/NE', 'cell/SE'] },
    'Hold the west side': { shoot: 'winch' },
    'Carry him to the lockers': {},
  },
  7: {
    'Pick a crossing': { go: ['northBridge', 'southBridge'] },
    'Pull the first pin': { props: ['dam/1'] },
    'Pull the middle pin': { props: ['dam/2'], stand: [428.4, -41.31, 155.8] },
    'Pull the last pin': { props: ['dam/3'] },
    'Get off the riverbed': { go: ['eastSteps', 'westSteps'] },
  },
  8: {
    'Find a way in': { go: ['westDoor', 'northDoor', 'southDoor'] },
    'Survive the first act': { shoot: 'fly/2' },
    'act/one': { go: ['wingR'], shoot: 'fly/0' },
    'act/two': { props: ['lamps'] },
    'act/three': { props: ['lever'] },
  },
  10: { 'Break into the saloon': { props: ['wall/1'] }, 'Break into the taproom': { props: ['wall/2'] }, 'Break into the pub': { props: ['wall/3'] }, 'Break up the trial': { shoot: 'awning' } },
  9: { 'Shoot the trebuchet’s sling': { shoot: 'sling' } },
};

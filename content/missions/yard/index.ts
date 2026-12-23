import type { Mission } from '../../../src/sim/mission.ts';

/** The lot east of the stadium. A place to tune shooting and movement, never shown to players. */
export default {
  id: 'yard', start: [1458.5, -37, -240], yaw: 0,
  weapons: ['pistol', 'pumpShotgun', 'huntingRifle', 'carbine', 'revolver', 'leverAction', 'beltFed', 'grenadeLauncher', 'knife'],
  areas: {
    lot: { center: [1458.5, -37, -262], radius: 40 },
    far: { center: [1458.5, -37, -300], radius: 14 },
    left: { center: [1430, -37, -275], radius: 8 },
  },
  setup: [{ weather: 'clear', hour: 8.2 }],
  objectives: [
    {
      id: 'yard', kind: 'survive', seconds: 100000,
      start: [{ alert: true }, { spawn: { at: 'far', unit: 'levy', count: 24 } }, { spawn: { at: 'far', unit: 'manAtArms', count: 10 } }],
      triggers: [
        { after: 25, actions: [{ spawn: { at: 'left', unit: 'levy', count: 16 } }, { spawn: { at: 'far', unit: 'crossbowman', count: 5 } }] },
        { after: 55, actions: [{ spawn: { at: 'far', unit: 'knight', count: 3 } }, { spawn: { at: 'left', unit: 'spearman', count: 10 } }] },
      ],
    },
  ],
} satisfies Mission;

import type { Action, Mission } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';

// Twelve men who only stand there, nine metres away, to look at what a push, a shot or a grenade does to a body: ?mission=yard-bodies&body=2. Never shown to players.
// Filmed by tools/characters/physical/army.mjs. Whoever is hurt comes at him, the others go on standing.
const START: Vec3 = [1458.5, -37, -240], MEN: UnitId[] = ['levy', 'manAtArms', 'levy', 'crossbowman', 'levy', 'manAtArms', 'knight', 'levy', 'manAtArms', 'levy', 'levy', 'crossbowman'];
export const bodies: Mission = {
  id: 'yard-bodies', start: START, yaw: 0,
  weapons: ['pistol', 'pumpShotgun', 'huntingRifle', 'grenadeLauncher', 'knife'],
  areas: { here: { center: START, radius: 60 } },
  setup: [{ weather: 'clear', hour: 14 }],
  objectives: [{
    id: 'yard-bodies', kind: 'survive', seconds: 100000,
    start: MEN.map((unit, i): Action => ({ spawn: { unit, at: [START[0] + (i - (MEN.length - 1) / 2) * 1.9, -37, START[2] - 9 - (i % 3) * 0.6], yaw: Math.PI, count: 1, fixed: true, passive: true, group: 'men' } })),
  }],
};

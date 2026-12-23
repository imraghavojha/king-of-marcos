import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

export const start: Vec3 = [912, -36, -474];
export const yaw = 0.73;
export const bearing = 2.044;
const water = (x: number, z: number, radius = 14): Area => ({ center: [x, -38.72, z], radius });
export const areas = {
  booth: { center: [894, -37, -499], radius: 4 },
  landing: { center: [882, -37.7, -518], radius: 3 },
  boat: water(873, -518, 3),
  reeds: water(794, -477),
  shallows: water(706, -432, 13),
  reflection: water(636, -367, 23),
  branch: water(590, -286, 19),
  bend: water(538, -260, 14),
  narrows: water(542, -185, 12),
  mooring: water(565, -142, 7),
  steps: { center: [578, -37, -142], radius: 3.6 },
  lamp: { center: [587, -36, -154], radius: 3 },
  bank: { center: [602, -36, -138], radius: 7 },
  trail: { center: [624, -36, -127], radius: 6 },
} satisfies Record<string, Area>;

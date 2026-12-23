import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

export const start: Vec3 = [907, -36, -480];
export const yaw = 0.73;
export const bearing = 2.044;
const water = (x: number, z: number, radius = 14): Area => ({ center: [x, -38.72, z], radius });
export const areas = {
  booth: { center: [896.57, -36.4, -511.434], radius: 4 },
  terrace: { center: [869.09, -34.18, -557.07], radius: 2.1, height: 1.6 },
  lobby: { center: [849.26, -34.18, -543.68], radius: 2, height: 1.6 },
  exhibit: { center: [844.72, -34.18, -541.36], radius: 1.65, height: 1.6 },
  glassDoor: { center: [850.4, -34.18, -539.44], radius: 1.35, height: 1.1 },
  oldSlip: { center: [854.82, -38.03, -530.23], radius: 2.5, height: 1.5 },
  hallRear: { center: [845.36, -30.75, -550.95], radius: 3 },
  passage: { center: [894, -37, -499], radius: 4 },
  slip: { center: [888, -37.46, -518], radius: 4 },
  shed: water(874, -529, 4),
  patrol: water(730, -435, 6),
  lookout: water(729, -434.5, 1),
  ropeLine: water(736, -454, 8),
  skiff: water(704, -423, 6),
  shadow: water(665, -391, 9),
  vent: water(652, -379, 9),
  thread: water(624, -353, 10),
  drift: water(610, -329, 9),
  point: water(585, -315, 12),
  floats: water(538, -215, 11),
  chain: water(553, -201, 6),
  net: water(543, -166, 9),
  landing: { center: [882, -37.7, -518], radius: 3 },
  boat: water(873, -518, 3),
  reeds: water(794, -477),
  shallows: water(706, -432, 13),
  reflection: water(636, -367, 23),
  branch: water(590, -286, 19),
  bend: water(538, -260, 14),
  narrows: water(542, -185, 12),
  mooring: water(565, -142, 7),
  dock: water(569, -142, 1.4),
  ledge: water(573, -142, 1.4),
  steps: { center: [578, -36.9, -142], radius: 3.6 },
  lamp: { center: [587, -36.7, -154], radius: 3 },
  bank: { center: [602, -36, -138], radius: 7 },
  trail: { center: [624, -36, -127], radius: 6 },
} satisfies Record<string, Area>;
// A posed diver spawns strictly below the plane so water physics owns
// depth immediately, even before its first steering step.
export function below(at: keyof typeof areas): Vec3 {
  const [x, y, z] = areas[at].center;
  return [x, y - 2.3, z];
}

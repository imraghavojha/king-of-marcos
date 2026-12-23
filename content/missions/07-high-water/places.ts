import type { Area } from '../../../src/sim/mission.ts';
import { solid } from '../06-home-court/solid.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// c28484. Foot marks from tools/city/heroes/river-center/PLACES.md and river-hire.
const mark = (center: Vec3, radius = 3, height = 3): Area => ({ center, radius, height });
export const building = 505;
/** One crib for each stage of the breach. The plates and floats above fall with it. */
export const cribs = [108, 109, 110];
export const start: Vec3 = [505, -37.7, 190];
export const areas = {
  hire: mark([481.031, -37.89, 215.165]),
  jackets: mark([482.143, -37.89, 222.43]),
  yard: mark([485.824, -37.77, 209.484]),
  breezeway: mark([510.369, -37.77, 215.045]),
  northBridge: mark([441.59, -40.75, 121.62], 4),
  southBridge: mark([423.41, -40.11, 186.33], 4),
  eastSteps: mark([434.55, -41.34, 164.4]),
  midSteps: mark([444.6, -41.34, 142.94]),
  westSteps: mark([420.84, -41.34, 163.55]),
  northSteps: mark([462.15, -41.34, 109.14]),
  stage: mark([455.54, -40.82, 169], 5),
  lawn: mark([488, -41.04, 150], 6),
  tables: mark([446, -41.22, 107.5], 5),
  westLawn: mark([411, -40.17, 152.5], 5),
  courts: mark([380, -39.29, 157.45], 6),
  crib1: mark([420.3, -41.31, 155.63]),
  crib2: mark([424.9, -41.31, 155.63]),
  crib3: mark([429.5, -41.31, 155.63]),
  /** The dry bed, from the upstream bend to the crossing. */
  bedNorth: mark([466, -43.01, 97.5], 6, 6),
  bedBend: mark([447, -43.6, 135], 6, 6),
  bedSouth: mark([428, -43.2, 172.5], 5, 6),
  bank: mark([470, -41.33, 160], 7, 6),
  /** Each pin sits at the end of its plate, in reach from footing that stays: the west bank, the third plate, the east bank. */
  pin1: mark([418.3, -41.2, 154.95], 1),
  pin2: mark([426.9, -41.2, 154.95], 1),
  pin3: mark([431.6, -41.2, 154.95], 1),
  pontoon: mark([425, -41.43, 158.39], 4),
  /** Crown of the upper bridge: two metres wide, rails on both sides, the river in both directions. */
  crown: mark([449.4, -39.7, 131.2], 3.4, 2.5),
  /** Both ends of it. */
  bridgeWest: mark([436, -41.2, 114.5], 4), bridgeEast: mark([461, -41.4, 146], 4),
  /** The third plate. The second goes down with the first, so this is the footing for the middle pin. */
  plate: mark([429.5, -41.31, 156.4], 2.6),
} satisfies Record<string, Area>;

/** What the wave leaves on the east bank: the dam's own timber, thrown up along the lower steps. It is the only cover there. */
export const drift: { at: Vec3; yaw: number }[] = [{ at: [437.8, -41.42, 160.4], yaw: 1.35 }, { at: [438.3, -41.42, 165.2], yaw: 1.7 }, { at: [437.4, -41.42, 169.6], yaw: 1.2 }];
export const timber = solid(30007, 'drift', 'wood', drift.map((d) => ({ ...d, half: [1.55, 0.52, 0.62] as Vec3 })));

/** Site ladders lashed to the upstream face. Without them the nearest way off the dry bed is a 270 m walk. */
export const ladders = [
  { id: 'dam/west', foot: [419.2, -43.08, 154.95] as Vec3, height: 1.9 },
  { id: 'dam/middle', foot: [422.8, -43.77, 154.95] as Vec3, height: 2.6 },
  { id: 'dam/east', foot: [428.4, -43.08, 154.6] as Vec3, height: 1.9 },
];

/** Middle of the channel, from the river as it stands at its ordinary level. */
const bed: [x: number, z: number, y: number][] = [
  [467, 68, -43.5], [467.5, 80, -43.6], [471, 97, -43.8], [475, 105, -43.9], [473, 112, -44], [467, 120, -43.7], [458, 128, -43.8], [446, 135, -43.6], [430, 142, -43.9], [424, 149, -44],
];
export const channel: Vec3[] = Array.from({ length: 27 }, (_, i) => {
  const z = 68 + i * 3, k = Math.min(bed.length - 2, bed.findLastIndex((b) => b[1] <= z)), [a, b] = [bed[k], bed[k + 1]], f = (z - a[1]) / (b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f - 0.3, z];
});

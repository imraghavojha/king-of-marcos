import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// Stadium model local coordinates. The centre stripe is at local z=27.
export const yaw = 0.1443943496286877;
function bowl(x: number, z: number, y = 0.18): Vec3 {
  return [1285.55 + x * Math.cos(yaw) + z * Math.sin(yaw), -36.21 + y, -221.19 - x * Math.sin(yaw) + z * Math.cos(yaw)];
}
export const start = bowl(58.4, 35);
export const look = yaw;
export const south = yaw - Math.PI;
export const areas = {
  shadow: { center: bowl(59.3, 13), radius: 3 },
  outer: { center: bowl(70, 15), radius: 4 },
  blind: { center: bowl(70, -5), radius: 3 },
  aisle: { center: bowl(40, 20), radius: 1.6 },
  approach: { center: bowl(36, 20), radius: 1.6 },
  top: { center: bowl(67.2, 20, 13.1), radius: 2, height: 1.6 },
  box: { center: bowl(70, 20, 13.1), radius: 2.1, height: 1.6 },
  gallery: { center: bowl(70, 33, 13.1), radius: 2.5, height: 1.5 },
  stairs: { center: bowl(50, 20, 4.9), radius: 2 },
  field: { center: bowl(39, 20), radius: 2, height: 1.8 },
  turf: { center: bowl(22, 20), radius: 3 },
  horns: { center: bowl(12, -14), radius: 4 },
  gauntlet: { center: bowl(16, 3), radius: 5 },
  dais: { center: bowl(11, 13), radius: 5 },
  laneIn: { center: bowl(20, 46), radius: 5 },
  runout: { center: bowl(6, -15), radius: 5 },
  snag: { center: bowl(6, 6), radius: 4 },
  tether: { center: bowl(26, 66), radius: 4 },
  flare: { center: bowl(22, 40, 1.1), radius: 2 },
  fence: { center: bowl(59.3, 29), radius: 4 },
  kiosk: { center: bowl(54, 33), radius: 3 },
  concourse: { center: bowl(64, 16), radius: 5 },
  shutter: { center: bowl(54, 4), radius: 4 },
  switchAisle: { center: bowl(59.3, -6), radius: 2 },
  relay: { center: bowl(65, -5), radius: 1 },
  breaker: { center: bowl(65, -7.65, 0.26), radius: 2.4 },
  tunnel: { center: bowl(40, -6), radius: 4 },
  bank: { center: bowl(22, -6), radius: 2.6 },
  gate: { center: bowl(31, -27), radius: 4 },
  truck: { center: bowl(6, -20), radius: 3 },
  rail: { center: bowl(6, 27), radius: 5 },
  lane: { center: bowl(6, 77), radius: 4 },
  saddle: { center: bowl(17, 61), radius: 8 },
  line: { center: bowl(6, 46), radius: 6 },
  west: { center: bowl(-12, 31), radius: 6 },
  east: { center: bowl(25, 59), radius: 6 },
  south: { center: bowl(22, 76), radius: 6 },
  rack: { center: bowl(23, 37), radius: 9 },
  fuse: { center: bowl(25, 35, 1.32), radius: 1 },
  plunger: { center: bowl(16.6, 36, 0.86), radius: 2.5 },
  bench: { center: bowl(24.7, 37, 0.56), radius: 1.5 },
} satisfies Record<string, Area>;

// Two complete west seating sections with a clear aisle every thirteen metres.
export const seats = Array.from({ length: 18 }, (_, row) =>
  Array.from({ length: 22 }, (_, seat) =>
    bowl(-40.8 - (row + 3) * 0.8, 14.5 + (seat % 11) * 1.06 + Math.floor(seat / 11) * 13, 0.56 + (row + 3) * 0.38),
  ),
).flat();

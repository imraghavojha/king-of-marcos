import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// Stadium model local coordinates. The centre stripe is at local z=27.
export const yaw = 0.1443943496286877;
function bowl(x: number, z: number, y = 0.18): Vec3 {
  return [1285.55 + x * Math.cos(yaw) + z * Math.sin(yaw), -36.21 + y,
    -221.19 - x * Math.sin(yaw) + z * Math.cos(yaw)];
}
export const start = bowl(58.4, 35);
export const look = yaw;
export const south = yaw - Math.PI;
export const areas = {
  fence: { center: bowl(59.3, 39), radius: 4 },
  kiosk: { center: bowl(54, 33), radius: 3 },
  concourse: { center: bowl(64, 16), radius: 5 },
  shutter: { center: bowl(54, 4), radius: 4 },
  switchAisle: { center: bowl(59.3, -6), radius: 2 },
  relay: { center: bowl(65, -5), radius: 1 },
  breaker: { center: bowl(65, -7.65, 0.26), radius: 2.4 },
  tunnel: { center: bowl(40, -6), radius: 4 },
  bank: { center: bowl(35, -6), radius: 2.6 },
  gate: { center: bowl(31, -27), radius: 4 },
  truck: { center: bowl(6, -20), radius: 3 },
  rail: { center: bowl(6, 27), radius: 5 },
  lane: { center: bowl(6, 77), radius: 4 },
  saddle: { center: bowl(17, 55), radius: 8 },
  line: { center: bowl(6, 46), radius: 6 },
  west: { center: bowl(-21, 32), radius: 6 },
  east: { center: bowl(25, 59), radius: 6 },
  south: { center: bowl(22, 76), radius: 6 },
  rack: { center: bowl(23, 37), radius: 9 },
  fuse: { center: bowl(25, 35, 1.32), radius: 1 },
  plunger: { center: bowl(16.6, 36, 0.86), radius: 2.5 },
  bench: { center: bowl(24.7, 37, 0.56), radius: 1.5 },
} satisfies Record<string, Area>;

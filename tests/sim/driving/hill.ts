// node --experimental-strip-types --no-warnings tests/sim/driving/hill.ts [speed km/h]
// Metres in three seconds with the foot down, straight up an even slope, from rest. `back`: tail first. By vehicle, ground, rain and slope.
import { readChassis, type Chassis } from '../../../src/shared/car-grid.ts';
import { car } from '../../../src/shared/car.ts';
import type { SurfaceId, VehicleId } from '../../../src/shared/types.ts';
import { stepVehicle, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { keys, KINDS, start } from './numbers.ts';

export function hill(kind: VehicleId, surface: SurfaceId, wet: number, grade: number, { kmh = 0, people = 1, seconds = 3, turn = 0, back = false } = {}) {
  const way = back ? -1 : 1, W = { groundHeight: (_x: number, z: number) => -z * grade * way, ground: { surfaceAt: () => surface } } as unknown as VehicleWorld;
  let v: DrivingState = { ...start(kind, 0, people), yaw: turn, speed: 0 };
  // Standing on it with the brake on until the springs have settled.
  v.position[1] = 0.05;
  for (let t = 0; t < 30; t++) { v = stepVehicle(v, null, W); v.chassis![24] = Math.round(wet * 15); }
  if (kmh) { v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, kmh / 3.6 * grade, -kmh / 3.6]; }
  const [x, , z] = v.position, c = {} as Chassis; let spun = 0;
  for (let t = 0; t < seconds * 30; t++) { v = stepVehicle(v, keys({ moveY: way }), W); readChassis(v.chassis!, c); spun = Math.max(spun, Math.max(c.treadRL, c.treadRR) - v.speed); }
  return { went: way * (-(v.position[2] - z) * Math.cos(turn) - (v.position[0] - x) * Math.sin(turn)), speed: v.speed * 3.6, spun };
}
if (process.argv[1]?.endsWith('hill.ts')) {
  car.on = true;
  const grades = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];
  console.log(`| metres in 3 s | | rain | ${grades.map((g) => `${g * 100} %`).join(' | ')} |`);
  for (const kind of KINDS) for (const surface of ['asphalt', 'dirt', 'grass', 'mud'] as const) for (const wet of [0, 0.8]) console.log(`| ${kind} | ${surface} | ${wet} | ${grades.map((g) => hill(kind, surface, wet, g).went.toFixed(1)).join(' | ')} |`);
}

// A boat at the bank (mission 5, fourth look at driving): only the ground under its middle counted, and a hill stood in its bow up to the waist of the man at the helm.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { InputFrame } from '../../../src/shared/types.ts';
import { integrateVehicle, outline, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { World } from '../../../src/sim/world.ts';
import { building, wall } from '../arenas.ts';

const DECK = 0.36, { wide, front, back } = outline.glassBoat;
type Earth = (x: number, z: number) => number;
/** A lake whose surface is at 0. The earth, in metres above it. */
function lake(earth: Earth): VehicleWorld {
  const w = new World([building(wall([500, 1, 500], [1, 1, 1]))]) as World & { waterHeight: unknown; groundHeight: unknown };
  w.ground = { terrainHeight: earth, solids: new Float32Array(0), nearby: () => [] } as never; w.waterHeight = () => 0; w.groundHeight = earth; return w as unknown as VehicleWorld;
}
const boat = (speed: number, yaw: number): DrivingState => ({ id: 0, kind: 'glassBoat', position: [0, 0, 0], rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], velocity: [0, 0, 0], driveSpeed: speed, slip: 0, steer: 0, wheelSpin: 0, health: 300, occupants: [0], yaw, speed });
/** Metres of earth above its deck, anywhere in it. */
function buried(v: DrivingState, earth: Earth) {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw); let most = -9;
  for (let z = -front; z <= back; z += 0.2) for (let x = -wide; x <= wide; x += 0.15) if (Math.abs(x) <= (z < 1.6 - front ? (wide * (z + front)) / 1.6 : wide)) most = Math.max(most, earth(v.position[0] + x * c + z * s, v.position[2] - x * s + z * c) - v.position[1] - DECK);
  return most;
}
function drive(v: DrivingState, W: VehicleWorld, earth: Earth, ticks: number, keys: Partial<InputFrame>) {
  let most = -9, jump = 0;
  for (let t = 0; t < ticks; t++) { const [x, , z] = v.position, fast = Math.hypot(v.speed, v.slip ?? 0); integrateVehicle(v, { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...keys }, W); most = Math.max(most, buried(v, earth)); jump = Math.max(jump, Math.hypot(v.position[0] - x, v.position[2] - z) - Math.max(fast, Math.hypot(v.speed, v.slip ?? 0)) / 30); }
  return { most, jump };
}
for (const [what, steep] of [['a flat bank', 0.25], ['a steep one', 0.9], ['a quay of earth', 20]] as const) for (const slant of [0, 0.5, 1.1, 1.4]) test(`straight or slantwise into ${what}, ${slant} radians, at 50 km/h: no earth in the boat, and it gets off again`, () => {
  // Water for twelve metres, then the earth rises.
  const earth: Earth = (_x, z) => Math.max(-2, (-z - 14) * steep), W = lake(earth), v = boat(13.9, slant), into = drive(v, W, earth, 150, {}), /** Five centimetres sideways, as everywhere where a hull meets a wall (hull.test.ts). */ most = Math.max(0.06, steep * 0.05);
  assert.ok(into.most < most, `${into.most.toFixed(2)} m of earth over its deck`); assert.ok(into.jump < 0.2, `leaps ${into.jump.toFixed(2)} m`);
  assert.ok(into.most > -0.7 * Math.max(1, steep) || slant > 1, `it never came near the bank: ${into.most.toFixed(2)}`);
  if (slant < 1) assert.ok(v.health < 300 && v.health > 150, `the blow costs ${300 - v.health}`);
  const from = v.position[2], off = drive(v, W, earth, 120, { moveY: -1 }); assert.ok(off.most < most, `backing off, ${off.most.toFixed(2)} m`); if (slant < 1) assert.ok(v.position[2] > from + 3, `it came ${(v.position[2] - from).toFixed(1)} m away from it`);
});
test('turning on the spot beside a bank its stern and its bow stay out of it', () => {
  const earth: Earth = (x) => Math.max(-2, (x - 2.4) * 2), W = lake(earth), v = boat(0, 0);
  for (const moveX of [1, -1]) { const r = drive(v, W, earth, 200, { moveX, moveY: 0.5 }); assert.ok(r.most < 0.06 && r.jump < 0.2, `steering ${moveX}: ${r.most.toFixed(2)} m of earth, leaps ${r.jump.toFixed(2)}`); }
});
test('over shallow ground that stays below its deck it goes as before', () => {
  const earth: Earth = (_x, z) => (z < -10 && z > -30 ? -0.1 : -2), v = boat(10, 0); drive(v, lake(earth), earth, 150, {}); assert.ok(v.position[2] < -40, `it stopped at ${v.position[2].toFixed(1)}`);
});

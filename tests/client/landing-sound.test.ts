// The fourth look at driving: a sedan came down from a planter across the steps and made no sound.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Garage } from '../../src/client/audio/body.ts';
import { car } from '../../src/shared/car.ts';
import type { VehicleState } from '../../src/shared/types.ts';
import { stepVehicle, type VehicleWorld } from '../../src/shared/vehicle.ts';
import { keys, start } from '../sim/driving/numbers.ts';

car.on = true;
/** Drives over `height` and off it again; what is heard of it, apart from the engine and the tyres. */
function heard(height: (z: number) => number, kmh: number) {
  const W = { groundHeight: (_x: number, z: number) => height(z), ground: { surfaceAt: () => 'asphalt' } } as unknown as VehicleWorld, told: string[] = [], scene = { ctx: { snapshot: { vehicles: [] as VehicleState[] } }, soft: () => false, riders: { carry() {} }, mixer: { now: 0, distance: () => 5, hold() {}, play: (id: string) => { if (id !== 'engine.start') told.push(id); } } };
  const garage = new Garage(scene as never); let v = { ...start('sedan', kmh, 1), yaw: 0, speed: kmh / 3.6 }; v.position = [0, height(10), 10];
  for (let t = 0; t < 150; t++) { v = stepVehicle(v, keys({ moveY: v.speed < kmh / 3.6 ? 1 : 0 }), W); scene.ctx.snapshot.vehicles = [v as unknown as VehicleState]; scene.mixer.now += 1 / 30; garage.update(1 / 30); }
  return told;
}
test('a car that comes down on its wheels is heard once, a high fall louder than a low one', () => {
  assert.deepEqual(heard((z) => (z > 0 ? 0.8 : 0), 50), ['car.hit']); assert.deepEqual(heard((z) => (z > 0 ? 3 : 0), 50), ['car.crash']);
});
test('a road, a hill and a kerb are no fall', () => {
  for (const [what, height] of [['road', () => 0], ['hill', (z: number) => Math.min(0, Math.max(-4, z * 0.12))], ['kerb', (z: number) => (z < 0 && z > -3 ? 0.12 : 0)]] as const) assert.deepEqual(heard(height, 50), [], what);
});

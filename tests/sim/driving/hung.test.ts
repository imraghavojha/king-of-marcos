// Seen by the third reviewer and counted after him: a careless driver of mission 11 ends with his belly on a garden wall or the edge of a porch. The wheels spun in the air and no key brought him off.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { stepVehicle, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { CARS } from '../../../src/shared/car-specs.ts';
import { keys, KINDS, start } from './numbers.ts';

car.on = true;
/** A wall across, so high that the wheels hang free of the ground, and so wide that the middle of the car lies on it. */
function hung(kind: (typeof KINDS)[number], moveY: number, grade = 0, seconds = 5) {
  const s = CARS[kind]!, high = s.belly + 0.3, half = s.base * 0.7, W = { groundHeight: (_x: number, z: number) => (Math.abs(z) < half ? high : 0) - z * grade, ground: { surfaceAt: () => 'grass' } } as unknown as VehicleWorld;
  let v: DrivingState = { ...start(kind, 0, 1), yaw: 0, speed: 0 }; v.position[2] = 0; v.position[1] = high - s.belly + 0.02;
  for (let t = 0; t < 30; t++) v = stepVehicle(v, null, W);
  const from = v.position[2], seen: number[] = []; for (let t = 0; t < seconds * 30; t++) { v = stepVehicle(v, keys({ moveY }), W); seen.push(Math.abs(v.position[2] - from)); }
  return { went: (from - v.position[2]) * Math.sign(moveY || 1), first: seen[44] };
}
for (const kind of KINDS) test(`${kind}: with its belly on a wall it drags itself off, either way, slowly`, () => {
  for (const moveY of [1, -1]) for (const grade of [0, 0.2 * moveY]) {
    const { went, first } = hung(kind, moveY, grade); assert.ok(went > 1.5, `${moveY > 0 ? 'forwards' : 'backwards'}, ${grade ? 'uphill' : 'level'}: ${went.toFixed(2)} m in five seconds`);
    assert.ok(first < 3, `${first.toFixed(2)} m in the first second and a half`);
  }
  assert.ok(Math.abs(hung(kind, 0).went) < 0.3, 'and without a key it stays where it is');
});

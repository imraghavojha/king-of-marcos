// A gamepad. The stick moves in a circle, so gas and wheel share it. See `wheel` and `pedal` in src/shared/car.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { quantizeInput } from '../../../src/shared/codec.ts';
import type { VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';

/** Drives a pickup for some seconds with the stick held there. */
function hold(x: number, y: number, seconds: number, speed = 0) {
  const old = car.on; car.on = true;
  try {
    let v = { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -speed], driveSpeed: speed, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState;
    for (let t = 0; t < seconds * 30; t++) v = stepVehicle(v, quantizeInput({ seq: t, moveX: x, moveY: y, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }));
    return { v, speed: v.driveSpeed ?? 0, turned: Math.abs(2 * Math.atan2(v.rotation[1], v.rotation[3])) };
  } finally { car.on = old; }
}
test('the corner of the stick is as much gas as all the way up', () => {
  const corner = Math.SQRT1_2, up = hold(0, 1, 3).speed, half = hold(0, 0.4, 3).speed;
  assert.ok(Math.abs(hold(0, corner, 3).speed - up) < 0.05); assert.ok(half > 1 && half < up * 0.75, `${half} of ${up}`);
});
test('a little of the stick is a little of the wheel, and more is always more', () => {
  let last = 0;
  for (const x of [0.1, 0.25, 0.5, 0.75, 1]) { const { turned } = hold(x, 0.4, 1, 12); assert.ok(turned > last, `${x}: ${turned}`); last = turned; }
  assert.ok(hold(0.25, 0.4, 1, 12).turned < last * 0.35);
});
test('a thumb that slips down a little in a bend does not brake', () => { assert.ok(hold(0.98, -0.18, 1, 12).speed > hold(0.98, -0.8, 1, 12).speed + 3); });

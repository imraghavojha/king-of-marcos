// Braking and sliding of today's cars, with the numbers the lead has set on 24 December. Goes out together with FOOT, HAND, LOOSE, RUBS and WIDE in vehicle.ts.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { keys } from './both.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
const KINDS: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'], DEG = 180 / Math.PI;
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
const angle = (v: { slip?: number; speed: number }) => Math.atan2(v.slip!, Math.abs(v.speed)) * DEG;
/** 0.7 s of handbrake in a bend, then `hands`: 0 lets go of the wheel, 1 steers into the slide, -1 holds the wheel where it is. How long it slides on, and how far round it went. */
function tug(kind: VehicleId, kmh: number, hands: number, gas = 0.5) {
  let v = stepVehicle(fresh(kind, kmh), keys()), out = 0, end = 0;
  for (let i = 0; i < 200; i++) {
    v = stepVehicle(v, i < 12 ? keys({ moveX: 1, moveY: 0.3 }) : i < 33 ? keys({ moveX: 1, buttons: B.crouch }) : keys({ moveY: gas, moveX: hands < 0 ? 1 : hands && Math.abs(angle(v)) > 4 ? Math.sign(angle(v)) : 0 }));
    out = Math.max(out, Math.abs(angle(v))); if (i >= 33 && Math.abs(hands < 0 ? v.slip! / 3 : angle(v) / 4) > 1) end = i - 32;
  }
  return { seconds: end / 30, out };
}
test('from 60 km/h 10 to 12 m with the brake, 8 to 9 m with the handbrake or both, and it stands and stays', () => {
  for (const kind of KINDS) for (const [f, least, most] of [[{ moveY: -1 }, 10, 12], [{ buttons: B.crouch }, 8, 9], [{ moveY: -1, buttons: B.crouch }, 8, 9]] as const) {
    let v = stepVehicle(fresh(kind, 60), keys()), i = 0; const from = v.position[2]; for (; i < 120 && v.speed > 0.3; i++) v = stepVehicle(v, keys(f));
    const way = from - v.position[2]; assert.ok(way >= least && way <= most, `${kind} ${JSON.stringify(f)}: ${way.toFixed(1)} m`);
    if (!('moveY' in f)) { for (let n = 0; n < 60; n++) v = stepVehicle(v, keys(f)); assert.ok(Math.abs(v.speed) < 0.01); }
  }
});
test('after a tug at the handbrake at 60 km/h it slides on for 0.6 to 0.9 s, and steering catches it in little more than half of that', () => {
  for (const kind of KINDS) {
    const off = tug(kind, 60, 0), caught = tug(kind, 60, 1);
    assert.ok(off.seconds >= 0.6 && off.seconds <= 0.9, `${kind}: ${off.seconds.toFixed(2)} s`); assert.ok(off.out > 25 && off.out < 65, `${kind}: ${off.out.toFixed(0)} degrees`);
    assert.ok(caught.seconds < off.seconds * 0.72, `${kind}: caught after ${caught.seconds.toFixed(2)} of ${off.seconds.toFixed(2)} s`);
  }
});
test('whoever holds the wheel in the bend does not slide on for ever, at any speed and with full gas', () => {
  for (const kind of KINDS) for (const kmh of [40, 60, 80]) { const { seconds } = tug(kind, kmh, -1, 1); assert.ok(seconds < 1.7, `${kind} at ${kmh}: ${seconds.toFixed(1)} s`); }
});
test('no bend alone makes a car let go, at no speed', () => {
  for (const kind of KINDS) for (const half of [8, 15, 25, 40, 70]) { let v = stepVehicle(fresh(kind, 0), keys()), most = 0; for (let i = 0; i < 700; i++) { v = stepVehicle(v, keys({ moveY: 1, moveX: i < 300 ? 0 : i % (2 * half) < half ? 1 : -1 })); most = Math.max(most, Math.abs(v.slip!)); } assert.ok(most < 2.8, `${kind}: ${most.toFixed(1)} m/s aside`); }
});
test('a slide begun again from any of its steps goes on to the last digit', () => {
  const hand = (i: number) => (i < 12 ? keys({ moveX: 1, moveY: 0.3 }) : i < 33 ? keys({ moveX: 1, buttons: B.crouch }) : keys({ moveY: 0.5, moveX: i < 45 ? 1 : -0.5 }));
  for (const kind of KINDS) {
    const all: VehicleState[] = [stepVehicle(fresh(kind, 60), keys())];
    for (let i = 0; i < 90; i++) all.push(stepVehicle(all[i], hand(i)));
    for (let from = 10; from < 80; from += 7) { let v = JSON.parse(JSON.stringify({ ...all[from], yaw: undefined, speed: undefined })) as VehicleState; for (let i = from; i < 90; i++) v = stepVehicle(v, hand(i)); assert.deepEqual(v.slip, all[90].slip); assert.deepEqual(v.position, all[90].position, `${kind} from ${from}`); }
  }
});

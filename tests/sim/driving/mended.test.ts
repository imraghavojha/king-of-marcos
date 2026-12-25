// What was mended in today's cars (switch off) before the release: docs/handoff/cars/page.md says why.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { keys } from './both.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
const KINDS: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'];
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
/** A tug at the handbrake for 0.7 s in a bend at 60 km/h, then hands off and a foot on the gas. */
const tug = (i: number) => (i < 12 ? keys({ moveX: 1, moveY: 0.3 }) : i < 33 ? keys({ moveX: 1, buttons: B.crouch }) : keys({ moveY: 0.5 }));

test('after a tug at the handbrake a car slides on for a moment and comes back into line by itself', () => {
  for (const kind of KINDS) {
    let v = stepVehicle(fresh(kind, 60), keys()), out = 0, back = 0;
    for (let i = 0; i < 200; i++) { v = stepVehicle(v, tug(i)); const a = Math.abs(Math.atan2(v.slip!, Math.abs(v.speed))) * 57.3; out = Math.max(out, a); if (a > 4) back = i; }
    const s = (back - 33) / 30;
    assert.ok(out > 30 && out < 65, `${kind}: ${out.toFixed(0)} degrees`); assert.ok(s > 0.3 && s < 1.5, `${kind}: ${s.toFixed(1)} s until it is back`);
  }
});
test('no bend alone makes a car let go, at no speed', () => {
  for (const kind of KINDS) { let v = stepVehicle(fresh(kind, 0), keys()), most = 0; for (let i = 0; i < 600; i++) { v = stepVehicle(v, keys({ moveY: 1, moveX: i < 300 ? 0 : i % 80 < 40 ? 1 : -1 })); most = Math.max(most, Math.abs(v.slip!)); } assert.ok(most < 4, `${kind}: ${most.toFixed(1)} m/s aside`); }
});
test('a slide begun again from any of its steps goes on to the last digit', () => {
  for (const kind of KINDS) {
    const all: VehicleState[] = [stepVehicle(fresh(kind, 60), keys())];
    for (let i = 0; i < 90; i++) all.push(stepVehicle(all[i], tug(i)));
    for (let from = 10; from < 80; from += 7) { const plain = (v: object) => JSON.parse(JSON.stringify(v)) as VehicleState; let v = plain({ ...all[from], yaw: undefined, speed: undefined }); for (let i = from; i < 90; i++) v = stepVehicle(v, tug(i)); assert.deepEqual(v.slip, (all[90]).slip); assert.deepEqual(v.position, all[90].position, `${kind} from ${from}`); }
  }
});

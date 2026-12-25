// What was mended in today's cars (switch off) before the release: docs/handoff/cars/page.md says why.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import * as THREE from 'three/webgpu';
import { Impacts } from '../../../src/client/vehicles/impacts.ts';
import { LIVE } from '../../../src/client/vehicles/material.ts';
import { vehicles } from '../../../src/client/vehicles/api.ts';
import { built, drawn, keys, look } from './both.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
const KINDS: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'];
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
test('the wheels take a kerb and the body follows on its springs, it never jumps', { skip: !built }, () => {
  for (const kind of KINDS) for (const kmh of [15, 35, 60]) {
    let was = NaN, most = 0, top = 0, low = 9;
    look(kind, kmh, (l) => (l.v.position[2] < -36 ? null : keys({ moveY: l.kmh < kmh ? 0.3 : 0 })), (l) => { if (l.t > 0.3) { if (was === was) most = Math.max(most, Math.abs(l.height - was)); was = l.height; } if (l.v.position[2] < -30) low = Math.min(low, l.height); top = Math.max(top, l.height); }, { groundHeight: (_x, z) => (z < -12 ? 0.14 : 0) });
    assert.ok(most < 0.03, `${kind} at ${kmh}: ${(most * 100).toFixed(1)} cm within one picture`); assert.ok(top > 0.13 && top < 0.26 && low > 0.08, `${kind} at ${kmh}: ${top.toFixed(2)}, ${low.toFixed(2)}`);
  }
});
test('whoever sits in it goes up the kerb with the car and does not hop out of his seat', { skip: !built }, () => {
  const car = drawn('pickup'), high = (z: number) => (z < -12 ? 0.14 : 0), around = { height: (_x: number, z: number) => high(z), night: 0, rain: 0, time: 0, cold: false }, seat = new THREE.Matrix4();
  let v = stepVehicle(fresh('pickup', 35), keys()), base = 0, most = 0, was = NaN; vehicles.cars.set(0, car);
  try {
    for (let i = 0; i < 90; i++) {
      const old = v; v = stepVehicle(v, keys({ moveY: 0.1 }), { groundHeight: (_x, z) => high(z) });
      for (const a of [0.5, 1]) {
        const now = old.position[1] + (v.position[1] - old.position[1]) * a; vehicles.stands = () => now;
        // As characters/players does it: the seat of the last picture, carried to where the car is now.
        vehicles.seat(0, 0, seat); const y = seat.elements[13] - base + now; if (i > 8) { if (was === was) most = Math.max(most, Math.abs(y - was)); was = y; }
        car.update(1 / 60, old, v, a, around); base = now;
      }
    }
  } finally { vehicles.cars.delete(0); vehicles.stands = null; }
  assert.ok(most < 0.03, `${(most * 100).toFixed(1)} cm within one picture`);
});
test('driver and passengers are thrown outwards in a bend and forward under the brake, and sit up again', { skip: !built }, () => {
  const around = { height: () => 0, night: 0, rain: 0, time: 0, cold: false }, seat = new THREE.Matrix4(), body = new THREE.Matrix4(), left = new THREE.Vector3(), right = new THREE.Vector3();
  for (const kind of KINDS) {
    const car = drawn(kind); let v = stepVehicle(fresh(kind, 50), keys()); const head = [0, 0], most = [0, 0];
    for (let i = 0; i < 330; i++) {
      const old = v, f = i < 60 ? {} : i < 120 ? { moveX: 1, moveY: 0.5 } : i < 150 ? { moveY: 0.5 } : i < 175 ? { moveY: -0.8 } : {}; v = stepVehicle(v, keys(f));
      for (const a of [0.5, 1]) {
        car.update(1 / 60, old, v, a, around);
        // His head, three quarters of a metre above the hip, seen from the car.
        for (const n of [0, 1]) { if (car.spec.seats[n].pose !== 'sit') { most[n] = -1; continue; } car.seat(n, seat); const at = new THREE.Vector3(0, 0.75, 0).applyMatrix4(seat.premultiply(body.copy(car.body).invert())), hip = new THREE.Vector3().setFromMatrixPosition(seat); head[n] = at.x - hip.x; if (i === 100) assert.ok(head[n] < -0.03 && head[n] > -0.12, `${kind}, seat ${n} in a bend to the right: ${head[n].toFixed(3)}`); if (i > 152 && i < 175) most[n] = Math.min(most[n], at.z - hip.z); if (i === 329) assert.ok(at.clone().sub(hip).setY(0).length() < 0.01, `${kind} sits up again`); }
        car.grips(left, right); assert.ok(left.distanceTo(right) > 0.2);
      }
    }
    assert.ok(most[0] < -0.015 && most[1] < most[0], `${kind} under the brake: ${most.map((x) => x.toFixed(3))}`);
  }
});
test('a car that is hit bends on the side the blow came from, and nobody bends for nothing', { skip: !built }, () => {
  const hit = drawn('sedan'), hits = drawn('pickup'), cars = new Map([[0, hit], [1, hits]]), impacts = new Impacts(cars, { near: () => {} } as never, {} as never);
  const dents = (car: typeof hit) => { const d = (car as unknown as { pool: { data: Float32Array } }).pool.data, out: number[][] = []; for (let i = 0; i < LIVE.dents; i++) { const k = (8 + i) * 4; if (d[k + 3] > 0) out.push([d[k], d[k + 2], d[k + 3]]); } return out; };
  // The saloon stands with its nose to the north, the pickup comes from its right.
  hits.body.makeRotationY(Math.PI / 2); hits.position.set(4, 0, 0);
  hits.velocity.set(-12, 0, 0); impacts.update(1 / 60, () => 0); assert.equal(dents(hit).length + dents(hits).length, 0);
  hit.velocity.set(-6, 0, 0); hits.velocity.set(-7, 0, 0); impacts.update(1 / 60, () => 0);
  assert.equal(dents(hit).length, 1); assert.ok(dents(hit)[0][0] > 0.6, `on its right side: ${dents(hit)[0]}`); assert.equal(dents(hits).length, 1); assert.ok(dents(hits)[0][1] < -1.5, `on its nose: ${dents(hits)[0]}`);
  hits.position.set(60, 0, 0); hit.velocity.set(-2, 0, 0); hits.velocity.set(-4, 0, 0); impacts.update(1 / 60, () => 0); assert.equal(dents(hit).length + dents(hits).length, 2);
});

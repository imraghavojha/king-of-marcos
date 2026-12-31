// A crash, as one sees it, in the cars without tyres: the car stands and its weight goes on.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import * as THREE from 'three/webgpu';
import { cars } from '../../shared/solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../shared/types.ts';
import { stepVehicle, type VehicleWorld } from '../../shared/vehicle.ts';
import { World } from '../../sim/world.ts';
import { building, wall as solid } from '../../../tests/sim/arenas.ts';
import { Car } from './car.ts';
import type { Model } from './library.ts';
import { LIVE } from './material.ts';
import type { Pool } from './pool.ts';

const FILE = 'assets/built/vehicles/models.json', index = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { models: Record<string, { parts: Model['parts']; min: number[]; max: number[] }> }) : null;
function make(kind: VehicleId): Car {
  const e = index!.models[kind], part = new Map(e.parts.map((p, i) => [p.name, i]));
  const model = { name: kind, parts: e.parts, part, parent: Int8Array.from(e.parts, (p) => (p.parent ? part.get(p.parent) ?? -1 : -1)), min: new THREE.Vector3(...e.min), max: new THREE.Vector3(...e.max), radius: 3, panes: new Map() } as unknown as Model;
  return new Car({ take: () => 0, release: () => {}, width: LIVE.width, data: new Float32Array(LIVE.width * 4), spheres: new Float32Array(4) } as unknown as Pool, model, kind, 1, 0);
}
const around = { height: () => 0, night: 0, rain: 0, time: 0, cold: false };
const keys = (o: Partial<InputFrame>): InputFrame => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
const fresh = (kind: VehicleId, speed: number): VehicleState => ({ id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: speed, steer: 0, wheelSpin: 0, health: 500, occupants: [1] });
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
/** `ticks` steps with these keys, two pictures each. A wall stands `wall` metres ahead. */
function drive(kind: VehicleId, speed: number, wall: number, ticks: number, press: Partial<InputFrame> = {}) {
  const car = make(kind), W = new World([building(solid([0, 1.5, -wall - 0.5], [30, 1.5, 0.5], { health: 1e9 }))]) as unknown as VehicleWorld; let v = fresh(kind, speed), last = v, nose = 0, crash = 0, end = 0;
  for (let i = 0; i < ticks; i++) {
    last = v; v = stepVehicle(v, keys(press), W);
    for (const a of [0.5, 1]) { car.update(1 / 60, last, v, a, around); const down = Math.asin(car.body.elements[9]) * 57.3; nose = Math.abs(down) > Math.abs(nose) ? down : nose; end = down; crash = Math.max(crash, car.crash); }
  }
  return { nose: Math.abs(nose), crash, end: Math.abs(end) };
}
test('into a wall at 90: the tail comes up 6 to 14 degrees, and it stands level again two seconds later', { skip: !index }, () => {
  for (const kind of ['pickup', 'sedan', 'suburban'] as const) { const r = drive(kind, 25, 20, 100, { moveY: 1 }); assert.ok(r.nose > 6 && r.nose < 14, `${kind}: ${r.nose.toFixed(1)}`); assert.ok(r.crash > 0.8, `${kind}: ${r.crash}`); assert.ok(r.end < 1.5, `${kind} at the end: ${r.end.toFixed(1)}`); }
});
test('at 25 it is half of that and less, and brakes, handbrake and bends are no crash at all', { skip: !index }, () => {
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) {
    assert.ok(drive(kind, 7, 6, 60).nose < 6, kind);
    for (const press of [{ moveY: -1 }, { buttons: B.crouch }, { moveX: 1, moveY: 1 }, { moveX: 1, buttons: B.crouch }]) assert.equal(drive(kind, 28, 9999, 90, press).crash, 0, `${kind} ${JSON.stringify(press)}`);
  }
});
test('under the brake, pulling away and in a bend all four tyres stay on the road', { skip: !index }, () => {
  const at = new THREE.Vector3();
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const)
    for (const [name, press] of Object.entries({ handbrake: { buttons: B.crouch }, brake: { moveY: -1 }, gas: { moveY: 1 }, bend: { moveX: 1, moveY: 1 }, 'bend and brake': { moveX: 1, moveY: -1 } })) {
      const car = make(kind); let v = fresh(kind, name === 'gas' ? 0 : 16), last = v, off = 0, most = 0;
      for (let i = 0; i < 60; i++) {
        last = v; v = stepVehicle(v, keys(press), { groundHeight: () => 0 });
        for (const a of [0.5, 1]) {
          car.update(1 / 60, last, v, a, around); most = Math.max(most, Math.abs(Math.asin(car.body.elements[9])) + Math.abs(Math.asin(car.body.elements[1])));
          for (const w of car.spec.wheels) off = Math.max(off, Math.abs(at.fromArray(car.model.parts[car.part(w.name)].pivot).applyMatrix4(car.partMatrix(car.part(w.name))).y - w.radius));
        }
      }
      assert.ok(off < 0.04, `${kind}, ${name}: a tyre is ${off.toFixed(3)} m off the road`);
      // And it still dips and leans.
      if (kind !== 'bus') assert.ok(most * 57.3 > 1.5, `${kind}, ${name}: ${(most * 57.3).toFixed(1)} degrees`);
    }
});

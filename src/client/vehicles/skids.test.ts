// Which tyres leave a mark, in the cars without tyres of their own.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import * as THREE from 'three/webgpu';
import { cars } from '../../shared/solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../shared/types.ts';
import { stepVehicle } from '../../shared/vehicle.ts';
import { Car } from './car.ts';
import type { Model } from './library.ts';
import { LIVE } from './material.ts';
import type { Pool } from './pool.ts';
import { Drags, Skids } from './skids.ts';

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
/** How many pieces of a mark are on the road after two seconds of this. */
function marks(kind: VehicleId, speed: number, press: Partial<InputFrame>, wet = 0, soft = false) {
  const car = make(kind), drags = new Drags(), skids = new Skids(true); let v = fresh(kind, speed), last = v;
  for (let i = 0; i < 60; i++) { last = v; v = stepVehicle(v, keys(press)); for (const a of [0.5, 1]) { car.update(1 / 60, last, v, a, around); skids.follow(car, drags.of(car, 1 / 60), around, wet, soft); skids.update(1 / 60); } }
  const tint = skids.mesh.geometry.getAttribute('color'); let n = 0; for (let i = 0; i < tint.count; i += 4) if (tint.getW(i + 2) > 0.02) n++; return n;
}
test('hard on the brakes and round with the handbrake: black marks. With the wheel hard over, at twice its weight, too. On, slowly, round an ordinary bend, in the rain, on grass: none', { skip: !index }, () => {
  for (const kind of ['pickup', 'sedan'] as const) {
    assert.ok(marks(kind, 25, { moveY: -1 }) > 20, `${kind} brakes`); assert.ok(marks(kind, 18, { moveX: 1, buttons: B.crouch }) > 10, `${kind} handbrake`);
    assert.equal(marks(kind, 18, { moveY: 1 }), 0); assert.equal(marks(kind, 15, { moveX: 0.5, moveY: 1 }), 0, `${kind} bend`); assert.ok(marks(kind, 15, { moveX: 1, moveY: 1 }) > 10, `${kind} wheel hard over`); assert.equal(marks(kind, 25, { moveY: -1 }, 0.8), 0); assert.equal(marks(kind, 25, { moveY: -1 }, 0, true), 0);
  }
});

test('the first short skid after a checkpoint draws none of the old strips', () => {
  const marks = new Skids(true);
  function slide(z: number, steps: number) {
    const car = { spec: { wheels: [-1, 1].flatMap(x => [-1, 1].map(y => ({ center: [x, 0, y] }))) },
      grounded: true, body: new THREE.Matrix4(), position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) } as unknown as Car;
    for (let i = 0; i <= steps; i++) {
      marks.update(1 / 60);
      car.body.makeTranslation(0, 0, z + i * 0.4);
      marks.follow(car, [6, 6, 6, 6], around, 0, false);
    }
    for (let i = 0; i < (steps > 1 ? 32 : 1); i++) marks.update(1 / 60);
    assert.ok(marks.mesh.visible);
    assert.equal(marks.mesh.geometry.drawRange.count, steps * 4 * 6);
  }
  slide(0, 8);
  marks.clear();
  slide(100, 1);
});

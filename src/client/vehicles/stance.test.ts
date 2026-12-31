// The car one sees is the car one drives: model (shared/car.ts) and picture (car.ts) agree about wheels, lean and rolling over.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { car as tyres, last } from '../../shared/car.ts';
import { FIELDS, readChassis, type Chassis } from '../../shared/car-grid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../shared/types.ts';
import { stepVehicle } from '../../shared/vehicle.ts';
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
const around = { height: () => 0, night: 0, rain: 0, time: 0, cold: false }, at = new THREE.Vector3();
const keys = (o: Partial<InputFrame>): InputFrame => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
const fresh = (kind: VehicleId, speed: number): VehicleState => ({ id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: speed, steer: 0, wheelSpin: 0, health: 500, occupants: [1] });
/** Lowest point of each tyre, metres above the road. */
const soles = (car: Car): number[] => car.spec.wheels.map((w) => at.fromArray(car.model.parts[car.part(w.name)].pivot).applyMatrix4(car.partMatrix(car.part(w.name))).y - w.radius);

test('in a bend, under the brake and at rest every tyre touches the road, and the body leans as the model says', { skip: !index }, () => {
  const old = tyres.on; tyres.on = true;
  try {
    for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) {
      const car = make(kind); let v = fresh(kind, 12), before = v, lean = 0;
      for (let i = 0; i < 260; i++) {
        before = v; v = stepVehicle(v, keys(i < 90 ? { moveX: 1, moveY: 0.5 } : i < 150 ? { moveY: -1 } : {}));
        for (const a of [0.5, 1]) car.update(1 / 60, before, v, a, around);
        if (i < 5) continue;
        for (const sole of soles(car)) assert.ok(Math.abs(sole) < 0.05, `${kind}, step ${i}: a tyre is ${sole.toFixed(3)} m from the road`);
        const c = readChassis(v.chassis!, {} as Chassis), right = at.set(1, 0, 0).transformDirection(car.body).y;
        assert.ok(Math.abs(right - Math.sin(c.roll) * Math.cos(c.pitch)) < 0.002); lean = Math.max(lean, Math.abs(c.roll));
      }
      assert.ok(lean > 0.03, kind);
    }
  } finally { tyres.on = old; }
});
test('on its side it lies on the road and does not sink into it', { skip: !index }, () => {
  const old = tyres.on; tyres.on = true;
  try {
    const car = make('pickup'); let v = fresh('pickup', 14);
    v = stepVehicle(v, keys({}));
    // Thrown over.
    v.chassis![FIELDS.findIndex(([name]) => name === 'roll')] = Math.round(1.6 * 4096); v.position[1] += 1;
    let least = 9;
    for (let i = 0; i < 70; i++) {
      const before = v; v = stepVehicle(v, keys({})); car.update(1 / 30, before, v, 1, around);
      if (i < 40) continue;
      const { min, max } = car.model; let low = 9;
      for (const x of [min.x, max.x]) for (const y of [0.5, max.y]) for (const z of [min.z, max.z]) low = Math.min(low, at.set(x * (y > 1 ? 0.8 : 0.98), y, z).applyMatrix4(car.body).y);
      least = Math.min(least, low);
      assert.ok(car.leaning > 1, `leans ${car.leaning}`);
      assert.ok(low > -0.3 && low < 0.3, `lowest corner at ${low.toFixed(2)}`);
    }
  } finally { tyres.on = old; }
});
test('the wheels one sees are turned as far as the wheels that steer', { skip: !index }, () => {
  const old = tyres.on; tyres.on = true;
  try {
    for (const kind of ['pickup', 'sedan', 'bus'] as const) {
      const car = make(kind); let v = fresh(kind, 15);
      // Into a bend, the handbrake, then holding against the slide.
      for (let i = 0; i < 110; i++) {
        const before = v; v = stepVehicle(v, keys(i < 20 ? { moveX: 1, moveY: 1 } : i < 40 ? { moveX: 1, buttons: B.crouch } : { moveX: -1, moveY: 0.5 }));
        const turned = last.lock; car.update(1 / 30, before, v, 1, around);
        if (Math.abs(v.driveSpeed!) > 4) assert.ok(Math.abs(car.lockNow - turned) < 0.09, `${kind}, step ${i}: seen ${car.lockNow.toFixed(3)}, driven ${turned.toFixed(3)}`);
      }
    }
  } finally { tyres.on = old; }
});
test('a hard bend does not smoke; the handbrake burns the rear tyres and not the front ones', { skip: !index }, () => {
  const old = tyres.on; tyres.on = true;
  try {
    for (const hand of [false, true]) {
      const car = make('sedan'); let v = fresh('sedan', 16), front = 0, rear = 0;
      for (let i = 0; i < 30; i++) { const before = v; v = stepVehicle(v, keys(i < 10 || !hand ? { moveX: 1, moveY: 0.6 } : { moveX: 1, buttons: B.crouch })); car.update(1 / 30, before, v, 1, around); front = Math.max(front, car.rub[0], car.rub[1]); rear = Math.max(rear, car.rub[2], car.rub[3]); }
      assert.ok(front < 7, `front ${front}`); assert.ok(hand ? rear > 12 : rear < 7, `rear ${rear}`);
    }
  } finally { tyres.on = old; }
});
test('who gets off a bike sees it come down onto its stand, not lean over in one picture', { skip: !index }, () => {
  for (const from of [0, 9]) {
    const car = make('dirtBike'); let v = fresh('dirtBike', from), last: number | undefined, rides = 0, most = 0;
    const lean = () => Math.asin(at.set(1, 0, 0).transformDirection(car.body).y);
    for (let i = 0; i < 180; i++) {
      // In a bend, and then nobody is on it.
      const before = v; v = stepVehicle(v, i < 60 ? keys({ moveX: from ? 1 : 0, moveY: from ? 0.5 : 0 }) : keys({})); if (i >= 60) v.occupants = [];
      for (const a of [0.5, 1]) { car.update(1 / 60, before, v, a, around); const now = lean(), by = Math.abs(now - (last ?? now)); if (i < 60) rides = Math.max(rides, by); else most = Math.max(most, by); last = now; }
    }
    // No faster than it leans into a bend under him.
    assert.ok(most < Math.max(0.035, rides * 1.25), `from ${from} m/s: ${(most * 57.3).toFixed(1)} degrees in one picture, ${(rides * 57.3).toFixed(1)} while he rides`); assert.ok(Math.abs(last! - 0.2) < 0.01, `rests at ${last}`);
  }
});

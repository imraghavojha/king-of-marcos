import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Matrix4, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { vehicles } from '../../vehicles/api.ts';
import type { Car } from '../../vehicles/car.ts';
import { SPECS } from '../../vehicles/specs.ts';
import type { Shown } from './animator.ts';
import { Boarding } from './boarding.ts';
import { Pose, type Rig } from './skeleton.ts';

test('the moving pickup loses its driver over four steps with his shoulders turning out', () => {
  const id = 91, car = { spec: SPECS.pickup, kind: 'pickup', speed: 7, body: new Matrix4() } as unknown as Car;
  vehicles.cars.set(id, car);
  try {
    const ctx = { snapshot: { vehicles: [{ id, occupants: [0] }] } } as unknown as ClientContext;
    const s = { state: { id: 0, vehicle: id, position: [-0.48, 0.15, 0.2] } } as Shown;
    const b = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose();
    const rig = { solve(p: Pose) { p.p.set(p.root); } } as Rig;
    group.position.fromArray(car.spec.seats[0].hip);
    b.before(ctx, s, group, pose);
    const prev = group.position.clone(), at = new Vector3();
    Object.assign(s.state, { vehicle: null, floored: 24, position: [-1.58, 0, 0.2] });
    let turn = 0;
    for (let step = 0; step < 5; step++) {
      b.before(ctx, s, group, pose);
      group.position.set(-1.58 - step * 0.18, 0.83, 0.2 - step * 7 / 30);
      group.quaternion.identity();
      const draw = b.show(1 / 30, s, rig, pose, group, mount);
      at.fromArray(draw.p).applyQuaternion(group.quaternion).add(group.position);
      assert.ok(at.distanceTo(prev) < 0.65, `step ${step}: ${at.distanceTo(prev)} m`);
      turn = Math.max(turn, group.quaternion.y);
      prev.copy(at);
    }
    assert.ok(turn > 0.16);
    assert.ok(Math.abs(at.x + 2.30) < 0.001 && Math.abs(group.quaternion.y) < 0.001);
  } finally { vehicles.cars.delete(id); }
});

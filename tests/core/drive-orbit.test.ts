import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { newMotion } from '../../src/shared/movement.ts';
import type { PlayerState, VehicleState } from '../../src/shared/types.ts';

test('accelerating after boarding from the opposite heading keeps the cab in the picture', () => {
  for (const hz of [30, 60, 90]) for (const sign of [-1, 1]) {
    const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16 / 9, 0.08, 500);
    const angle = 0.65, dt = 1 / hz, local = new Vector3();
    chase.yaw = angle + sign * 3.02;
    const car = { id: 0, kind: 'pickup', position: [0, 0, 0], rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)], driveSpeed: 0, health: 100 } as VehicleState;
    const player = { id: 0, position: car.position, velocity: [0, 0, 0], health: 100, stance: 'driving', vehicle: 0, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
    let worst = 0;
    for (let frame = 0; frame < 4 * hz; frame++) {
      const speed = car.driveSpeed = Math.min(12, Math.max(0, (frame * dt - 1) * 9));
      player.velocity[0] = -Math.sin(angle) * speed;
      player.velocity[2] = -Math.cos(angle) * speed;
      for (const i of [0, 2]) car.position[i] += player.velocity[i] * dt;
      chase.update(dt, player, player.position, null, camera, 'pickup', false, car);
      local.set(...car.position).project(camera);
      assert.ok(local.z < 1 && local.z > 0);
      worst = Math.max(worst, Math.abs(local.x));
    }
    assert.ok(worst < 0.25, hz + ' Hz, largest horizontal offset ' + worst);
    assert.ok(Math.cos(chase.yaw - angle) > 0.99);
  }
});

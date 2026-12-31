import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three/webgpu';
import { newMotion } from '../../src/shared/movement.ts';
import type { PlayerState, VehicleState } from '../../src/shared/types.ts';
import { settings } from '../../src/client/core/settings.ts';

test('reduced motion keeps steering follow but removes speed zoom, roll and suspension shake', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: true }) });
  try {
    const { ChaseCamera } = await import('../../src/client/core/camera.ts');
    const c = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,500);
    const car = { id: 1, kind: 'pickup', position: [0,0,0], rotation: [0,0,0,1], driveSpeed: 18,
      slip: 0, chassis: [16384,0,0,0,200], health: 100 } as VehicleState;
    const p = { id: 0, position: car.position, velocity: [0,0,-18], health: 100, stance: 'driving', vehicle: 1,
      aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
    const step = (frames: number) => {
      for (let i = 0; i < frames; i++) c.update(1/60, p, p.position, null, lens, 'pickup', false, car);
    };
    step(240);
    assert.ok(Math.abs(c.yaw - 1) < 0.01, 'point along chassis heading');
    assert.equal(lens.fov, settings.fov);
    assert.equal(lens.rotation.z, 0);
    const before = c.yaw;
    c.turn(0.85,0);
    step(24);
    assert.ok(Math.abs(c.yaw - before - 0.85) < 1e-6, 'look wins immediately');
    car.driveSpeed = -6;
    step(300);
    // It used to go round to the bonnet by itself: see src/client/vehicles/view.test.ts.
    assert.ok(Math.cos(c.yaw - 1) > 0.99, 'backwards too the view stays behind the car');
  } finally {
    if (original) Object.defineProperty(globalThis, 'matchMedia', original);
    else Reflect.deleteProperty(globalThis, 'matchMedia');
  }
});

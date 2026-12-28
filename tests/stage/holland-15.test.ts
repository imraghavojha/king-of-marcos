import assert from 'node:assert/strict';
import test from 'node:test';
import { holland } from '../../src/client/stage/film/scenes/open-gym.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('Holland pans down the hill even when the rider stops facing a parked car, with room above the eyes in the close-up', () => {
  const head: Vec3 = [-1469.3, 28.2, -178.9];
  const [first, portrait, rise] = holland.shots;
  for (const yaw of [0, 1.6, -2.3, Math.PI]) {
    const mount = { id: 5, kind: 'horse', position: [head[0], 26, head[2]], rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] };
    const ctx = { local: { state: { vehicle: 5 } }, snapshot: { vehicles: [mount] }, alpha: 1 } as unknown as ClientContext;
    for (const shot of [first, rise]) {
      const view = shot.place!(ctx, head);
      assert.ok(-Math.sin(view.yaw) > 0.55 && -Math.cos(view.yaw) > 0.55, 'the slope lies southeast');
    }
    for (const [i, [, eye]] of portrait.eye.entries()) {
      const aim = portrait.look[i][1], half = portrait.lens[i][1] * Math.PI / 360;
      assert.ok(aim[1] + Math.hypot(eye[0], eye[2]) * Math.tan(half) > 0.36);
    }
  }
});

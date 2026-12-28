import assert from 'node:assert/strict';
import test from 'node:test';
import { Course, toWorld } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('downward floor queries keep the corners of a moving, yawed and pitched block', () => {
  const yaw = 0.64, pitch = -0.24, c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(pitch), e = Math.sin(pitch);
  const ramp = { at: [-6, 1, 3] as Vec3, half: [2.4, 0.2, 5.9] as Vec3, yaw, pitch, surface: 'wood' as const };
  const course = new Course({ pieces: [{
    id: 'tilt', at: [140, -5, 60], yaw: 2.51,
    blocks: [{ at: [6, 0, -3], half: [4, 0.3, 3] }, ramp],
    keys: [{ t: 2, turn: [0, 0.1, 0.34], move: [-7, -2, 0] }],
  }] });
  course.state.starts[0] = 1;
  for (const tick of [1, 15, 32, 57, 72]) {
    course.now = tick;
    for (const x of [-2.3999, 0, 2.3999]) for (const z of [-5.8999, 0, 5.8999]) {
      const y = ramp.half[1];
      const p = toWorld(course.pose(0), [
        ramp.at[0] + c * x + s * (e * y + d * z),
        ramp.at[1] + d * y - e * z,
        ramp.at[2] - s * x + c * (e * y + d * z),
      ]);
      assert.ok(Math.abs(course.top(p[0], p[2], p[1] + 0.01) - p[1]) < 1e-7);
      assert.equal(course.found, 0);
      assert.equal(course.surface, 'wood');
      assert.ok(course.normal[1] > 0.5);
      assert.equal(course.top(p[0], p[2], p[1] - 0.01), -Infinity);
    }
  }
});

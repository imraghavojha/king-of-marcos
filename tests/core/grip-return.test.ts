import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { Steady } from '../../src/client/core/steady.ts';

test('after a catch at a rail the camera finishes its turn before returning to the shoulder', () => {
  for (const hz of [30, 60, 90]) for (const side of [-1, 1]) {
    const lens = new Steady(), foot: Vec3 = [0, 0, 0];
    let old: Vec3 = [0, 2.6, 3], rail = false;
    const step = (eye: Vec3, yaw: number, grip?: { lip: Vec3; normal: number }) => {
      const [heading] = lens.frame(1 / hz, foot, null, false, eye, yaw, -0.34, 0, 0,
        (_from, to) => !rail || to[2] > 1.4, false, false, grip);
      lens.remember(eye);
      const distance = Math.hypot(eye[0] - old[0], eye[1] - old[1], eye[2] - old[2]);
      old = eye;
      const gap = heading - Math.atan2(eye[0], eye[2]);
      return { distance, angle: Math.abs(Math.atan2(Math.sin(gap), Math.cos(gap))) };
    };
    step(old, 0);
    for (let i = 0; i < hz; i++) step([0, 2.6, 3], 0, { lip: [0, 1.3, 0], normal: 0 });
    const home: Vec3 = [side * 2, 2.5, -1.8];
    for (let i = 0; i < 3 * hz; i++) {
      rail = i / hz < 0.85;
      const { distance, angle } = step([...home], Math.atan2(home[0], home[2]));
      assert.ok(distance < 0.28, 'step ' + distance + ' m at ' + hz + ' Hz');
      assert.ok(angle < 0.55, 'player is out of frame at ' + hz + ' Hz');
    }
    assert.deepEqual(old, home);
  }
});

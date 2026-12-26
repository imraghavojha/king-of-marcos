import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import { inPicture } from './seen.ts';

test('a friend who is moved is hidden by a blink only if this lens shows him', () => {
  const camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 500);
  camera.position.set(0, 1.7, 0); camera.lookAt(0, 1.7, -10); camera.updateMatrixWorld(true);
  const open = { raycast: () => null }, wall = { raycast: (_: Vec3, d: Vec3, far: number) => (d[2] < 0 && far > 5 ? { point: [d[0] * 5, 1.7 + d[1] * 5, d[2] * 5] as Vec3 } : null) } as never;
  assert.ok(inPicture(camera, [0, 0, -12], open), 'in front');
  assert.ok(inPicture(camera, [9, 0, -10], open), 'at the edge');
  assert.ok(!inPicture(camera, [0, 0, 12], open), 'behind');
  assert.ok(!inPicture(camera, [30, 0, -10], open), 'off to the side');
  assert.ok(!inPicture(camera, [0, 0, -90], open), 'too far to tell');
  assert.ok(!inPicture(camera, [0, 0, -12], wall), 'behind a wall');
  assert.ok(inPicture(camera, [0, 0, -3], wall), 'in front of it');
});

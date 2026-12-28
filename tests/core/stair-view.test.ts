import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { shoulderField, WIDEST } from '../../src/client/core/camera.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('a tight turn on either shoulder keeps the head in the frame without changing the sight line', () => {
  for (const aspect of [1.6, 16 / 9]) for (const s of [-1, 1]) {
    const eye: Vec3 = [s * 0.75, 1.67, 0.31], foot: Vec3 = [0, 0, 0], head: Vec3 = [0, 1.62, 0];
    const yaw = s * 0.47, pitch = -0.06;
    const camera = new PerspectiveCamera(48, aspect, 0.08, 100);
    camera.position.set(...eye);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    const point = () => Math.abs(new Vector3(...head).project(camera).x);
    const ray = camera.getWorldDirection(new Vector3());
    assert.ok(point() > 1);
    camera.fov = shoulderField(eye, foot, head, yaw, pitch, aspect);
    camera.updateProjectionMatrix();
    assert.ok(camera.fov <= WIDEST && point() <= 0.781);
    assert.deepEqual(camera.getWorldDirection(new Vector3()), ray);
    assert.equal(shoulderField([0.6, 1.7, 2], foot, head, 0, 0, aspect), 0);
  }
});

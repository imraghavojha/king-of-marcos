import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Rooms } from '../../src/client/stage/missions/12-rooms.ts';
import type { ClientContext } from '../../src/client/core/context.ts';

test('library furniture bounds contain the live instances and uploads stop when the eye holds', () => {
  const rooms = new Rooms(), camera = new T.PerspectiveCamera();
  const ctx = { camera, tier: 'high' } as ClientContext;
  const matrix = new T.Matrix4(), sphere = new T.Sphere();
  let tested = 0;
  for (const batch of rooms.batches.slice(0, 5)) {
    camera.position.set(...batch.items[0].at).y += 1.35;
    rooms.update(ctx, 0);
    for (const { mesh } of rooms.batches) if (mesh.visible) {
      assert.equal(mesh.instanceMatrix.usage, T.StaticDrawUsage);
      assert.ok(mesh.frustumCulled && mesh.boundingSphere && mesh.geometry.boundingSphere);
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix);
        assert.ok(sphere.center.distanceTo(mesh.boundingSphere.center) + sphere.radius <= mesh.boundingSphere.radius + 1e-5);
        tested++;
      }
    }
    const versions = () => rooms.batches.map(({ mesh }) => [mesh.instanceMatrix.version, mesh.instanceColor?.version]);
    const before = versions();
    rooms.update(ctx, 1);
    assert.deepEqual(versions(), before);
  }
  assert.ok(tested > 0);
  assert.equal(rooms.loose.frustumCulled, false);
  assert.equal(rooms.loose.instanceMatrix.usage, T.DynamicDrawUsage);
});

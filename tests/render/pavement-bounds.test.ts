import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { boundPavement } from '../../src/client/world/terrain/land.ts';

test('a flat tile only enters the picture at its real height, including a transformed grazing edge', () => {
  const geometry = new T.PlaneGeometry(64, 64, 32, 32).rotateX(-Math.PI / 2);
  geometry.computeBoundingBox();
  const mesh = new T.Mesh(geometry);
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, .1, 100);
  camera.position.set(0, 25, 50); camera.updateMatrixWorld();
  const view = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  assert.ok(mesh.intersectsFrustum(view));
  boundPavement(mesh);
  assert.equal(mesh.intersectsFrustum(view), false);
  mesh.position.y = 23; mesh.updateMatrixWorld();
  assert.equal(mesh.intersectsFrustum(view), true);
  mesh.position.y = 0; mesh.rotation.x = Math.PI / 3; mesh.updateMatrixWorld();
  assert.equal(mesh.intersectsFrustum(view), true);
});

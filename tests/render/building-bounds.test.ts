import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Arena } from '../../src/client/world/arena.ts';

test('batched towers keep every visible face and one contiguous draw through camera turns and panel loss', () => {
  const renderer = { initTexture() {}, backend: { has: () => false } } as unknown as T.WebGPURenderer;
  const arena = new Arena(renderer, [{ name: 'position', type: Float32Array, size: 3 }]);
  const material = new T.MeshBasicMaterial(), lane = arena.lane({ material });
  const position: number[] = [], indices: number[] = [];
  for (let i = 0; i < 30; i++) {
    position.push(i * 5, 0, 0, i * 5 + 4, 0, 0, i * 5, 8, 0);
    for (let j = 0; j < 128; j++) indices.push(i * 3, i * 3 + 1, i * 3 + 2);
  }
  const data = { position: Float32Array.from(position), index: Uint32Array.from(indices) };
  const left = arena.add(lane, data, { x: 2300, y: 57, z: 400 }, true)!;
  const right = arena.add(lane, data, { x: 2300, y: 57, z: 398 }, true)!;
  arena.update(); arena.group.updateMatrixWorld();
  const mesh = arena.group.children[0] as T.Mesh & { _mergedDrawCount: number; _mergedDrawCounts: Int32Array; _mergedDrawStarts: Int32Array };
  const camera = new T.PerspectiveCamera(52, 1.6, 0.1, 1500);
  const clip = new T.Matrix4(), f = new T.Frustum();
  for (const reversed of [true, false]) {
    Object.assign(camera, { _reversedDepth: reversed });
    camera.coordinateSystem = T.WebGPUCoordinateSystem; camera.updateProjectionMatrix();
    for (let i = 0; i < 30; i++) {
      camera.position.set(2300 + 5 * i, 60, 409);
      camera.rotation.y = Math.sin(i * 0.4) * 0.6;
      camera.updateMatrixWorld();
      if (i === 10) arena.blank(left, 3 * 128 * 4, 3 * 128);
      f.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, reversed);
      (mesh.onBeforeRender as unknown as (r: null, s: null, c: T.Camera) => void)(null, null, camera);
      assert.equal(mesh._mergedDrawCount, 2);
      for (const [k, piece] of [left, right].entries()) {
        const start = mesh._mergedDrawStarts[k] / 4 - piece.first, end = start + mesh._mergedDrawCounts[k];
        assert.ok(start >= 0 && end <= piece.count && end - start < piece.count);
        for (let j = 0; j < 30; j++) {
          const x = 2300 + j * 5, z = 400 - k * 2;
          if (f.intersectsBox(new T.Box3(new T.Vector3(x, 57, z), new T.Vector3(x + 4, 65, z)))) {
            assert.ok(start <= j * 384 && end >= (j + 1) * 384);
          }
        }
      }
    }
  }
  mesh.geometry.dispose(); material.dispose();
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { floorShadow } from '../../src/client/stage/floor-shadow.ts';

test('a turning floor drops no triangle within the lamp or sun and restores the player range', () => {
  const g = new T.BufferGeometry(), xyz: number[] = [], indices: number[] = [];
  for (let j = -14; j <= 14; j++) {
    for (let i = 0; i < 96; i++) {
      const k = xyz.length / 3, z = j * 2;
      xyz.push(i / 10, 0, z, i / 10, 0, z + 1, i / 10 + 1, 0, z);
      indices.push(k, k + 1, k + 2);
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(indices);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
  floorShadow(mesh);
  const render = mesh.onBeforeShadow as unknown as (r: null, o: T.Mesh, c: T.Camera) => void;
  const sun = new T.OrthographicCamera(-12, 12, 12, -12, 0, 200);
  const lamp = new T.PerspectiveCamera(128, 1, 0.05, 10);
  const view = new T.Matrix4(), box = new T.Box3(), v = new T.Vector3();
  for (const camera of [sun, lamp]) for (const reversed of [true, false]) {
    Object.assign(camera, { _reversedDepth: reversed });
    camera.coordinateSystem = T.WebGPUCoordinateSystem;
    camera.position.set(1, 3, 2); camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    let kept = 0, skipped = 0;
    for (let i = 0; i < 20; i++) {
      mesh.rotation.set(i * 0.3, i * 0.5, i * 0.12);
      mesh.position.set(i - 10, i * 0.2, i - 12); mesh.updateMatrixWorld();
      g.setDrawRange(3, indices.length - 9);
      render(null, mesh, camera);
      const { start, count } = g.drawRange;
      const local = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(view, mesh.matrixWorld), camera.coordinateSystem, reversed);
      for (let k = 3; k < indices.length - 6; k += 3) {
        if (k >= start && k < start + count) { kept++; continue; }
        skipped++;
        box.makeEmpty();
        for (let j = 0; j < 3; j++) box.expandByPoint(v.fromBufferAttribute(g.attributes.position, indices[k + j]));
        if (!local.intersectsBox(box)) continue;
        assert.ok(camera === lamp && box.distanceToPoint(v.copy(camera.position).applyMatrix4(new T.Matrix4().copy(mesh.matrixWorld).invert())) > lamp.far);
      }
      (mesh.onAfterShadow as () => void)();
      assert.deepEqual(g.drawRange, { start: 3, count: indices.length - 9 });
    }
    assert.ok(kept > 0 && skipped > 0);
  }
  g.dispose(); mesh.material.dispose();
});

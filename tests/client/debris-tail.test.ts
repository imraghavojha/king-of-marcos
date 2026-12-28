import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { indexShadow } from '../../src/client/world/buildings/debris-shadow.ts';
import { shape } from '../../src/client/world/buildings/pieces.ts';

test('each skipped rubble caster lies wholly outside a single plane of that light', () => {
  const g = shape('slab', 2), p = g.attributes.position, n = 253;
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), n);
  const q = new T.Quaternion(), m = new T.Matrix4(), v = new T.Vector3(), view = new T.Matrix4(), frustum = new T.Frustum();
  mesh.position.set(11, -5, 6); mesh.rotation.y = 0.32; mesh.updateMatrixWorld();
  for (let i = 0; i < n; i++) {
    q.setFromEuler(new T.Euler(i * 0.23, i * 0.71, i * 0.12));
    mesh.setMatrixAt(i, m.compose(new T.Vector3(i / 3 - 40, i % 3, i % 7 - 5), q, v.set(i % 8, 0.3, i % 5)));
  }
  const original = mesh.instanceMatrix.array.slice();
  indexShadow(mesh);
  const before = mesh.onBeforeShadow as unknown as (r: null, o: T.Mesh, c: T.Camera) => void;
  for (const reversed of [false, true]) for (const c of [new T.PerspectiveCamera(128, 1, 0.1, 20), new T.OrthographicCamera(-12, 12, 12, -12, 0, 800)]) {
    Object.assign(c, { _reversedDepth: reversed });
    c.coordinateSystem = T.WebGPUCoordinateSystem; c.updateProjectionMatrix();
    let kept = 0, omitted = 0;
    for (let frame = 0; frame < 20; frame++) {
      c.position.set(frame * 6 - 55, 2, 4); c.lookAt(frame * 6 - 55, -3, 0); c.updateMatrixWorld();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
      before(null, mesh, c);
      kept += mesh.count; omitted += n - mesh.count;
      for (let i = mesh.count; i < n; i++) {
        mesh.getMatrixAt(i, m); m.premultiply(mesh.matrixWorld);
        assert.ok(frustum.planes.some(plane => {
          for (let j = 0; j < p.count; j++) if (plane.distanceToPoint(v.fromBufferAttribute(p, j).applyMatrix4(m)) >= 0) return false;
          return true;
        }));
      }
      (mesh.onAfterShadow as () => void)();
      assert.equal(mesh.count, n); assert.equal(mesh.geometry, g);
    }
    assert.ok(kept && omitted);
  }
  assert.deepEqual(mesh.instanceMatrix.array, original);
  g.dispose(); mesh.material.dispose(); mesh.dispose();
});

test('a camera turn preserves the full draw for the next view, including a nested shadow draw', () => {
  const g = shape('rough', 1), mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 200);
  const c = new T.PerspectiveCamera(57, 1.6, 0.1, 160), lamp = new T.OrthographicCamera(-80, 80, 80, -80, 0, 300);
  lamp.position.z = 60; lamp.updateMatrixWorld();
  indexShadow(mesh);
  const view = mesh.onBeforeRender as unknown as (r: null, s: null, c: T.Camera) => void;
  const close = mesh.onAfterRender as () => void;
  const shadow = mesh.onBeforeShadow as unknown as (r: null, o: T.Mesh, c: T.Camera) => void;
  const m = new T.Matrix4();
  for (let frame = 0; frame < 40; frame++) {
    const visible = frame * 5;
    for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, m.makeTranslation(0, 0, i < visible ? -20 : 20));
    view(null, null, c);
    assert.equal(mesh.count, Math.max(visible, 1));
    close();
    assert.equal(mesh.count, 200);
    shadow(null, mesh, lamp);
    view(null, null, lamp);
    assert.equal(mesh.count, 200);
    close();
    (mesh.onAfterShadow as () => void)();
    assert.equal(mesh.geometry, g);
    assert.equal(mesh.count, 200);
  }
  g.dispose(); mesh.material.dispose(); mesh.dispose();
});

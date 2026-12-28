import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { floorShadow } from '../../src/client/stage/floor-shadow.ts';

test('the floor body follows holes, checkpoint repair, draw ranges and disposal', async () => {
  await MeshoptSimplifier.ready;
  const g = new T.BoxGeometry(6, 0.2, 4, 20, 4, 20);
  const mesh: T.Mesh = new T.Mesh(g, new T.MeshBasicMaterial());
  const camera = new T.OrthographicCamera(-12, 12, 12, -12, 0, 150);
  camera.position.set(0, 10, 1); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const before = mesh.onBeforeShadow;
  floorShadow(mesh);
  assert.notEqual(before, mesh.onBeforeShadow);
  const draw = () => {
    (mesh.onBeforeShadow as unknown as (r: null, o: T.Mesh, c: T.Camera) => void)(null, mesh, camera);
    const depth = mesh.geometry;
    (mesh.onAfterShadow as () => void)();
    assert.equal(mesh.geometry, g);
    return depth;
  };
  const body = draw(), index = g.index!, original = index.array.slice();
  assert.notEqual(body, g);
  assert.equal(body.attributes.position, g.attributes.position);
  assert.ok(body.index!.count < index.count / 2);
  assert.ok(body.index!.array.every(v => original.includes(v)));
  index.array.fill(0, 0, 30); index.needsUpdate = true;
  assert.equal(draw(), g);
  index.array.set(original); index.needsUpdate = true;
  assert.equal(draw(), body);
  g.setDrawRange(0, 3);
  assert.equal(draw(), g);
  assert.deepEqual(g.drawRange, { start: 0, count: 3 });
  let disposed = false;
  body.addEventListener('dispose', () => { disposed = true; });
  g.dispose(); assert.ok(disposed);
});

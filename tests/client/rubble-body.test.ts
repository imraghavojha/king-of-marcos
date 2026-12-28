import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { indexShadow } from '../../src/client/world/buildings/debris-shadow.ts';
import { shape, VARIANTS } from '../../src/client/world/buildings/pieces.ts';

test('rubble bodies retain the broad outline of the seeded fracture from every side', () => {
  const v = new T.Vector3(), axis = new T.Vector3();
  function reach(g: T.BufferGeometry) {
    const p = g.attributes.position;
    let d = -Infinity;
    for (let i = 0; i < p.count; i++) d = Math.max(d, v.fromBufferAttribute(p, i).dot(axis));
    return d;
  }
  for (const kind of ['rough', 'slab', 'block', 'flake', 'lamp', 'chair', 'frame', 'room', 'board', 'courses'] as const) {
    for (let k = 0; k < VARIANTS[kind]; k++) {
      const g = shape(kind, k), body = shape(kind, k, true);
      assert.ok(body.attributes.position.count <= 72 * 3);
      let error = 0;
      for (let j = 0; j < 96; j++) {
        axis.setFromSphericalCoords(1, Math.acos((j + 0.5) / 48 - 1), j * 2.4);
        error += Math.abs(reach(g) - reach(body));
      }
      assert.ok(error / 96 < (kind === 'slab' ? 0.18 : 0.065), kind + k + ': ' + error / 96);
      g.dispose(); body.dispose();
    }
  }
});

test('small rubble keeps contact in near maps and skips the distant sun and out-of-range lamps', () => {
  const g = shape('rough', 4), mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 3);
  const m = new T.Matrix4();
  for (const [i, z] of [2, 6, 90].entries()) mesh.setMatrixAt(i, m.makeScale(0.1, 0.1, 0.1).setPosition(i === 1 ? 7 : 0, 0, -z));
  indexShadow(mesh, g, true);
  const render = mesh.onBeforeShadow as unknown as (r: null, o: T.Mesh, c: T.Camera) => void;
  for (const [camera, expected] of [
    [new T.OrthographicCamera(-130, 130, 130, -130, 0, 900), 0],
    [new T.OrthographicCamera(-420, 420, 420, -420, 0, 900), 0],
    [new T.OrthographicCamera(-12, 12, 12, -12, 0, 900), 3],
    [new T.PerspectiveCamera(128, 1, 0.1, 8), 1],
    [new T.PerspectiveCamera(128, 1, 0.1, 100), 2],
  ] as const) {
    render(null, mesh, camera);
    assert.equal(mesh.count, expected);
    (mesh.onAfterShadow as () => void)();
    assert.equal(mesh.geometry, g);
    assert.equal(mesh.count, 3);
  }
  g.dispose(); mesh.material.dispose(); mesh.dispose();
});

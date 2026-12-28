import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { PropShadows } from '../../src/client/stage/prop-shadows.ts';
import { Layer, render } from '../../src/client/render/api.ts';

test('a broken floor leaves the cache when its parents move or hide or a panel is lost', () => {
  const cache = new PropShadows(), mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2));
  mesh.castShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.matrix.makeTranslation(-20, 0, 0);
  const pose = new T.Matrix4().makeTranslation(42, 1, 0);
  const old = render.sun, calls: number[] = [];
  render.sun = { changed: (box: T.Box3) => calls.push(box.min.x) } as unknown as typeof old;
  const step = (visible = true) => cache.update(mesh, 0.3, pose, visible);
  try {
    step(); step(); step();
    assert.ok(mesh.layers.isEnabled(Layer.settled));
    pose.makeTranslation(43, 1, 0);
    step();
    assert.ok(mesh.layers.isEnabled(Layer.dynamic));
    step(); step();
    mesh.geometry.index!.needsUpdate = true;
    step();
    assert.ok(mesh.layers.isEnabled(Layer.dynamic));
    step(); step();
    step(false);
    assert.deepEqual(calls, [41, 41, 42, 42, 42, 42]);
    assert.ok(mesh.layers.isEnabled(Layer.dynamic));
    assert.equal(mesh.matrix.elements[12], -20);
  } finally { render.sun = old; }
});

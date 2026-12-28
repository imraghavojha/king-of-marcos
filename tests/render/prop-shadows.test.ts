import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { PropShadows } from '../../src/client/stage/prop-shadows.ts';
import { Layer, render } from '../../src/client/render/api.ts';

test('only a stable prop goes into the shadow cache, old bounds are released on movement, hiding, detail change and removal', () => {
  const mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2));
  const sun = render.sun, dirty: T.Box3[] = [];
  render.sun = { changed: (box: T.Box3) => dirty.push(box.clone()) } as unknown as typeof sun;
  const cache = new PropShadows();
  const wait = () => { for (let i = 0; i < 50; i++) cache.update(mesh, 1 / 60); };
  try {
    wait();
    assert.equal(dirty.length, 0);
    mesh.castShadow = true;
    wait(); wait();
    assert.equal(dirty.length, 1);
    assert.ok(mesh.layers.isEnabled(Layer.settled));
    mesh.position.x = 10;
    cache.update(mesh, 1 / 60);
    assert.ok(mesh.layers.isEnabled(Layer.dynamic));
    assert.deepEqual(dirty[1].max.toArray(), [1, 1, 1]);
    wait();
    assert.deepEqual(dirty[2].max.toArray(), [11, 1, 1]);
    mesh.geometry = new T.BoxGeometry(4, 4, 4);
    wait();
    assert.deepEqual(dirty[4].max.toArray(), [12, 2, 2]);
    mesh.layers.set(Layer.shadowOnly); wait();
    assert.equal(dirty.length, 6);
    assert.ok(mesh.layers.isEnabled(Layer.shadowOnly));
    mesh.layers.set(Layer.settled); wait();
    cache.drop(mesh);
    assert.equal(dirty.length, 8);
    assert.ok(mesh.layers.isEnabled(Layer.dynamic));
  } finally { render.sun = sun; }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { mirrors } from './reflections.mjs';
import samples from './mirrors.json' with { type: 'json' };

test('walk-mode mirrors have distinct, bounded views for both basins', () => {
  for (const name of ['tower', 'san-jacinto']) {
    const [left, right] = samples[name];
    assert.notDeepEqual(left, right);
    for (const view of [left, right]) {
      assert.equal(view.length, 60);
      assert.ok(view.every((row) => row.length === 48 && row.every((k) => /^[a-f0-9]{6}$/.test(samples.palette[k]))));
      assert.ok(new Set(view.flat()).size > 3);
    }
  }
});

test('two suites share one reverse view per building and release textures on unload', (t) => {
  const textures = [],
    disposed = [];
  t.mock.method(T.TextureLoader.prototype, 'load', (url) => {
    const image = new T.Texture();
    image.addEventListener('dispose', () => disposed.push(url));
    textures.push(url);
    return image;
  });
  const ctx = { scene: new T.Scene(), camera: new T.PerspectiveCamera() };
  const live = mirrors(ctx, { tower: 'blue-tile', 'san-jacinto': 'red-tile' });
  const surfaces = [];
  ctx.scene.traverse((o) => {
    if (o.isMesh) surfaces.push(o);
  });
  assert.equal(surfaces.length, 8);
  live.update();
  assert.equal(textures.length, 0);
  for (const s of surfaces) {
    const uv = s.geometry.attributes.uv;
    assert.ok(uv.getX(0) > uv.getX(1));
    s.getWorldPosition(ctx.camera.position);
    live.update();
    assert.ok(s.visible);
    live.power(false);
    assert.equal(s.material.emissiveIntensity, 0);
    live.power(true);
    assert.ok(s.material.emissiveIntensity > 0);
  }
  assert.deepEqual(textures, ['blue-tile', 'red-tile']);
  live.dispose();
  assert.equal(ctx.scene.children.length, 0);
  assert.deepEqual(disposed, textures);
});

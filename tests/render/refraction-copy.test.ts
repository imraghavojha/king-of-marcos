import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Screen } from '../../src/client/render/screen.ts';
import { frame } from '../../src/client/render/uniforms.ts';

test('both refraction passes cover the scaled picture and its bilinear edge', () => {
  const size = frame.size.value as T.Vector2, saved = size.clone();
  const lit = { texture: new T.Texture() }, behind = { texture: new T.Texture() };
  const calls: (number[] | null)[] = [];
  const gpu = { webgpu: true, renderer: {
    copyTextureToTexture(src: T.Texture, dst: T.Texture, box: T.Box2 | null) {
      assert.equal(src, lit.texture);
      assert.equal(dst, behind.texture);
      calls.push(box ? [...box.min.toArray(), ...box.max.toArray()] : null);
    },
  } };
  const screen = Object.assign(Object.create(Screen.prototype), { live: new T.Box2(), gpu, lit, behind, width: 1920, height: 1080 });
  try {
    size.set(1248, 704); screen.copyBehind();
    size.set(1920, 1080); screen.copyBehind();
    size.set(1600, 900); screen.copyBehind();
    gpu.webgpu = false; screen.copyBehind();
    assert.deepEqual(calls, [[0, 0, 1249, 705], [0, 0, 1920, 1080], [0, 0, 1601, 901], null]);
  } finally { size.copy(saved); }
});

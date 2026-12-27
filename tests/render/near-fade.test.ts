import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { render } from '../../src/client/render/api.ts';
import { Parade } from '../../src/client/render/warm.ts';
import { thin } from '../../src/client/stage/aside.ts';
import * as small from '../../src/client/stage/small.ts';


test('two props with three levels share one cached fade, even after repeated preparation', async () => {
  const mat = new T.MeshStandardNodeMaterial(), geometry = new T.BoxGeometry();
  const models = new Map(['desk', 'cup'].map(key => [key, [geometry, geometry, geometry]] as [string, T.BufferGeometry[]]));
  const ctx = { assets: { has: () => false } } as unknown as ClientContext;
  const scene = new T.Scene(), parade = new Parade(scene);
  const playing = render.playing, start = render.expected.length;
  try {
    small.use(models, mat);
    render.playing = false;
    await small.load(ctx);
    await small.load(ctx);
    for (const obj of render.expected.slice(start)) parade.scan(obj);
    assert.ok(parade.enter());
    const shown = scene.getObjectByName('Parade')!.children as T.Mesh[];
    const fades = shown.filter(m => m.material === thin(mat));
    assert.equal(fades.length, 1);
    assert.ok(fades[0].castShadow && fades[0].receiveShadow);
    assert.equal(fades[0].geometry, geometry);
    assert.equal(small.build('cup')!.material, mat);
    assert.ok(shown.some(m => m.material === mat && !m.castShadow));
    render.expected.length = start;
    render.playing = true;
    await small.load(ctx);
    assert.equal(render.expected.length, start);
  } finally {
    render.playing = playing;
    render.expected.length = start;
    small.use(new Map(), undefined);
    parade.leave();
  }
});

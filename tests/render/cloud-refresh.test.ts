import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three/webgpu';
import { QUALITY } from '../../src/client/render/quality.ts';
import { Sky } from '../../src/client/render/sky.ts';

test('a WebGPU cut fills the two live cloud maps directly and leaves the next tile at zero', async () => {
  const maps = [0, 1, 2].map(texture => ({ texture })), seen: unknown[] = [];
  const pass = { render() {} };
  let copies = 0, probes = 0;
  const sky = Object.assign(Object.create(Sky.prototype), {
    quality: QUALITY.high, gpu: { webgpu: true, renderer: { copyTextureToTexture() { copies++; } } },
    tile: 19, turn: 0, step: 0, maps, drawn: new T.Vector3(), drift: new T.Vector2(4, 8),
    driftAt: maps.map(() => new T.Vector2()), mapA: {}, mapB: {}, brush: { texture: -1 },
    thin: pass, scatter: pass, dome: pass, plainPass: pass, probePass: pass,
    drawMirror() {}, settle() {}, readProbe() { probes++; },
    clouds: { render(_gpu: unknown, target: unknown) { seen.push(target); } },
  });
  await sky.draw(true);
  assert.deepEqual(seen, [maps[2], maps[0]]);
  assert.equal(copies, 0);
  assert.equal(sky.tile, 0);
  assert.equal(sky.mapA.value, 2);
  assert.equal(sky.mapB.value, 0);
  assert.ok(sky.driftAt[0].equals(sky.drift) && sky.driftAt[1].equals(sky.drift));
  for (let i = 0; i < 60; i++) await sky.draw();
  assert.equal(copies, 30);
  assert.equal(probes, 3);
  await sky.draw(false, true);
  assert.equal(copies, 34);
  sky.gpu.webgpu = false;
  await sky.draw(true);
  assert.equal(copies, 34 + 2 * 16 * 16);
  assert.equal(sky.tile, 0);
});

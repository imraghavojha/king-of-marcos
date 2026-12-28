import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Shadows } from '../../src/client/render/shadows.ts';
import { Sky } from '../../src/client/render/sky.ts';
import { QUALITY } from '../../src/client/render/quality.ts';
import { environment } from '../../src/client/render/uniforms.ts';
import type { Gpu } from '../../src/client/render/gpu.ts';
import { LIGHT_CYCLE } from '../../src/client/render/light-cycle.ts';

test('the lighting cycle spreads out every mirror level, cloud strip and distant cascade', () => {
  assert.equal(LIGHT_CYCLE.length, 32);
  for (const s of LIGHT_CYCLE) assert.equal([s.clouds, s.mirror >= 0, s.plain, s.probe, s.atmosphere, s.cascade >= 0].filter(Boolean).length, 1);
  assert.deepEqual(LIGHT_CYCLE.map(s => s.mirror).filter(n => n >= 0), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(LIGHT_CYCLE.filter(s => s.clouds).length * 2, 16);
  assert.equal(LIGHT_CYCLE.filter(s => s.plain).length, 1);
  assert.equal(LIGHT_CYCLE.filter(s => s.probe).length, 1);
  for (let i = 0; i < 32; i++) {
    const slots = LIGHT_CYCLE.concat(LIGHT_CYCLE).slice(i, i + 8);
    assert.equal(slots.filter(s => s.cascade === 3).length, 1);
    assert.equal(slots.slice(0, 4).filter(s => s.cascade === 2).length, 1);
  }
});

test('sky and sun follow their slots and a sudden move refreshes all lost coverage at once', async () => {
  const draws: number[] = [], passes: string[] = [];
  let pass = '';
  const gpu = {
    webgpu: true, begin: (name: string) => { pass = name; }, end() {},
    renderer: {
      shadowMap: { type: T.PCFShadowMap }, getRenderObjectFunction() {}, setRenderObjectFunction() {},
      setRenderTarget(_rt: unknown, layer: number) { if (pass === 'Shadows, moving') draws.push(layer); },
      copyTextureToTexture() {}, render() {},
    },
  } as unknown as Gpu;
  const fake = (name: string) => ({ render: () => passes.push(name) });
  const sky = Object.assign(Object.create(Sky.prototype), {
    gpu, quality: QUALITY.high, tile: 0, turn: 0, step: 0, drift: new T.Vector2(), driftAt: [0, 1, 2].map(() => new T.Vector2()),
    drawn: new T.Vector3(), thin: fake('thin'), scatter: fake('scatter'), dome: fake('dome'),
    plainPass: fake('plain'), probePass: fake('probe'), settle() {}, readProbe() {},
    drawMirror(i: number) { passes.push('mirror' + i); },
    drawCloudTile(n: number) { passes.push('strip' + n); },
  });
  const sun = new Shadows(gpu, new T.Scene(), QUALITY.high);
  const dir = environment.sunDirection.value, old = dir.clone();
  const at = new T.Vector3(), forward = new T.Vector3(0, 0, -1);
  try {
    dir.set(0, 1, 0);
    sun.always = true;
    sun.update(at, forward);
    assert.deepEqual(draws, [0, 1, 2, 3]);
    for (const slot of LIGHT_CYCLE) {
      draws.length = passes.length = 0;
      await sky.draw(false, false, false, slot);
      sun.update(at, forward, slot);
      assert.deepEqual(draws, slot.cascade < 0 ? [0, 1] : [0, 1, slot.cascade]);
      if (slot.clouds) assert.deepEqual(passes, ['strip2']);
      if (slot.mirror >= 0) assert.deepEqual(passes, ['mirror' + slot.mirror]);
      if (slot.cascade >= 0) assert.deepEqual(passes, []);
      if (slot.plain || slot.probe) assert.deepEqual(passes, [slot.plain ? 'plain' : 'probe']);
    }
    draws.length = 0;
    sun.update(at.set(500, 0, 500), forward, LIGHT_CYCLE[0]);
    assert.deepEqual(draws, [0, 1, 2, 3]);
  } finally { dir.copy(old); }
});

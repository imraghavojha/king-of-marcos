import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three/webgpu';
import { QUALITY } from '../../src/client/render/quality.ts';
import { Sky } from '../../src/client/render/sky.ts';
import { environment } from '../../src/client/render/uniforms.ts';

test('a WebGPU cut fills the two live cloud maps directly and leaves the next tile at zero', async () => {
  const maps = [0, 1, 2].map(texture => ({ texture })), seen: unknown[] = [];
  const pass = { render() {} };
  let copies = 0, probes = 0, area = 0;
  const tile = QUALITY.high.cloudSize / 16;
  const sky = Object.assign(Object.create(Sky.prototype), {
    quality: QUALITY.high, gpu: { webgpu: true, renderer: { copyTextureToTexture(_src: unknown, _dst: unknown, region: T.Box2 | null) {
      copies++;
      area += region ? (region.max.x - region.min.x) * region.max.y : tile * tile;
    } } },
    strip: { texture: -2 }, region: new T.Box2(new T.Vector2(), new T.Vector2()), destination: new T.Vector2(),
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
  // The four tiles at 30–33 straddle a row. One render and two copies.
  assert.equal(seen.length, 33);
  assert.equal(copies, 32);
  assert.equal(area, 34 * tile * tile);
  sky.gpu.webgpu = false;
  await sky.draw(true);
  assert.equal(copies, 32 + 2 * 16 * 16);
  assert.equal(area, (34 + 2 * 16 * 16) * tile * tile);
  assert.equal(sky.tile, 0);
});

test('the playable sky never draws two passes together, including through a time cut and a glide', async () => {
  const work: string[] = [], maps = [0, 1, 2].map(texture => ({ texture }));
  const pass = (name: string) => ({ render() { work.push(name); } });
  const counts = new Map<string, number>();
  const widths: number[] = [];
  const sky = Object.assign(Object.create(Sky.prototype), {
    quality: QUALITY.high,
    gpu: { webgpu: true, renderer: { copyTextureToTexture(_a: unknown, _b: unknown, region: T.Box2 | null, at: T.Vector2) {
      const width = region ? region.max.x - region.min.x : 96;
      assert.ok(at.x + width <= 1536 && at.y + 96 <= 1536);
      widths.push(width);
    } } },
    strip: { texture: -2 }, region: new T.Box2(new T.Vector2(), new T.Vector2()), destination: new T.Vector2(),
    tile: 0, turn: 0, step: 0, maps, drawn: new T.Vector3(), drift: new T.Vector2(4, 8),
    driftAt: maps.map(() => new T.Vector2()), mapA: {}, mapB: {}, brush: { texture: -1 },
    thin: pass('thin'), scatter: pass('scatter'), dome: pass('dome'), plainPass: pass('plain'), probePass: pass('probe'),
    drawMirror(i: number) { work.push('mirror' + i); }, settle() {}, readProbe() {}, clouds: pass('clouds'),
  });
  for (let frame = 0; frame < 192; frame++) {
    work.length = 0;
    if (frame === 3) sky.hazeDrawn = -10;
    if (frame > 124) sky.drawn.set(-2, -2, -2);
    await sky.draw(false, frame > 124, frame === 0);
    assert.ok(work.length <= 1, 'frame ' + frame + ' drew ' + work.join(', '));
    if (work.length) counts.set(work[0], (counts.get(work[0]) ?? 0) + 1);
  }
  assert.equal(sky.refreshing, 0);
  assert.equal(widths.filter(w => w === 1536).length, 32);
  assert.ok(widths.includes(96) && widths.includes(384));
  for (const name of ['plain', 'probe', ...Array.from({ length: 8 }, (_, i) => 'mirror' + i)]) assert.equal(counts.get(name), 6, name);
});

test('after a time cut no cloud is painted before the clear sky behind it is new, also while the sun moves on', async (t) => {
  // Two rows of clouds before the old sky and the rest before the new one stood over mission 1 as a slab with straight edges.
  const was = environment.solarDirection.value.clone();
  t.after(() => environment.solarDirection.value.copy(was));
  environment.solarDirection.value.set(0.9, 0.1, 0.4);
  for (const moves of [0, 0.01]) {
    const work: string[] = [], maps = [0, 1, 2].map(texture => ({ texture }));
    const pass = (name: string) => ({ render() { work.push(name); } });
    const sky = Object.assign(Object.create(Sky.prototype), {
      quality: QUALITY.high, gpu: { webgpu: true, renderer: { copyTextureToTexture() {} } },
      strip: { texture: -2 }, region: new T.Box2(new T.Vector2(), new T.Vector2()), destination: new T.Vector2(),
      tile: 19, turn: 0, step: 7, maps, hazeDrawn: -10, drawn: new T.Vector3(9, 9, 9), drift: new T.Vector2(4, 8),
      driftAt: maps.map(() => new T.Vector2()), mapA: {}, mapB: {}, brush: { texture: -1 },
      thin: pass('thin'), scatter: pass('scatter'), dome: pass('dome'), plainPass: pass('plain'), probePass: pass('probe'),
      drawMirror() {}, settle() {}, readProbe() {}, clouds: pass('clouds'),
    });
    let frames = 0;
    for (; frames === 0 || sky.refreshing; frames++) {
      environment.solarDirection.value.x -= moves;
      await sky.draw(false, false, frames === 0);
      assert.ok(frames < 150, 'the sun that moves must not keep the clouds from being painted');
    }
    assert.ok(work.indexOf('dome') >= 0 && work.indexOf('dome') < work.indexOf('clouds'), work.slice(0, 12).join(', '));
    assert.equal(work.filter(w => w === 'clouds').length, 32);
  }
});

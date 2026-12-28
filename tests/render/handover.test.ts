import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Course } from '../../src/shared/course.ts';
import { city, type CityHost } from '../../src/client/world/buildings/api.ts';
import type { ClientContext } from '../../src/client/core/context.ts';

registerHooks({
  load(url, context, next) {
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))').replaceAll('import.meta.env', '({} as Record<string, string>)').replaceAll('import.meta.hot', '(undefined as undefined | Record<string, () => void>)') } : file;
  },
});
async function scene() {
  const { Heaving } = await import('../../src/client/stage/heave.ts');
  const course = new Course({ pieces: [{ id: 'roof', at: [10, 40, 10], from: { building: 8, boxes: [] }, blocks: [], keys: [{ t: 1, move: [0, -5, 0] }] }] });
  course.taken[0] = [0];
  const events: boolean[] = [];
  const mesh = { position: new Float32Array([10, 40, 10, 11, 40, 10, 10, 40, 11]), normal: new Int8Array(12), uv: new Uint16Array(6), tint: new Uint8Array(12), info: new Uint8Array(12), index: new Uint32Array([0, 1, 2]), ranges: new Uint32Array([0, 3]) };
  city.attach({ moving: new T.MeshStandardNodeMaterial(), part: async () => ({ solid: [mesh], glass: [], slots: [], specs: [] }), lend: (_id: number, _p: number[], away: boolean) => events.push(away) } as unknown as CityHost);
  const world = { course, hp: [10], panelBase: () => 0 }, camera = new T.PerspectiveCamera(), root = new T.Scene();
  const renderer = { info: { render: { drawCalls: 0 } } } as T.WebGPURenderer;
  const ctx = { world, level: { world, mission: { id: 'test' } }, scene: root, camera, renderer, tier: 'high' } as unknown as ClientContext;
  const stage = new Heaving();
  stage.init(ctx);
  await Promise.resolve();
  const part = root.getObjectByName('heave/roof/part') as T.Mesh;
  const update = (tick: number) => {
    ctx.snapshot = { players: [{ clock: Math.floor(tick) + 1 }] } as ClientContext['snapshot'];
    ctx.alpha = tick % 1;
    stage.update(1 / 60, ctx);
    root.updateMatrixWorld();
  };
  const draw = (view = camera, ok = true) => {
    const args = [renderer, root, view, part.geometry, part.material, null] as unknown as Parameters<typeof part.onAfterRender>;
    part.onBeforeRender(...args);
    if (ok) renderer.info.render.drawCalls++;
    part.onAfterRender(...args);
  };
  return { course, events, part, root, update, draw };
}

test('a building part never seeds motion history from its inverse rest transform', async () => {
  const { root, part } = await scene();
  root.traverseVisible(o => assert.equal(o === part, false, 'drawn before the first snapshot'));
});

test('the original waits for a draw in the main view, even with a late pipeline', async () => {
  const { course, events, update, draw } = await scene();
  course.state.starts[0] = 1439;
  update(1439); draw(new T.PerspectiveCamera()); draw(undefined, false);
  update(1439.1);
  assert.deepEqual(events, []);
  draw(); update(1439.6);
  assert.deepEqual(events, [true]);
});

test('a late answer may move the display clock back across the start, a checkpoint can still restore it', async () => {
  const { course, events, part, update, draw } = await scene();
  course.state.starts[0] = 1439;
  update(1439); draw();
  update(1438.7923);
  assert.equal(part.parent!.visible, true);
  update(1440);
  assert.deepEqual(events, [true]);
  course.state.starts[0] = 0;
  update(1390);
  assert.deepEqual(events, [true, false]);
  assert.equal(part.parent!.visible, false);
});

test('on retry the previous pose starts at the new position and then tracks motion', async () => {
  const { Motion } = await import('../../src/client/render/screen.ts');
  const { course, part, update, draw } = await scene();
  const motion = new Motion(), frame = new T.NodeFrame();
  frame.camera = new T.PerspectiveCamera();
  frame.object = part;
  const record = () => { frame.frameId++; motion.update(frame); draw(); };
  course.state.starts[0] = 100;
  update(100); record();
  update(129); record();
  course.state.starts[0] = 0;
  update(90);
  course.state.starts[0] = 120;
  update(120.4); record();
  const first = part.matrixWorld.clone();
  assert.ok(motion.previousModelWorldMatrix.value.equals(first));
  update(122); record();
  assert.ok(!part.matrixWorld.equals(first));
  assert.ok(motion.previousModelWorldMatrix.value.equals(first));
});

test('a stopped whole panel joins the resting shadow layer and releases it on rewind', async () => {
  const { Layer } = await import('../../src/client/render/shadows.ts');
  const { course, part, update, draw } = await scene();
  course.state.starts[0] = 100;
  update(100); draw();
  for (let tick = 101; tick < 130; tick++) {
    update(tick);
    assert.ok(part.layers.isEnabled(Layer.dynamic));
  }
  for (let tick = 130; tick < 160; tick++) update(tick);
  assert.ok(part.layers.isEnabled(Layer.settled));
  assert.ok(!part.layers.isEnabled(Layer.fixed));
  update(110);
  assert.ok(part.layers.isEnabled(Layer.dynamic));
  for (let tick = 130; tick < 160; tick++) update(tick);
  assert.ok(part.layers.isEnabled(Layer.settled));
  course.state.starts[0] = 0;
  update(0);
  assert.ok(part.layers.isEnabled(Layer.dynamic));
});

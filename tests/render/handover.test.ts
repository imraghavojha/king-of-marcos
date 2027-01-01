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

// Mission 9: in the picture in which the tower began to fall its front turned half as bright again, because it was no longer in the map from which a wall knows how much sky it sees.
test('a part of a house stays a roof and a wall to the sky while it moves, and the map follows it until it rests or is gone', async () => {
  const { Layer } = await import('../../src/client/render/shadows.ts'), { render } = await import('../../src/client/render/api.ts');
  const { course, part, update, draw } = await scene();
  let drawn = 0;
  render.staticListener = (_box, casts) => { if (!casts) drawn++; };
  try {
    const during = (from: number, to: number) => { drawn = 0; for (let tick = from; tick < to; tick += 0.5) { update(tick); assert.ok(part.layers.isEnabled(Layer.roof), 'at ' + tick); } return drawn; };
    assert.equal(during(90, 100), 0, 'the house itself is in the map until then');
    course.state.starts[0] = 100;
    update(100); draw();
    assert.ok(during(100.5, 130) > 50, 'it says so whenever it has moved');
    during(130, 145);
    assert.equal(during(145, 200), 0, 'at rest nothing is drawn again');
    assert.ok(part.layers.isEnabled(Layer.settled));
    drawn = 0;
    course.state.gone.push(0);
    update(200);
    assert.equal(drawn, 1, 'and once more without it');
  } finally { render.staticListener = null; }
});

// Every piece that moved and every panel that broke had the whole map drawn again: in two of three pictures while a house fell, at 2 ms each.
test('however many ask, the map of heights is drawn five times a second at most, and the last change is always in it', async (t) => {
  const { Cover } = await import('../../src/client/render/shadows.ts');
  let now = 1000, drawn: number[] = [];
  t.mock.method(performance, 'now', () => now);
  const renderer = { transparent: true, setRenderTarget() {}, render: () => drawn.push(now) };
  const cover = new Cover({ webgpu: false, renderer, begin() {}, end() {} } as never, new T.Scene(), { coverSize: 512, coverTaps: [4, 0] } as never), eye = new T.Vector3(3, 2, 3);
  const near = new T.Box3(new T.Vector3(0, 0, 0), new T.Vector3(4, 9, 4)), run = (seconds: number, asks: number) => { drawn = []; for (let k = 0; k < seconds * 30; k++) { now += 1000 / 30; for (let n = 0; n < asks; n++) cover.changed(near); cover.update(eye); } return drawn; };
  cover.update(eye);
  assert.equal(drawn.length, 1, 'the first picture has it');
  assert.equal(run(1, 0).length, 0, 'nobody asks, nothing is drawn');
  const busy = run(2, 7);
  assert.ok(Math.abs(busy[0] - 2000 - 1000 / 30) < 0.01, 'the first change after a rest is in the next picture');
  assert.equal(busy.length, 10);
  for (let n = 1; n < busy.length; n++) assert.ok(busy[n] - busy[n - 1] > 199, `${busy}`);
  cover.changed(near);
  assert.equal(run(1, 0).length, 1, 'the last change too, and once');
  cover.changed(near); cover.update(eye); drawn = [];
  eye.x += 40; cover.update(eye);
  assert.equal(drawn.length, 1, 'who comes to another place has its map at once');
  cover.changed(undefined, true); cover.update(eye);
  assert.equal(drawn.length, 2);
});

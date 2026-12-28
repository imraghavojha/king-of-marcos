// The whole stage module on a real moment of mission 1, up to what is handed to the graphics chip. Once, everybody was there in a test yard and
// nobody in any mission.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { later } from '../sim/clock.ts';

// What Vite does for the browser: an imported picture is its address, and a glob is a list of files. Here nobody looks at either.
registerHooks({
  load(url, context, next) {
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))').replaceAll('import.meta.env', '({} as Record<string, string>)').replaceAll('import.meta.hot', '(undefined as undefined | Record<string, () => void>)') } : file;
  },
});

const skip = existsSync('assets/built/characters/people/people.json') ? false : 'the people of the town are not built here, and the cloud pack does not have them';
test('the people of mission 1 are drawn when the real stage plays the real mission', { skip }, async () => {
  // Pictures without pixels: this is about who is there, not how they look.
  class Canvas {
    width: number;
    height: number;
    constructor(w: number, h: number) { this.width = w; this.height = h; }
    getContext() { return { canvas: this, drawImage() {}, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; }
  }
  const world = globalThis as unknown as Record<string, unknown>;
  /** Answers to everything and does nothing: a page nobody sees. */
  const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'width' || k === 'height' ? 64 : nothing), apply: () => nothing, set: () => true });
  world.document = { head: nothing, documentElement: nothing, querySelector: () => null, createElement: () => Object.assign(new Canvas(64, 64), { getContext: () => nothing, style: {}, append() {}, remove() {}, classList: nothing, setAttribute() {} }), addEventListener() {}, body: nothing };
  world.window = globalThis;
  world.addEventListener ??= () => {};
  world.removeEventListener ??= () => {};
  world.requestAnimationFrame ??= () => 0;
  world.matchMedia ??= () => ({ matches: false, addEventListener() {} });
  world.OffscreenCanvas = Canvas;
  world.createImageBitmap = async (b: { width?: number; height?: number }, o?: { resizeWidth?: number; resizeHeight?: number }) => ({ width: o?.resizeWidth ?? b.width ?? 64, height: o?.resizeHeight ?? b.height ?? 256, close() {} });
  const [{ Session }, { levelFor }, { create }, { count, onStage }] = await Promise.all([import('../../src/lab/session.ts'), import('../../tools/lab/level.ts'), import('../../src/client/stage/index.ts'), import('../../src/client/stage/people.ts')]);
  const level = (await levelFor('01-quiet-hours'))(), session = new Session({ mission: '01-quiet-hours', act: 'run', seed: 1, players: [{ id: 0, character: 'raghav' }], difficulty: 'easy' } as never, level), idle = { seq: 0, moveX: 0, moveZ: 0, yaw: 0, pitch: 0, buttons: 0 };
  let snapshot = session.step([idle as never]).snapshot;
  // The camera stands where the first runner is, and he has to have come to where the others are: that is a way, so with the new walk it takes longer.
  // 500 ticks with the old one, 675 with the new one, and five or six people are before the camera. With 420 it was three with the old and two with the new.
  for (let i = 0; i < later(500); i++) snapshot = session.step([idle as never]).snapshot;
  const people = snapshot.people ?? [], middle = people.find((p) => p.id === 'runner0') ?? people[0], read = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer, scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500);
  camera.position.set(middle.position[0], middle.position[1] + 1.6, middle.position[2] + 6);
  const warnings: string[] = [], warn = console.warn; console.warn = (...a: unknown[]) => { warnings.push(a.map((x) => (x instanceof Error ? x.stack?.split('\n').slice(0, 3).join(' ') : String(x))).join(' ')); };
  const ui = nothing;
  const ctx = { tier: 'high', scene, camera, local: null, params: new URLSearchParams('play'), ui, renderer: { backend: { isWebGPUBackend: true, get: () => ({}) } }, environment: { hour: 7, wetness: 0.3 }, level: { mission: level.mission, world: session.game.world }, snapshot, previous: snapshot, alpha: 1, assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) } } as unknown as ClientContext;
  const stage = create();
  await stage.init(ctx);
  for (let i = 0; i < 30; i++) { stage.update!(1 / 60, ctx); scene.updateMatrixWorld(); }
  console.warn = warn;
  const near = people.filter((p) => Math.hypot(p.position[0] - camera.position.x, p.position[2] - camera.position.z) < 40 && p.position[2] < camera.position.z).length, group = scene.getObjectByName('People');
  assert.ok(near > 2, `only ${near} people near the camera, the test looks the wrong way`);
  assert.ok(count().drawn >= Math.min(3, near), `${near} people stand before the camera, ${count().drawn} are drawn, ${count().people} on stage, ${count().cast.length} loaded. Warnings: ${warnings.join(' / ').slice(0, 900)}`);
  // Time stands still: a pause, and the lab before every film. Once, that made everybody's place 'not a number', for the rest of the mission.
  for (let i = 0; i < 3; i++) { stage.update!(0, ctx); scene.updateMatrixWorld(); }
  for (let i = 0; i < 10; i++) { stage.update!(1 / 60, ctx); scene.updateMatrixWorld(); }
  const lost = onStage().filter((s) => !s.world.elements.every(Number.isFinite) || !s.body.matrix.every(Number.isFinite));
  assert.equal(lost.length, 0, `after a pause ${lost.length} of ${onStage().length} people have no place any more`);
  // A checkpoint, or the lab jumping to another second: everybody leaves the stage and comes back.
  const before = count().drawn;
  stage.reset!({}, ctx);
  for (let i = 0; i < 30; i++) { ctx.snapshot = ctx.previous = session.step([idle as never]).snapshot; stage.update!(1 / 60, ctx); scene.updateMatrixWorld(); }
  assert.ok(count().drawn >= Math.min(3, before), `after a jump only ${count().drawn} of ${before} are drawn`);
  assert.ok(group?.children.some((o) => o.visible && (o as T.Mesh<T.InstancedBufferGeometry>).geometry.instanceCount > 0), 'nothing handed to the chip');
});

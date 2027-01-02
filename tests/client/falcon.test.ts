// The falconer's bird: it never flies through the lens, it does not jump, and without its files the older drawing is used.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { Bird, Falcons, clear } from '../../src/client/combat/falcon.ts';
import { unpack } from '../../src/client/stage/small.ts';

const FILE = new URL('../../assets/built/things/falcon.bin', import.meta.url), there = existsSync(FILE), skip = !there && 'not built here';
const shapes = (): T.BufferGeometry[] => { const b = gunzipSync(readFileSync(FILE)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).get('falcon')!; };
const right = new T.Vector3(1, 0, 0), eye = new T.Vector3(0, 1.62, 0);

test('whatever way it takes, it goes round the lens in an arc and without a jump', () => {
  for (const off of [0, 0.001, 0.2, 0.7]) for (const way of [new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0.6, -0.5, 0.6).normalize()]) {
    const was = new T.Vector3(), at = new T.Vector3(); let first = true, step = 0;
    for (let t = -3; t <= 3; t += 0.01) {
      at.copy(eye).addScaledVector(way, t); at.y += off; clear(at, eye, right, 0.78);
      assert.ok(at.distanceTo(eye) >= 0.7799, `${at.distanceTo(eye)}`); if (!first) step = Math.max(step, at.distanceTo(was)); was.copy(at); first = false;
    }
    assert.ok(step < 0.16, `one centimetre of its way became ${step.toFixed(3)} m`);
  }
  const far = new T.Vector3(0, 1.62, 5); clear(far, eye, right, 1); assert.deepEqual(far.toArray(), [0, 1.62, 5]);
});
test('without the files it says so, and the drawing in ordnance.ts is used', async () => {
  const ctx = { tier: 'high', scene: new T.Scene(), camera: new T.PerspectiveCamera(), assets: { buffer: async () => { throw new Error('Missing asset (404)'); } } }, f = new Falcons(ctx as never); await f.ready;
  assert.equal(f.bird({}, new T.Vector3(), 0, 0, 0, 0), false); f.finish(); assert.equal(ctx.scene.children.length, 0);
});
test('a whole dive: no corner nearer than 40 cm, no frame in which it jumps, one mesh for each bird', { skip }, () => {
  const ctx = { tier: 'high', scene: new T.Scene(), camera: new T.PerspectiveCamera(), assets: { buffer: async () => { throw new Error(); } } }, f = new Falcons(ctx as never); ctx.camera.position.copy(eye); ctx.camera.updateMatrixWorld();
  f.use(shapes(), new T.MeshBasicMaterial()); const key = {}, pos = new T.Vector3(), was = new T.Vector3(), v = new T.Vector3(), m = ctx.scene.children[0] as T.SkinnedMesh; let least = 9, jump = 0;
  // As specialists.ts moves it: three metres above, then down on the head.
  for (let i = 0; i < 180; i++) {
    const age = i / 60, t = age < 1 ? 0 : 0.5 + (age - 1) * 1.44, dive = Math.exp(-13 * (t - 1) ** 2); pos.set(0.3, 4.7, 1.4).lerp(eye, dive); pos.x += Math.sin(age * 3) * (1 - dive) * 0.83;
    assert.equal(f.bird(key, pos, 2.9, t < 1 ? 0.48 : -0.36, age * 23, dive), true); f.finish(); assert.ok(m.visible); m.updateMatrixWorld(true); m.skeleton.update();
    if (i) jump = Math.max(jump, m.position.distanceTo(was)); was.copy(m.position);
    const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k += 3) { v.fromBufferAttribute(p, k); m.applyBoneTransform(k, v); v.applyMatrix4(m.matrixWorld); assert.ok(Number.isFinite(v.x)); least = Math.min(least, v.distanceTo(eye)); }
  }
  assert.ok(least > 0.4, `${least.toFixed(2)} m from the lens`); assert.ok(jump < 0.3, `${jump.toFixed(2)} m in one frame`);
  for (let i = 0; i < 20; i++) f.bird({}, pos, 0, 0, i, 0); assert.equal(ctx.scene.children.length, 16); f.finish(); f.finish(); assert.ok(ctx.scene.children.every((o) => !o.visible));
});
test('the shape: at most 3200 triangles, and about 45 cm by a metre', { skip }, () => {
  const s = shapes(), t = s.map((g) => g.index!.count / 3), b = new T.Box3().setFromBufferAttribute(s[0].attributes.position as T.BufferAttribute), size = b.getSize(new T.Vector3());
  assert.ok(t[0] <= 3200 && t[1] < t[0] * 0.65 && t[2] < t[1], t.join(' ')); assert.ok(Math.abs(size.z - 0.45) < 0.03 && Math.abs(size.x - 1) < 0.03, size.toArray().join(' '));
  for (const g of s) for (let i = 0; i < g.attributes.skinWeight.count; i++) assert.ok(Math.abs(g.attributes.skinWeight.getX(i) + g.attributes.skinWeight.getY(i) - 1) < 0.01);
  new Bird(s, new T.MeshBasicMaterial(), 0).pose({ beat: 1, power: 1, fold: 0.5, strike: 0.5, pitch: 0 });
});
test('on Low it has its bones too, although they stand in the finest shape only', { skip }, async () => {
  const [fine, middle] = shapes(); assert.ok(fine.userData.bones && !middle.userData.bones);
  const file = readFileSync(FILE), bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), before = globalThis.createImageBitmap;
  globalThis.createImageBitmap = (async () => ({ width: 1, height: 1 })) as never;
  try {
    const ctx = { tier: 'low', scene: new T.Scene(), camera: new T.PerspectiveCamera(), assets: { buffer: async (path: string) => (path.endsWith('.bin') ? bytes : new ArrayBuffer(4)) } }, f = new Falcons(ctx as never); await f.ready;
    assert.equal(f.bird({}, new T.Vector3(), 0, 0, 0, 0), true); assert.ok(ctx.scene.children.length >= 2);
  } finally { globalThis.createImageBitmap = before; }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { Layer } from '../render/shadows.ts';
import { Aside, thin } from './aside.ts';

const dt = 1 / 60, ctx = (eye: [number, number, number], film = false) => ({ camera: { position: new T.Vector3(...eye) }, local: { position: [0, 0, 0], seen: [0, 0, 0], state: { vehicle: null, stance: 'stand' } }, film: { active: film } }) as unknown as ClientContext;
const crate = (size: number, x: number, z: number) => { const m = new T.Mesh(new T.BoxGeometry(size, size, size).translate(0, size / 2, 0), new T.MeshStandardNodeMaterial()); m.position.set(x, 0, z); m.castShadow = true; return m; };
const go = (a: Aside, m: T.Mesh, c: ClientContext, seconds: number) => { for (let t = 0; t < seconds - 1e-6; t += dt) { a.begin(c); a.ask(m); a.settle(dt); } };

test('a crate right before the lens goes away in 0.15 s, its shadow stays, and it comes back as it was', () => {
  const a = new Aside(), m = crate(1, 0.9, 2.4), own = m.material as T.Material, near = ctx([0.2, 1.2, 2.9]);
  go(a, m, near, 0.05); assert.equal(m.material, thin(own), 'on its way'); assert.ok(m.layers.isEnabled(Layer.dynamic)); go(a, m, near, 0.15);
  assert.equal(m.layers.mask, 1 << Layer.shadowOnly); assert.equal(m.material, own); assert.ok(m.castShadow); go(a, m, ctx([0.2, 1.2, 6]), 0.2); assert.equal(m.layers.mask, 1 << Layer.dynamic); assert.equal(m.material, own);
});
test('what is large stays, and in a film everything does', () => {
  const a = new Aside(), hall = crate(6, 0, 5), m = crate(1, 0.9, 2.4), near: [number, number, number] = [0.2, 1.2, 2.9]; go(a, hall, ctx(near), 0.3); assert.ok(hall.layers.isEnabled(Layer.dynamic)); go(a, m, ctx(near, true), 0.3); assert.ok(m.layers.isEnabled(Layer.dynamic));
});
test('what stands on a thing goes and comes back with it, and what stands beside it stays', () => {
  const a = new Aside(), basket = crate(0.9, 0.9, 2.4), flame = crate(0.4, 0.9, 2.4), wick = crate(0.05, 0.9, 2.4), lamp = crate(0.4, -1.6, 2.4), all = [wick, flame, lamp, basket]; flame.position.y = 0.95; wick.position.y = 1.32;
  const run = (at: [number, number, number], seconds: number) => { for (let t = 0; t < seconds - 1e-6; t += dt) { a.begin(ctx(at)); for (const m of all) a.ask(m); a.settle(dt); const seen = [basket, flame, wick].map((m) => [m.layers.mask, m.material !== own.get(m)].join()); assert.equal(new Set(seen).size, 1, `together at ${t.toFixed(2)} s: ${seen.join(' ')}`); } };
  const own = new Map(all.map((m) => [m, m.material])); run([0.2, 1.2, 2.9], 0.3); assert.equal(flame.layers.mask, 1 << Layer.shadowOnly); assert.ok(lamp.layers.isEnabled(Layer.dynamic)); run([0.2, 1.2, 6], 0.3); for (const m of all) { assert.equal(m.layers.mask, 1 << Layer.dynamic); assert.equal(m.material, own.get(m)); }
});
test('what a man holds goes and comes back with him; what lies at his feet or stands further off stays', () => {
  const a = new Aside(), horn = crate(0.4, 0.3, -3), shoe = crate(0.3, 0.2, -3), far = crate(0.4, 1.2, -3); horn.position.y = 1.3; far.position.y = 1.3; const own = horn.material;
  const step = (veil: number) => { a.begin(ctx([0, 1.6, 3]), veil ? [{ position: [0, 0, -3], veil }] : []); for (const m of [horn, shoe, far]) a.ask(m); a.settle(dt); };
  step(0.5); assert.equal(horn.material, thin(own as T.Material)); step(1); assert.equal(horn.layers.mask, 1 << Layer.shadowOnly); for (const m of [shoe, far]) assert.ok(m.layers.isEnabled(Layer.dynamic)); step(0); assert.equal(horn.layers.mask, 1 << Layer.dynamic); assert.equal(horn.material, own);
});

test('cargo on a truck stays solid, even when a loose crate was hidden there before', () => {
  const a = new Aside(), m = crate(1, 0.9, 2.4), own = m.material, near = ctx([0.2, 1.2, 2.9]);
  go(a, m, near, 0.2);
  assert.equal(m.layers.mask, 1 << Layer.shadowOnly);
  for (let i = 0; i < 20; i++) {
    a.begin(near);
    a.ask(m, true);
    a.settle(dt);
    assert.equal(m.layers.mask, 1 << Layer.dynamic);
    assert.equal(m.material, own);
  }
  go(a, m, near, 0.2);
  assert.equal(m.layers.mask, 1 << Layer.shadowOnly);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { Layer } from '../render/shadows.ts';
import { Aside, thin } from './aside.ts';

const dt = 1 / 60, ctx = (eye: [number, number, number], film = false) => ({ camera: { position: new T.Vector3(...eye) }, local: { position: [0, 0, 0], seen: [0, 0, 0], state: { vehicle: null, stance: 'stand' } }, film: { active: film } }) as unknown as ClientContext;
const crate = (size: number, x: number, z: number) => { const m = new T.Mesh(new T.BoxGeometry(size, size, size).translate(0, size / 2, 0), new T.MeshStandardNodeMaterial()); m.position.set(x, 0, z); m.castShadow = true; return m; };
const go = (a: Aside, m: T.Mesh, c: ClientContext, seconds: number) => { for (let t = 0; t < seconds - 1e-6; t += dt) { a.begin(c); a.ask(m, dt); } };

test('a crate right before the lens goes away in 0.15 s, its shadow stays, and it comes back as it was', () => {
  const a = new Aside(), m = crate(1, 0.9, 2.4), own = m.material as T.Material, near = ctx([0.2, 1.2, 2.9]);
  go(a, m, near, 0.05); assert.equal(m.material, thin(own), 'on its way'); assert.ok(m.layers.isEnabled(Layer.dynamic)); go(a, m, near, 0.15);
  assert.equal(m.layers.mask, 1 << Layer.shadowOnly); assert.equal(m.material, own); assert.ok(m.castShadow); go(a, m, ctx([0.2, 1.2, 6]), 0.2); assert.equal(m.layers.mask, 1 << Layer.dynamic); assert.equal(m.material, own);
});
test('what is large stays, and in a film everything does', () => {
  const a = new Aside(), hall = crate(6, 0, 5), m = crate(1, 0.9, 2.4), near: [number, number, number] = [0.2, 1.2, 2.9]; go(a, hall, ctx(near), 0.3); assert.ok(hall.layers.isEnabled(Layer.dynamic)); go(a, m, ctx(near, true), 0.3); assert.ok(m.layers.isEnabled(Layer.dynamic));
});

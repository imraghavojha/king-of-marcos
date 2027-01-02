import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { clear, passes } from '../../../src/client/stage/film/clearance.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

const ctx = (more: { wall?: number; tree?: number; soldier?: Vec3; thing?: Vec3; me?: Vec3 } = {}) => {
  const scene = new T.Scene(), stage = new T.Group(); stage.name = 'Stage'; scene.add(stage);
  if (more.thing) { const lamp = new T.Mesh(new T.BoxGeometry(0.4, 0.4, 0.4), new T.MeshBasicMaterial()); lamp.position.set(...more.thing); stage.add(lamp); scene.updateMatrixWorld(true); }
  const s = more.soldier;
  return {
    scene, camera: new T.PerspectiveCamera(), local: null,
    world: { groundHeight: () => 0, raycast: (_: Vec3, __: Vec3, far: number) => (more.wall !== undefined && more.wall < far ? { distance: more.wall } : null), bark: (_: Vec3, __: Vec3, far: number) => Math.min(far, more.tree ?? far) },
    snapshot: { players: more.me ? [{ id: 0, position: more.me, vehicle: null }] : [], soldiers: { count: s ? 1 : 0, x: [s?.[0]], y: [s?.[1]], z: [s?.[2]], anim: [0] } },
  } as never;
};
const A: Vec3 = [0, 1.6, 0], B: Vec3 = [0, 1.6, -6];

test('the lens slides where somebody could carry it', () => assert.ok(clear(ctx(), A, B, 1)));
test('it does not cross half a town in a second', () => assert.ok(!clear(ctx(), A, [0, 1.6, -177], 0.9)));
test('a wall, a trunk, a lamp, a soldier and he himself stop it', () => {
  assert.ok(!clear(ctx({ wall: 3 }), A, B, 1), 'wall'); assert.ok(!clear(ctx({ tree: 2 }), A, B, 1), 'trunk'); assert.ok(!clear(ctx({ thing: [0, 1.6, -3] }), A, B, 1), 'lamp');
  assert.ok(!clear(ctx({ soldier: [0.2, 0, -3] }), A, B, 1), 'soldier'); assert.ok(!clear(ctx({ me: [0.1, 0, -4] }), A, B, 1), 'himself');
});
test('what stands beside the way or under it does not', () => {
  assert.ok(clear(ctx({ soldier: [1, 0, -3], thing: [1, 1.6, -3], me: [0.6, 0, -4] }), A, B, 1));
  assert.ok(!passes([0, 3, 0], [0, 3, -6], [0, 0, -3]), 'over his head');
});
test('a hand’s breadth beside a trunk is no way for a lens', () => {
  // A trunk of 20 cm, 35 cm beside the line: the way back of `printer` in 14 went past one at 1 cm.
  const beside = (x: number) => { const c = ctx() as unknown as { world: { bark: (a: Vec3, d: Vec3, far: number) => number } }; c.world.bark = (a, _, far) => (Math.abs(a[0] - x) < 0.2 && far > 3 ? 3 : far); return c as never; };
  assert.ok(!clear(beside(0.35), A, B, 1), 'on his right'); assert.ok(!clear(beside(-0.35), A, B, 1), 'on his left');
  assert.ok(clear(beside(1.2), A, B, 1), 'a step away');
});

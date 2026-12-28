import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { CascadeCore } from '../../src/client/render/cascade-core.ts';

test('an outer sun map skips only whole casters inside its finer neighbour, including the filter margin', () => {
  const core = new CascadeCore(), inner = new T.Vector4(20, 30, 12, 24 / 2048);
  const turn = new T.Matrix4().makeRotationX(Math.PI / 2);
  core.set(inner, 80 / 2048, 1, turn);
  const m = new T.Mesh();
  m.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1);
  m.matrixWorld.makeTranslation(20, 400, -30);
  assert.ok(core.contains(m));
  m.matrixWorld.makeTranslation(29, 400, -30);
  assert.ok(!core.contains(m));
  m.matrixWorld.makeTranslation(20, 400, -21);
  assert.ok(!core.contains(m));
  m.matrixWorld.makeTranslation(24, 400, -30).scale(new T.Vector3(1, 7, 1));
  assert.ok(!core.contains(m));
  m.matrixWorld.makeTranslation(20, 400, -30);
  m.frustumCulled = false;
  assert.ok(!core.contains(m));
  const skin = new T.SkinnedMesh(m.geometry);
  skin.matrixWorld.copy(m.matrixWorld);
  skin.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 15), 3);
  assert.ok(!core.contains(skin));
});

test('a cached outer map refreshes before movement of its inner map exposes a skipped caster', () => {
  const core = new CascadeCore(), inner = new T.Vector4(0, 0, 40, 80 / 2048);
  assert.ok(core.uncovered(inner));
  core.set(inner, 260 / 2048, 2, new T.Matrix4());
  const m = new T.Mesh();
  m.geometry.boundingSphere = new T.Sphere(new T.Vector3(25, 0, 0), 1);
  assert.ok(core.contains(m));
  inner.x = -8;
  assert.ok(!core.uncovered(inner));
  inner.y = 8.01;
  assert.ok(core.uncovered(inner));
  inner.set(-16, 0, 40, 80 / 2048);
  core.set(inner, 260 / 2048, 2, new T.Matrix4());
  assert.ok(!core.contains(m));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Army } from './index.ts';
import { Man } from './march.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';

test('he lies there and a soldier sways at the edge of the line between him and the lens: gone, and not back for three pictures now and then', () => {
  const data = backup(), army = new Army() as any, m = new Man(data, dressUp(data, lookOf('levy', 0)), 7, 0, 0), dt = 1 / 60;
  // The lens four metres from him and 1.5 m up. The man stands half way: at 0.5 m beside the line he hides his legs only, at 1.2 m nothing.
  const ctx = { camera: { position: { x: 0, y: 1.5, z: 0 } }, local: { state: { vehicle: null, stance: 'downed', velocity: [0, 0, 0] }, position: [0, 0, -4], seen: [0, 0.3, -4] } };
  const ask = (beside: number) => (m.position = [beside, 0, -2], (m.veil = army.between(m, ctx, dt)));
  let t = 0; while (ask(0.5) < 1 && t < 1) t += dt; assert.ok(t < 0.2, `gone after ${t.toFixed(2)} s`);
  for (let i = 0; i < 150; i++) assert.equal(ask(i % 30 < 10 ? 0.5 : 1.2), 1, `picture ${i}`);
  ask(0.5); t = 0; while (ask(1.2) > 0 && t < 2) t += dt; assert.ok(t > 0.45 && t < 0.75, `back after ${t.toFixed(2)} s`);
});

test('a hood resting on rubble clears the lens at once, even when the death marker is below the stairs', () => {
  const data = backup(), army = new Army() as any, m = new Man(data, dressUp(data, lookOf('levy', 0)), 7, 0, 0);
  const eye = { x: 0, y: 3, z: 0 }, ctx = { camera: { position: eye }, local: { state: { vehicle: null }, position: [0, 1, -4], seen: [0, 2, -4] } };
  m.position = [0, 0, 0]; m.alive = false; m.frozen = true; m.head = [0, 3, -0.5]; m.chest = [0, 3, -0.9];
  const ask = () => army.between(m, ctx, 1 / 60);
  assert.equal(ask(), 1);
  eye.z = 0.3; assert.ok(ask() > 0 && ask() < 1);
  eye.z = 1; assert.equal(ask(), 0);
  eye.z = -0.9; assert.equal(ask(), 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Army } from './index.ts';
import { Man } from './march.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';

test('a soldier between the lens and the player stays whole, also when the player lies there, and goes only while he touches the lens', () => {
  const data = backup(), army = new Army() as any, m = new Man(data, dressUp(data, lookOf('levy', 0)), 7, 0, 0), dt = 1 / 60;
  for (const stance of ['stand', 'downed']) {
    const ctx = { camera: { position: { x: 0, y: 1.5, z: 0 } }, local: { state: { vehicle: null, stance, velocity: [0, 0, 0] }, position: [0, 0, -4], seen: [0, 0.3, -4] } };
    const ask = (x: number, z: number) => (m.position = [x, 0, z], (m.veil = army.between(m, ctx, dt)));
    for (let i = 0; i < 150; i++) assert.equal(ask(i % 30 < 10 ? 0.5 : 0, -2 + i / 150), 0, `picture ${i}`);
    let n = 0; while (ask(0, -0.4) < 1 && n < 60) n++; assert.ok(n < 3, `gone after ${n} pictures`); n = 0; while (ask(0, -0.9) > 0 && n < 60) n++; assert.ok(n < 3 && m.veil === 0, `back after ${n} pictures`);
  }
});

test('a hood resting on rubble clears the lens at once, even when the death marker is below the stairs', () => {
  const data = backup(), army = new Army() as any, m = new Man(data, dressUp(data, lookOf('levy', 0)), 7, 0, 0);
  const eye = { x: 0, y: 3, z: 0 }, ctx = { camera: { position: eye }, local: { state: { vehicle: null }, position: [0, 1, -4], seen: [0, 2, -4] } };
  m.position = [0, 0, 0]; m.alive = false; m.frozen = true; m.head = [0, 3, -0.5]; m.chest = [0, 3, -0.9];
  const ask = () => army.between(m, ctx, 1 / 60);
  assert.equal(m.veil = ask(), 1);
  eye.z = 0.3; assert.equal(m.veil = ask(), 0);
  eye.z = 1; assert.equal(ask(), 0);
  eye.z = -0.9; assert.equal(ask(), 1);
});

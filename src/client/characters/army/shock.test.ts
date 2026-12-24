import test from 'node:test';
import assert from 'node:assert/strict';
import { shock } from './impact.ts';
import type { Man } from './march.ts';

const man = (x: number, over: object = {}) => ({ alive: true, physics: false, position: [x, 0, 0], yaw: 0, offset: 0.5, staggerX: 0, staggerZ: 0, duck: 0, flinch: 0, freeze: 0, push: 0, side: 0, ...over }) as unknown as Man;
const blast: Parameters<typeof shock>[1] = { type: 'explosion', position: [0, 0.5, 0], radius: 4, kind: 'dynamite', seed: 1 };

test('a blast pushes who is near, makes who is further duck, and leaves the rest alone', () => {
  const near = man(4.5), middle = man(13), far = man(40), dead = man(4.5, { alive: false }), above = man(4.5, { position: [4.5, 20, 0] });
  shock([near, undefined, middle, far, dead, above], { ...blast });
  assert.ok(near.staggerX > 0.2 && near.duck > middle.duck);
  assert.ok(middle.duck > 0.4 && middle.staggerX === 0 && middle.flinch === 1);
  for (const m of [far, dead, above]) assert.equal(m.duck, 0);
});

test('fireworks frighten nobody off his feet', () => {
  const m = man(3);
  shock([m], { ...blast, kind: 'firework' });
  assert.equal(m.flinch, 0);
});

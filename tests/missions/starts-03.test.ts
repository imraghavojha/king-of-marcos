import assert from 'node:assert/strict';
import test from 'node:test';
import { bay } from '../../content/missions/03-dine-in/places.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Whoever goes on in one of the last two acts stands where the ride has brought everybody: in the car wash, and not on the field 330 metres away.
const level = await levelFor('03-dine-in');
const begin = (act: string) => new Session({ mission: '03-dine-in', seed: 1, act, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
const off = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('hide begins in the wash, and is not over before anybody has looked for him', () => {
  const g = begin('hide');
  assert.ok(off(g.s.players[0].position, bay(1.5, 2.4)) < 4, g.s.players[0].position.join());
  for (let i = 0; i < 90; i++) g.tick();
  assert.equal(g.s.objective?.id, 'hide');
  assert.ok(g.s.army.view.count > 0, 'nobody comes back for the lamp');
});
test('home begins in the wash, and the place to wait for her is behind it and not under his feet', () => {
  const g = begin('home');
  for (let i = 0; i < 30; i++) g.tick();
  assert.ok(off(g.s.players[0].position, bay(1.5, 2.4)) < 4, g.s.players[0].position.join());
  assert.ok(off(g.s.objective!.target!, bay(19)) < 1, g.s.objective!.target!.join());
});

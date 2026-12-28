import test from 'node:test';
import assert from 'node:assert/strict';
import { support, type MovementWorld } from '../../src/shared/movement.ts';

/** A floor at 0 with a slit of `wide` metres through it at an angle, and nothing for eight metres under it. */
const floor = (wide: number, end = Infinity) => ({ groundHeight: (x: number, z: number) => (x > end || Math.abs(x * 0.2 + z * 0.98) < wide / 2 ? -8 : 0) }) as unknown as MovementWorld;

test('nobody falls through a crack narrower than his foot, and everybody through a real gap', () => {
  assert.equal(support(floor(0.1), 0, 0, 0.39), 0);
  assert.equal(support(floor(0.1), 0.3, -0.06, 0.39), 0);
  assert.equal(support(floor(0.6), 0, 0, 0.39), -8);
});
test('an edge stays an edge', () => {
  assert.equal(support(floor(0, 0), 0.05, 3, 0.39), -8);
  assert.equal(support(floor(0, 0), -0.05, 3, 0.39), 0);
});

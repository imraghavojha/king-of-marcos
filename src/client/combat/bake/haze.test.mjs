import test from 'node:test';
import assert from 'node:assert/strict';
import { stageOf, worn } from '../wear.ts';

test('a cloud opens to see-through within two thirds of its life and ends at nothing', () => {
  assert.equal(worn(0), 1);
  let last = 1;
  for (let t = 0; t <= 1; t += 0.02) { const now = worn(t); assert.ok(now <= last + 1e-9, `thicker again at ${t}`); last = now; }
  assert.ok(worn(0.72) <= 0.21);
  assert.equal(worn(1), 0);
});

test('a wall shows three steps before it goes, never backwards', () => {
  assert.deepEqual([0, 0.2, 0.3, 0.54, 0.6, 0.79, 0.9].map(stageOf), [0, 0, 1, 1, 2, 2, 3]);
});

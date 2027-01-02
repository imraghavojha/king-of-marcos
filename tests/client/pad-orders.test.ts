import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error: a tool without types
import { read } from '../../tools/play/hands.mjs';

test('an order for the pad presses, and lets go before the next one', () => {
  const steps = read('pad down; pad down; pad lup+a 1; w 0.5', true);
  assert.deepEqual(steps.map((s: { pad?: unknown }) => s.pad), [[[13], [0, 0, 0, 0]], [[], [0, 0, 0, 0]], [[13], [0, 0, 0, 0]], [[], [0, 0, 0, 0]], [[0], [0, -1, 0, 0]], [[], [0, 0, 0, 0]], undefined]);
  assert.deepEqual(steps.at(-1).keys, ['w']);
  assert.throws(() => read('pad down'), /--pad/); assert.throws(() => read('pad jump', true), /Not understood/);
});

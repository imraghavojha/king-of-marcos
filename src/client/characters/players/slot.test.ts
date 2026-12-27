import test from 'node:test';
import assert from 'node:assert/strict';
import { bodies } from './api.ts';
import { currentBody, type Body } from './index.ts';

test('a different character in the same co-op slot cannot inherit the last body between two snapshots', () => {
  const retired: number[] = [];
  const old = { character: 'dhruv', dispose() { retired.push(1); } } as unknown as Body;
  bodies.set(1, old);
  try {
    assert.equal(currentBody({} as never, { id: 1, character: 'dhruv' }), old);
    assert.equal(currentBody({} as never, { id: 1, character: 'mohit' }), undefined);
    assert.equal(bodies.has(1), false);
    assert.deepEqual(retired, [1]);
  } finally { bodies.delete(1); }
});

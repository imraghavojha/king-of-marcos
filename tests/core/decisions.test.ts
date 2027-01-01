import assert from 'node:assert/strict';
import test from 'node:test';
import { carried, decided } from '../../src/shared/decisions.ts';

test('a repeated scene cannot undo an old choice, including on the next update', () => {
  const old = carried([{ signal: 'stacks/lost', tick: 735 }, { signal: 'orsola/paroled', tick: 982 }]);
  const again = [...old, { signal: 'stacks/safe', tick: 4 }, { signal: 'orsola/dead', tick: 5 }, { signal: 'freed/square', tick: 6 }];
  const result = { freed: { binder: false, square: true }, captains: { orsola: 'paroled' } };
  assert.deepEqual(decided(again), result);
  assert.deepEqual(decided(carried(again)), result);
  assert.deepEqual(decided(again.filter(c => c.tick <= 1)), decided(old));
});

test('normal timeline order still counts before and after a migration', () => {
  const story = [{ signal: 'sky/closes', tick: 23 }, { signal: 'sky/thread', tick: 36 }];
  assert.deepEqual(decided(story), { sky: 'thread' });
  assert.deepEqual(decided(carried(story)), { sky: 'thread' });
});

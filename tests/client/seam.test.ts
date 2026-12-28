import assert from 'node:assert/strict';
import test from 'node:test';
import { passedOn, passOn, waitingFor } from '../../src/client/core/seam.ts';

test('whom we wait for is said by name, and never myself', () => {
  const who = (id: number, name: string, loading = true) => ({ id, name, character: 'raghav' as const, connected: true, ...(loading && { loading }) });
  assert.equal(waitingFor([who(0, 'A'), who(1, 'B', false)], 0), '');
  assert.equal(waitingFor([who(0, 'A'), who(1, 'B')], 0), 'Waiting for B…');
  assert.equal(waitingFor([who(0, 'A'), who(1, 'B'), who(2, 'C'), who(3, 'D')], 0), 'Waiting for B, C and D…');
});

test('the card of the next mission is passed on once', () => {
  const kept = new Map<string, string>();
  Object.assign(globalThis, { sessionStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) } });
  passOn('02-toll-road');
  assert.equal(passedOn(), '02-toll-road');
  assert.equal(passedOn(), '');
});

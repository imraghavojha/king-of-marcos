import { strict as assert } from 'node:assert';
import test from 'node:test';
import { digest } from './tick-digest.mjs';

test('a reused floating point array and a new array with the same numbers match', () => {
  const a = [0.5, 1.5];
  a[0] = 0;
  a[1] = 1;
  assert.equal(digest(a, []), digest([0, 1], []));
  assert.notEqual(digest(a, []), digest([-0, 1], []));
  assert.notEqual(digest(a, []), digest([0, 1 + Number.EPSILON], []));
});

test('typed bytes, holes, object references, iteration order and events count', () => {
  const a = new Uint8Array([0, 1]);
  assert.notEqual(digest([a, a]), digest([a, a.slice()]));
  assert.notEqual(digest(a), digest(new Uint16Array([256])));
  assert.notEqual(digest(a), digest(new Uint8Array([0, 0])));
  assert.notEqual(digest(Array(1)), digest([undefined]));
  assert.notEqual(digest(new Map([[1, 2]])), digest(new Map([[2, 1]])));
  assert.notEqual(digest(new Set([1, 2])), digest(new Set([2, 1])));
  assert.notEqual(digest(a, []), digest(a, [{ type: 'shot' }]));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Library, Model } from '../../src/client/vehicles/library.ts';
import { LIVE } from '../../src/client/vehicles/material.ts';
import { Pool } from '../../src/client/vehicles/pool.ts';

test('a parked row stays in the GPU buffer while the next row moves or is reused', () => {
  const model = { name: 'car', shadow: [0, 0], lods: [], attributes: {}, index32: null } as unknown as Model;
  const library = { materials: [], models: new Map([['car', model]]) } as unknown as Library;
  const pool = new Pool(library, 64, true, 'high');
  const a = pool.take('car'), b = pool.take('car'), buffer = pool.buffer!, count = LIVE.width * 4;
  assert.equal(buffer.array, pool.data);
  pool.upload();
  assert.deepEqual(buffer.updateRanges, [{start: 0, count}, {start: count, count}]);
  pool.resting.add(a);
  // No draw yet, so the first upload still has to include both rows.
  for (let i = 0; i < 100; i++) pool.upload();
  assert.equal(buffer.updateRanges.length, 2);
  buffer.clearUpdateRanges();
  pool.upload();
  assert.deepEqual(buffer.updateRanges, [{start: count, count}]);
  pool.resting.add(b);
  buffer.clearUpdateRanges();
  const version = buffer.version;
  pool.upload();
  assert.equal(buffer.version, version);
  pool.release(a);
  assert.equal(pool.take('car'), a);
  pool.upload();
  assert.deepEqual(buffer.updateRanges, [{start: 0, count}]);
});

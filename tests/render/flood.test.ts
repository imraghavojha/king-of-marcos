// The wave that breaks the dam, as the lens knows it: where it is water and where it is air. Its shape belongs to `bore` in stage/sprites.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { flood, floodOver } from '../../src/client/render/waters.ts';

test('there is water behind the front of the wave, none before it, beside it or after it is over', () => {
  // It runs towards -z, ten metres to each side.
  Object.assign(flood, { x: 100, y: -44, z: 50, dx: 0, dz: -1, size: 10 });
  assert.ok(floodOver(100, 52) > -41 && floodOver(100, 52) < -40);
  assert.ok(floodOver(100, 60) < floodOver(100, 52) && floodOver(100, 60) > -43);
  assert.ok(floodOver(109, 58) < floodOver(100, 58));
  for (const [x, z] of [[100, 48], [100, 70], [112, 52]]) assert.equal(floodOver(x, z), -Infinity);
  // The same wave, turned a quarter.
  Object.assign(flood, { dx: 1, dz: 0 }); assert.ok(floodOver(98, 50) > -41); assert.equal(floodOver(102, 50), -Infinity);
  flood.size = 0; assert.equal(floodOver(98, 50), -Infinity);
});

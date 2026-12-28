import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import { World } from '../../src/sim/world.ts';

const path = 'assets/built/' + tilePath('27_-3');
test('the soldier fleeing past the range in building three cannot climb into the cupboards', { skip: !existsSync(path) }, () => {
  const tile = loadCityTile(Uint8Array.from(readFileSync(path)).buffer);
  const world = new World([tile.buildings.find(b => b.name === 'Arba Building 3')!]);
  // The approach, landing and capsule used by line/left at 24.8 s from armed.
  assert.equal(world.blocked(3571.85, -31.27, -316.39, 0.28, 1.66), false, 'the aisle stays open');
  const x = 3571.82, z = -317.31, top = world.groundHeight(x, z, -29.62);
  assert.ok(Math.abs(top + 30.38) < 0.02, 'the worktop still has its own height');
  assert.equal(world.blocked(x, top, z, 0.28, 1.66), true, 'no standing room above the range');
  assert.equal(world.blocked(x, top + 0.08, z, 0.05, 0.3), false, 'the gap above the worktop stays open');
});

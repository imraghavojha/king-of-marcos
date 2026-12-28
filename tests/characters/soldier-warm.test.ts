import assert from 'node:assert/strict';
import test from 'node:test';
import { Rig } from '../../src/client/characters/army/rig.ts';
import { backup } from '../../src/client/characters/army/standin.ts';
import { engine, readyEngine } from '../../src/client/characters/physical/hook.ts';
import { SoldierBodies } from '../../src/client/characters/physical/soldier.ts';

test('the soldier warm-up frees its own world and leaves the live pool untouched', async () => {
  const api = await readyEngine();
  assert.ok(api);
  assert.equal(api, engine());
  const rig = new Rig(backup()), pool = new SoldierBodies(api, rig, 1);
  pool.grow();
  const first = pool.pool[0], before = first.physics.world.takeSnapshot();
  try {
    assert.ok(pool.rehearse());
    assert.equal(pool.pool.length, 1);
    assert.equal(pool.pool[0], first);
    assert.equal(first.man, undefined);
    assert.deepEqual(first.physics.world.takeSnapshot(), before);
  } finally {
    first.physics.world.free();
  }
});

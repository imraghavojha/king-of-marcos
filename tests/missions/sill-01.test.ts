import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import { World } from '../../src/sim/world.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';

const path = 'assets/built/' + tilePath('27_-3');
test('after the glass breaks there is footing on the clubhouse window sill until the player clears it', { skip: !existsSync(path) }, () => {
  const tile = loadCityTile(Uint8Array.from(readFileSync(path)).buffer);
  const club = tile.buildings.find(b => b.name === 'Arba Clubhouse')!, world = new World([club]);
  const index = club.panels.findIndex(p => p.kind === 'wall' && Math.hypot(p.center[0] - 3526.45, p.center[2] + 362.87) < 0.02);
  const wall = club.panels[index], [x, y, z] = wall.center, sill = y + wall.opening![1];
  const glass = club.panels.findIndex(p => p.kind === 'window' && Math.hypot(p.center[0] - x, p.center[2] - z) < 0.01);
  assert.ok(glass >= 0 && world.blocked(x, sill, z, 0.31, 1.75));
  world.hp[glass] = 0;
  assert.equal(world.blocked(x, sill, z, 0.31, 1.75), false);
  let p = { position: [x, sill, z], velocity: [0, 0, 0], motion: newMotion(), stance: 'stand', vehicle: null } as unknown as Parameters<typeof stepMovement>[0];
  for (let t = 0; t < 60; t++) {
    p = stepMovement(p, { yaw: wall.yaw, pitch: 0, moveX: 0, moveY: 0, seq: t, buttons: 0, weaponSlot: 0 } as never, world);
    assert.equal(p.stance, 'stand', 'a stationary player falls at tick ' + t);
    assert.ok(Math.abs(p.position[1] - sill) < 0.01);
  }
  for (let t = 0; t < 30; t++) p = stepMovement(p, { yaw: wall.yaw, pitch: 0, moveX: 0, moveY: 1, seq: 60 + t, buttons: 0, weaponSlot: 0 } as never, world);
  assert.ok(Math.hypot(p.position[0] - x, p.position[2] - z) > 1.15, 'can step out onto the pool deck');
  assert.equal(p.stance, 'stand');
  assert.ok(Math.abs(p.position[1] + 31.86) < 0.01);
  world.hp[index] = 0;
  assert.ok(world.groundHeight(x, z, sill + 0.4) < sill - 0.6, 'the sill goes with the wall');
});

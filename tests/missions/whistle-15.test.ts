import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { addVehicle } from '../../src/sim/vehicles.ts';
import { comeBack } from '../../src/sim/bosses/rider.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the whistled horse stops her nose short of the timber and can turn back into the open', async () => {
  const level = (await levelFor('15-open-gym'))();
  const g = new Game({ seed: 2, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  addVehicle(g, 'horse', [-1284.4, 21.7, -6], Math.PI);
  const h = g.s.vehicles.at(-1)!;
  for (let t = 0; t < 90; t++) {
    comeBack(g, h, [-1284.4, 21.7, 2]);
    const [x, y, z] = h.position;
    assert.ok(!g.world.blocked(x, y + 0.4, z + 1.32, 0.3, 1.4, true), 'head in the pen at ' + z);
  }
  assert.ok(h.position[2] > -3);
  for (let t = 0; t < 60; t++) {
    const before = h.yaw;
    comeBack(g, h, [-1284.4, 21.7, -16]);
    assert.ok(Math.abs(h.yaw - before) < 0.13);
  }
  assert.ok(h.position[2] < -5);
});

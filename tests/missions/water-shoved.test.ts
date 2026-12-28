import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { handling, vehicleHeight } from '../../src/shared/vehicle.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
test('the drifting bus shoves whoever swims in its way along its side, it does not go over him', () => {
  for (const [u, l] of [[0.3, 6.6], [-0.9, 6.4], [0, -2]]) {
    const g = new Session({ mission, act: 'drift', seed: 1, players: CHARACTERS.slice(0, 2).map((character, id) => ({ character, id, name: '' })) }, level()).game;
    const bus = () => g.s.vehicles.find((v) => v.tag === 'gate')!, p = g.s.players[1];
    const place = () => { const v = bus(), s = Math.sin(v.yaw), k = Math.cos(v.yaw), dx = p.position[0] - v.position[0], dz = p.position[2] - v.position[2]; return [dx * k - dz * s, dx * s + dz * k]; };
    let inside = 0;
    // Until second 6.6: there the bus scrapes along the wall of the bank, and a player who does not move at all still ends up under it.
    for (let k = 0; k < 198; k++) {
      g.tick();
      if (k === 100) {
        const v = bus(), s = Math.sin(v.yaw), c = Math.cos(v.yaw), x = v.position[0] + u * c + l * s, z = v.position[2] - u * s + l * c;
        p.vehicle = null; p.deck = undefined; p.velocity = [0, 0, 0];
        p.position = [x, g.world.waterHeight(x, z) - 1.2, z];
      }
      p.health = 100;
      if (k < 135) continue;
      const [a, b] = place(), { width, length } = handling.bus;
      if (p.position[1] < bus().position[1] + vehicleHeight.bus - 0.8 && Math.abs(a) < width - 0.1 && Math.abs(b) < length - 0.1) inside++;
    }
    assert.ok(inside === 0, `from ${u} ${l}: ${inside} ticks inside`);
  }
});

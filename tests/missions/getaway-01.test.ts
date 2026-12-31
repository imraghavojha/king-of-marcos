import assert from 'node:assert/strict';
import test from 'node:test';
import { dress, getaway, GETAWAY } from '../../content/missions/01-quiet-hours/dropped.ts';
import { Session } from '../../src/lab/session.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { drive } from '../../src/sim/vehicles.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the neighbour starts clear of the coupe and makes it through the second row of parked cars', async () => {
  const level = await levelFor('01-quiet-hours');
  const { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'run' }, level());
  dress(game.runtime);
  game.tick();
  const { s, world } = game, car = s.vehicles.find((v) => v.tag === 'left/away')!;
  const { width, length } = handling.suburban;
  assert.ok(world.lot);
  for (let t = 0; t < 14 * 30; t++) {
    const [x, y, z] = car.position, co = Math.cos(car.yaw), si = Math.sin(car.yaw);
    for (let i = -2; i <= 2; i++) for (let j = -5; j <= 5; j++) {
      if (Math.abs(i) !== 2 && Math.abs(j) !== 5) continue;
      const u = width * i / 2, d = length * j / 5;
      const other = world.lot.overlap(x + u * co - d * si, y + 0.45, z - u * si - d * co, 0.04, 0.7);
      assert.ok(!other, `tick ${t}: parked car ${other?.home.id}`);
    }
    if (!car.route && car.cruise === 0) break;
    s.time++;
    getaway(game.runtime);
    drive(game);
  }
  assert.ok(Math.hypot(car.position[0] - GETAWAY[2][0], car.position[2] - GETAWAY[2][2]) < 9, car.position.join(' '));
});

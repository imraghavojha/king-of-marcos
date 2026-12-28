import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { herdTick, startHerd } from '../../src/sim/herd.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { arena, config } from './arenas.ts';

test('a retreat follows the north theatre bridge instead of stepping through its railing', async () => {
  const level = await levelFor('08-command-performance');
  const g = new Game(config(1), { ...level(), mission: arena({ setup: [{ spawn: { unit: 'levy', at: [142, -35.63, 218], fixed: true, pose: 'guard', group: 'herd' } }] }) });
  g.tick();
  const v = g.s.army.view, y = g.world.groundHeight(142.1, 218, -35.3);
  assert.ok(g.world.railTop(142.48, y, 218, 1.6) > y + 0.8);
  for (const gap of [0.22, 0.32, 0.42]) {
    v.x[0] = 142.48 - gap; v.y[0] = y; v.z[0] = 218; v.look[0] = 3;
    startHerd(g, 'herd', [[147.48, y, 218]], { pace: 4.6, width: 0 });
    for (let tick = 0; tick < 5; tick++) {
      g.s.time = tick + 5;
      herdTick(g);
      const rail = 142.48 + (v.z[0] - 218) * 0.15;
      assert.ok(v.x[0] < rail - 0.04, `crossed the rail from ${gap} m at tick ${tick}`);
    }
    assert.ok(Math.abs(v.z[0] - 218) > 0.2, 'he should move along the rail');
  }
});

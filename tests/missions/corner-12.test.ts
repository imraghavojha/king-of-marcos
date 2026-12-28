import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { CANE_IN, CANE_ON, STANDS } from '../../content/missions/12-quiet-floor/well.ts';

test('the guide and novice pass the crew at the turn on five without walking through them', async () => {
  const mission = '12-quiet-floor';
  const { world } = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  // Where the players stood at ticks 9419 and 9566 of the four-person fire.
  const waiting = [...STANDS.corner, [-396.17, 17.4, 31.82], [-397.46, 17.4, 31.6]];
  const turn = [...CANE_IN, CANE_ON[1]];
  for (let k = 1; k < turn.length; k++) {
    for (let j = 0; j <= 100; j++) {
      const [x, y, z] = turn[k].map((v, i) => v + (turn[k - 1][i] - v) * j / 100);
      assert.ok(!world.blocked(x, y + 0.1, z, 0.34, 1.64, true), 'clear of shelving');
      assert.ok(Math.abs(world.groundHeight(x, z, y + 0.3) - y) < 0.05);
      for (const p of waiting) assert.ok(Math.hypot(x - p[0], z - p[2]) >= 0.75, 'room at ' + p.join(','));
    }
  }
});

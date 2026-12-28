import assert from 'node:assert/strict';
import test from 'node:test';
import { ROUND } from '../../content/missions/16-first-day/places.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('Old Main: the wounded leave the aisle clear for the king and the four people beside him', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  const { snapshot } = g.tick(), f = new Timeline().read(g.mission, snapshot, []);
  firstDay(f);
  const patients = f.notes.filter((n) => /^ward\d+$/.test(n.key));
  assert.equal(patients.length, 15);
  // Footfalls from the doorway to the ladder in a four-player game, including the two stops either side of the king.
  const path = [[-23.63, -7.21], [-19.50, -8.57], [-15.43, -9.29], [-13.75, -8.94], [-12.18, -8.90],
    [-7.93, -10.56], [-7.73, -11.60], [-5.32, -11.28], [-2.98, -9.98], [2.24, -12.12], [6.83, -11.69], [9.84, -12.23]];
  for (const { key, position: [x, y, z] } of patients) {
    assert.ok(!g.world.blocked(x, y + 0.15, z, 0.3, 1.35, true), `${key} in the wall`);
    assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.3, true) - y) < 0.14, `${key} off the floor`);
    if (y > 1) continue;
    for (const [u, v] of path) assert.ok(Math.hypot(x - u, z - v) > 0.68, `${key} in the players’ path`);
    for (let i = 1; i < ROUND.length; i++) {
      const [u, , v] = ROUND[i - 1], dx = ROUND[i][0] - u, dz = ROUND[i][2] - v;
      const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
      assert.ok(Math.hypot(x - u - t * dx, z - v - t * dz) > 0.8, `${key} in the king’s path`);
    }
  }
});

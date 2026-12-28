import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { life } from '../../src/client/stage/missions/16-life.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('Old Main: the line at the ledger turns clear of the way through the arch', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  const p = g.s.players[0];
  p.position = [-20.41, 0.04, -8.56];
  const { snapshot } = g.tick(), time = new Timeline(), before = new Map<string, Vec3>(), heading = new Map<string, number>();
  // Footfalls through the entrance, sampled in solo and four-player games.
  const route = [[-23.82, -7.81], [-22.73, -8.12], [-22.18, -8.27], [-21.67, -8.51], [-20.41, -8.56], [-19.61, -8.87], [-18.62, -8.93]];
  for (let tick = 0; tick <= 36 * 30; tick++) {
    const f = time.read(g.mission, { ...snapshot, tick }, []);
    life(f);
    const line = f.notes.filter((n) => n.key.startsWith('life/receipts/man'));
    assert.equal(line.length, 3);
    for (const [k, n] of line.entries()) {
      const [x, y, z] = n.position, was = before.get(n.key);
      assert.ok(!g.world.blocked(x, y + 0.18, z, 0.24, 1.4, true), `in wall at ${x},${z}`);
      for (const [u, v] of route) assert.ok(Math.hypot(x - u, z - v) >= 0.75, `in the aisle at ${x},${z}`);
      for (const other of line.slice(0, k)) assert.ok(Math.hypot(x - other.position[0], z - other.position[2]) >= 0.58, 'crossed another person');
      if (was) assert.ok(Math.hypot(x - was[0], z - was[2]) <= 0.085, `${n.key} jumped at ${tick}`);
      const turn = n.yaw - (heading.get(n.key) ?? n.yaw);
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.22, `${n.key} snapped round at ${tick}`);
      heading.set(n.key, n.yaw);
      before.set(n.key, n.position);
    }
  }
});

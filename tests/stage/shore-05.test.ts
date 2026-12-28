import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';

test('the swimmers and the walk from the cars converge, with each step on the bank', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'shore', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const stage = new Stage((await loadScore(mission))!);
  const { snapshot, events } = s.step([]);
  const f = stage.read(s.game, snapshot, events);
  for (const prefix of ['wet', 'fled']) {
    const prints = f.notes.filter(n => n.model === 'wetPrint' && n.key.startsWith(prefix));
    assert.ok(prints.length > 25);
    for (const [i, n] of prints.entries()) {
      const [x, y, z] = n.position;
      assert.ok(Math.abs(s.game.world.groundHeight(x, z, y + 0.65) - y) < 2.5, n.key);
      if (z > -530) assert.ok(Math.cos(n.yaw) > 0, n.key + ' points back to the cars');
      if (!i) continue;
      const [a, , b] = prints[i - 1].position;
      assert.ok(Math.hypot(x - a, z - b) < 1.25, n.key + ' skips a step');
    }
  }
});

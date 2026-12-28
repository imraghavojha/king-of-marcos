import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { stillWater } from '../../src/client/stage/missions/05.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('wet prints follow both separated players until there is a camera', async () => {
  const mission = '05-still-water', scene = (await levelFor(mission))();
  const s = new Session({ mission, act: 'shore', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' }] }, scene);
  const { snapshot, events } = s.step([]);
  const prints = (eye?: Vec3) => {
    const f = new Timeline().read(scene.mission, snapshot, events);
    f.eye = eye;
    stillWater(f);
    return f.notes.filter(n => n.model === 'wetPrint');
  };
  const cars: Vec3 = [903, -37, -484], hill: Vec3 = [852, -31, -557];
  snapshot.players[0].position = cars;
  snapshot.players[1].position = hill;
  const near = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 2;
  const both = prints();
  for (const at of [cars, hill]) {
    assert.ok(both.some(n => near(at, n.position)));
    const seen = prints(at);
    assert.ok(seen.some(n => near(at, n.position)));
    assert.ok(seen.every(n => Math.hypot(n.position[0] - at[0], n.position[2] - at[2]) <= 26));
  }
  snapshot.players[0].position = hill;
  assert.ok(!prints().some(n => near(cars, n.position)));
});

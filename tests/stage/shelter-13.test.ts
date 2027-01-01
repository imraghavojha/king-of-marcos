import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { groups } from '../../content/missions/13-bus-loop/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('the two students under the lamp take both flights and reach their own places in the ballroom', async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), g = s.game, last: Vec3[] = [];
  for (let t = 0; t <= 900; t++) {
    snapshot.tick = 300 + t;
    const cues = new Map([['vault/call', 300], ['vault/lead', 360]]);
    if (t >= 180) cues.set('vault/west', 480);
    const f = new Frame(g.mission, snapshot, cues, 'rain', t / 30);
    busLoop(f);
    const two = ['ballroom1', 'ballroom4'].map(key => f.notes.find(n => n.key === key)!.position);
    for (const [i, at] of two.entries()) {
      const [x, y, z] = at, h = g.world.groundHeight(x, z, y + 0.42);
      assert.ok(Math.abs(h - y) < 0.12, 'off floor at ' + [i, t, ...at, h]);
      assert.ok(!g.world.blocked(x, h + 0.15, z, 0.27, 1.52), 'in wall at ' + [i, t, ...at]);
      if (t < 180) assert.equal(y, 7.34);
      // Round the place where their group stands now: 7925c5aba moved it 0.9 m, to keep them clear of Teo.
      if (t === 900) assert.ok(y > 14 && Math.hypot(x - groups.ballroom.way[0][0], z - groups.ballroom.way[0][2]) < 2, 'not with their friends: ' + [i, ...at]);
      if (last[i]) assert.ok(Math.hypot(x - last[i][0], y - last[i][1], z - last[i][2]) < 0.15);
      last[i] = at;
    }
    assert.ok(Math.hypot(...two[0].map((x, j) => x - two[1][j])) > 0.6, 'together at ' + t);
  }
});

test('a friend who finds the ballroom early cannot pull either student through the ceiling', async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), g = s.game;
  const cues = new Map([['film/rain', 1], ['vault/call', 300]]);
  const previous = new Map<string, Vec3>();
  for (let t = 0; t <= 750; t++) {
    snapshot.tick = 300 + t;
    if (t === 30) cues.set('found/ballroom', snapshot.tick);
    const f = new Frame(g.mission, snapshot, cues, t > 180 ? 'queue' : 'rain', t / 30);
    busLoop(f);
    for (const key of ['ballroom1', 'ballroom4']) {
      const at = f.notes.find(n => n.key === key)!.position, was = previous.get(key);
      if (was) assert.ok(Math.hypot(...at.map((v, k) => v - was[k])) < 0.19, key + ' jumped at ' + t);
      previous.set(key, at);
    }
  }
});

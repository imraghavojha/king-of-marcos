import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/08-command-performance/index.ts';
import { scenes, tables, HANDS } from '../../content/missions/08-command-performance/life.ts';
import { rooms } from '../../content/missions/08-command-performance/places.ts';
import { Course } from '../../src/shared/course.ts';
import { World } from '../../src/sim/world.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { performance } from '../../src/client/stage/missions/08.ts';

test('08 three tables have solid tops, room underneath and clear marks on both sides of the ticket queue', () => {
  const w = new World(),
    c = new Course({ pieces: tables });
  w.install(c);
  assert.equal(tables.length, 3);
  for (const {
    id,
    at: [x, y, z],
    yaw = 0,
  } of tables) {
    assert.ok(mission.course?.pieces?.some((p) => p.id === id));
    assert.ok(w.blocked(x, y, z, 0.31, 1.66), id);
    assert.ok(c.ray(x, y + 1, z, 0, -1, 0, 0.5) >= 0, id);
    assert.equal(c.ray(x, y + 0.5, z, Math.sin(yaw), 0, Math.cos(yaw), 0.4), -1, id);
  }
  for (const s of scenes)
    for (const key of s.keys)
      for (const [p] of Object.values(key.who ?? {})) if (p) assert.ok(!w.blocked(...p, 0.31, 1.66), s.id + ' at ' + key.t);
  const [x, y, z] = HANDS.chair;
  assert.ok(!w.blocked(x + 0.85, y, z + 0.1, 0.31, 1.66), 'seamstress');
});

test('08 tables stay in view and in the course on the way back from the bridge', async () => {
  const load = await levelFor(mission.id);
  const g = new Session({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()).game;
  const snap = g.tick().snapshot;
  for (const [i, p] of rooms.entries()) {
    assert.ok(!g.world.blocked(...p, 0.31, 1.66), 'hide cast' + i);
    for (const q of rooms.slice(i + 1)) assert.ok(Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.62);
  }
  for (const act of ['queue', 'bridge', 'page']) {
    const f = new Frame(mission, snap, new Map(), act, 1);
    performance(f);
    for (const { id, at, yaw } of tables) {
      const matches = f.notes.filter((n) => n.key === id);
      assert.equal(matches.length, 1, id);
      assert.deepEqual(matches[0].position, at, id);
      assert.equal(matches[0].yaw, yaw, id);
      assert.ok(g.world.blocked(...at, 0.31, 1.66), id);
    }
  }
});

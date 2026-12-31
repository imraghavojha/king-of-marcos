import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Course } from '../../src/shared/course.ts';
import { World } from '../../src/sim/world.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { newYear } from '../../src/client/stage/missions/04.ts';
import { gear, guardPost, sleds, equipment, roadside, waiting, loaded } from '../../content/missions/04-new-year/gear.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { FIRES, ROAD } from '../../content/missions/04-new-year/road.ts';
import { LEAD } from '../../src/sim/heave.ts';
import { marks } from '../../tools/furniture/marks.ts';
import mission from '../../content/missions/04-new-year/index.ts';

test('04 guard post and training table stop a body and a shot, leaving the passage and the gap between cart shafts open', () => {
  const c = new Course({ pieces: gear }),
    w = new World();
  w.install(c);
  for (const {
    key,
    position: [x, y, z],
  } of [...guardPost, ...equipment]) {
    assert.ok(w.blocked(x, y, z, 0.28, 1.72), key);
    assert.ok(c.ray(x, y + 2, z, 0, -1, 0, 2) >= 0, key);
  }
  const {
    position: [x, y, z],
    yaw,
  } = guardPost[0];
  assert.ok(!w.blocked(x - 1.6 * Math.sin(yaw), y, z - 1.6 * Math.cos(yaw), 0.28, 1.72));
  for (let v = 19; v < 41; v += 0.1)
    for (let u = 56.5; u <= 58.6; u += 0.1) assert.ok(!w.blocked(...bowl(u, v, 0.2), 0.3, 1.75), u + ',' + v);
  for (const { who, at, settled, radius } of marks(mission)) if (!settled) assert.ok(!w.blocked(...at, radius, 1.72), who);
});

test(
  '04 the parking camp and its load appear and disappear with their collision, including across a restore',
  { skip: !existsSync('assets/built/city') },
  async () => {
    const load = await levelFor(mission.id);
    const g = new Session({ mission: mission.id, act: ROAD, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()).game;
    const w = g.world,
      c = w.course!;
    const check = (outside: boolean, up: boolean) => {
      const { snapshot } = g.tick(),
        f = new Frame(mission, snapshot, new Map(), ROAD, 1);
      newYear(f);
      for (const [list, shown] of [
        [roadside, outside],
        [waiting, outside && !up],
        [loaded, outside && up],
      ] as const)
        for (const {
          key,
          position: [x, y, z],
        } of list) {
          const note = f.notes.find((n) => n.key === key && n.position[1] === y);
          assert.equal(!!note, shown, key + ' drawn at ' + snapshot.tick);
          assert.equal(c.ray(x, y + 1.85, z, 0, -1, 0, 1.75) >= 0, shown, key + ' solid at ' + snapshot.tick);
        }
    };
    check(false, false);
    for (let i = 1; i < LEAD; i++) g.tick();
    check(true, false);
    for (const {
      at: [x, z],
      men,
    } of FIRES)
      for (const [, a, b] of men) {
        const [X, , Z] = bowl(x + a, z + b),
          y = w.groundHeight(X, Z, -35, true);
        assert.ok(!c.overlap(X, y, Z, 0.28, 1.72), [x + a, z + b].join());
      }
    const save = g.save();
    g.runtime.run([
      { piece: 'cart waits', do: 'remove' },
      { piece: 'cart loaded', do: 'start' },
    ]);
    for (let i = 1; i < LEAD; i++) g.tick();
    check(true, true);
    g.restore(save);
    check(true, false);
  },
);

test('04 both sleds stop a body at each pad, with air between them for a shot and a walk along the skids', () => {
  const c = new Course({ pieces: gear }),
    w = new World();
  w.install(c);
  for (const {
    position: [x, y, z],
    yaw,
  } of sleds) {
    const a = Math.cos(yaw),
      b = Math.sin(yaw);
    for (let i = -2; i <= 2; i++) {
      const u = i * 1.05,
        X = x + u * a - 0.6 * b,
        Z = z - u * b - 0.6 * a;
      assert.ok(w.blocked(X, y, Z, 0.31, 1.66));
      assert.ok(c.ray(X, y + 2, Z, 0, -1, 0, 1.5) >= 0);
      if (i < 2) assert.equal(c.ray(X + 0.525 * a, y + 2, Z - 0.525 * b, 0, -1, 0, 1.5), -1);
    }
    for (let u = -2.5; u <= 2.5; u += 0.1) assert.ok(!w.blocked(x + u * a + 1.1 * b, y, z - u * b + 1.1 * a, 0.31, 1.66));
  }
  assert.ok(!w.blocked(...mission.areas.sled.center, 0.31, 1.66));
});

test('04 the queue and the student at the exit have room at the tunnel walls', { skip: !existsSync('assets/built/city') }, async () => {
  const load = await levelFor(mission.id);
  for (const act of ['Below', 'Out']) {
    const game = new Session({ mission: mission.id, act, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()).game;
    const f = new Frame(mission, game.tick().snapshot, new Map(), act, 1);
    newYear(f);
    const queue = f.notes.filter((n) => n.key.startsWith('queue/') || n.key === 'student');
    assert.equal(queue.length, act === 'Below' ? 6 : 1);
    for (const n of queue) {
      const [x, y, z] = n.position,
        floor = game.world.groundHeight(x, z, y + 0.65);
      assert.ok(!game.world.blocked(x, floor, z, 0.31, 1.66), n.key);
    }
  }
});

test('04 trainer can leave for the lists or the exit at any point on his way around the taping table', async () => {
  const { trainerMark } = await import('../../content/missions/04-new-year/life.ts');
  const w = new World(),
    c = new Course({ pieces: gear });
  w.install(c);
  type Pair = readonly [number, number];
  const check = (start: Pair, goal: Pair, speed: number, interrupt = false) => {
    let [x, z] = start;
    for (let i = 0; i < 600; i++) {
      const here = bowl(x, z, 0.083);
      assert.ok(!w.blocked(...here, 0.31, 1.66), 'at ' + [x, z] + ' to ' + goal);
      if (Math.hypot(x - goal[0], z - goal[1]) < 0.02) return;
      if (interrupt && i % 5 === 0) {
        check([x, z], [56, 42.8], 3.9);
        check([x, z], [56, 30], 2.4);
      }
      const [u, v] = trainerMark(here, goal),
        k = Math.min(1, speed / 30 / Math.max(0.001, Math.hypot(u - x, v - z)));
      x += (u - x) * k;
      z += (v - z) * k;
    }
    assert.fail('stalled at ' + [x, z]);
  };
  check([47.8, 33.35], [46.2, 30.4], 1.1, true);
  check([46.2, 30.4], [45.9, 33.15], 1.1, true);
});

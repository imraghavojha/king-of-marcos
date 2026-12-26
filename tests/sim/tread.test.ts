import test from 'node:test';
import assert from 'node:assert/strict';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { shut, shutOn, tread } from '../../src/sim/tread.ts';
import { arena, building, config, wall } from './arenas.ts';

// Whoever a mission leads on foot goes round whatever is built there and past whoever stands there.
const far: Vec3 = [30, 0, 30];
const place = (acts = true) => arena({ start: far, ...(acts && { areas: { yard: { center: [0, 0, 0] as Vec3, radius: 24 } }, acts: [{ id: 'a', region: ['yard'], done: () => false }] as never }) });
function world(panels: Panel[], men: Vec3[], land = true) {
  const g = new Game(config(4), { mission: place(land), buildings: panels.length ? [building(...panels)] : [], capacity: 32 });
  g.tick();
  for (const at of men) g.runtime.act({ spawn: { unit: 'levy', at, fixed: true, group: 'm', pose: 'patrol', yaw: 0 } });
  return g;
}
/** Everybody goes to his place. How often one of them was in a wall, how near two came to each other, and when each was there. */
function go(g: Game, to: Vec3[], ticks: number, pace = 1.4) {
  const v = g.s.army.view, there = to.map(() => -1), path: string[] = [];
  let walls = 0, close = 9, fast = 0;
  for (let t = 0; t < ticks; t++) {
    to.forEach((goal, i) => {
      const was = [v.x[i], v.z[i]];
      [v.x[i], v.z[i]] = tread(g, { key: 'm' + i, at: [v.x[i], v.y[i], v.z[i]], man: i }, goal, pace / 30);
      fast = Math.max(fast, Math.hypot(v.x[i] - was[0], v.z[i] - was[1]));
      if (shut(g, v.x[i], 0, v.z[i], 0.2)) walls++;
      if (there[i] < 0 && Math.hypot(v.x[i] - goal[0], v.z[i] - goal[2]) < 0.12) there[i] = t;
      for (let j = 0; j < v.count; j++) if (j !== i) close = Math.min(close, Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]));
    });
    path.push(to.map((_, i) => v.x[i].toFixed(4) + ' ' + v.z[i].toFixed(4)).join());
    g.s.time++;
  }
  return { walls, close, there, fast, path, left: Object.keys(g.s.counters).filter((k) => k.startsWith('tread/')) };
}

test('nothing in the way: straight there, as fast as he was told to, and nothing remembered', () => {
  const r = go(world([], [[0, 0, 5]]), [[0, 0, -5]], 260);
  assert.ok(r.there[0] > 205 && r.there[0] < 220, `${r.there[0]} ticks for ten metres`);
  assert.deepEqual(r.left, []);
});
test('a wall between him and his place: round its end, never into it', () => {
  const g = world([wall([0, 1.5, 0], [4, 1.5, 0.1])], [[0, 0, 5]]);
  assert.ok(shutOn(g, [0, 0, 5], [0, 0, -5]), 'the wall is there');
  const r = go(g, [[0, 0, -5]], 600);
  assert.equal(r.walls, 0);
  assert.ok(r.there[0] > 0 && r.there[0] < 420, `there after ${r.there[0]} ticks`);
  assert.ok(r.fast < 1.45 / 30, 'he is never put anywhere');
  assert.deepEqual(r.left, []);
});
test('somebody stands in his way: past him, not through him', () => {
  const r = go(world([], [[0, 0, 5], [0, 0, 0]]), [[0, 0, -5]], 330);
  assert.ok(r.close > 0.45, `${r.close} m`);
  assert.ok(r.there[0] > 0 && r.there[0] < 300, `there after ${r.there[0]} ticks`);
});
test('two who come towards each other both get there', () => {
  const r = go(world([], [[0, 0, 5], [0, 0, -5]]), [[0, 0, -5], [0, 0, 5]], 400);
  assert.ok(r.close > 0.4, `${r.close} m`);
  assert.ok(r.there.every((t) => t > 0), r.there.join());
});
test('somebody fills a door: he waits, and the scene goes on all the same', () => {
  const g = world([wall([-10.5, 1.5, 0], [10, 1.5, 0.1]), wall([10.5, 1.5, 0], [10, 1.5, 0.1])], [[0, 0, 3], [0, 0, 0]], false), r = go(g, [[0, 0, -3]], 400);
  assert.equal(r.walls, 0);
  assert.ok(r.there[0] > 200 && r.there[0] < 330, `there after ${r.there[0]} ticks`);
});
test('his place is inside something, as a scene may want it: he gets there', () => {
  const r = go(world([wall([0, 0.5, -3], [0.6, 0.5, 0.6])], [[0, 0, 3]]), [[0, 0, -3]], 300);
  assert.ok(r.there[0] > 0, 'never there');
});
test('twice the same', () => {
  const play = () => go(world([wall([0, 1.5, 0], [4, 1.5, 0.1])], [[0, 0, 5], [0.2, 0, -5], [4.5, 0, 0.6]]), [[0, 0, -5], [0, 0, 5]], 500).path;
  assert.deepEqual(play(), play());
});

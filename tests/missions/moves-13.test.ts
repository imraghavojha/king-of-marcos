import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Course } from '../../src/shared/course.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { aboard, course, edge, STRIKES } from '../../content/missions/13-bus-loop/bridge.ts';

// The body in mission 13: what strikes him or the floor under him moves him, and nothing else does.
const level = await levelFor('13-bus-loop');

test('the bridge strikes whoever stands where it comes in, and sends the others back from it on their feet, the nearer the harder', () => {
  const g = new Game({ seed: 5, mission: '13-bus-loop', players: (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, name: '', character })) }, level()), P = g.s.players;
  g.runtime.act({ director: false }); g.runtime.act({ goto: 'tower' });
  g.tick(); g.tick();
  g.runtime.act({ director: false });
  // As in the game: the one that rolls is gone, and the one that rams stands in its place.
  g.world.course!.state.gone = [0];
  // Right where it comes in, five metres back, eight, and at the other end of the roof.
  const from = [edge(15, -0.6), edge(14.5, -5), edge(16, -8), edge(0, -9)];
  const stand = () => P.forEach((p, i) => { p.position = [from[i][0], g.world.groundHeight(from[i][0], from[i][2], 25.4), from[i][2]]; p.velocity = [0, 0, 0]; p.stance = 'stand'; p.health = 100; });
  for (let i = 0; i < 12; i++) { stand(); g.tick(); }
  stand();
  const was = P.map((p) => [...p.position]), top = P.map(() => 0), down = P.map(() => false), rose = P.map(() => 0);
  g.runtime.act({ piece: 'keep', do: 'start' });
  for (const a of STRIKES) g.runtime.act(a);
  for (let i = 0; i < 110; i++) { g.tick(); P.forEach((p, k) => { top[k] = Math.max(top[k], Math.hypot(p.velocity[0], p.velocity[2])); down[k] ||= !!p.floored; rose[k] = Math.max(rose[k], p.position[1] - was[k][1]); }); }
  // Metres back from the wall.
  const back = P.map((p, i) => -(0.71 * (p.position[0] - was[i][0]) - 0.704 * (p.position[2] - was[i][2])));
  const say = `speed ${top.map((v) => v.toFixed(1))}, back ${back.map((v) => v.toFixed(2))}, down ${down}, rose ${rose.map((v) => v.toFixed(2))}`;
  assert.ok(down[0] && back[0] > 1 && back[0] < 6 && top[0] < 8, 'the bridge throws him, no faster than it comes: ' + say);
  assert.ok(!down[1] && !down[2] && top[1] > top[2] && top[2] > 0.5 && back[1] > back[2] && back[1] < 1.8, 'the floor makes them reel: ' + say);
  assert.ok(!down[3] && top[3] < 0.05 && Math.abs(back[3]) < 0.05, 'far away nobody feels it: ' + say);
  assert.ok(rose.every((n) => n < 0.9), 'nobody is lifted: ' + say);
});

test('the tower jerks as it tips, and nobody who runs is thrown down by a jerk before it goes', () => {
  const c = new Course(course), i = 1, begins = 200, feet = [0, 11.95, -3];
  c.state.starts[i] = 1; (c.state.thens as (number | undefined)[])[i] = begins;
  const at = (t: number) => { const { p, r } = c.path(i, t); return [0, 1, 2].map((k) => p[k] + r[k] * feet[0] + r[3 + k] * feet[1] + r[6 + k] * feet[2]); };
  let last = at(begins), v = [0, 0, 0]; const jerks: number[] = [];
  for (let t = begins + 1; t < begins + 9.7 * 30; t++) { const now = at(t), w = now.map((n, k) => (n - last[k]) * 30); jerks.push(Math.hypot(w[0] - v[0], w[2] - v[2])); last = now; v = w; }
  assert.ok(Math.max(...jerks) < 3.4 && jerks.filter((n) => n > 1.4).length >= 3, `jerks ${jerks.filter((n) => n > 1).map((n) => n.toFixed(1))}`);
  assert.ok(Math.hypot(...aboard(0, 11.95, -3).map((n, k) => n - at(begins)[k])) < 0.05, 'it is where one stands');
});

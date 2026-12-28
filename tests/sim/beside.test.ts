import assert from 'node:assert/strict';
import test from 'node:test';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { separate } from '../../src/sim/recovery.ts';
import { arena, building, config, wall } from './arenas.ts';

// People who come to the same place stand beside each other there, not in each other.
function yard(panels: Panel[] = [], start: Vec3 = [0, 0, 0]) {
  const mission = arena({ start, areas: { yard: { center: [0, 0, 0] as Vec3, radius: 30 } }, acts: [{ id: 'a', region: ['yard'], done: () => false }] as never });
  const g = new Game(config(4), { mission, buildings: panels.length ? [building(...panels)] : [], capacity: 32 });
  g.tick();
  return g;
}
const come = (g: Game, at: Vec3[]) => at.forEach((p, k) => g.runtime.act({ person: 'p' + k, kind: 'student', at: p }));
const near = (g: Game) => { let d = 99; g.s.people.forEach((a, i) => g.s.people.slice(0, i).forEach((b) => (d = Math.min(d, Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]))))); return d; };
const run = (g: Game, ticks: number, each?: () => void) => { for (let t = 0; t < ticks; t++) { g.tick(); each?.(); } };
const line: Vec3[] = [0, 1, 2, 3, 4].map((k) => [k * 0.9 - 2, 0, 12]);

test('five who are sent to the same steps stand beside each other there', () => {
  const g = yard([], [15, 0, 0]);
  come(g, line);
  for (let k = 0; k < 5; k++) g.runtime.act({ person: 'p' + k, to: [0, 0, -6], pace: 'run' });
  run(g, 260);
  assert.ok(near(g) > 0.45, `two of them ${near(g).toFixed(2)} m apart`);
  for (const h of g.s.people) assert.ok(Math.hypot(h.position[0], h.position[2] + 6) < 3.1, `${h.id} at ${h.position}`);
  assert.deepEqual(Object.keys(g.s.errands), []);
});
test('one who goes alone, and the first of several, goes where he was sent', () => {
  const ends = [1, 5].map((n) => {
    const g = yard([], [15, 0, 0]);
    come(g, line.slice(0, n));
    for (let k = 0; k < n; k++) g.runtime.act({ person: 'p' + k, to: [0, 0, -6], pace: 'run' });
    run(g, 260);
    return g.s.people[0].position;
  });
  // Among others he keeps half a metre from whoever runs beside him, and stops that little to the side of it.
  assert.ok(Math.hypot(ends[0][0] - ends[1][0], ends[0][2] - ends[1][2]) < 0.2, `${ends}`);
});
test('five who follow somebody come to stand round him, and nobody keeps moving', () => {
  const g = yard();
  come(g, line);
  for (let k = 0; k < 5; k++) g.runtime.act({ person: 'p' + k, mode: 'follow' });
  run(g, 260);
  assert.ok(near(g) > 0.45, `two of them ${near(g).toFixed(2)} m apart`);
  const was = g.s.people.map((h) => [...h.position]), far = g.s.people.map((h) => Math.hypot(h.position[0], h.position[2]));
  assert.ok(Math.max(...far) < 3.5, `the last one stands ${Math.max(...far).toFixed(1)} m away`);
  run(g, 90);
  g.s.people.forEach((h, k) => assert.ok(Math.hypot(h.position[0] - was[k][0], h.position[2] - was[k][2]) < 0.05, h.id + ' shuffles'));
});
test('two who were in each other when they came to him make room', () => {
  const g = yard();
  come(g, [[0, 0, 1.3], [0, 0, 1.3], [0.1, 0, 1.3]]);
  for (let k = 0; k < 3; k++) g.runtime.act({ person: 'p' + k, mode: 'follow' });
  run(g, 60);
  assert.ok(near(g) > 0.45, `two of them ${near(g).toFixed(2)} m apart`);
});
test('through a door everybody still comes, also when he waits right behind it', () => {
  for (const stands of [-2.2, -6]) {
    const g = yard([wall([-5.5, 1.5, 0], [5, 1.5, 0.09]), wall([5.5, 1.5, 0], [5, 1.5, 0.09])], [0, 0, stands]);
    come(g, line);
    for (let k = 0; k < 5; k++) g.runtime.act({ person: 'p' + k, mode: 'follow' });
    run(g, 500);
    const through = g.s.people.filter((h) => h.position[2] < 0.3).length;
    assert.ok(through >= (stands < -4 ? 5 : 4), `he stands ${-stands} m behind the door, ${through} of 5 came through`);
    assert.ok(near(g) > 0.45, `two of them ${near(g).toFixed(2)} m apart`);
  }
});

test('a soldier makes room for a waiting student without moving the student away from the bench', () => {
  const g = yard([wall([0.63, 0.9, 0], [0.1, 0.9, 1.5])], [4, 0, 0]);
  come(g, [[0, 0, 0]]);
  g.runtime.act({ spawn: { unit: 'engineer', count: 1, at: [0.08, 0, 0], fixed: true } });
  const { crowd } = g, a = g.s.army, v = a.view;
  const i = v.count - 1;
  assert.ok(i >= 0 && a.hp[i] > 0);
  [v.x[i], v.y[i], v.z[i]] = [0.08, 0, 0];
  crowd.count = 1;
  crowd.index[0] = i;
  crowd.distance[i] = 4;
  a.rail[i] = 1; // Following a route still leaves room to sidestep.
  for (let n = 0; n < 8; n++) {
    const x = v.x[i], z = v.z[i];
    separate(g);
    assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) <= 0.091);
    assert.ok(!g.world.blocked(v.x[i], v.y[i], v.z[i], 0.28, 1.66));
  }
  assert.ok(Math.hypot(v.x[i], v.z[i]) >= 0.5);
  assert.deepEqual(g.s.people[0].position, [0, 0, 0]);
  [v.x[i], v.y[i], v.z[i]] = [0.08, 3, 0];
  separate(g);
  assert.ok(Math.abs(v.x[i] - 0.08) < 0.001, 'someone upstairs stays put');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { jobs, jobTick } from '../../src/sim/jobs.ts';
import { enlist } from '../../src/sim/population.ts';
import { arena, building, config, wall } from './arenas.ts';

// The route belongs to the front rank. A late man may still be on a
// different floor or the stair he was meant to cross may have fallen.
function assigned(y: number, target: number) {
  const g = new Game(config(), { mission: arena(), buildings: [building(wall([0, 5, -6], [4, 0.1, 3], { kind: 'floor' }))] });
  g.runtime.act({ spawn: { unit: 'engineer', at: [0, y, -6], fixed: true, group: 'director', pose: 'guard' } });
  const v = g.s.army.view;
  assert.equal(v.count, 1);
  v.y[0] = y;
  enlist(g, 0, 0, { hired: true, calm: true });
  jobs(g).push({ goal: 'door', stage: 'go', first: 0, ids: [v.id[0]], done: 0, way: [0, target, -6, 8, target, -6], until: 300, to: [8, target, -6], ticks: 90 });
  return g;
}

for (const y of [0, 5.1]) test('a squad at ' + y + ' m does not jump to the floor of its route', () => {
  const g = assigned(y, y ? 0 : 5.1), v = g.s.army.view;
  for (let t = 0; t < 10; t++) {
    g.s.time++;
    jobTick(g);
    assert.ok(Math.abs(v.y[0] - y) < 0.01, 'at ' + v.y[0]);
  }
});

test('the squad stops at a missing floor instead of snapping down to the next slab', () => {
  const g = assigned(5.1, 5.1), v = g.s.army.view;
  for (let t = 0; t < 180 && jobs(g)[0]?.stage === 'go'; t++) { g.s.time++; jobTick(g); }
  assert.ok(v.x[0] > 3 && v.x[0] <= 4.1, 'reached the edge at ' + v.x[0]);
  assert.ok(Math.abs(v.y[0] - 5.1) < 0.01);
  assert.equal(jobs(g).length, 0);
});

test('an intact route still takes the squad to work', () => {
  const g = assigned(0, 0);
  for (let t = 0; t < 180 && jobs(g)[0]?.stage === 'go'; t++) { g.s.time++; jobTick(g); }
  assert.equal(jobs(g)[0]?.stage, 'work');
  assert.ok(g.s.army.view.x[0] > 7.5);
});

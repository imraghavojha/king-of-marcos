import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enlist, watch } from '../../src/sim/population.ts';
import { arena, building, config, wall } from './arenas.ts';

// The straight line between two points of the city's map can clip the end of a wall. Mission 6: the man with
// the shoes stood 40 cm from such an end for the rest of the act, thinking of the same way again and again.
for (const side of [1, -1]) test('somebody on foot whose line clips the end of a wall goes round it and arrives, ' + (side > 0 ? 'left' : 'right'), () => {
  const stub = wall([-1.1 * side, 1.5, 0], [1, 1.5, 0.2]);
  const mission = arena({ start: [0, 0, 40], structures: [building(stub)], areas: { street: { center: [0, 0, 0], radius: 60 } }, acts: [{ id: 'out', region: ['street'], beacon: null, done: () => false }] });
  const g = new Game(config(), { mission, capacity: 60 }), v = g.s.army.view, first = v.count;
  g.runtime.act({ spawn: { unit: 'levy', group: 'out/street', at: [0.7 * side, 0, 3], pose: 'patrol', fixed: true } });
  const q = enlist(g, first, 0, { going: 'walk', way: [0.7 * side, 0, 3, -0.7 * side, 0, -3.5], stop: 100000 });
  for (let t = 1; t <= 300 && !q.awake && v.z[first] > -3; t++) {
    g.s.time = t;
    const x = v.x[first], z = v.z[first];
    watch(g);
    assert.ok(!g.world.blocked(v.x[first], v.y[first], v.z[first], 0.27, 1.66), `in the wall at step ${t}`);
    assert.ok(Math.hypot(v.x[first] - x, v.z[first] - z) < 0.12, `jumped at step ${t}`);
  }
  assert.ok(v.z[first] <= -3, `he stands at ${v.x[first].toFixed(2)}, ${v.z[first].toFixed(2)}`);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { blind } from '../../content/missions/12-quiet-floor/blind.ts';
import { slot } from '../../content/missions/12-quiet-floor/ears.ts';
import { arena, building, config, wall } from '../sim/arenas.ts';

test('the archivist investigates a sound below the landing without sinking into the floor', () => {
  const slab = (y: number) => wall([-406, y - 0.12, 27], [10, 0.12, 10], { kind: 'floor', build: 'slab' });
  const g = new Game(config(), { mission: arena({ structures: [building(slab(13), slab(17.4))] }), capacity: 40 });
  const v = g.s.army.view;
  g.s.counters.blind = 1;
  g.s.counters.novices = 1;
  g.runtime.act({ spawn: { unit: 'boss', boss: 'archivist', at: [-411, 17.4, 27], group: 'blind', pose: 'guard', fixed: true } });
  const i = slot(g.runtime, 'blind');
  assert.ok(i >= 0);
  Object.assign(g.s.counters, {
    'blind/s': 2, 'blind/t': g.s.time, 'blind/d': 0,
    'blind/x': -411, 'blind/y': 17.4, 'blind/z': 27,
    'blind/u': -405, 'blind/v': 15.79, 'blind/w': 27,
  });
  for (let t = 0; t < 50; t++) {
    g.s.time++;
    blind(g.runtime);
    assert.ok(Math.abs(v.y[i] - 17.4) < 0.01, `feet at ${v.y[i]} on tick ${t}`);
  }
  assert.ok(Math.abs(v.x[i] + 405) < 0.2);
});

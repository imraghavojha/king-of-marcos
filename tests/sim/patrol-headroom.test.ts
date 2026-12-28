import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enlist, watch } from '../../src/sim/population.ts';
import { arena, building, config, wall } from './arenas.ts';

for (const going of ['walk', 'march'] as const) {
  test('a squad on a ' + going + ' checks overhead clearance before passing under a slab', () => {
    for (const height of [1.35, 2.3]) {
      const floor = wall([0, height, 0], [4, 0.15, 1], { kind: 'floor', build: 'slab' });
      const mission = arena({ start: [0, 0, 40], structures: [building(floor)], areas: { street: { center: [0, 0, 0], radius: 60 } }, acts: [{ id: 'out', region: ['street'], beacon: null, done: () => false }] });
      const g = new Game(config(), { mission, capacity: 60 }), v = g.s.army.view;
      const first = v.count;
      g.runtime.act({ spawn: { unit: 'levy', group: 'out/street', at: [0, 0, 2], pose: 'patrol', fixed: true } });
      assert.equal(v.count, first + 1);
      const q = enlist(g, first, 0, { going, way: [0, 0, 2, 0, 0, -4], stop: 1000 });
      for (let t = 1; t <= 55 && !q.awake && !q.pause; t++) {
        g.s.time = t;
        watch(g);
        assert.ok(!g.world.blocked(v.x[first], v.y[first], v.z[first], 0.28, 1.66), `entered the slab at step ${t}`);
      }
      assert.ok(v.z[first] < 2, 'the patrol set out');
      if (height === 2.3) assert.ok(v.z[first] < 1, 'a clear way stays open');
      else assert.ok(going === 'march' ? q.awake : q.pause > 0);
    }
  });
}

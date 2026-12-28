import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

test('a checkpoint keeps the route closed where the scenery came to rest', () => {
  const mission = arena({
    start: [0, 3.1, 0],
    areas: { stage: { center: [0, 3.1, 0], radius: 7 } },
    acts: [{ id: 'play', goal: 'Wait', region: ['stage'], beacon: 'stage', quiet: true, done: () => false }],
    course: { pieces: [{ id: 'flat', at: [4.5, 3.1, -3], blocks: [{ at: [0, 1, 0], half: [0.6, 1, 0.1] }], keys: [{ t: 1, move: [0, 0, 3] }] }] },
  });
  const g = new Game(config(), { mission, buildings: [building(wall([0, 3, 0], [5, 0.1, 5], { kind: 'floor' }))] });
  const a = g.land.at(4.5, 3.1, -0.5), b = g.land.at(4.5, 3.1, 0.5);
  const step = () => { g.land.spread(a, 1); return g.land.cost(b); };
  assert.equal(step(), 1);
  g.runtime.act({ piece: 'flat', do: 'start' });
  for (let t = 0; t < 60; t++) g.tick();
  assert.equal(step(), -1);
  const saved = g.save();
  g.restore(saved);
  assert.equal(step(), -1);
});

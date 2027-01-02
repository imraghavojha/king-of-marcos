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

const stage = (pieces: NonNullable<ReturnType<typeof arena>['course']>['pieces']) => new Game(config(), {
  mission: arena({
    start: [0, 3.1, 0],
    areas: { stage: { center: [0, 3.1, 0], radius: 7 } },
    acts: [{ id: 'play', goal: 'Wait', region: ['stage'], beacon: 'stage', quiet: true, done: () => false }],
    course: { pieces },
  }),
  buildings: [building(wall([0, 3, 0], [5, 0.1, 5], { kind: 'floor' }))],
});

test('saved while a piece is on its way, the ways are the same after it as if nobody had loaded', () => {
  // It comes down in two seconds and goes on rolling for ten, like the ship of mission 8. The map looks at it as it starts and when it has come to rest.
  const g = stage([{ id: 'ship', at: [3, 9, -3], blocks: [{ at: [0, 1, 0], half: [1.5, 1, 1] }], keys: [{ t: 2, move: [0, -5.9, 0] }, { t: 12, move: [0, -5.9, 0], turn: [0, 0, 0.05] }] }]);
  const ways = () => [...g.land.links.slice(0, g.land.count * 8)].join();
  g.tick();
  g.runtime.act({ piece: 'ship', do: 'start' });
  for (let t = 0; t < 180; t++) g.tick();
  const played = ways(), saved = g.save();
  g.restore(saved);
  assert.equal(ways(), played, 'on its way');
  for (let t = 0; t < 240; t++) g.tick();
  const rests = ways();
  assert.notEqual(rests, played, 'it has come to rest and is in the way');
  g.restore(g.save());
  assert.equal(ways(), rests, 'at rest');
});

test('whoever stands still is not looked for along ways that have been shut since', () => {
  const g = stage([{ id: 'flat', at: [0, 9, 2], blocks: [{ at: [0, 1, 0], half: [5, 1, 0.1] }], keys: [{ t: 1, move: [0, -5.9, 0] }] }]), reached = () => g.crowd.far(g.land, 0, g.s.acts.wide[0]).count;
  g.tick();
  const open = reached();
  g.runtime.act({ piece: 'flat', do: 'start' });
  for (const until of [150, 270, 390]) {
    while (g.s.time < until) g.tick();
    assert.ok(reached() < open - 10, `tick ${until}: ${reached()} of ${open} squares`);
  }
});

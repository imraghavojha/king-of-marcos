import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

test('two separate doorways each get their own front on the first tick', () => {
  const g = new Game(config(3, 2), { mission: arena({
    starts: [[-20, 0, 0], [20, 0, 0]],
    setup: [-20, 20].map(x => ({ spawn: { unit: 'spearman', contingent: 'pilgrims', at: [x, 0, -6], count: 4, fixed: true } })),
  }), capacity: 64 });
  g.tick();
  const { army: a, casts, players } = g.s;
  for (const p of players) {
    const called = Array.from(a.cast.subarray(0, a.view.count)).filter(n => n === p.id + 1).length;
    assert.ok(called > 0);
    assert.equal(casts[p.id].size, called, 'another front took a place');
  }
});

test('a spear keeps tracking the runner he called when a closer friend crosses him', async () => {
  const { armyTick } = await import('../../src/sim/army.ts');
  const g = new Game(config(2, 2), { mission: arena({
    setup: [{ spawn: { unit: 'spearman', at: [0, 0, 0], fixed: true } }],
  }), capacity: 32 });
  const { army: a, players: [runner, friend] } = g.s;
  runner.position = [0, 0, -3];
  runner.velocity = [0, 0, -5];
  g.s.kit[0].frame.moveY = 1;
  friend.position = [1.8, 0, 0];
  a.target[0] = runner.id;
  a.wind[0] = a.windup[0] = 18;
  a.aimZ[0] = -2.5;
  g.s.time = 30;
  armyTick(g);
  assert.equal(g.crowd.near[0], 1);
  assert.equal(a.target[0], runner.id);
  assert.ok(a.aimZ[0] < -3, 'tracked the nearest player instead of the runner');
});

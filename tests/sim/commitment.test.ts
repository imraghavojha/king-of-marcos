import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { tactics } from '../../src/sim/specialists.ts';
import { arena, config } from './arenas.ts';

function skirmisher(unit: 'spearman' | 'crossbowman', distance: number) {
  const g = new Game(config(), { mission: arena({
    setup: [{ spawn: { unit, contingent: 'redBoar', at: [0, 0, -distance], fixed: true } }],
  }), capacity: 32 });
  g.tick();
  assert.equal(g.s.army.view.flags[0] >> 5, 2);
  return g;
}

test('a spear committed from eight metres reaches his thrust before he loses his place', () => {
  const g = skirmisher('spearman', 8), a = g.s.army;
  a.cast[0] = 1;
  a.sent[0] = g.s.time;
  for (let t = 0; t < 270 && !a.wind[0]; t++) g.tick();
  assert.ok(a.wind[0] > 0, 'never reached him');
});

test('the Red Boar still skirmish until called, and a bow keeps its distance', () => {
  for (const unit of ['spearman', 'crossbowman'] as const) {
    const g = skirmisher(unit, 6), a = g.s.army;
    for (const called of [0, 1]) {
      const step = { x: 0, z: 1, pace: 4 };
      a.cast[0] = called;
      tactics(g, 0, g.s.players[0], 6, step);
      assert.equal(step.z > 0, unit === 'spearman' && !!called);
    }
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { press } from '../../src/sim/director.ts';
import { arena, config } from './arenas.ts';

function crowd() {
  const g = new Game(config(), { mission: arena({
    areas: { square: { center: [0, 0, 0], radius: 40 } },
    acts: [{ id: 'street', beacon: 'square', region: ['square'], quiet: true, done: () => false,
      arrive: [{ spawn: { unit: 'levy', count: 6, fixed: true, at: [0, 0, -5] } }],
    }],
  }), capacity: 32 });
  g.tick();
  assert.equal(g.s.army.view.count, 6);
  g.events.length = 0;
  g.s.time = 6;
  return g;
}

test('a routed crowd and a crowd behind a partition do not earn a rest', () => {
  const g = crowd(), a = g.s.army;
  a.panic.fill(30);
  press(g);
  assert.equal(g.runtime.intensity, 0);
  a.panic.fill(0);
  a.view.engine.fill(5);
  press(g);
  assert.equal(g.runtime.intensity, 0);
  a.view.engine.fill(0);
  g.world.covered = () => true;
  press(g);
  assert.equal(g.runtime.intensity, 0);
  g.world.covered = () => false;
  press(g);
  assert.ok(g.runtime.intensity > 0.05);
});

test('falling back behind cover still gives relief for a real wound', () => {
  const g = crowd();
  g.world.covered = () => true;
  g.events.push({ type: 'playerHurt', player: 0, amount: 44, from: [0, 1, -5] });
  press(g);
  assert.ok(g.runtime.intensity > 0.35 && g.runtime.intensity <= 0.4);
});

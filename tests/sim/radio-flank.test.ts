import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { guardOf } from '../../src/sim/pressure.ts';
import { easeTick } from '../../src/sim/ease.ts';
import { frontOf, secondTick } from '../../src/sim/second.ts';
import { arena, config } from './arenas.ts';

function corner() {
  const g = new Game(config(), { mission: arena({
    areas: { roof: { center: [0, 0, 0], radius: 30 } },
    acts: [{ id: 'roof', region: ['roof'], beacon: 'roof', quiet: true, done: () => false,
      pressure: { second: { from: 1, bows: 0 } },
      arrive: [
        { spawn: { unit: 'levy', at: [-2, 0, -5], fixed: true } },
        { spawn: { unit: 'levy', at: [2, 0, -5], fixed: true } },
        { spawn: { unit: 'crossbowman', at: [13, 0, 2], fixed: true } },
      ],
    }],
  }), capacity: 32 });
  g.tick();
  g.s.time = 300;
  g.s.players[0].yaw = 0;
  g.s.army.delay.fill(0);
  assert.notEqual(frontOf(g, 0), null);
  return g;
}

test('ordinary archers outside the solo view must wait, but one can warn before firing across a fight', () => {
  const g = corner(), { army } = g.s;
  easeTick(g);
  assert.ok(army.aimAfter[2] > g.s.time);
  secondTick(g);
  assert.equal(army.second[2], 1);
  assert.ok(army.wind[2] >= 27);
  assert.ok(g.events.some(e => e.type === 'rangedWarning' && e.soldier === army.view.id[2]));
});

test('opening calm, a recent shot, rescue and solo retries each rule out a new flank shot', () => {
  const g = corner(), { s } = g, guard = guardOf(g, s.players[0]);
  s.acts.calmUntil = s.time + 1;
  secondTick(g);
  s.acts.calmUntil = 0;
  guard.shot = s.time + 1;
  secondTick(g);
  guard.shot = 0;
  s.kit[0].rescue = 1;
  secondTick(g);
  s.kit[0].rescue = 0;
  s.acts.retries = 1;
  secondTick(g);
  assert.equal(s.army.second[2], 0);
  s.acts.retries = 0;
  secondTick(g);
  assert.equal(s.army.second[2], 1);
});

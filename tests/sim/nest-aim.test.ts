import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { bandsNotice } from '../../src/sim/bands.ts';
import { arena, config } from './arenas.ts';

function post() {
  const g = new Game(config(3, 2), { mission: arena({
    starts: [[-5, 0, 13], [5, 0, 13]],
    setup: [
      { spawn: { unit: 'crossbowman', group: 'post', at: [-1, 0, -10], yaw: Math.PI, fixed: true, count: 2 } },
      { spawn: { unit: 'pavise', group: 'post', at: [1.5, 0, -10], yaw: Math.PI, fixed: true, count: 2 } },
      { band: 'post', plan: 'nest' },
    ],
  }), capacity: 64 });
  return g;
}

for (const shooter of [0, 1]) test('the dam post only warns the shooter in seat ' + shooter, () => {
  const g = post(), warnings: number[] = [];
  for (let t = 0; t < 320; t++) {
    if (t === 120) g.s.kit[shooter].fireTick = g.s.time;
    for (const e of g.tick().events) if (e.type === 'rangedWarning') {
      assert.equal(e.player, shooter);
      assert.ok(t >= 120 && t < 225, 'outside the 105 ticks after the shot at ' + t);
      warnings.push(t);
    }
  }
  assert.ok(warnings.length > 0, 'no reply');
});

test('a noise at another spot takes the post off its previous target for the whole turn', () => {
  const g = post();
  for (let t = 0; t < 120; t++) g.tick();
  g.s.kit[0].fireTick = g.s.time;
  bandsNotice(g, [14, 0, -5]);
  for (let t = 1; t < 45; t++) assert.ok(!g.tick().events.some(e => e.type === 'rangedWarning'));
});

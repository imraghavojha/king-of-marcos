import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { frontTick, holdBack } from '../../src/sim/front.ts';
import { arena, config } from './arenas.ts';

test('the man downrange from a stationary shooter looks for cover', () => {
  const g = new Game(config(), { mission: arena({
    setup: [{ spawn: { unit: 'levy', at: [0, 0, -15], fixed: true } }],
  }), capacity: 32 });
  g.tick();
  const { s } = g, p = s.players[0], a = s.army;
  s.time = 199;
  a.view.look[0] = 1; // A scheduled look, outside the every-fourth-man exception.
  a.coverUntil[0] = 0;
  s.casts[p.id].camp = 0.9;
  frontTick(g);
  for (const yaw of [Math.PI, 0, 0.5, -0.1]) {
    p.yaw = yaw;
    a.sourceX[0] = 99;
    a.coverUntil[0] = 0;
    holdBack(g, 0, 0, p.position, 15, { x: 0, z: 0, pace: 0 });
    assert.equal(a.sourceX[0] === p.position[0], Math.abs(yaw) < 0.3, 'yaw ' + yaw);
  }
});

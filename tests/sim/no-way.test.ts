import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { arena, config } from './arenas.ts';

// Whoever has found no way to the player waits a while (recovery.ts), in full view. Seen in mission 13, at the queue: four men, half a minute.
test('whoever finds no way to the player throws, goes aside or shouts, and does not sway on the spot', () => {
  const g = new Game(config(2), { capacity: 32, mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -17], yaw: Math.PI, fixed: true, count: 6 } }] }) }),
    a = g.s.army, v = a.view, p = g.s.players[0], did = new Set<number>(), seen = new Set<string>();
  g.tick();
  const from = [...v.x.slice(0, 6)].map((x, i) => [x, v.z[i]]);
  for (let i = 0; i < 6; i++) a.sentry[i] = 200;
  for (let t = 0; t < 190; t++) {
    p.health = 100; p.position = [0, 0, 0]; p.velocity = [0, 0, 0];
    g.tick();
    for (let i = 0; i < 6; i++) {
      if (a.wind[i] || Math.hypot(v.x[i] - from[i][0], v.z[i] - from[i][1]) > 0.6) did.add(i);
      if (a.sentry[i]) seen.add(ANIMS[v.anim[i]]);
    }
  }
  assert.equal(did.size, 6, [...did].join());
  assert.ok(seen.has('cheer') || seen.has('point'), [...seen].join());
});

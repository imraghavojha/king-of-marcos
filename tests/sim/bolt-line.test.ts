import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

// Four players one behind the other. A post shoots at whoever makes noise, here always the last. The bolt hits whoever stands nearer in its way, so he has to be told as well.
test('nobody is hit by a bolt from afar that was not called for him', () => {
  let hits = 0, sudden = 0, calls = 0;
  for (const seed of [1, 2, 3]) {
    const g = new Game(config(seed, 4), { capacity: 32, mission: arena({ setup: [{ spawn: { unit: 'crossbowman', at: [0, 0, -22], yaw: Math.PI, fixed: true, count: 8, group: 'post' } }, { band: 'post', plan: 'nest' }] }) }),
      places: Vec3[] = [[0, 0, 0], [0.7, 0, 3], [-0.6, 0, 5.5], [0.3, 0, 8]], told = new Map<number, number>();
    for (let t = 0; t < 1500; t++) {
      g.s.players.forEach((p, k) => { p.health = 100; p.position = [...places[k]]; p.velocity = [0, 0, 0]; });
      if (t % 20 === 0) g.s.kit[3].fireTick = g.s.time;
      for (const e of g.tick().events) {
        if (e.type === 'rangedWarning') { told.set(e.player, t); calls++; }
        if (e.type !== 'playerHurt' || Math.hypot(e.from[0] - places[e.player][0], e.from[2] - places[e.player][2]) < 6) continue;
        hits++;
        if (t - (told.get(e.player) ?? -999) > 75) sudden++;
      }
    }
  }
  assert.ok(hits > 12, `${hits} wounds`);
  // Before: all of them.
  assert.ok(sudden / hits < 0.03, `${sudden} of ${hits} without a call, ${calls} calls`);
});

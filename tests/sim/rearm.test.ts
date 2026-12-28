import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { HAND, letGo } from '../../src/sim/body.ts';
import { wound } from '../../src/sim/combat.ts';
import { arena, config } from './arenas.ts';

// His weapon is shot out of his hand. He used to stand there with empty hands, ten metres away.
function after(fallen: boolean, near = false) {
  const g = new Game(config(3), { capacity: 32, mission: arena({ setup: [
      { spawn: { unit: 'manAtArms', at: [0, 0, -16], yaw: Math.PI, fixed: true, count: 1 } }, { spawn: { unit: 'levy', at: [6, 0, -18], yaw: Math.PI, fixed: true, count: 1 } }] }) }),
    a = g.s.army, p = g.s.players[0];
  let armed = -1, ticks = 0;
  const step = () => { p.health = 100; if (near) p.position = [a.view.x[0], 0, a.view.z[0] + 2]; else p.position = [0, 0, 0]; g.tick(); };
  for (let t = 0; t < 10; t++) step();
  if (fallen) wound(g, 1, 9999, [0, 0, 0], 'bullet'); else a.hp[1] = a.max[1];
  letGo(g, 0, false, [0, 0, 0]);
  a.morale[0] = 90;
  for (let t = 0; t < 420 && armed < 0; t++, ticks++) { step(); if (!fallen) a.stun[1] = 2; if (!(a.maimed[0] & HAND)) armed = t; }
  return { armed, again: g.s.counters['body/rearmed'] ?? 0 };
}
test('whoever has lost his weapon takes that of a fallen man, and is seen to', () => {
  const { armed, again } = after(true);
  assert.ok(armed > 40 && armed < 300, `after ${armed} ticks`);
  assert.equal(again, 1);
});
test('not without a fallen man, and not with the player beside him', () => {
  assert.equal(after(false).again, 0);
  assert.equal(after(true, true).again, 0);
});

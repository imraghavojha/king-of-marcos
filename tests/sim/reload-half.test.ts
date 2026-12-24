import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSim } from '../../src/sim/index.ts';
import { Button as B } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';

/** Empties the first gun, breaks the reload off after `at` ticks by changing weapons for `away` ticks, and counts how long it then still takes. */
async function broken(at: number, away = 8) {
  const sim = await createSim({ mission: 'test', seed: 7, players: [{ id: 0, character: 'raghav', name: '' }] });
  let seq = 0, slot = 0;
  const go = (buttons = 0) => { sim.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot: slot }); return sim.tick().snapshot.players[0]; };
  let p = go(); const gun = p.weapon;
  for (let i = 0; i < 900 && !p.reloading; i++) p = go(i % 2 ? B.fire : 0);
  assert.ok(p.reloading && p.weapon === gun);
  for (let i = 0; i < at; i++) p = go();
  slot = 1; for (let i = 0; i < away; i++) p = go();
  assert.notEqual(p.weapon, gun); assert.equal(p.reloading, false);
  slot = 0; let left = 0;
  do { p = go(); left++; } while ((p.reloading || !p.ammo) && left < 300);
  return { left, p, w: WEAPON_STATS[gun], sum: WEAPON_STATS[gun].reload.reduce((n, s) => n + s.ticks, 0) };
}

test('a reload broken off goes on at the step it had reached', async () => {
  const early = await broken(2), [a, b, c] = early.w.reload.map((s) => s.ticks);
  assert.ok(Math.abs(early.left - (a + b + c)) <= 2, `nothing done yet: ${early.left} of ${early.sum}`);
  const out = await broken(a + 3);
  assert.ok(Math.abs(out.left - (b + c)) <= 2, `magazine out: ${out.left}, wanted ${b + c}`);
  const last = await broken(a + b + 2);
  assert.ok(Math.abs(last.left - c) <= 2, `only to chamber: ${last.left}, wanted ${c}`);
  assert.equal(last.p.ammo, last.w.magazine);
});

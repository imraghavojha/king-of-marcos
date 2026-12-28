import assert from 'node:assert/strict';
import test from 'node:test';
import { startAt } from '../../src/lab/adapter.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('07-high-water');
// Down in the bed is where everybody plays this. There the company stayed on patrol, never stood behind its cloth, and wandered off to the west.
for (const z of [100, 130]) test(`the company with the cloth also comes for somebody who is down in the bed (at ${z})`, () => {
  const g = new Game({ seed: 5, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], v = g.s.army.view;
  startAt(g, 'bed');
  const at: Vec3 = [467, g.world.groundHeight(467, z, -42), z], cloth = () => g.s.bands.find((b) => b.plan === 'cloth' && b.formed);
  let nearest = Infinity;
  for (let i = 0; i < 50 * 30 && nearest > 30; i++) {
    p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: i % 60 < 30 ? Button.fire : 0 });
    g.tick();
    for (const k of cloth()?.slots ?? []) if (g.s.army.hp[k] > 0) nearest = Math.min(nearest, Math.hypot(v.x[k] - at[0], v.z[k] - at[2]));
  }
  assert.ok(nearest < 30, `they came no nearer than ${nearest.toFixed(0)} m`);
});

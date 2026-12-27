import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { hurt } from '../../src/sim/combat.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Nobody goes through a wall, and nothing stands in somebody (docs/CONTACT.md). In the real town.
const at = async (id: string, act: string, where: Vec3) => {
  const o = (await levelFor(id))(), g = new Game({ seed: 1, mission: o.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, o);
  g.s.next = act;
  const run = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) { const p = g.s.players[0]; p.position = [...where]; p.velocity = [0, 0, 0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } };
  run(0.2);
  assert.equal(g.s.objective?.id, act);
  g.runtime.act({ director: false });
  return { g, run };
};
test('the gun of somebody who goes down lies beside him, within his reach', async () => {
  const { g } = await at('15-open-gym', 'field', [-1245, 21.8, 4]), p = g.s.players[0];
  p.weapon = 'leverAction';
  g.s.kit[0].guns[g.s.kit[0].slot] = 'leverAction';
  hurt(g, p, 500, [0, 0, 0]);
  const gun = g.s.pickups.find((q) => q.owner === p.id)!, d = Math.hypot(gun.position[0] - p.position[0], gun.position[2] - p.position[2]);
  assert.ok(d > 0.9 && d < 2, d.toFixed(2) + ' m');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

for (const plan of ['army', 'lean'] as const) test(plan + ': a duplicate gun respects the reserve limit and stays for a friend if full', () => {
  const g = new Game(config(3, 2), { mission: arena({ supplies: plan, weapons: ['pistol', 'pumpShotgun'] }) });
  const [p, friend] = g.s.players, k = g.s.kit[0], cap = plan === 'army' ? 30 : 15;
  const pick = () => g.runtime.act({ reward: 'pistol', at: [0, 0, -0.5] });
  const step = (id: number, buttons: number) => {
    g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot: 0 });
    g.tick();
  };
  pick();
  p.reserve = cap - 2;
  step(0, Button.use);
  assert.equal(p.reserve, cap);
  assert.equal(g.s.pickups.length, 0);
  pick();
  step(0, 0);
  assert.notEqual(p.use, 'take');
  step(0, Button.use);
  assert.equal(g.s.pickups.length, 1);
  assert.deepEqual(k.guns, ['pistol', 'pumpShotgun']);
  friend.reserve = 0;
  friend.position = [0.62, 0, -0.2];
  step(1, Button.use);
  assert.equal(friend.reserve, 15);
  assert.equal(g.s.pickups.length, 0);
  g.runtime.act({ reward: 'pumpShotgun', at: [0, 0, -0.5] });
  k.spare[1] = cap === 30 ? 13 : 6;
  step(0, 0);
  step(0, Button.use);
  assert.equal(k.spare[1], cap === 30 ? 14 : 7);
});

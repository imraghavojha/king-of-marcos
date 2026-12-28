import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the tack patrol and the lookout can answer a shot on opposite sides of the climbing wall', async () => {
  const level = (await levelFor('15-open-gym'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'ready');
  const p = g.s.players[0], a = g.s.army, v = a.view;
  p.position = [-1118, 21.09, 46];
  for (let t = 0; t <= 128; t++) {
    g.input(0, { seq: g.s.time + 1, yaw: 0, pitch: 0.9, moveX: 0, moveY: 0, weaponSlot: 0, buttons: t === 125 ? Button.fire : 0 });
    g.tick();
  }
  const close = (name: string, side: number) => {
    let count = 0;
    for (let i = 0; i < v.count; i++) {
      if (a.groups[a.group[i]] !== name || v.pose[i] || a.hp[i] <= 0) continue;
      if (side * (v.z[i] - p.position[2]) > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 15) count++;
    }
    return count;
  };
  assert.equal(close('tackmen', 1), 2);
  assert.equal(close('hornman', -1), 1);
  assert.equal(g.s.objective?.id, 'ready');
});

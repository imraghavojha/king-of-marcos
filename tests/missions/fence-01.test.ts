import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';

test('nobody begins at the pool fence while a player looks along it, and they come once the player looks away', async () => {
  const { Game } = await import('../../src/sim/index.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { enterAct } = await import('../../src/sim/acts.ts');
  const g = new Game({ seed: 1, mission: '01-quiet-hours', players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor('01-quiet-hours'))() as never);
  g.tick();
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'armed'));
  const at: Vec3 = [3566, 0, -337], fence = () => { const a = g.s.army, code = a.groups.indexOf('fence'); return [...Array(a.view.count).keys()].filter((i) => code >= 0 && a.group[i] === code).length; };
  const stand = (seconds: number, yaw: number) => {
    let most = 0;
    for (let k = 0; k < seconds * 30; k++) {
      const p = g.s.players[0];
      p.position = [at[0], g.world.groundHeight(at[0], at[2], -31), at[2]];
      p.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, buttons: 0, weaponSlot: 0 });
      g.tick();
      most = Math.max(most, fence());
    }
    return most;
  };
  // Towards the middle of the fence.
  const there = Math.atan2(at[0] - 3547, at[2] + 347);
  assert.equal(stand(14, there), 0, 'out of nothing before his eyes');
  assert.ok(g.s.counters['flow/pool'] !== undefined, 'at the pool he is');
  assert.ok(stand(2, there + Math.PI) >= 3);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Mission 16, between the cheek of the stair and its flight, behind the stockade: his feet went in and his shoulders did not. He hung there for good.
test('whoever falls into a gap he cannot walk out of climbs out of it', async () => {
  const level = await levelFor('16-first-day'), frame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  const session = new Session({ mission: '16-first-day', act: 'hill', seed: 2, players: [{ character: 'raghav', id: 0, name: '' }] }, level()), p = session.game.s.players[0];
  for (const [x, yaw] of [[-134.5, Math.PI], [-134.8, Math.PI], [-133.9, 0], [-134.5, 0]] as const) {
    p.position = [x, -6.9, 7.2]; p.velocity = [0, 0, 0];
    let held = 0, longest = 0, from = [...p.position];
    for (let k = 0; k < 150; k++) {
      p.health = 100;
      session.step([{ ...frame, moveY: 1, yaw }]);
      if (p.stance === 'air' || p.stance === 'crouch') longest = Math.max(longest, ++held); else held = 0;
    }
    assert.equal(p.stance, 'stand', `from ${from} he is ${p.stance}`);
    assert.ok(longest < 100, `from ${from} he was held for ${longest} ticks`);
    assert.ok(!session.game.world.walk(p).blocked!(p.position[0], p.position[1], p.position[2], 0.3, 1.6), 'he has room where he stands');
  }
});

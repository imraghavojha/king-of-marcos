import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';

// The last film of mission 8 is taken inside the bus while it drives them home. It stood still at a young tree after three seconds, 1 January.
test('the bus of 8 rolls as long as the film in it lasts', { skip: !existsSync(new URL('../../../assets/built', import.meta.url)) }, async () => {
  const { Session } = await import('../../../src/lab/session.ts'), { levelFor } = await import('../../../tools/lab/level.ts'), id = '08-command-performance';
  const s = new Session({ mission: id, act: 'page', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor(id))());
  const bus = () => s.game.s.vehicles.findLast((v) => v.kind === 'bus')!, health = bus().health;
  for (let i = 0; i < 13 * 30; i++) {
    s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }] as never);
    if (i > 60) assert.ok(Math.abs(bus().speed) > 3, `it rolls at ${(i / 30).toFixed(1)} s, ${bus().position.map((v) => v.toFixed(1))}`);
  }
  assert.equal(bus().health, health, 'and touches nothing');
});

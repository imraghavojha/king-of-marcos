import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { LOBBY } from '../../content/missions/12-quiet-floor/door.ts';

test('12: the four who come along wait in distinct places while the player crosses the lobby', async () => {
  const mission = '12-quiet-floor';
  const session = new Session({ mission, seed: 5, act: 'door', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const g = session.game;
  session.do({ do: 'teleport', player: 0, to: [-408, 3.18, 61] });
  for (let i = 0; i < 90; i++) {
    session.step([{ seq: i + 1, moveX: 0, moveY: 1, yaw: Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }]);
    const all = g.s.people.filter((h) => h.id.startsWith('reader/'));
    assert.equal(all.length, 4);
    for (const [n, p] of all.entries()) {
      assert.ok(LOBBY.some(([x, y, z]) => Math.hypot(x - p.position[0], y - p.position[1], z - p.position[2]) < 1));
      for (const q of all.slice(n + 1))
        assert.ok(Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]) > 0.6);
    }
  }
});

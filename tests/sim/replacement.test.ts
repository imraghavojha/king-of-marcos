import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { hurt } from '../../src/sim/combat.ts';
import { takeGun } from '../../src/sim/guns.ts';
import { arena, config } from './arenas.ts';

test('a checkpoint cannot give a departed player’s character and rifle to a new holder of that slot', () => {
  for (const same of [false, true]) {
    const g = new Game(config(1, 2), { mission: arena({
      weapons: ['pistol'], areas: { yard: { center: [0, 0, 0], radius: 15 } },
      acts: [{ id: 'hold', region: ['yard'], beacon: 'yard', quiet: true, population: [], done: () => false }],
    }), capacity: 32 });
    const member = { ...config(1, 3).players[same ? 1 : 2], id: 1, name: 'replacement' };
    g.runtime.act({ reward: 'battleRifle', at: [0, 0, 0] });
    takeGun(g, g.s.players[1], g.s.kit[1], 0);
    g.input(1, { seq: 1, buttons: 0, moveX: 0, moveY: 0, pitch: 0, yaw: 0, weaponSlot: 1 });
    g.tick();
    hurt(g, g.s.players[1], 999, [0, 0, 0]);
    assert.equal(g.s.pickups[0].owner, 1);
    g.s.checkpoint = true;
    g.tick();
    assert.ok(!g.s.checkpoint);
    g.leave(1);
    assert.ok(g.join(member));
    for (let n = 0; n < 2; n++) {
      g.s.retry = true;
      g.tick();
      const k = g.playerIndex(1);
      assert.equal(g.s.players[k].character, member.character);
      assert.deepEqual(g.s.kit[k].guns, ['pistol']);
      assert.equal(g.s.players[k].health, 100);
      assert.equal(g.s.pickups[0]?.reward, 'battleRifle');
      assert.equal(g.s.pickups[0].owner, undefined);
    }
    // A save taken after the change is the new player's, even on a fresh host.
    const fresh = new Game({ ...config(1, 1), players: [config(1).players[0], member] }, { mission: g.mission, capacity: 32 });
    g.s.players[g.playerIndex(1)].health = 73;
    fresh.restore(structuredClone(g.save()));
    assert.equal(fresh.s.players[fresh.playerIndex(1)].health, 73);
  }
});

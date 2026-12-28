import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';

test('a short interruption preserves a clear spot, view, posture, ammunition and used rescue', () => {
  const game = new Game(config(1, 2), { mission: arena() });
  const player = game.s.players[1], kit = game.s.kit[1];
  player.position = [5, 0, -3];
  player.yaw = 1.2; player.pitch = 0.3; player.stance = 'crouch';
  kit.self = false; kit.half = { pistol: 1 }; kit.lent = true;
  kit.grenades = 2; kit.spare[0] = 9;
  game.away(1);
  assert.equal(game.playerIndex(1), -1);
  assert.equal(game.comeBack(1), true);
  const again = game.s.players[1], items = game.s.kit[1];
  assert.deepEqual(again.position, [5, 0, -3]);
  assert.deepEqual([again.yaw, again.pitch, again.stance], [1.2, 0.3, 'crouch']);
  assert.deepEqual([items.self, items.half, items.lent, items.grenades, items.spare[0]], [false, { pistol: 1 }, true, 2, 9]);
  game.away(1);
  game.s.players[0].position = [5, 0, -3];
  assert.equal(game.comeBack(1), true);
  assert.notDeepEqual(game.s.players[1].position, [5, 0, -3]);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { CART, CARS_AT } from '../../content/missions/02-toll-road/cart.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { person } from '../../tools/lab/person.ts';

test('a player following the cart prompt keeps a grip and hauls it towards the cars', async () => {
  const mission = '02-toll-road', level = await levelFor(mission);
  const session = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }], act: 'batteries' }, level());
  const { game } = session, p = game.s.players[0], player = person(game, 1, 0);
  for (const v of game.s.vehicles) v.occupants = [];
  p.vehicle = null;
  p.stance = 'stand';
  p.velocity = [0, 0, 0];
  p.position = [CART[0], game.world.groundHeight(CART[0], CART[2] - 1, CART[1] + 1), CART[2] - 1];
  let s = session.step([{ seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]).snapshot;
  const left = () => {
    const at = game.runtime.prop('cart/pull')!.position;
    return Math.hypot(at[0] - CARS_AT[0], at[2] - CARS_AT[2]);
  };
  const start = left();
  for (let t = 0; t < 150; t++) {
    const frame = player.play(led(game, s));
    if (p.dragging === 'cart/pull') assert.ok(frame.buttons & Button.use, 'released the shafts on step ' + t);
    s = session.step([frame], player.look).snapshot;
  }
  assert.ok(start - left() > 3);
  assert.equal(game.s.counters['cart/walt'], undefined);
});

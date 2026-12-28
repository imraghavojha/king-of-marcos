import assert from 'node:assert/strict';
import test from 'node:test';
import { CART, CARS_AT } from '../../content/missions/02-toll-road/cart.ts';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('02-toll-road');
function atCart() {
  const g = new Game({ mission: '02-toll-road', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  g.runtime.act({ goto: 'batteries' });
  for (const v of g.s.vehicles) v.occupants = [];
  const p = g.s.players[0];
  p.vehicle = null;
  p.stance = 'stand';
  p.velocity = [0, 0, 0];
  p.position = [CART[0], g.world.groundHeight(CART[0], CART[2] - 1, CART[1] + 1), CART[2] - 1];
  const step = (buttons = 0) => {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    return g.tick().snapshot;
  };
  for (let k = 0; k < 5; k++) step();
  return { g, p, step };
}

test('the shafts point to the cars before the wheels move, and back to the cart if abandoned', () => {
  const { g, p, step } = atCart();
  const cart = g.runtime.prop('cart/pull')!;
  assert.deepEqual(g.s.objective?.target, cart.position);
  step(Button.use);
  assert.equal(p.dragging, cart.id);
  assert.deepEqual(g.s.objective?.target, CARS_AT);
  for (let t = 0; t < 45; t++) {
    step(t % 10 === 0 ? Button.use : 0);
    assert.deepEqual(g.s.objective?.target, CARS_AT);
  }
  assert.equal(g.s.counters['cart/moves'], undefined);
  assert.equal(g.s.counters['tug/at'], undefined);
  for (let t = 0; t < 31; t++) step();
  assert.deepEqual(g.s.objective?.target, cart.position);
});

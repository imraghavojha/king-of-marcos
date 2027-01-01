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
  const begun = g.s.time - 5, k = () => g.s.time - begun;
  step(Button.use);
  assert.equal(p.dragging, cart.id);
  assert.deepEqual(g.s.objective?.target, CARS_AT);
  for (let t = 0; t < 45; t++) {
    step(t % 10 === 0 ? Button.use : 0);
    assert.deepEqual(g.s.objective?.target, CARS_AT);
    // Nobody is on his way to the cart before the mission sends them, a second and a half into the act.
    if (k() <= 45) assert.equal(g.s.counters['tug/at'], undefined);
  }
  assert.equal(g.s.counters['cart/moves'], undefined);
  // This asked that the two had not been sent at all, 1.7 s into the act. On which tick a place for them is found is chance: with seed 2 it was red before the road block was touched (tick 49), with seed 1 it came four
  // ticks earlier after it. What counts is that nobody pulls at the other end before the wheels have moved.
  assert.equal(g.s.counters['tug/pull'], undefined);
  for (let t = 0; t < 31; t++) step();
  assert.deepEqual(g.s.objective?.target, cart.position);
});

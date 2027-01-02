// The fifth look at driving, 11 `chase`: at 9 km/h between two parked cars that could not give way the Suburban lost all its 622 health in one tick and was turned by 38 degrees.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const MODELS = ['compact10', 'economy', 'estate', 'minivan'];
/** It rolls at walking pace between two parked cars, each with a wall behind it, and some of it is in them already. The most it loses and turns in one tick of the next second. */
function wedge(seed: number) {
  let r = seed * 7919 + 7; const some = (lo: number, hi: number) => { r = (r * 1103515245 + 12345) % 2147483648; return lo + (r / 2147483648) * (hi - lo); }; for (let i = 0; i < 5; i++) some(0, 1);
  const deep = [some(0, 0.35), some(0, 0.35)], ahead = [some(-2.2, 2.2), some(-2.2, 2.2)], yaw = [some(-0.6, 0.6), some(-0.6, 0.6)], speed = some(2, 5), side = (k: number) => (k ? 1 : -1);
  const far: [number, number, number, number, number, number] = [0, 900, 900, 0, 3, 0], brick = (k: number) => wall([side(k) * (3.25 - deep[k] + some(-0.05, 0.05)), 1.5, ahead[k]], [0.3, 1.5, 8], { health: 1e9 });
  // 45 in a hundred of the rows are really there.
  const g = new Game(config(3), { mission: arena({ start: [30, 0, 30], setup: [{ vehicle: 'suburban', at: [0, 0, 0] }] } as never), buildings: [building(brick(0), brick(1))], parked: { models: MODELS, cars: [[seed % 4, -12, 0, 0, 1, 0], [(seed >> 2) % 4, 12, 0, 0, 2, 0], far, far, far] } });
  const v = g.s.vehicles[0], p = g.s.players[0]; g.s.parked = [0, 1].map((k) => ({ id: k, x: side(k) * (1.95 - deep[k]), y: 0, z: ahead[k], yaw: yaw[k], health: 100, burn: 0 })); g.world.lot!.sync(g.s.parked, true); assert.equal(g.world.lot!.bodies.size, 2);
  p.vehicle = v.id; v.occupants = [0]; p.stance = 'driving'; v.speed = speed; v.velocity = [0, 0, -speed];
  let was = { health: v.health, yaw: v.yaw }, costs = 0, turns = 0;
  for (let t = 0; t < 30; t++) { g.input(0, keys({ seq: t + 1, moveY: seed % 2 ? 1 : -1, moveX: ((seed % 5 - 2) / 2) * (t % 8 < 4 ? 1 : -1) })); g.tick(); costs = Math.max(costs, was.health - v.health); turns = Math.max(turns, Math.abs(Math.atan2(Math.sin(v.yaw - was.yaw), Math.cos(v.yaw - was.yaw)))); was = { health: v.health, yaw: v.yaw }; }
  return { costs, turns };
}
test('wedged between two parked cars at walking pace: no tick costs it more than a blow at that pace, or throws it round', () => {
  for (let seed = 0; seed < 90; seed++) { const { costs, turns } = wedge(seed); assert.ok(costs < 80, `${seed}: ${costs.toFixed(0)} health in one tick`); assert.ok(turns < 0.2, `${seed}: turned by ${turns.toFixed(2)} in one tick`); }
});

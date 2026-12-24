// A friend drives into a friend: who falls and how is in src/sim/cars.ts, here is what it costs the car. And into the wall of a house.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car as tyres } from '../../../src/shared/car.ts';
import { cars } from '../../../src/shared/solid.ts';
import type { InputFrame } from '../../../src/shared/types.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
/** The pickup comes from 12 m away along -z, with full gas. He stands at 0, 0, or is not there. */
function meet(speed: number, there: boolean, walls: ReturnType<typeof wall>[] = []) {
  const old = [tyres.on, cars.on]; tyres.on = cars.on = true;
  try {
    const g = new Game(config(1, 2), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 12] }] as never }), buildings: walls.length ? [building(...walls)] : [] }), v = g.s.vehicles[0], [me, him] = g.s.players;
    me.vehicle = 0; me.stance = 'driving'; v.occupants = [me.id]; v.speed = v.driveSpeed = speed; v.velocity = [0, 0, -speed];
    let inside = 0;
    for (let t = 0; t < 45; t++) {
      if (t === 0) him.position = there ? [0.2, 0, 0] : [40, 0, 0];
      g.input(0, { ...still, seq: t + 1, moveY: 1 }); g.input(1, { ...still, seq: t + 1 }); g.tick();
      if (withinVehicle(v, him.position[0], him.position[2], 0)) inside++;
    }
    return { inside, speed: v.driveSpeed ?? 0, health: him.health };
  } finally { [tyres.on, cars.on] = old; }
}
test('one man costs a pickup at 12 m/s what cars.ts says, about a fifth with the pushing after it, and he lives', () => {
  const hit = meet(12, true), free = meet(12, false);
  assert.ok(hit.speed < free.speed - 0.1 && hit.speed > free.speed * 0.75, `${hit.speed} of ${free.speed}`);
  assert.ok(hit.health > 0 && hit.health < 100); assert.ok(hit.inside < 6, `${hit.inside}`);
});
test('at 58 km/h a pickup goes through the wall of a house, and does not stop at the window that comes down with it', () => {
  const house = [wall([0, 1.5, 0], [2, 1.5, 0.12], { health: 365, mass: 487 }), wall([0, 1.6, 0], [1.6, 0.75, 0.04], { health: 66, mass: 190, surface: 'glass', kind: 'window', supports: [0], need: 1 } as never)];
  const through = meet(16, false, house), slow = meet(4, false, [wall([0, 1.5, 0], [2, 1.5, 0.12], { health: 5000, mass: 3000 })]);
  assert.ok(through.speed > 10, `${through.speed} m/s behind it`);
  assert.ok(slow.speed < 3, `a strong wall stops it: ${slow.speed}`);
});

test('a car that drives itself stops in front of somebody who stands in its way, and goes on when he is gone', () => {
  const old = cars.on; cars.on = true;
  try {
    for (const [kind, cruise] of [['pickup', 9], ['sedan', 14], ['bus', 8]] as const) {
      const g = new Game(config(1, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 60] }] as never }), buildings: [] }), v = g.s.vehicles[0], [him] = g.s.players;
      v.route = [[0, 0, -200]]; v.cruise = cruise;
      let nearest = 99;
      for (let t = 0; t < 600; t++) { him.position = [0.3, 0, 0]; g.input(0, { ...still, seq: t + 1 }); g.tick(); nearest = Math.min(nearest, v.position[2]); }
      assert.equal(him.health, 100, `${kind} leaves him alone`);
      assert.ok(v.velocity[2] > -0.2 && nearest > 2 && nearest < 14, `${kind} stands ${nearest.toFixed(1)} m from him`);
      for (let t = 600; t < 780; t++) { him.position = [9, 0, 0]; g.input(0, { ...still, seq: t + 1 }); g.tick(); }
      assert.ok(v.position[2] < nearest - 8, `${kind} goes on`);
    }
  } finally { cars.on = old; }
});

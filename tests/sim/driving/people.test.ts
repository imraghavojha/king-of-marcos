// A friend drives into a friend. Who falls and how is in src/sim/cars.ts. Here: what it costs the car.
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
test('a pickup at 12 m/s hardly feels one man, and he lives', () => {
  const hit = meet(12, true), free = meet(12, false);
  assert.ok(hit.speed < free.speed - 0.1 && hit.speed > free.speed * 0.85, `${hit.speed} of ${free.speed}`);
  assert.ok(hit.health > 0 && hit.health < 100); assert.ok(hit.inside < 6, `${hit.inside}`);
});

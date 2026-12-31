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
    /** The most it has lost of the speed it had. */ let inside = 0, top = 0, lost = 0;
    for (let t = 0; t < 45; t++) {
      if (t === 0) him.position = there ? [0.2, 0, 0] : [40, 0, 0];
      g.input(0, { ...still, seq: t + 1, moveY: 1 }); g.input(1, { ...still, seq: t + 1 }); g.tick();
      if (withinVehicle(v, him.position[0], him.position[2], 0)) inside++;
      top = Math.max(top, v.driveSpeed ?? 0); lost = Math.max(lost, 1 - (v.driveSpeed ?? 0) / top);
    }
    return { inside, lost, speed: v.driveSpeed ?? 0, health: him.health };
  } finally { [tyres.on, cars.on] = old; }
}
test('one man costs a pickup at 12 m/s what cars.ts says, about a fifth with the pushing after it, and he lives', () => {
  const hit = meet(12, true), free = meet(12, false);
  // Until 31 December this compared where both had got to after a second and a half. Since every car has its own engine the free one gains 4 m/s in that time, and the measure was of the engine.
  assert.ok(free.lost < 0.01 && hit.lost > 0.1 && hit.lost < 0.25, `it lost ${(hit.lost * 100).toFixed(0)} % of its speed, and ${(free.lost * 100).toFixed(0)} % with nobody there`);
  assert.equal(hit.health, 100, 'its weight, not a wound'); assert.ok(hit.inside < 6, `${hit.inside}`);
});
test('at 58 km/h a pickup goes through the wall of a house, and does not stop at the window that comes down with it', () => {
  const house = [wall([0, 1.5, 0], [2, 1.5, 0.12], { health: 365, mass: 487 }), wall([0, 1.6, 0], [1.6, 0.75, 0.04], { health: 66, mass: 190, surface: 'glass', kind: 'window', supports: [0], need: 1 } as never)];
  const through = meet(16, false, house), slow = meet(4, false, [wall([0, 1.5, 0], [2, 1.5, 0.12], { health: 5000, mass: 3000 })]);
  assert.ok(through.speed > 10, `${through.speed} m/s behind it`);
  assert.ok(slow.speed < 3, `a strong wall stops it: ${slow.speed}`);
});

test('a car that drives itself stops in front of somebody who stands in its way, waits, and then pushes him gently aside', () => {
  const old = cars.on; cars.on = true;
  try {
    for (const [kind, cruise] of [['pickup', 9], ['sedan', 14], ['bus', 8]] as const) {
      const g = new Game(config(1, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 60] }] as never }), buildings: [] }), v = g.s.vehicles[0], [him] = g.s.players;
      v.route = [[0, 0, -200]]; v.cruise = cruise;
      let stood = 0, nearest = 99, by = -1;
      for (let t = 0; t < 1500 && by < 0; t++) {
        if (!t) him.position = [0.3, 0, 0];
        g.input(0, { ...still, seq: t + 1 }); g.tick();
        const fast = Math.hypot(v.velocity[0], v.velocity[2]);
        if (t > 60 && fast < 0.3) { stood++; nearest = Math.min(nearest, v.position[2]); }
        if (v.position[2] < -9) by = t;
      }
      assert.ok(stood > 60 && stood < 200, `${kind} stands for ${(stood / 30).toFixed(1)} s`); assert.ok(nearest > 2, `${kind} stands ${nearest.toFixed(1)} m from him`);
      assert.ok(by > 0, `${kind} gets by`); assert.equal(him.health, 100, `${kind} does him no harm`);
    }
  } finally { cars.on = old; }
});

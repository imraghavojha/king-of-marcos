// The car's side of a contact with people (src/sim/vehicles.ts, carMeets): it is never inside anybody, slows down, and says so.
// Who is moved, and how, belongs to the bodies' side: src/sim/cars.ts, tests/sim/felled.test.ts.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId } from '../../../src/shared/types.ts';
import { handling, withinVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { carMeets, exit, THROWS, type CarMeets } from '../../../src/sim/vehicles.ts';
import { arena, building, config, wall } from '../arenas.ts';
import * as THREE from 'three/webgpu';
import { Impacts } from '../../../src/client/vehicles/impacts.ts';
import { LIVE } from '../../../src/client/vehicles/material.ts';
import { built, drawn, keys } from './both.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
/** A driver, and a friend on foot at x, z. The car comes at him and is a good metre away. */
function road(kmh: number, { kind = 'pickup' as VehicleId, x = 0, walls = false, setup = [] as object[] } = {}) {
  const g = new Game(config(3, 3), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...setup] } as never), buildings: walls ? [building(wall([0, 1.5, -21.2], [9, 1.5, 0.3], { health: 1e6 }))] : [] });
  const [driver, friend, third] = g.s.players, v = g.s.vehicles[0];
  driver.vehicle = 0; driver.stance = 'driving'; v.occupants = [driver.id]; third.position = [40, 0, 40]; friend.position = [x, 0, -20]; friend.health = 100;
  v.position[2] = -20 + handling[kind].length + 1.2; v.speed = v.driveSpeed = kmh / 3.6;
  const all: CarMeets[] = []; let seq = 0, inside = 0;
  const go = (ticks: number, each: () => void = () => {}, f: object | null = null) => { for (let t = 0; t < ticks; t++) {
    seq++; for (const p of g.s.players) g.input(p.id, keys({ seq, ...(p === driver ? f ?? { moveY: v.speed * 3.6 < kmh ? 1 : 0 } : {}) }));
    g.tick(); all.push(...carMeets(g)); each(); if (friend.vehicle === null && withinVehicle(v, friend.position[0], friend.position[2], 0)) inside++;
  } };
  return { g, v, driver, friend, all, go, inside: () => inside };
}
/** The other side is there now: src/sim/cars.ts moves him. */
const gives = (_: Game) => () => {};

test('at no speed is a car inside somebody who stands before it, and it tells him with speed, way and place', () => {
  for (const kind of ['pickup', 'sedan', 'bus'] as const) for (const kmh of [12, 30, 60]) {
    const r = road(kmh, { kind, x: 0.4 }); r.go(60, gives(r.g)); const m = r.all[0];
    assert.ok(r.inside() <= 1, `${kind} at ${kmh}: ${r.inside()}`); assert.equal(m.player, r.friend.id); assert.equal(m.car, 0); assert.equal(m.side, 'front'); assert.ok(m.first);
    assert.ok(Math.abs(m.speed * 3.6 - kmh) < 3, `${m.speed}`); assert.ok(m.dir[1] < -0.99); assert.ok(m.at[2] > -22 && m.at[2] < -19 && m.at[1] > 0.5); assert.ok(m.along > handling[kind].length - 0.5);
  }
});
test('above 15 km/h he costs it a little speed, below nothing', () => {
  const fast = road(50); let least = 99; fast.go(12, () => { gives(fast.g)(); if (fast.all.length) least = Math.min(least, fast.v.speed); });
  assert.ok(least < 13.2 && least > 10.5, `${least}`); assert.ok(fast.v.speed > 11);
  const slow = road(10); least = 99; slow.go(40, () => { gives(slow.g)(); if (slow.all.length) least = Math.min(least, slow.v.speed); }); assert.ok(least > 2.4, `${least}`);
});
test('a car that has only just started throws nobody, and is not stopped by him as by a wall', () => {
  for (const kmh of [25, 40, 50]) for (const x of [0, 0.4]) {
    const r = road(kmh, { x }); let least = 99;
    r.go(30, () => { if (r.all.length) least = Math.min(least, r.v.speed); assert.ok(!r.friend.floored); });
    assert.ok(least > (kmh / 3.6) * 0.8, `${kmh}, ${x}: ${least.toFixed(1)} m/s left`); assert.ok(r.inside() <= 2, `${kmh}, ${x}: ${r.inside()} ticks inside him`);
  }
});
test('between a car and a wall nobody is squeezed: he comes out beside it, and it gets away backwards', () => {
  for (const kmh of [4, 12, 30, 60]) {
    const r = road(kmh, { walls: true }); r.go(90, gives(r.g)); const stood = r.v.position[2];
    assert.ok(r.inside() <= 2, `${kmh}: ${r.inside()}`); assert.ok(r.v.speed < 1.6); r.go(60, undefined, { moveY: -1 }); assert.ok(r.v.position[2] > stood + 2); assert.ok(r.inside() <= 2);
  }
});
test('whoever sits in it, has just got out, is dead, carried or in a soft mission is not touched', () => {
  const none = (change: (r: ReturnType<typeof road>) => void) => { const r = road(30); change(r); r.go(8); return r.all.length; };
  assert.ok(none(() => {}) > 0);
  assert.equal(none((r) => { r.friend.vehicle = 0; r.friend.stance = 'driving'; r.v.occupants.push(r.friend.id); }), 0, 'a friend in the same car');
  assert.equal(none((r) => { r.g.s.softCars = true; }), 0, 'soft'); assert.equal(none((r) => { r.friend.stance = 'dead'; r.friend.health = 0; }), 0, 'dead'); assert.equal(none((r) => { r.friend.draggedBy = 2; }), 0, 'carried');
  // Out of the door while it drives: the car goes on, and touches him with nothing.
  const r = road(30); r.friend.vehicle = 0; r.friend.stance = 'driving'; r.v.occupants.push(r.friend.id); r.go(5); const speed = r.v.speed; exit(r.g, r.friend); r.friend.position = [r.v.position[0], 0, r.v.position[2] - 2.4];
  r.go(6); assert.equal(r.all.length, 0, 'just out'); assert.ok(r.v.speed > speed * 0.9);
});
test('whoever gets in beside a car that rolls is in it and never under it', () => {
  const r = road(5, { x: 1.9 }); r.v.position[2] = -20; let in_ = false; r.go(1, undefined, { moveY: 0.2 }); r.g.input(r.friend.id, keys({ seq: 900, buttons: B.use })); r.g.tick();
  // He walks to its door beside it, and it goes on rolling meanwhile.
  for (let t = 0; t < 60 && !in_; t++) { r.go(1, undefined, { moveY: 0.2 }); in_ = r.friend.vehicle === 0; assert.equal(r.inside(), 0, `under it after ${t} ticks`); }
  assert.ok(in_, `not in: ${r.friend.position}`); assert.equal(r.all.length, 0, 'run into on the way'); r.go(20); assert.equal(r.all.length, 0); assert.equal(r.inside(), 0);
});
test('a car that stands meets nobody, and one that backs up meets with its tail', () => {
  const still = road(0); still.v.position[2] = -20 + 2.2; still.go(10, undefined, {}); assert.equal(still.all.length, 0);
  const r = road(0); r.v.position[2] = -20 - handling.pickup.length - 0.6; r.go(60, gives(r.g), { moveY: -1 }); assert.ok(r.all.length); assert.ok(r.all.every((m) => m.side === 'back' && m.dir[1] > 0.99)); assert.equal(r.inside(), 0);
});
test('soldiers: the same event at every speed, wounds only above 3 m/s, as before', () => {
  for (const kmh of [6, 40]) {
    const r = road(kmh, { setup: [{ spawn: { unit: 'levy', at: [0, 0, -14], count: 1, fixed: true, pose: 'guard' } }] }); r.friend.position = [40, 0, 0]; r.v.position[2] = -14 + 3.4; const { army } = r.g.s, hp = army.hp[0];
    r.go(14); const m = r.all.filter((e) => e.soldier === 0); assert.ok(m.length > 0, `${kmh}`); assert.equal(m[0].side, 'front'); assert.equal(army.hp[0] < hp, kmh > 11, `${kmh}: ${hp} to ${army.hp[0]}`); assert.equal(m[0].speed > 3, kmh > 11);
  }
});
test('the same drive once more is the same, to the last digit', () => {
  const run = () => { const r = road(25, { x: 0.5 }); r.go(90, gives(r.g)); return JSON.stringify([r.v, r.friend, r.all]); };
  assert.equal(run(), run());
});
test('one sees it: a shallow dent where he was, the nose dips once and comes to rest; for a shove nothing', { skip: !built }, () => {
  const still = { id: 0, kind: 'sedan', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 0, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] }, around = { height: () => 0, night: 0, rain: 0, time: 0, cold: false };
  const seen = (what: string, push: [number, number, number], at: [number, number, number]) => {
    const car = drawn('sedan'), impacts = new Impacts(new Map([[0, car]]), { near: () => {} } as never, {} as never), frame = () => { car.update(1 / 60, still as never, still as never, 1, around as never); return Math.asin(-new THREE.Vector3(0, 0, 1).transformDirection(car.body).y) * 180 / Math.PI; };
    for (let i = 0; i < 120; i++) frame(); const rest = frame(); impacts.events([{ type: 'body', who: 1, player: true, what, cause: 'vehicle', push, at, ticks: 9, metres: 1 } as never], () => 0);
    let low = 0, last = 0; for (let i = 0; i < 180; i++) { last = frame() - rest; low = Math.min(low, last); }
    const d = (car as unknown as { pool: { data: Float32Array } }).pool.data, dents: number[][] = []; for (let i = 0; i < LIVE.dents; i++) { const k = (8 + i) * 4; if (d[k + 3] > 0) dents.push([d[k], d[k + 2], d[k + 3]]); }
    return { low, last, dents };
  };
  const hit = seen('fall', [0, 3, -13], [0.5, 0.8, -2.5]); assert.equal(hit.dents.length, 1); assert.ok(Math.abs(hit.dents[0][0] - 0.5) < 0.1 && hit.dents[0][1] < -1.9 && hit.dents[0][2] <= 0.32, `${hit.dents[0]}`);
  assert.ok(hit.low < -0.5 && hit.low > -2, `${hit.low}`); assert.ok(Math.abs(hit.last) < 0.05);
  const shove = seen('shove', [0, 0, -2], [0.5, 0.8, -2.5]); assert.equal(shove.dents.length, 0); assert.ok(shove.low > -0.05); assert.equal(seen('fall', [0, 3, -13], [9, 0.8, 0]).dents.length, 0, 'far away');
});

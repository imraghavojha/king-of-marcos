import { children, drives, flick } from './child.ts';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { FIELDS } from '../../../src/shared/car-grid.ts';
import type { VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { course } from './course.ts';
import { chassis, KINDS, keys, measure, run, start } from './numbers.ts';

const was = car.on;
before(() => { car.on = true; });
after(() => { car.on = was; });
const within = (v: number, a: number, b: number, what: string) => assert.ok(v >= a && v <= b, `${what}: ${v.toFixed(2)}, wanted ${a} to ${b}`);

test('cars pull, brake, turn and lean as the table in CAR.md says', () => {
  const p = measure('pickup'), s = measure('sedan'), b = measure('bus');
  within(p.to60, 3.6, 4.8, 'pickup to 60'); within(s.to60, 3.6, 4.8, 'sedan to 60'); within(b.to60, 8, 12, 'bus to 60');
  within(p.stop60, 13, 18, 'pickup from 60'); within(s.stop60, 12, 17, 'sedan from 60'); within(b.stop60, 21, 27, 'bus from 60'); // 18 m until 31 December, three more than a pickup: refused by the independent review.
  within(p.circle, 10, 13, 'circle of the pickup'); within(b.circle, 16, 23, 'circle of the bus');
  within(p.lean, 4, 8, 'lean of the pickup'); within(s.lean, 3, 6.5, 'lean of the sedan'); within(p.dive, -4, -1.2, 'dive of the pickup');
  assert.ok(s.grip > p.grip && p.grip > b.grip, 'a sedan holds better than a pickup and that better than a bus');
});
test('a tug at the handbrake brings the tail round, and it comes back when the hands go off', () => {
  for (const kind of ['pickup', 'sedan', 'suburban'] as const) { const n = measure(kind); within(n.tail, 25, 65, kind + ' tail'); within(n.back, 0.5, 2.5, kind + ' back in line'); within(n.spin, 100, 200, kind + ' handbrake turn'); }
});
test('weight counts: four people and cargo pull and brake longer and lean more', () => {
  const one = measure('pickup', 1), four = measure('pickup', 4);
  assert.ok(four.to60 > one.to60 + 0.2 && four.lean > one.lean + 0.2, `${four.to60} against ${one.to60}, ${four.lean} against ${one.lean}`);
});
test('no zigzag on a flat road turns a car over, whoever is in it', () => {
  for (const kind of KINDS) for (const people of [1, 2, 3, 4]) for (const way of [1, -1]) {
    let worst = 0;
    run(start(kind, 0, people), (t, _, c) => { worst = Math.max(worst, Math.abs(c.roll)); return t > 27 ? null : keys({ moveY: 1, moveX: t < 15 ? 0 : t < 20 ? way : t < 22 ? -way : t < 24 ? way : -way }); });
    assert.ok(worst < 0.35, `${kind} with ${people}: ${((worst * 180) / Math.PI).toFixed(0)} degrees`);
  }
});
test('a car that stands is quite still, and costs nothing on the wire', () => {
  for (const kind of KINDS) {
    const v = run(start(kind), (t) => (t > 4 ? null : keys())), next = run(v, (t) => (t > 1 ? null : keys()));
    assert.deepEqual(next.position, v.position); assert.deepEqual(next.chassis, v.chassis);
    assert.ok(Math.abs(chassis(v).roll) < 0.02);
  }
});
test('the driving course does what each station promises', () => {
  const by = Object.fromEntries(course().map((t) => [t.id, t]));
  assert.equal(Object.keys(by).length, 13);
  within(by['start and brake'].top, 60, 90, 'start'); assert.ok(Math.abs(by['start and brake'].end) < 1);
  // Cones are hit by nobody.
  for (const id of ['slalom', 'four on the bed side']) assert.ok(by[id].l > 150 && by[id].end > 35 && by[id].tail < 10, id);
  within(by['long bend'].turned, 60, 100, 'bend'); within(by['handbrake turn'].turned, 150, 215, 'handbrake turn');
  within(by.kerb.pitch, 2, 5, 'kerb'); assert.ok(by['wet corner'].tail > 15, 'tail in the rain'); assert.ok(by['wet corner'].end > 25);
  within(by.jump.pitch, 8, 18, 'jump'); assert.ok(by.jump.end > 50 && by.jump.lean < 10, 'lands on its wheels');
  assert.ok(by.car.health < 350 && by.car.low < 24, `a car stops a car: from 50 to ${by.car.low.toFixed(0)}`); assert.ok(by.bus.lean < 5);
  // Over, and back on its wheels.
  assert.ok(by.over.over > 60 && by.over.lean > 80, 'turns over'); assert.ok(by.over.end > -5);
  // The hull in the engine leaned the other way than the car, lay across the ramp like a wall and stopped it dead: it fell over where it stood, and lost health.
  assert.ok(by.over.l > 310 && by.over.low > -1, `it slides on, and does not bounce off the ramp: ${by.over.l.toFixed(0)} m, ${by.over.low.toFixed(0)} km/h`); assert.equal(by.over.health, 660);
});
test('a child gets to the end of the road, and somebody good drives it cleanly', () => {
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) {
    const all = children(kind), good = drives(kind, 'good');
    assert.equal(all.arrive, 9, `${kind}: ${JSON.stringify(all)}`); assert.equal(all.spins, 0, kind); assert.ok(all.off < 6, `${kind}: ${all.off} s off the road`);
    assert.ok(good.done && good.off === 0 && good.worst < 3.5, `${kind}: ${JSON.stringify(good)}`);
  }
});
test('keys thrown over at full speed frighten and do not spin', () => {
  for (const [kind, speed] of [['pickup', 30], ['sedan', 30], ['suburban', 30], ['bus', 22]] as const) for (const held of [8, 15, 24]) { const f = flick(kind, speed, held); assert.ok(f.out < 30 && f.back < 1.5, `${kind} held ${held}: ${JSON.stringify(f)}`); }
});
test('it backs up as straight as it is steered, and its wheels do not run away', () => {
  for (const kind of KINDS) { let fast = 0; const v = run(start(kind), (t, w, c) => { fast = Math.max(fast, Math.abs(c.treadRL) - Math.abs(w.speed)); return t > 6 ? null : keys({ moveY: -1 }); }); assert.ok(fast < 3, `${kind}: wheels ${fast.toFixed(1)} m/s ahead of the car`); assert.ok(Math.abs(v.yaw) < 0.1); }
});

test('with four aboard and in the rain every car gets off soft ground by itself, forwards and back', () => {
  const wet = FIELDS.findIndex(([n]) => n === 'wet');
    for (const kind of ['pickup', 'sedan', 'suburban'] as const) for (const under of ['grass', 'foliage', 'mud'] as const) for (const way of [1, -1]) {
      const W = { groundHeight: () => 0, ground: { surfaceAt: () => under } } as never;
      let v = { id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 0, steer: 0, wheelSpin: 0, health: 500, occupants: [1, 2, 3, 4] } as unknown as VehicleState;
      for (let t = 0; t < 60; t++) { v = stepVehicle(v, { seq: t, moveX: 0, moveY: way, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, W); if (v.chassis) { v.chassis = [...v.chassis]; v.chassis[wet] = 15; } }
      assert.ok(Math.abs(v.position[2]) > 3, `${kind} on ${under}, ${way > 0 ? 'forwards' : 'back'}: ${Math.abs(v.position[2]).toFixed(1)} m in two seconds`);
    }
});

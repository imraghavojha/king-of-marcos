// The fourth look at driving, 11 "Last Mile": at 29 km/h over a low brick planter the sedan threw up its tail, hung 46 degrees nose down in the air and came down across the steps.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car } from '../../../src/shared/car.ts';
import { stepVehicle, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { chassis, keys, KINDS, start } from './numbers.ts';

car.on = true;
/** Straight over a box `high` and `deep` metres that lies across the road, with the foot down. Degrees, metres, km/h. */
function over(kind: (typeof KINDS)[number], high: number, deep: number, kmh: number) {
  const W = { groundHeight: (_x: number, z: number, max = 99) => (z < 0 && z > -deep && high <= max ? high : 0), ground: { surfaceAt: () => 'asphalt' } } as unknown as VehicleWorld;
  let v: DrivingState = { ...start(kind, kmh, 1), yaw: 0, speed: kmh / 3.6 }, up = 0, nose = 0, tail = 0, before = 0, after = 0; v.position = [0, 0, 7];
  for (let t = 0; t < 180; t++) {
    if (v.position[2] > 3.5) v.speed = v.driveSpeed = kmh / 3.6;
    before = Math.max(before, v.position[2] > 3.5 ? v.speed * 3.6 : 0); v = stepVehicle(v, keys({ moveY: 1 }), W); const c = chassis(v), lies = (c.pitch * 180) / Math.PI;
    up = Math.max(up, v.position[1]); nose = Math.max(nose, lies); tail = Math.max(tail, -lies); if (!after && v.position[2] < -deep - 5) after = v.speed * 3.6;
  }
  return { up, nose, tail, before, after };
}
for (const kind of KINDS) test(`${kind}: it rides over a low planter or is held by it, and does not stand on its nose`, () => {
  // Before half a metre its hull stops a golf cart like a wall (src/physics/driver.ts).
  const high = kind === 'golfCart' ? 0.3 : 0.5;
  for (const deep of [0.6, 1.5, 3]) for (const kmh of [10, 20, 29, 45]) {
    const { up, nose, tail, after } = over(kind, high, deep, kmh), what = `${deep} m deep at ${kmh} km/h`;
    assert.ok(tail < 22, `${what}: nose ${tail.toFixed(0)} degrees down`); assert.ok(nose < 18, `${what}: nose ${nose.toFixed(0)} degrees up`);
    assert.ok(up < high + 0.35, `${what}: ${up.toFixed(2)} m up over ${high} m`); assert.ok(after > 5, `${what}: it gets over, ${after.toFixed(0)} km/h`);
  }
});
test('the planter costs it speed, a kerb next to none, and neither makes it faster than the road does', () => {
  const free = over('sedan', 0, 0.6, 29).after, kerb = over('sedan', 0.15, 0.6, 29).after, wall = over('sedan', 0.5, 0.6, 29).after;
  assert.ok(kerb > free - 4 && kerb < free + 1, `over a kerb ${kerb.toFixed(1)}, on the road ${free.toFixed(1)} km/h`); assert.ok(wall < free - 6, `over the planter ${wall.toFixed(1)}, on the road ${free.toFixed(1)} km/h`);
});

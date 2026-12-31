import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId } from '../../../src/shared/types.ts';
import { integrateVehicle, outline, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { World } from '../../../src/sim/world.ts';
import { building, wall } from '../arenas.ts';

// Its corners are round, 5 cm, and so deep at most is the corner of the box that is measured here.
// The whole car against what stands beside the road (docs/CONTACT.md), both kinds of car. The engine holds it, src/physics/driver.ts.
const was = cars.on, KINDS = ['pickup', 'sedan', 'suburban', 'bus'] as const;
after(() => { cars.on = was; });
const SEEDS = 16;
type Bed = readonly [x: number, z: number, halfX: number, halfZ: number];
const world = (beds: readonly Bed[]) => new World([building(...beds.map(([x, z, u, w]) => wall([x, 1, z], [u, 1, w], { health: 1e9 })))]) as unknown as VehicleWorld;
/** How deep the car is in a bed, m: along the way out that is shortest, the four sides of both of them. */
function deep(v: DrivingState, beds: readonly Bed[]) {
  const { wide, front, back } = outline[v.kind], fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), mid = (front - back) / 2, long = (front + back) / 2, X = v.position[0] + fx * mid, Z = v.position[2] + fz * mid;
  let most = -9;
  for (const [x, z, u, w] of beds) {
    const dx = x - X, dz = z - Z, f = Math.abs(fx), s = Math.abs(fz);
    most = Math.max(most, Math.min(u + long * f + wide * s - Math.abs(dx), w + long * s + wide * f - Math.abs(dz), long + u * f + w * s - Math.abs(dx * fx + dz * fz), wide + u * s + w * f - Math.abs(dz * fx - dx * fz)));
  }
  return most;
}
const fresh = (kind: VehicleId, speed: number): DrivingState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: speed, slip: 0, steer: 0, wheelSpin: 0, health: 900, occupants: [0], yaw: 0, speed });
function drive(kind: VehicleId, seed: number, person = false) {
  // A street between planters, a wall on each side, and a pillar now and then.
  const beds: Bed[] = [[-6.5, 0, 0.5, 200], [6.5, 0, 0.5, 200], ...Array.from({ length: 30 }, (_, i): Bed => [i % 2 ? 4.6 : -4.6, i * 12 - 180, 0.4, 1.6])], v = fresh(kind, 8), W = world(beds);
  let n = seed * 7919 + 1, until = 0, x = 0, y = 1, hand = 0, most = 0, metres = 0, jump = 0, touched = 0;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < 1200; t++) {
    if (t >= until) { until = t + 8 + random() * 30; x = random() < 0.3 ? 0 : random() * 2 - 1; y = random() < 0.75 ? 1 : -1; hand = random() < 0.15 ? B.crouch : 0; }
    const [a, , b] = v.position, slow = Math.hypot(v.speed, v.slip ?? 0); v.health = 900;
    integrateVehicle(v, { seq: t, moveX: x, moveY: y, yaw: 0, pitch: 0, buttons: hand, weaponSlot: 0 }, W, undefined, undefined, undefined, person);
    const d = deep(v, beds); most = Math.max(most, d); if (d > -0.03) touched++;
    const step = Math.hypot(v.position[0] - a, v.position[2] - b); metres += step; jump = Math.max(jump, step - Math.max(slow, Math.hypot(v.speed, v.slip ?? 0)) / 30);
    if (Math.abs(v.position[2]) > 170) { v.position[2] = v.position[0] = v.yaw = 0; v.rotation = [0, 0, 0, 1]; }
  }
  return { most, metres, jump, touched };
}
for (const tyres of [false, true]) test(`driven badly between planters, no side, corner or tail gets into one${tyres ? ', on tyres' : ''}`, () => {
  cars.on = tyres;
  let all = 0;
  for (const kind of KINDS) {
    let most = 0, metres = 0, jump = 0, touched = 0;
    for (let seed = 1; seed <= SEEDS; seed++) { const r = drive(kind, seed, seed % 2 === 0); most = Math.max(most, r.most); metres += r.metres; jump = Math.max(jump, r.jump); touched += r.touched; }
    if (process.env.SAY) console.log(kind, tyres, `${(most * 100).toFixed(1)} cm deep, ${metres.toFixed(0)} m, jumps ${jump.toFixed(2)}, touched in ${touched} ticks`);
    assert.ok(touched > 25 * SEEDS, `${kind} touched something in ${touched} ticks, or the test tests nothing`);
    assert.ok(most < 0.05, `${kind}: ${(most * 100).toFixed(1)} cm in a wall`); assert.ok(jump < 0.35, `${kind}: jumps ${jump.toFixed(2)} m`); assert.ok(metres > 50 * SEEDS, `${kind}: only ${metres.toFixed(0)} m, it is stuck`); all += metres;
  }
  // The same hands hit other planters after every change of the brakes or the lean, and with four drives of each kind that was a quarter of the way more or less, for nothing. With sixteen it is a twentieth.
  assert.ok(all > (1250 / 4) * SEEDS, `${all.toFixed(0)} m, they are stuck`);
});
test('in the open the engine changes nothing, to the last digit', () => {
  cars.on = false;
  for (const kind of KINDS) {
    const [open, town] = [undefined, world([[90, 0, 1, 1]])].map((W) => { const v = fresh(kind, 10); for (let t = 0; t < 300; t++) integrateVehicle(v, { seq: t, moveX: Math.sin(t / 20), moveY: 1, yaw: 0, pitch: 0, buttons: t % 90 > 80 ? B.crouch : 0, weaponSlot: 0 }, W ?? { groundHeight: () => 0 }); return v; });
    assert.deepEqual(town, open);
  }
});
test('whoever stands in a wall already gets out of it, forwards and backwards', () => {
  for (const tyres of [false, true]) for (const kind of KINDS) for (const y of [1, -1]) {
    cars.on = tyres;
    const beds: Bed[] = [[outline[kind].wide + 0.3, 0, 0.6, 3]], v = fresh(kind, 0), W = world(beds); let after = 0;
    for (let t = 0; t < 150; t++) { integrateVehicle(v, { seq: t, moveX: 0, moveY: y, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, W); if (t === 30) after = deep(v, beds); }
    assert.ok(after < 0.05, `${kind}: still ${(after * 100).toFixed(0)} cm in it after a second`); assert.ok(Math.abs(v.position[2]) > 6, `${kind} ${tyres} ${y}: ${v.position[2].toFixed(1)} m`);
  }
});

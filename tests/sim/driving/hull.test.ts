import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId } from '../../../src/shared/types.ts';
import { handling, hulls, integrateVehicle, type DrivingState } from '../../../src/shared/vehicle.ts';

// The whole car against what stands beside the road (docs/CONTACT.md), in the cars without tyres.
const was = cars.on, KINDS = ['pickup', 'sedan', 'suburban', 'bus'] as const;
before(() => { cars.on = false; });
after(() => { cars.on = was; hulls.on = true; });
type Bed = readonly [x: number, z: number, halfX: number, halfZ: number];
const world = (beds: readonly Bed[]) => ({ groundHeight: () => 0, blocked: (x: number, _y: number, z: number, r: number) => beds.some(([a, b, u, w]) => Math.hypot(Math.max(Math.abs(x - a) - u, 0), Math.max(Math.abs(z - b) - w, 0)) < r) });
/** How deep the edge of the car is in a bed, m: the deepest of many points. */
function deep(v: DrivingState, beds: readonly Bed[]) {
  const h = handling[v.kind], dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw); let most = 0;
  for (let i = -20; i <= 20; i++) for (let j = -8; j <= 8; j++) {
    const a = (i / 20) * h.length, b = (j / 8) * h.width, x = v.position[0] + dx * a - dz * b, z = v.position[2] + dz * a + dx * b;
    for (const [X, Z, u, w] of beds) most = Math.max(most, Math.min(u - Math.abs(x - X), w - Math.abs(z - Z), h.length - Math.abs(a) + 0.001 + 99 * +(Math.abs(b) > h.width - 0.01 || Math.abs(a) > h.length - 0.01)));
  }
  return most;
}
const fresh = (kind: VehicleId, speed: number): DrivingState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: speed, slip: 0, steer: 0, wheelSpin: 0, health: 900, occupants: [0], yaw: 0, speed });
function drive(kind: VehicleId, on: boolean, seed: number, person = false) {
  hulls.on = on;
  // A street between planters, a wall on each side, and a pillar now and then.
  const beds: Bed[] = [[-6.5, 0, 0.5, 200], [6.5, 0, 0.5, 200], ...Array.from({ length: 30 }, (_, i): Bed => [i % 2 ? 4.6 : -4.6, i * 12 - 180, 0.4, 1.6])], v = fresh(kind, 8), W = world(beds);
  let n = seed * 7919 + 1, until = 0, x = 0, y = 1, hand = 0, most = 0, long = 0, severe = 0, metres = 0, jump = 0;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < 1800; t++) {
    if (t >= until) { until = t + 8 + random() * 30; x = random() < 0.3 ? 0 : random() * 2 - 1; y = random() < 0.75 ? 1 : -1; hand = random() < 0.15 ? B.crouch : 0; }
    const [a, , b] = v.position, slow = Math.hypot(v.speed, v.slip ?? 0); v.health = 900;
    integrateVehicle(v, { seq: t, moveX: x, moveY: y, yaw: 0, pitch: 0, buttons: hand, weaponSlot: 0 }, W, undefined, undefined, undefined, person);
    const d = deep(v, beds); most = Math.max(most, d); long = d > 0.25 ? long + 1 : 0; if (long >= 2) severe++;
    const step = Math.hypot(v.position[0] - a, v.position[2] - b); metres += step; jump = Math.max(jump, step - Math.max(slow, Math.hypot(v.speed, v.slip ?? 0)) / 30);
    if (Math.abs(v.position[2]) > 170) v.position[2] = 0, v.position[0] = 0, v.yaw = 0;
  }
  return { most, severe, metres, jump };
}
test('driven badly between planters, no side, corner or tail gets into one', () => {
  for (const kind of KINDS) {
    let before = 0, now = 0, most = 0, metres = 0, jump = 0;
    for (let seed = 1; seed <= 6; seed++) { before += drive(kind, false, seed).severe; const r = drive(kind, true, seed, seed % 2 === 0); now += r.severe; most = Math.max(most, r.most); metres += r.metres; jump = Math.max(jump, r.jump); }
    assert.ok(before > 100, `${kind}: ${before} severe steps before, or the test tests nothing`);
    assert.equal(now, 0, `${kind}: ${now} severe steps, ${(most * 100).toFixed(0)} cm`); assert.ok(jump < 0.35, `${kind}: jumps ${jump.toFixed(2)} m`); assert.ok(metres > 300, `${kind}: only ${metres.toFixed(0)} m, it is stuck`);
  }
});
test('in the open nothing changes, to the last digit', () => {
  for (const kind of KINDS) { const both = [false, true].map((on) => { hulls.on = on; const v = fresh(kind, 10), W = world([]); for (let t = 0; t < 300; t++) integrateVehicle(v, { seq: t, moveX: Math.sin(t / 20), moveY: 1, yaw: 0, pitch: 0, buttons: t % 90 > 80 ? B.crouch : 0, weaponSlot: 0 }, W); return v; }); assert.deepEqual(both[0], both[1]); }
});
test('whoever stands in a wall already gets out of it as well as before: this holds nobody', () => {
  for (const kind of KINDS) for (const y of [1, -1]) {
    const [old, now] = [false, true].map((on) => { hulls.on = on; const v = fresh(kind, 0), W = world([[handling[kind].width + 0.3, 0, 0.6, 3]]); for (let t = 0; t < 150; t++) integrateVehicle(v, { seq: t, moveX: 0, moveY: y, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, W); return Math.abs(v.position[2]); });
    assert.ok(now >= old * 0.95 - 0.01, `${kind}: ${now.toFixed(1)} m, ${old.toFixed(1)} before`);
  }
});

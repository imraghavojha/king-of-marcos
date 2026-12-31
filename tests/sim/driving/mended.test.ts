// Cars against other cars, walls and kerbs.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { outline, stepVehicle, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { World } from '../../../src/sim/world.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import * as THREE from 'three/webgpu';
import { Impacts } from '../../../src/client/vehicles/impacts.ts';
import { LIVE } from '../../../src/client/vehicles/material.ts';
import { vehicles } from '../../../src/client/vehicles/api.ts';
import { built, drawn, keys, look } from './both.ts';

const was = cars.on;
before(() => { cars.on = true; });
after(() => { cars.on = was; });
const KINDS: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'];
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
const lot = (kind: VehicleId, cars: object[], walls = false) => {
  const g = new Game(config(3, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...cars] } as never), buildings: walls ? [building(wall([0, 1.5, -26], [9, 1.5, 0.3], { health: 1e6 }))] : [] });
  let seq = 0; const go = (n: number, f: object, each: () => void = () => {}) => { for (let i = 0; i < n; i++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); each(); } };
  // He walks to its door and sits down first. Two that stood in each other roll apart meanwhile, and then he asks again.
  for (let t = 0; t < 120 && (g.s.players[0].vehicle === null || g.s.vehicles[0].settles); t++) go(1, t % 40 || g.s.players[0].vehicle !== null ? {} : { buttons: B.use }); go(1, {}); assert.equal(g.s.players[0].vehicle, 0);
  return { g, go, v: g.s.vehicles[0], o: g.s.vehicles[1] };
};
/** How deep one car is in another, m: along the shortest way out of the four sides of both. */
const inside = (a: VehicleState, b: VehicleState) => {
  const box = (v: VehicleState) => { const { wide, front, back } = outline[v.kind], s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, m = (front - back) / 2; return { x: v.position[0] - s * m, z: v.position[2] - c * m, s, c, wide, long: (front + back) / 2 }; };
  const p = box(a), q = box(b), dx = q.x - p.x, dz = q.z - p.z; let least = Infinity;
  for (const { s, c } of [p, q]) for (const [ux, uz] of [[s, c], [c, -s]]) {
    const far = (o: typeof p) => Math.abs(o.s * ux + o.c * uz) * o.long + Math.abs(o.c * ux - o.s * uz) * o.wide;
    least = Math.min(least, far(p) + far(q) - Math.abs(dx * ux + dz * uz));
  }
  return least;
};
const saloon = (at: number[], yaw = Math.PI / 2, more = {}) => ({ vehicle: 'sedan', at, yaw, ...more });
test('nobody drives through another car: it is pushed aside, both lose for it, and nobody dies of it', () => {
  for (const kind of KINDS) {
    const { go, v, o } = lot(kind, [saloon([0.4, 0, -22])]); v.speed = v.driveSpeed = 14;
    const full = v.health; let through = false, least = 99;
    go(60, { moveY: 0.3 }, () => { through ||= v.position[2] < o.position[2]; least = Math.min(least, v.speed); });
    assert.ok(!through, kind); assert.ok(o.position[2] < -24, `${kind} pushes it ${(-22 - o.position[2]).toFixed(1)} m`); assert.ok(least < 13 && least > 2, `${kind}: ${least.toFixed(1)} m/s left`);
    assert.ok(o.health > 0 && o.health < 350 && v.health > full * 0.7, `${kind}: ${v.health} ${o.health}`);
  }
});
test('a car against a wall holds whoever pushes it, and he gets away backwards', () => {
  for (const kind of KINDS) {
    const { go, v, o } = lot(kind, [saloon([0, 0, -23])], true);
    // Thrown aside by the blow it may well find its way round the saloon. Through it or through the wall it does not go.
    // In the one step of the blow itself the front folds; in the next one they stand side by side.
    let deep = 0, long = 0, most = 0, back = 0;
    go(240, { moveY: 1 }, () => { const d = inside(v, o); deep = Math.max(deep, d); most = Math.max(most, (long = d > 0.06 ? long + 1 : 0)); back = Math.max(back, -v.speed); });
    assert.ok(deep < 0.16 && most <= 1, `${kind} is ${(deep * 100).toFixed(0)} cm in the saloon, and more than 6 cm for ${most} steps`); assert.ok(v.position[2] > -25.7 || Math.abs(v.position[0]) > 9, `${kind} is in the wall: ${v.position}`); assert.ok(v.health > 0, kind);
    assert.ok(back < 2.2, `${kind} is thrown back at ${back.toFixed(1)} m/s`);
    const [x, , z] = v.position; go(90, { moveY: -1 }); assert.ok(Math.hypot(v.position[0] - x, v.position[2] - z) > 4, `${kind} came ${Math.hypot(v.position[0] - x, v.position[2] - z).toFixed(1)} m back`);
  }
});
test('whoever is put into another car drives out of it', () => {
  for (const f of [{ moveY: 1 }, { moveY: -1 }]) { const { go, v } = lot('pickup', [saloon([0.5, 0, 0.8], 0.3)]); go(150, f); assert.ok(Math.hypot(v.position[0], v.position[2]) > 6, `${f.moveY}: ${v.position}`); }
});
test('a car that a mission sends gets past an empty one in its way: that one gives way as far as it must, and no further', () => {
  const { go, g } = lot('bus', [saloon([40, 0, -20], 0, { tag: 'a' }), saloon([40, 0, -45], 0), { patrol: 'a', route: [[40, 0, -80]], speed: 9 }]);
  go(240, {}); const [, a, b] = g.s.vehicles;
  // Hit in the back half a metre off its middle by a car as heavy as itself at 9 m/s, one with locked wheels goes 7 to 8 m before that one is past it.
  assert.ok(a.position[2] < -60, `it came to ${a.position[2].toFixed(1)}`); assert.ok(Math.hypot(b.position[0] - 40, b.position[2] + 45) < 8.5, `the empty one went to ${b.position.map((n) => n.toFixed(1))}`);
  assert.ok(Math.abs(a.position[0] - b.position[0]) > 1.7 || Math.abs(a.position[2] - b.position[2]) > 4.3, 'they stand in each other');
});
const own = new World([]);
const town = (boats: VehicleState[]) => { own.boats = boats; return own as unknown as VehicleWorld; };
test('the driver\'s own machine sees the same blow as the host, to the last digit', () => {
  const { go, g, v, o } = lot('pickup', [saloon([0.4, 0, -22])]); v.speed = v.driveSpeed = 14;
  let same = 0, blows = 0;
  // Until they have met, and half a second longer.
  for (let i = 0; i < 70; i++) {
    const before = structuredClone(g.s.vehicles), f = keys({ moveY: 0.3 }), mine = stepVehicle(before[0], f, town(before));
    const fast = v.speed; go(1, { moveY: 0.3 }); if (fast - v.speed > 1) blows++;
    assert.deepEqual([mine.position[0], mine.position[2], mine.speed, mine.slip], [v.position[0], v.position[2], v.speed, v.slip]); same++;
  }
  assert.ok(same === 70 && blows >= 1 && o.position[2] < -22);
});

test('the wheels take a kerb and the body follows on its springs, it never jumps', { skip: !built }, () => {
  for (const kind of KINDS) for (const kmh of [15, 35, 60]) {
    let was = NaN, most = 0, top = 0, low = 9;
    look(kind, kmh, (l) => (l.v.position[2] < -36 ? null : keys({ moveY: l.kmh < kmh ? 0.3 : 0 })), (l) => { if (l.t > 0.3) { if (was === was) most = Math.max(most, Math.abs(l.height - was)); was = l.height; } if (l.v.position[2] < -30) low = Math.min(low, l.height); top = Math.max(top, l.height); }, { groundHeight: (_x, z) => (z < -12 ? 0.14 : 0) });
    assert.ok(most < 0.03, `${kind} at ${kmh}: ${(most * 100).toFixed(1)} cm within one picture`); assert.ok(top > 0.13 && top < 0.26 && low > 0.08, `${kind} at ${kmh}: ${top.toFixed(2)}, ${low.toFixed(2)}`);
  }
});
test('whoever sits in it goes up the kerb with the car and does not hop out of his seat', { skip: !built }, () => {
  const car = drawn('pickup'), high = (z: number) => (z < -12 ? 0.14 : 0), around = { height: (_x: number, z: number) => high(z), night: 0, rain: 0, time: 0, cold: false }, seat = new THREE.Matrix4();
  let v = stepVehicle(fresh('pickup', 35), keys()), base = 0, most = 0, was = NaN; vehicles.cars.set(0, car);
  try {
    for (let i = 0; i < 90; i++) {
      const old = v; v = stepVehicle(v, keys({ moveY: 0.1 }), { groundHeight: (_x, z) => high(z) });
      for (const a of [0.5, 1]) {
        const now = old.position[1] + (v.position[1] - old.position[1]) * a; vehicles.stands = () => now;
        // As characters/players does it: the seat of the last picture, carried to where the car is now.
        vehicles.seat(0, 0, seat); const y = seat.elements[13] - base + now; if (i > 8) { if (was === was) most = Math.max(most, Math.abs(y - was)); was = y; }
        car.update(1 / 60, old, v, a, around); base = now;
      }
    }
  } finally { vehicles.cars.delete(0); vehicles.stands = null; }
  assert.ok(most < 0.03, `${(most * 100).toFixed(1)} cm within one picture`);
});
test('driver and passengers are thrown outwards in a bend and forward under the brake, and sit up again', { skip: !built }, () => {
  const around = { height: () => 0, night: 0, rain: 0, time: 0, cold: false }, seat = new THREE.Matrix4(), body = new THREE.Matrix4(), left = new THREE.Vector3(), right = new THREE.Vector3();
  for (const kind of KINDS) {
    const car = drawn(kind); let v = stepVehicle(fresh(kind, 50), keys()); const head = [0, 0], most = [0, 0];
    for (let i = 0; i < 330; i++) {
      const old = v, f = i < 60 ? {} : i < 120 ? { moveX: 1, moveY: 0.5 } : i < 150 ? { moveY: 0.5 } : i < 175 ? { moveY: -0.8 } : {}; v = stepVehicle(v, keys(f));
      for (const a of [0.5, 1]) {
        car.update(1 / 60, old, v, a, around);
        // His head, three quarters of a metre above the hip, seen from the car.
        for (const n of [0, 1]) { if (car.spec.seats[n].pose !== 'sit') { most[n] = -1; continue; } car.seat(n, seat); const at = new THREE.Vector3(0, 0.75, 0).applyMatrix4(seat.premultiply(body.copy(car.body).invert())), hip = new THREE.Vector3().setFromMatrixPosition(seat); head[n] = at.x - hip.x; if (i === 100) assert.ok(head[n] < -0.03 && head[n] > -0.12, `${kind}, seat ${n} in a bend to the right: ${head[n].toFixed(3)}`); if (i > 152 && i < 175) most[n] = Math.min(most[n], at.z - hip.z); if (i === 329) assert.ok(at.clone().sub(hip).setY(0).length() < 0.01, `${kind} sits up again`); }
        car.grips(left, right); assert.ok(left.distanceTo(right) > 0.2);
      }
    }
    assert.ok(most[0] < -0.015 && most[1] < most[0], `${kind} under the brake: ${most.map((x) => x.toFixed(3))}`);
  }
});
test('a car that is hit bends on the side the blow came from, and nobody bends for nothing', { skip: !built }, () => {
  const hit = drawn('sedan'), hits = drawn('pickup'), cars = new Map([[0, hit], [1, hits]]), impacts = new Impacts(cars, { near: () => {} } as never, {} as never);
  const dents = (car: typeof hit) => { const d = (car as unknown as { pool: { data: Float32Array } }).pool.data, out: number[][] = []; for (let i = 0; i < LIVE.dents; i++) { const k = (8 + i) * 4; if (d[k + 3] > 0) out.push([d[k], d[k + 2], d[k + 3]]); } return out; };
  // The saloon stands with its nose to the north, the pickup comes from its right.
  hits.body.makeRotationY(Math.PI / 2); hits.position.set(4, 0, 0);
  hits.velocity.set(-12, 0, 0); impacts.update(1 / 60, () => 0); assert.equal(dents(hit).length + dents(hits).length, 0);
  hit.velocity.set(-6, 0, 0); hits.velocity.set(-7, 0, 0); impacts.update(1 / 60, () => 0);
  assert.equal(dents(hit).length, 1); assert.ok(dents(hit)[0][0] > 0.6, `on its right side: ${dents(hit)[0]}`); assert.equal(dents(hits).length, 1); assert.ok(dents(hits)[0][1] < -1.5, `on its nose: ${dents(hits)[0]}`);
  hits.position.set(60, 0, 0); hit.velocity.set(-2, 0, 0); hits.velocity.set(-4, 0, 0); impacts.update(1 / 60, () => 0); assert.equal(dents(hit).length + dents(hits).length, 2);
});

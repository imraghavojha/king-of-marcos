// What was mended in today's cars (switch off) before the release: docs/handoff/cars/page.md says why.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import * as THREE from 'three/webgpu';
import { Impacts } from '../../../src/client/vehicles/impacts.ts';
import { LIVE } from '../../../src/client/vehicles/material.ts';
import { vehicles } from '../../../src/client/vehicles/api.ts';
import { built, drawn, keys, look } from './both.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
const KINDS: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'];
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
/** A tug at the handbrake for 0.7 s in a bend at 60 km/h, then hands off and a foot on the gas. */
const tug = (i: number) => (i < 12 ? keys({ moveX: 1, moveY: 0.3 }) : i < 33 ? keys({ moveX: 1, buttons: B.crouch }) : keys({ moveY: 0.5 }));

test('after a tug at the handbrake a car slides on for a moment and comes back into line by itself', () => {
  for (const kind of KINDS) {
    let v = stepVehicle(fresh(kind, 60), keys()), out = 0, back = 0;
    for (let i = 0; i < 200; i++) { v = stepVehicle(v, tug(i)); const a = Math.abs(Math.atan2(v.slip!, Math.abs(v.speed))) * 57.3; out = Math.max(out, a); if (a > 4) back = i; }
    const s = (back - 33) / 30;
    assert.ok(out > 30 && out < 65, `${kind}: ${out.toFixed(0)} degrees`); assert.ok(s > 0.3 && s < 1.5, `${kind}: ${s.toFixed(1)} s until it is back`);
  }
});
test('no bend alone makes a car let go, at no speed', () => {
  for (const kind of KINDS) { let v = stepVehicle(fresh(kind, 0), keys()), most = 0; for (let i = 0; i < 600; i++) { v = stepVehicle(v, keys({ moveY: 1, moveX: i < 300 ? 0 : i % 80 < 40 ? 1 : -1 })); most = Math.max(most, Math.abs(v.slip!)); } assert.ok(most < 4, `${kind}: ${most.toFixed(1)} m/s aside`); }
});
test('a slide begun again from any of its steps goes on to the last digit', () => {
  for (const kind of KINDS) {
    const all: VehicleState[] = [stepVehicle(fresh(kind, 60), keys())];
    for (let i = 0; i < 90; i++) all.push(stepVehicle(all[i], tug(i)));
    for (let from = 10; from < 80; from += 7) { const plain = (v: object) => JSON.parse(JSON.stringify(v)) as VehicleState; let v = plain({ ...all[from], yaw: undefined, speed: undefined }); for (let i = from; i < 90; i++) v = stepVehicle(v, tug(i)); assert.deepEqual(v.slip, (all[90]).slip); assert.deepEqual(v.position, all[90].position, `${kind} from ${from}`); }
  }
});

const lot = (kind: VehicleId, cars: object[], walls = false) => {
  const g = new Game(config(3, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...cars] } as never), buildings: walls ? [building(wall([0, 1.5, -26], [9, 1.5, 0.3], { health: 1e6 }))] : [] });
  let seq = 0; const go = (n: number, f: object, each: () => void = () => {}) => { for (let i = 0; i < n; i++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); each(); } };
  go(1, { buttons: B.use }); go(1, {}); assert.equal(g.s.players[0].vehicle, 0);
  return { g, go, v: g.s.vehicles[0], o: g.s.vehicles[1] };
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
    go(240, { moveY: 1 }); assert.ok(v.position[2] > o.position[2] + 1.5, `${kind} stands at ${v.position[2].toFixed(1)}, the saloon at ${o.position[2].toFixed(1)}`); assert.ok(v.health > 0, kind);
    const at = v.position[2]; go(90, { moveY: -1 }); assert.ok(v.position[2] > at + 4, `${kind} came ${(v.position[2] - at).toFixed(1)} m back`);
  }
});
test('whoever is put into another car drives out of it', () => {
  for (const f of [{ moveY: 1 }, { moveY: -1 }]) { const { go, v } = lot('pickup', [saloon([0.5, 0, 0.8], 0.3)]); go(150, f); assert.ok(Math.hypot(v.position[0], v.position[2]) > 6, `${f.moveY}: ${v.position}`); }
});
test('two cars without a soul in them are left alone, as missions send them', () => {
  const { go, g } = lot('bus', [saloon([40, 0, -20], 0, { tag: 'a' }), saloon([40, 0, -45], 0), { patrol: 'a', route: [[40, 0, -80]], speed: 9 }]);
  go(240, {}); assert.equal(g.s.vehicles[2].position[2], -45); assert.ok(g.s.vehicles[1].position[2] < -60);
});
test('the driver\'s own machine sees the same blow as the host, to the last digit', () => {
  const { go, g, v, o } = lot('pickup', [saloon([0.4, 0, -22])]); v.speed = v.driveSpeed = 14;
  let same = 0, blows = 0;
  for (let i = 0; i < 40; i++) {
    const before = structuredClone(g.s.vehicles), f = keys({ moveY: 0.3 }), mine = stepVehicle(before[0], f, { groundHeight: () => 0, boats: before });
    const fast = v.speed; go(1, { moveY: 0.3 }); if (fast - v.speed > 1) blows++;
    assert.deepEqual([mine.position[0], mine.position[2], mine.speed, mine.slip], [v.position[0], v.position[2], v.speed, v.slip]); same++;
  }
  assert.ok(same === 40 && blows >= 1 && o.position[2] < -22);
});
test('a car that the mission holds across the road gives no way, also one on its side, and whoever hits it gets away', () => {
  for (const side of [0, 1]) {
    const { go, v, o } = lot('pickup', [saloon([0, 0, -22])]); o.held = 0; if (side) { const k = Math.sin(o.yaw / 2) * Math.SQRT1_2, w = Math.cos(o.yaw / 2) * Math.SQRT1_2; o.rotation = [k, k, w, w]; }
    v.speed = v.driveSpeed = 16; go(60, { moveY: 1 }); assert.ok(v.position[2] > -20, `at ${v.position[2].toFixed(1)}`); assert.deepEqual(o.position, [0, 0, -22]); assert.ok(v.health > 480);
    const at = v.position[2]; go(60, { moveY: -1 }); assert.ok(v.position[2] > at + 3);
  }
});
test('a car with nobody in it stands on a slope, and one that is pushed there comes to a stand again', () => {
  const W = { groundHeight: (_x: number, z: number) => z * 0.18 };
  for (const kind of KINDS) for (const [speed, slip] of [[0, 0], [6, 0], [-3, 4], [0, 7]]) {
    let v: VehicleState = { ...fresh(kind, 0), occupants: [], driveSpeed: speed, slip }; for (let i = 0; i < 240; i++) v = stepVehicle(v, null, W);
    const at = [...v.position]; assert.ok(Math.hypot(at[0], at[2]) < 13, `${kind} rolls ${Math.hypot(at[0], at[2]).toFixed(1)} m`); if (!speed && !slip) assert.deepEqual([at[0], at[2]], [0, 0]);
    for (let i = 0; i < 60; i++) v = stepVehicle(v, null, W); assert.ok(Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) < 0.1, kind);
  }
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
test('from 60 km/h a car needs about two of its lengths to stop, with either brake or both, and it stands and stays', () => {
  for (const kind of KINDS) for (const f of [{ moveY: -1 }, { buttons: B.crouch }, { moveY: -1, buttons: B.crouch }]) {
    let v = stepVehicle(fresh(kind, 60), keys()), i = 0; const from = v.position[2]; for (; i < 90 && v.speed > 0.3; i++) v = stepVehicle(v, keys(f));
    const way = from - v.position[2]; assert.ok(way > 8 && way < 13, `${kind} ${JSON.stringify(f)}: ${way.toFixed(1)} m`);
    if (!('moveY' in f)) { for (let n = 0; n < 60; n++) v = stepVehicle(v, keys(f)); assert.ok(Math.abs(v.speed) < 0.01); }
  }
});

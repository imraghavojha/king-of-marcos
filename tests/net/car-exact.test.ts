import assert from 'node:assert/strict';
import { World } from '../../src/sim/world.ts';
import test from 'node:test';
import { car, halt, shoved, slowed, willGo } from '../../src/shared/car.ts';
import { FIELDS, onRoad, readChassis, type Chassis } from '../../src/shared/car-grid.ts';
import { stepVehicle, type DrivingState, type VehicleWorld } from '../../src/shared/vehicle.ts';
import { DrivePredictor } from '../../src/client/core/predict.ts';
import { Button as B } from '../../src/shared/types.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import type { InputFrame, Snapshot, VehicleState } from '../../src/shared/types.ts';

const KINDS = ['pickup', 'sedan', 'suburban', 'golfCart', 'bus'] as const;
/** Hills, a kerb every twenty metres, a wall across the way and four kinds of ground. */
const rough: VehicleWorld = {
  groundHeight: (x, z) => 0.6 * Math.sin(x / 11) * Math.cos(z / 17) + (Math.floor(z / 20) & 1 ? 0.14 : 0),
  blocked: (x, _y, z, r) => Math.abs(z + 160) < 0.2 + r || Math.abs(x - 60) < 0.2 + r,
  ground: { surfaceAt: (x, z) => (['asphalt', 'grass', 'mud', 'dirt'] as const)[(Math.floor(x / 15) + Math.floor(z / 15)) & 3] },
};
const fresh = (kind: VehicleState['kind'], n = 1): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], steer: 0, wheelSpin: 0, health: 5000, occupants: Array.from({ length: n }, (_, i) => i) });
/** Somebody who tries everything: keys held for a while, analog sticks, the handbrake. */
const hands = (seed: number) => { const said = new Map<number, InputFrame>(); let s = seed * 7919 + 1, f = { x: 0, y: 1, b: 0 }; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return (seq: number): InputFrame => { const old = said.get(seq); if (old) return old; if (seq % 14 === 0) f = { x: rnd() < 0.3 ? 0 : rnd() < 0.5 ? Math.sign(rnd() - 0.5) : Math.round(rnd() * 254 - 127) / 127, y: rnd() < 0.7 ? 1 : rnd() < 0.5 ? -1 : 0, b: rnd() < 0.15 ? 16 : 0 }; const now = { seq, moveX: f.x, moveY: f.y, yaw: 0, pitch: 0, buttons: f.b, weaponSlot: 0 }; said.set(seq, now); return now; }; };
const soldiers = { count: 0, id: new Uint16Array(0), unit: new Uint8Array(0), x: new Float32Array(0), y: new Float32Array(0), z: new Float32Array(0), yaw: new Float32Array(0), anim: new Uint8Array(0), phase: new Float32Array(0), look: new Uint16Array(0), shield: new Uint8Array(0), flags: new Uint8Array(0) };

test('a step taken from what came over the wire gives the same car to the last digit', () => {
  car.on = true;
  try {
    for (const kind of KINDS) {
      const press = hands(KINDS.indexOf(kind) + 3), encoder = new SnapshotEncoder(3), decoder = new SnapshotDecoder(3), world = new WorldFrame();
      let truth = fresh(kind, 3), bytes = 0, moved = 0, flips = 0;
      for (let seq = 1; seq <= 1500; seq++) {
        const was = truth;
        truth = stepVehicle(was, press(seq), rough);
        moved += Math.hypot(truth.velocity[0], truth.velocity[2]) / 30;
        // What the server has in memory, and what arrives.
        const snapshot = { tick: seq, players: [], soldiers, vehicles: [Object.fromEntries(Object.entries(was).filter(([k]) => k !== 'yaw' && k !== 'speed'))], objective: null, objectiveText: null } as unknown as Snapshot;
        world.update(snapshot);
        const packet = encoder.encode(world, { tolerance: new Float32Array(0), budget: 4000, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } } as never), got = decoder.decode(packet);
        encoder.acknowledge(decoder.ack!);
        bytes += packet.length;
        const there = stepVehicle(got!.vehicles[0], press(seq), rough);
        for (const key of ['position', 'chassis', 'speed', 'slip', 'steer', 'yaw', 'velocity'] as const) assert.deepEqual((there as DrivingState)[key], (truth as DrivingState)[key], `${kind} step ${seq} ${key}`);
        if (Math.abs(readChassis(truth.chassis!, {} as Chassis).roll) > 1.2) flips++;
      }
      assert.ok(moved > 60, `${kind} went ${moved.toFixed(0)} m`);
      console.log(`  ${kind}: ${moved.toFixed(0)} m, ${(bytes / 1500).toFixed(0)} bytes a snapshot with everything in it, ${flips} steps on its side`);
    }
  } finally { car.on = false; }
});

/** Once over the wire as a first snapshot: what a machine has that never saw this car before. */
const sent = (v: VehicleState): VehicleState => {
  const world = new WorldFrame();
  world.update({ tick: 1, players: [], soldiers, vehicles: [Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'yaw' && k !== 'speed'))], objective: null, objectiveText: null } as unknown as Snapshot);
  return new SnapshotDecoder(3).decode(new SnapshotEncoder(3).encode(world, { tolerance: new Float32Array(0), budget: 4000, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } } as never))!.vehicles[0];
};
const same = (a: VehicleState, b: VehicleState, what: string) => { for (const key of ['position', 'chassis', 'speed', 'slip', 'steer', 'yaw', 'velocity', 'rotation'] as const) assert.deepEqual((a as DrivingState)[key], (b as DrivingState)[key], `${what} ${key}`); };

test('a slide that has begun begins again the same way, from any of its steps, with other cars counted in between', () => {
  car.on = true;
  try {
    const flat: VehicleWorld = { groundHeight: () => 0, ground: { surfaceAt: (x) => (Math.floor(x / 9) & 1 ? 'grass' : 'asphalt') } };
    for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) {
      // Up to speed, a tug at the handbrake with the wheel hard over, then against it.
      const press = (t: number): InputFrame => ({ seq: t, moveX: t < 150 ? 0 : t < 172 ? 1 : t < 200 ? -1 : 0, moveY: t < 150 || t > 185 ? 1 : 0, yaw: 0, pitch: 0, buttons: t >= 152 && t < 168 ? B.crouch : 0, weaponSlot: 0 });
      const all: VehicleState[] = [fresh(kind, 4)];
      for (let t = 0; t < 230; t++) {
        const next = stepVehicle(all[t], press(t), flat);
        // In the middle of it the server has something to say that the driver could not know.
        if (t === 160) { shoved(next, 1.7, -2.3, 0.4); slowed(next, 0.83); next.driveSpeed = next.speed; }
        all.push(next);
      }
      const out = Math.max(...all.slice(150).map((v) => Math.abs(v.slip!)));
      assert.ok(out > (kind === 'bus' ? 0.8 : 2.5), `${kind} slides: ${out.toFixed(1)} m/s to the side`);
      let other = fresh('golfCart');
      for (let from = 150; from < 200; from++) {
        let v = sent(all[from]);
        // Whoever began before the push knows nothing of it, so only up to there.
        for (let t = from; t < (from <= 160 ? 160 : 230); t++) { other = stepVehicle(other, press(t + from), rough); v = stepVehicle(v, press(t), flat); same(v, all[t + 1], `${kind}, from step ${from}, step ${t}`); }
      }
    }
  } finally { car.on = false; }
});

test('whatever the server does to speed, slip and place between two steps, both sides round it alike', () => {
  car.on = true;
  try {
    let v = fresh('sedan') as DrivingState, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 600; t++) {
      const press: InputFrame = { seq: t, moveX: Math.floor(t / 25) % 3 - 1, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
      v = stepVehicle(v, press, rough);
      v.speed = v.driveSpeed = v.speed * (1 - rnd() / 50); v.slip! += (rnd() - 0.5) / 7; v.position[0] += (rnd() - 0.5) / 900;
      same(stepVehicle(sent(v), press, rough), stepVehicle(v, press, rough), `step ${t}`);
    }
  } finally { car.on = false; }
});

test('a push from the server comes in over a few steps, and what is lost never drives a car backwards', () => {
  car.on = true;
  try {
    const flat: VehicleWorld = { groundHeight: () => 0 }, none: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
    let v = { ...fresh('pickup'), driveSpeed: 15, velocity: [0, 0, -15] } as VehicleState as DrivingState;
    for (let t = 0; t < 10; t++) v = stepVehicle(v, none, flat);
    const before = v.speed; slowed(v, 0.4);
    assert.equal(v.speed, before, 'nothing at once'); assert.ok(Math.abs(willGo(v)[0] - before * 0.4) < 0.05);
    const now = stepVehicle(v, none, flat).speed; assert.ok(now < before - 1 && now > before - 5, `after one step ${now} of ${before}`);
    let w = v; for (let t = 0; t < 15; t++) w = stepVehicle(w, none, flat);
    assert.ok(w.speed < before * 0.43 && w.speed > before * 0.3, `in the end ${w.speed}`);
    // Into a wall while it is still losing: it must not come back out as if pushed.
    let x = v; for (let t = 0; t < 20; t++) { if (t === 1) x.speed = x.driveSpeed = 0; x = stepVehicle(x, none, flat); assert.ok(x.speed > -0.05); }
    shoved(v, 3, 1, 0.5); halt(v); assert.deepEqual(willGo(v), [0, 0]);
  } finally { car.on = false; }
});

test('the driver sees no correction, whatever the ping, as long as nobody else touches his car', () => {
  car.on = true;
  try {
    for (const late of [3, 6, 12]) {
      const press = hands(late), drive = new DrivePredictor(rough), queue: VehicleState[] = [];
      let truth = fresh('pickup'), worst = 0;
      drive.answer(truth, 0);
      for (let seq = 1; seq <= 1200; seq++) {
        drive.step(press(seq));
        truth = stepVehicle(truth, press(seq), rough);
        queue.push(truth);
        if (queue.length > late) { drive.answer(queue.shift()!, seq - late); worst = Math.max(worst, drive.lastError); }
      }
      assert.equal(worst, 0);
    }
  } finally { car.on = false; }
});

test('every number stays in its range and is a whole number of its steps', () => {
  const wild = Object.fromEntries(FIELDS.map(([name], i) => [name, i % 2 ? 1e9 : -1e9])) as Chassis, whole = onRoad(wild);
  whole.forEach((n, i) => { const [name, steps, least, most] = FIELDS[i]; assert.ok(Number.isInteger(n) && !Object.is(n, -0), name); assert.ok(n >= least * steps && n <= most * steps, name); });
  assert.deepEqual(onRoad(readChassis(whole, {} as Chassis)), whole);
});

test('into another car: the driver counts with what came over the wire, and has only the other one\'s part of it to put right', () => {
  car.on = true;
  try {
    for (const owed of [false, true]) {
      let me = { ...fresh('pickup'), driveSpeed: 13, velocity: [0, 0, -13] } as VehicleState as DrivingState, him = { ...fresh('sedan'), id: 1, position: [0.6, 0, -22], occupants: [] } as VehicleState as DrivingState, met = 0;
      const none: InputFrame = { seq: 0, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, ground: VehicleWorld = { groundHeight: () => 0 }, town = (boats: VehicleState[]) => { const w = new World([]); w.boats = boats; return w as unknown as VehicleWorld; };
      for (let t = 0; t < 90; t++) {
        me = stepVehicle(me, none, ground); him = stepVehicle(him, null, ground);
        if (owed && t % 20 === 5) { shoved(him, 0.4, 0.2, 0.1); slowed(him, 0.95); }
        // As the server has them, and as they arrive: without `speed` and `yaw`.
        const a = stepVehicle(me, none, town([me, him])), b = stepVehicle(sent(me), none, town([sent(me), sent(him)]));
        assert.ok([...b.position, b.speed, b.slip!, ...b.chassis!].every(Number.isFinite), `step ${t} is a number`);
        same(b, a, `step ${t}`);
        if (Math.abs(a.speed - stepVehicle(me, none, ground).speed) > 1) met++;
        me = a;
      }
      assert.ok(met > 0, 'they met');
    }
  } finally { car.on = false; }
});

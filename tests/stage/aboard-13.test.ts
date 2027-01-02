import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three/webgpu';
import mission from '../../content/missions/13-bus-loop/index.ts';
import { groups } from '../../content/missions/13-bus-loop/places.ts';
import { wayOf } from '../../src/client/stage/folk/room.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Car } from '../../src/client/vehicles/car.ts';
import type { Model } from '../../src/client/vehicles/library.ts';
import { LIVE } from '../../src/client/vehicles/material.ts';
import type { Pool } from '../../src/client/vehicles/pool.ts';
import { Session } from '../../src/lab/session.ts';
import { FIELDS } from '../../src/shared/car-grid.ts';
import type { Snapshot, Vec3, VehicleState } from '../../src/shared/types.ts';
import { outline } from '../../src/shared/vehicle.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { keys } from '../sim/driving/both.ts';

const YAW = 0.8, { wide, front, back, top } = outline.bus, field = (name: string) => FIELDS.findIndex(([n]) => n === name);
const everybody = Object.values(groups).reduce((n, g) => n + g.people, 0) + 2;
// The bus as the game draws it. How it lies is taken from there and not from anything this test believes about it.
const FILE = 'assets/built/vehicles/models.json', index = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { models: Record<string, { parts: Model['parts']; min: number[]; max: number[] }> }) : null;
function drawn(): Car {
  const e = index!.models.bus, part = new Map(e.parts.map((p, i) => [p.name, i]));
  const model = { name: 'bus', parts: e.parts, part, parent: Int8Array.from(e.parts, (p) => (p.parent ? part.get(p.parent) ?? -1 : -1)), min: new THREE.Vector3(...e.min), max: new THREE.Vector3(...e.max), radius: 3, panes: new Map() } as unknown as Model;
  return new Car({ take: () => 0, release: () => {}, width: LIVE.width, data: new Float32Array(LIVE.width * 4), spheres: new Float32Array(4) } as unknown as Pool, model, 'bus', 1, 0);
}
const around = { height: () => 0, night: 0, rain: 0, time: 0, cold: false };

/** Everybody who is drawn in the bus on the way out. */
function riders(v: VehicleState) {
  const f = new Frame(mission, { tick: 900, players: [], people: [], props: [], soldiers: { count: 0 }, vehicles: [v] } as unknown as Snapshot, new Map([['number/up', 1], ['number/aboard', 2]]), 'out', 30);
  busLoop(f);
  return { f, inside: f.notes.filter((n) => n.model === 'actor' && (/^rider\d/.test(n.key) || n.key === 'driver' || n.key === 'waiter')) };
}
const euler = new THREE.Euler(), own = new THREE.Quaternion(), p = new THREE.Vector3();
function under(v: VehicleState, car: Car, when: string) {
  const { f, inside } = riders(v);
  assert.equal(inside.length, everybody);
  car.update(1 / 30, v, v, 1, around);
  for (const n of inside) {
    assert.equal(wayOf(n, f), 'sits', `${n.key} is taken for somebody on the ground, ${when}`);
    for (const [what, high] of [['shoes', 0], ['head', n.pose === 'sit' ? 1.35 : 1.8]] as const) {
      own.setFromEuler(euler.set(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ'));
      car.toLocal(p.set(0, high, 0).applyQuaternion(own).add(new THREE.Vector3(...n.position)));
      assert.ok(Math.abs(p.x) < wide - 0.12 && p.y > 0.55 && p.y < top - 0.12 && p.z > -front && p.z < back, `${when}: ${what} of ${n.key} at ${p.toArray().map((q) => q.toFixed(2))} of the bus`);
    }
  }
}
function bus(pitch: number, roll: number): VehicleState {
  const chassis = new Array(FIELDS.length).fill(0) as number[];
  for (const [name, at] of [['yaw', YAW], ['pitch', pitch * Math.PI / 180], ['roll', roll * Math.PI / 180]] as const) chassis[field(name)] = Math.round(at * FIELDS[field(name)][1]);
  return { id: 1, kind: 'bus', health: 900, occupants: [0], position: [-633, 7, -206] as Vec3, rotation: [0, Math.sin(YAW / 2), 0, Math.cos(YAW / 2)], velocity: [0, 0, 0], driveSpeed: 0, steer: 0, wheelSpin: 0, chassis };
}

for (const [pitch, roll] of [[25, 15], [-25, -15], [-31, 0], [0, 0]]) test(`on a slope (${pitch} and ${roll} degrees) whoever rides in the bus stays between its floor and its roof`, { skip: !index }, () => under(bus(pitch, roll), drawn(), `${pitch}, ${roll}`));

test('down the bank beside the road, as somebody drives it, nobody comes out through the roof', { skip: !index }, async () => {
  const s = new Session({ mission: mission.id, seed: 1, act: 'out', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission.id))()), g = s.game, v = g.s.vehicles.find((o) => o.kind === 'bus')!, me = g.s.players[0], yaw = 5.76, car = drawn();
  for (let i = 0; i < 5; i++) g.tick();
  me.vehicle = v.id; me.stance = 'driving'; v.occupants = [0]; v.position = [-640, 8.5, -194]; v.yaw = yaw; v.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  v.chassis = v.chassis!.map(() => 0); v.chassis[0] = Math.round(Math.atan2(Math.sin(yaw), Math.cos(yaw)) * FIELDS[0][1]);
  let steepest = 0;
  for (let t = 0; t < 130; t++) {
    g.input(0, keys({ seq: t + 1, moveY: 1, yaw })); g.tick(); steepest = Math.min(steepest, v.chassis![field('pitch')] / FIELDS[field('pitch')][1]);
    if (t % 3 === 0) under(v, car, `tick ${t}`);
  }
  assert.ok(steepest < -0.4, `the bank is no bank: ${steepest}`);
});

test('on a level road they sit where they sat before', () => {
  const v = bus(0, 0), s = Math.sin(YAW), c = Math.cos(YAW), at = v.position;
  for (const n of riders(v).inside) {
    const i = /^rider(\d+)/.exec(n.key)?.[1], seat = i === undefined ? -1 : +i < 15 ? +i : +i + 1;
    const [x, z] = n.key === 'driver' ? [0.05, -3.7] : n.key === 'waiter' ? [0.93, 2.84] : [seat % 2 ? 0.93 : -0.93, -2.9 + 0.82 * (seat >> 1)];
    const was = [at[0] + x * c + z * s, at[1] + 0.63, at[2] + z * c - x * s];
    assert.ok(n.position.every((q, k) => Math.abs(q - was[k]) < 1e-6), n.key);
    assert.ok(Math.abs(n.pitch ?? 0) < 1e-6 && Math.abs(n.roll ?? 0) < 1e-6);
    if (n.key !== 'driver') assert.ok(Math.abs(n.yaw - YAW) < 1e-6);
  }
});

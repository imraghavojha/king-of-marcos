// Belongs beside src/client/vehicles/hurt.ts once 02-damage.patch is in. Uses the finished models, so build them first.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { VehicleId, VehicleState } from '../../shared/types.ts';
import { Car } from './car.ts';
import { HEALTH } from './handling.ts';
import { hurt, step } from './hurt.ts';
import type { Model } from './library.ts';
import { GONE, LIVE } from './material.ts';
import type { Pool } from './pool.ts';

const FILE = 'assets/built/vehicles/models.json', index = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { models: Record<string, { parts: Model['parts']; min: number[]; max: number[] }> }) : null;
function make(kind: VehicleId): { car: Car; at(health: number, speed?: number): void; row(cell: number): number[] } {
  const e = index!.models[kind], part = new Map(e.parts.map((p, i) => [p.name, i])), data = new Float32Array(LIVE.width * 4);
  const model = { name: kind, parts: e.parts, part, parent: Int8Array.from(e.parts, (p) => (p.parent ? part.get(p.parent) ?? -1 : -1)), min: new THREE.Vector3(...e.min), max: new THREE.Vector3(...e.max), radius: 3, panes: new Map() } as unknown as Model;
  const car = new Car({ take: () => 0, release: () => {}, width: LIVE.width, data, spheres: new Float32Array(4) } as unknown as Pool, model, kind, 1, 0);
  const at = (health: number, speed = 0): void => { const s = { id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -speed], steer: 0, wheelSpin: 0, health: HEALTH[kind] * health, occupants: [1] } as unknown as VehicleState; for (let i = 0; i < 240; i++) { car.update(1 / 60, s, s, 1, { height: () => 0, night: 1, rain: 0, time: 0, cold: true }); hurt(car); } };
  return { car, at, row: (cell) => [...data.slice(cell * 4, cell * 4 + 4)] };
}
const gone = (car: Car): string[] => car.model.parts.filter((_, i) => car.state[i * 4] >= GONE).map((p) => p.name).sort();

test('three steps, and none while it is well', () => { assert.deepEqual([1, 0.76, 0.74, 0.51, 0.49, 0.26, 0.24, 0].map(step), [0, 0, 1, 1, 2, 2, 3, 3]); });
test('the truck: scratched, limping, nearly dead, and whole again', { skip: !index }, () => {
  const { car, at, row } = make('pickup'), swing = (name: string): number => car.swing[car.part(name)];
  at(1); assert.deepEqual(gone(car), []); assert.equal(row(LIVE.dents)[3], 0);
  at(0.7); assert.deepEqual(gone(car), ['glassHeadFL']); assert.ok(row(LIVE.dents)[3] > 0.3); assert.ok(Math.abs(swing('hood')) < 0.01);
  at(0.4); assert.deepEqual(gone(car), ['glassHeadFL', 'glassTailRR']); assert.ok(Math.abs(swing('hood') - 0.13) < 0.01); assert.ok(Math.abs(swing('bumperF') - 0.17) < 0.01);
  // The bumper hangs: its left end is far lower than its right one, which stays where it was.
  const end = (x: number): number => new THREE.Vector3(x, 0.52, car.model.min.z).applyMatrix4(car.partMatrix(car.part('bumperF'))).y; assert.ok(end(0.62) - end(-0.9) > 0.22, `${end(0.62)} ${end(-0.9)}`);
  // The bonnet rises at its front edge and does not sink into the engine.
  const lip = new THREE.Vector3(0, 1.05, -2.3).applyMatrix4(car.partMatrix(car.part('hood'))).y; assert.ok(lip > 1.15 && lip < 1.35, `bonnet at ${lip}`);
  at(0.2); assert.deepEqual(gone(car), ['doorFR', 'glassBL', 'glassFR', 'glassHeadFL', 'glassTailRR']); assert.ok(car.has('glassHeadFR'), 'one lamp always stays, or the night is black');
  at(1); assert.deepEqual(gone(car), []); assert.equal(row(LIVE.dents)[3], 0); assert.ok(Math.abs(swing('hood')) < 0.01);
});
test('high beam only at speed; cars without such lamps say so', { skip: !index }, () => {
  const truck = make('pickup'), sedan = make('sedan'); truck.at(1); assert.equal(truck.row(5)[3], 1); truck.at(1, 14); assert.equal(truck.row(5)[3], 2); sedan.at(1, 14); assert.equal(sedan.row(5)[3], 0);
});
test('every car with a bonnet can be read, and small ones are left alone', { skip: !index }, () => {
  for (const kind of ['sedan', 'suburban', 'bus'] as VehicleId[]) { const { car, at } = make(kind); at(0.1); assert.ok(gone(car).length > 0 || car.swing.some((x) => Math.abs(x) > 0.03), kind); }
  const cart = make('golfCart'); cart.at(0.1); assert.deepEqual(gone(cart.car), []);
});

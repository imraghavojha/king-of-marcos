// A vehicle that the ground, a wreck or a ceiling reaches into. Up and down the engine may not move it, and it answered with whatever part of that push points sideways:
// the bus of mission 7 stood 55 cm in the river bed and left its step at up to 1,828 m/s (docs/audit/cases/vehicle-at-rest-speed.ts).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { INDEX_PATH } from '../../../src/shared/city-load.ts';
import { outline, type DrivingState, type Motion, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import type { VehicleId, Vec3 } from '../../../src/shared/types.ts';
import { startAt } from '../../../src/lab/adapter.ts';
import { Game } from '../../../src/sim/index.ts';
import { World } from '../../../src/sim/world.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { building, wall } from '../arenas.ts';

const fresh = (kind: VehicleId): DrivingState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 0, slip: 0, steer: 0, wheelSpin: 0, health: 900, occupants: [0], yaw: 0, speed: 0 });
/** A block that lies almost level and reaches from `from` to `to` above the road, `far` metres each way. */
const block = (from: number, to: number, far = 7, at: [number, number] = [0, 0]) => wall([at[0], (from + to) / 2, at[1]] as Vec3, [far, (to - from) / 2, far], { pitch: 0.0004, health: 1e9 });

for (const kind of ['sedan', 'pickup', 'bus', 'horse'] as const) test(`${kind}: whatever reaches into it from below or above does not shoot it off, and it drives on out of it`, () => {
  const { top } = outline[kind];
  for (const [name, panel] of [['the ground', block(-0.5, 0.95)], ['the ceiling', block(top - 0.25, top + 1)]] as const) for (const [vx, vz] of [[0, -0.12], [0.02, -1], [0, -9]]) {
    const W = new World([building(panel)]) as unknown as VehicleWorld, v = fresh(kind), at: Motion = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, vx, vz, turn: 0 }, had = Math.hypot(vx, vz);
    for (let i = 0; i < 30; i++) {
      const z = at.z; W.drive!(v, at, 1600, 5000);
      const now = Math.hypot(at.vx, at.vz), told = `${kind}, ${name}, ${had} m/s, step ${i}`;
      assert.ok(now < had * 1.2 + 0.6, `${told}: leaves its step at ${now.toFixed(1)} m/s`);
      assert.ok(Math.abs(at.turn) < 1, `${told}: turns at ${at.turn.toFixed(1)}`);
      assert.ok(at.z - z > -had / 30 - 0.13, `${told}: put ${(z - at.z).toFixed(2)} m on`);
      v.position = [at.x, at.y, at.z];
    }
    assert.ok(at.z < (30 * vz) / 30 * 0.8, `${kind}, ${name}, ${had} m/s: it has come ${(-at.z).toFixed(2)} m in a second`);
  }
});
test('a wall as high as its bonnet still stops it, also with something under it', () => {
  for (const kind of ['sedan', 'bus'] as const) {
    const o = outline[kind], W = new World([building(block(-0.5, 0.9, 1.5), wall([0, 0.6, -o.front - 1.5], [6, 0.6, 0.2], { health: 1e9 }))]) as unknown as VehicleWorld, v = fresh(kind), at: Motion = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, vx: 0, vz: -9, turn: 0 };
    let far = 0;
    for (let i = 0; i < 30; i++) { W.drive!(v, at, 1600, 5000); v.position = [at.x, at.y, at.z]; far = Math.max(far, -at.z); }
    assert.ok(far < 1.36 && far > 1.2, `${kind}: its nose came ${(far - 1.3).toFixed(2)} m into the wall`);
  }
});
test('mission 7, the bus in the river bed: nothing leaves its step faster than the water carries it', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const level = await levelFor('07-high-water');
  const g = new Game({ seed: 5, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  for (let i = 0; i < 120; i++) g.tick();
  startAt(g, 'drift'); g.tick();
  const W = g.world as unknown as VehicleWorld, drive = W.drive!.bind(W); let most = 0;
  W.drive = (v, at, ...rest) => { const had = Math.hypot(at.vx, at.vz), met = drive(v, at, ...rest); most = Math.max(most, Math.hypot(at.vx, at.vz) - had); return met; };
  for (let i = 0; i < 108; i++) { g.s.players[0].health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.ok(most < 6, `one leaves its step ${most.toFixed(1)} m/s faster than it went in`);
});
test('a kerb is for the wheels, also while its side scrapes along a wall or its nose pushes a car', () => {
  // The engine was never asked what is under the wheels (Rapier 0.21 needs a queue of events for that): with anything else in touch the kerb was a wall.
  for (const kind of ['sedan', 'suburban', 'bus'] as const) for (const high of [0.25, 0.4]) {
    const o = outline[kind], kerb = wall([0, high / 2, -20], [9, high / 2, 14], { health: 1e9 }), W = new World([building(kerb, wall([o.wide + 0.21, 2, -10], [0.2, 2, 30], { health: 1e9 }))]) as unknown as VehicleWorld;
    const v = fresh(kind), at: Motion = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, vx: 0.6, vz: -8, turn: 0 }; let least = 9;
    for (let i = 0; i < 60; i++) { at.vx = 0.6; W.drive!(v, at, 1600, 5000); v.position = [at.x, at.y, at.z]; least = Math.min(least, -at.vz); }
    assert.ok(least > 5 && at.z < -11, `${kind}, ${high} m: down to ${least.toFixed(1)} m/s, came ${(-at.z).toFixed(1)} m`);
  }
});

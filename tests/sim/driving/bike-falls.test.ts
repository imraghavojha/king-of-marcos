// The second independent review: thrown off at 70 km/h, and the bike stayed upright by itself and offered "Get in" as if it had been parked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B } from '../../../src/shared/types.ts';
import { lies, shapeOf } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const ride = (kmh: number, more: object = {}, setup: object[] = []) => {
  const g = new Game(config(4, 1), { mission: arena({ setup: [{ vehicle: 'dirtBike', at: [0, 0, 0] }, ...setup] } as never), ...more }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0;
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  const go = (n: number, f: object = {}, each: () => void = () => {}) => { for (let t = 0; t < n; t++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); each(); } };
  return { g, v, p, go };
};
test('it throws him against a wall and lies on its side, where he can pick it up and ride on', () => {
  const { v, p, go } = ride(38, { buildings: [building(wall([0, 1.5, -14], [12, 1.5, 0.3], { health: 1e6 } as never))] });
  go(60, { moveY: 1 }); assert.equal(p.vehicle, null); assert.ok(v.health > 0, 'it still runs'); assert.ok(lies(v) && shapeOf(v).top < 0.6, 'it lies'); go(90);
  const [x, , z] = v.position, a = [x + 1.4, 0, z]; p.position = a as never; p.velocity = [0, 0, 0]; go(10, { yaw: Math.PI / 2 }); assert.equal(p.use, 'drive', 'the mark shows it');
  go(1, { yaw: Math.PI / 2, buttons: B.use }); go(60, { yaw: Math.PI / 2 }); assert.equal(p.vehicle, 0, 'he is on it'); assert.ok(!lies(v), 'and it stands');
  go(60, { moveY: -1 }); assert.ok(Math.hypot(v.position[0] - x, v.position[2] - z) > 1, 'it rides');
});
test('whoever gets off while it rolls lets it fall, and it slides to a stop on its side; whoever stops first leaves it standing', () => {
  for (const [kmh, falls] of [[0, false], [30, true], [70, true]] as const) {
    const { v, p, go } = ride(kmh); go(2); go(1, { buttons: B.use }); go(2); assert.equal(p.vehicle, null, `${kmh}`); assert.equal(lies(v), falls, `${kmh} km/h`);
    const at = [...v.position]; go(150); const far = Math.hypot(v.position[0] - at[0], v.position[2] - at[2]);
    assert.ok(Math.hypot(v.velocity[0], v.velocity[2]) < 0.05, `${kmh}: it stands still`); if (kmh) assert.ok(far > 2 && far < 36, `${kmh}: ${far.toFixed(1)} m`);
  }
});
test('a parked one that a car runs into falls over', () => {
  const g = new Game(config(4, 1), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }, { vehicle: 'dirtBike', at: [0, 0, -12], yaw: 1.5 }] } as never) }), [v, bike] = g.s.vehicles, p = g.s.players[0];
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = 8; v.velocity = [0, 0, -8];
  assert.ok(!lies(bike)); for (let t = 0; t < 60; t++) { g.input(0, keys({ seq: t + 1, moveY: 0.3 })); g.tick(); } assert.ok(lies(bike));
});

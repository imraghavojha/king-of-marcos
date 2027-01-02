// The fourth independent review, road/0004 at 9 s: he got out of the Suburban while it rolled backwards, stood where he was, and its open door passed through him.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

/** From assets/built/vehicles: where the front doors hang (metres to the side and ahead), and how long they are. They stand open by 1.05 (client/vehicles/car.ts). */
const DOORS: [VehicleId, number, number, number][] = [['pickup', 0.96, -0.86, 1.15], ['sedan', 0.85, -0.77, 1.05], ['suburban', 0.96, -1, 1.1]];
const OPEN = 1.05, /** Half of him across the shoulders. */ WIDE = 0.25;
/** Out of it at `speed` metres a second backwards. Metres from his middle to the open door at the nearest in the second after that, and how far he is from the car in the end. */
function backs(kind: VehicleId, speed: number, [, hx, hz, long]: typeof DOORS[number]) {
  const g = new Game(config(3), { mission: arena({ start: [-1.8, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never) }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0, near = 9, aside = 0;
  const go = (n: number, f: object = {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); } };
  go(1, { buttons: B.use }); for (let t = 0; t < 150 && (p.vehicle === null || v.settles); t++) go(1);
  for (let t = 0; t < 300 && -v.speed < speed; t++) go(1, { moveY: -1 });
  assert.ok(-v.speed >= speed && p.vehicle === 0, `${kind} does not go back at ${speed} m/s`);
  go(1, { buttons: B.use, moveY: -1 }); if (speed < 5.6) assert.equal(p.vehicle, null, 'in the tick of the key, as before'); else for (let t = 0; t < 12 && p.vehicle !== null; t++) go(1, { moveY: -1 });
  assert.equal(p.vehicle, null);
  for (let t = 0; t < 35; t++) {
    const dx = p.position[0] - v.position[0], dz = p.position[2] - v.position[2], c = Math.cos(v.yaw), s = Math.sin(v.yaw), x = Math.abs(dx * c - dz * s), z = dx * s + dz * c, ux = Math.sin(OPEN), uz = Math.cos(OPEN), k = Math.max(0, Math.min(long, (x - hx) * ux + (z - hz) * uz));
    near = Math.min(near, Math.hypot(x - hx - ux * k, z - hz - uz * k)); aside = x; go(1);
  }
  return { near, aside, p };
}
for (const door of DOORS) test(`out of a ${door[0]} that rolls backwards: he steps out of the way of its open door`, () => {
  for (const speed of [1.5, 3, 5]) {
    const { near, aside, p } = backs(door[0], speed, door);
    assert.ok(near > WIDE, `${speed} m/s: the door comes within ${near.toFixed(2)} m of his middle`);
    assert.ok(aside < 3 && p.health === 100 && !p.floored, `${speed} m/s: two steps, no leap: ${aside.toFixed(2)} m from the middle of the car`);
  }
});
for (const door of DOORS) test(`out of a ${door[0]} that goes back faster than he can run: he rolls clear of it`, () => {
  const { near, p } = backs(door[0], 6.5, door);
  assert.ok(near > WIDE, `the door comes within ${near.toFixed(2)} m of his middle`);
  assert.ok(p.floored, 'he rolls, as out of every car at that speed');
});

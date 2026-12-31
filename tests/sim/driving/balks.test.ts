// An independent reviewer galloped through the wall of a house, stood in the bedroom and could not turn round. His boat stood within three metres from 45 km/h,
// and a second press of the key on the way to a door undid the first.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const ride = (kind: VehicleId, more: object = {}) => {
  const g = new Game(config(3), { mission: arena({ start: [kind === 'horse' ? -1.2 : -1.8, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never), ...more }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0;
  const go = (n: number, f: object = {}, each: () => unknown = () => {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); if (each()) return; } };
  go(1, { buttons: B.use }); for (let t = 0; t < 150 && (p.vehicle === null || v.settles); t++) go(1);
  assert.equal(p.vehicle, 0, kind);
  return { g, v, p, go };
};
const house = (z: number, yaw = 0) => ({ buildings: [building(wall([0, 1.5, z], [20, 1.5, 0.12], { health: 120, yaw }))] });
const off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

for (const far of [16, 30, 45]) test(`a horse at a gallop balks at the wall of a house ${far} m on and does not break it`, () => {
  const { g, v, p, go } = ride('horse', house(-far)); let most = 0, hard = 0, was = 0;
  go(300, { moveY: 1, buttons: B.sprint }, () => { hard = Math.max(hard, was - v.speed); was = v.speed; most = Math.max(most, v.speed); return most > 3 && v.speed < 0.3; });
  const gap = far - 0.12 + v.position[2] - outline.horse.front;
  assert.ok(most > (far > 20 ? 9 : 6), `it gallops: ${most}`);
  assert.ok(gap > -0.02 && gap < 1, `its nose is ${gap} m before the wall`);
  assert.ok(hard < 0.6, `it stops within strides, not at a blow: ${hard} m/s in one tick`);
  assert.ok(g.world.hp[0] === 120 && p.health === 100 && v.health >= 149, `${g.world.hp[0]} ${p.health} ${v.health}`);
});
test('along a wall it gallops on, and through a gate as well', () => {
  const along = ride('horse', { buildings: [building(wall([1.4, 1.5, -40], [0.12, 1.5, 60], { health: 120 }))] }); along.go(150, { moveY: 1, buttons: B.sprint });
  assert.ok(along.v.speed > 11, `along: ${along.v.speed}`);
  const gate = ride('horse', { buildings: [building(wall([-6, 1.5, -25], [5, 1.5, 0.12], { health: 120 }), wall([6, 1.5, -25], [5, 1.5, 0.12], { health: 120 }))] }); gate.go(150, { moveY: 1, buttons: B.sprint });
  assert.ok(gate.v.position[2] < -30, `gate: ${gate.v.position}`);
});
for (const look of [Math.PI, Math.PI / 2, -Math.PI / 2, 2.4]) test(`with its nose at a wall it comes round to where he looks: ${look.toFixed(1)}`, () => {
  const { v, go } = ride('horse', house(-20)); go(200, { moveY: 1 }); assert.ok(Math.abs(v.speed) < 0.5);
  const from = [...v.position]; go(90, { moveY: 1, yaw: look });
  assert.ok(off(v.yaw, look) < 0.5, `it stands at ${v.yaw} and should at ${look}`);
  assert.ok(Math.hypot(v.position[0] - from[0], v.position[2] - from[2]) > 1.5, 'and goes that way');
});
test('it stands still when nobody asks for anything', () => { const { v, go } = ride('horse'); go(60, { yaw: 2 }); assert.ok(Math.abs(v.yaw) < 1e-6 && Math.abs(v.speed) < 0.01); });

test('a second press on the way to the door does not send him back, but walking away does', () => {
  for (const leaves of [false, true]) {
    const g = new Game(config(3), { mission: arena({ start: [0, 0, 4], setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] } as never) }), p = g.s.players[0]; let seq = 0;
    const go = (n: number, f: object = {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); } };
    go(1, { buttons: B.use }); go(24); assert.ok(p.boards, 'he is on his way');
    if (leaves) { go(3, { moveX: -1 }); assert.ok(!p.boards); go(60); assert.equal(p.vehicle, null); }
    else { go(1, { buttons: B.use }); assert.ok(p.boards); go(150); assert.equal(p.vehicle, 0); }
  }
});
test('from 60 km/h a bus needs more road than a pickup, and neither stops like a toy', () => {
  const needs = (kind: VehicleId) => { const { v, go } = ride(kind); go(900, { moveY: 1 }, () => Math.abs(v.velocity[2]) >= 16.67); const z = v.position[2]; go(200, { moveY: -1 }, () => Math.abs(v.velocity[2]) < 0.3); return z - v.position[2]; };
  const pickup = needs('pickup'), bus = needs('bus');
  assert.ok(pickup > 12 && pickup < 18, `pickup ${pickup}`); assert.ok(bus > 21 && bus < 29, `bus ${bus}`);
});
test('a boat at full speed needs its own length and more to stop, however he asks for it, and drifts on without', () => {
  const needs = (f: object) => {
    const g = new Game(config(3), { mission: arena({ start: [0, 0, 0], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0] }] } as never) }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0, k = 0;
    p.vehicle = 0; v.occupants = [0]; p.stance = 'driving';
    const go = (n: number, f: object, until: () => boolean) => { for (k = 0; k < n && !until(); k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); } };
    go(400, { moveY: 1 }, () => v.speed > 12.5); assert.ok(v.speed > 12.4, `45 km/h: ${v.speed}`);
    const z = v.position[2]; go(600, f, () => v.speed < 0.3); return { far: z - v.position[2], s: k / 30 };
  };
  const back = needs({ moveY: -1 }), brake = needs({ buttons: B.crouch }), drifts = needs({}), says = JSON.stringify({ back, brake, drifts });
  assert.ok(back.far > 9 && back.far < 17, says); assert.ok(brake.far > 7 && brake.far < 17, says); assert.ok(drifts.far > 14 && drifts.far < 30 && drifts.far > back.far + 2, says);
});

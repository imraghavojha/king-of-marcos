// Who may shoot where he sits: a passenger, a rider and whoever steers a golf cart. In mission 15 a rider among riders had neither a cross nor a shot.
import assert from 'node:assert/strict';
import test from 'node:test';
import { canUseWeaponInSeat } from '../../src/shared/boards.ts';
import { Button as B, type VehicleId } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';
import { keys } from './driving/both.ts';

const seated = (kind: VehicleId, players = 1) => {
  const g = new Game(config(3, players), { mission: arena({ start: [kind === 'horse' || kind === 'dirtBike' ? 1.2 : 2.4, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never) }); let seq = 0;
  const go = (n: number, f: (i: number) => object, each = () => {}) => { for (let k = 0; k < n; k++) { seq++; for (let i = 0; i < players; i++) g.input(i, keys({ seq, ...f(i) })); g.tick(); each(); } };
  for (let i = 0; i < players; i++) { if (i) g.s.players[i].position = [2, 0, 0.6]; go(1, (j) => (j === i ? { buttons: B.use } : {})); for (let t = 0; t < 120 && g.s.players[i].vehicle === null; t++) go(1, () => ({})); }
  go(40, () => ({}));
  for (let i = 0; i < players; i++) assert.equal(g.s.players[i].vehicle, 0, `${kind}: ${i} sits`);
  return { g, go, v: g.s.vehicles[0] };
};
/** Rides straight on and shoots to the right meanwhile. */
const ride = (kind: VehicleId, who = 0, players = 1) => {
  const { g, go, v } = seated(kind, players), shots: { y: number; x: number; z: number }[] = [], yaw0 = v.yaw;
  let t = 0;
  go(60, (i) => ({ moveY: i === 0 ? 0.5 : 0, yaw: i === who ? -Math.PI / 2 : 0, buttons: i === who ? B.aim | (++t % 12 < 2 ? B.fire : 0) : 0 }), () => { for (const e of g.events) if (e.type === 'shot' && e.shooter === who) shots.push({ y: e.origin[1] - v.position[1], x: e.direction[0], z: e.direction[2] }); });
  return { g, v, shots, turned: Math.abs(v.yaw - yaw0) };
};
test('a rider and whoever steers a golf cart shoot to the side while they go straight on, from the height of their eyes', () => {
  for (const [kind, low, high] of [['horse', 2, 2.6], ['golfCart', 1.1, 1.6]] as const) {
    const { v, shots, turned } = ride(kind);
    assert.ok(shots.length >= 2, `${kind}: ${shots.length} shots`);
    for (const s of shots) { assert.ok(s.y > low && s.y < high, `${kind}: from ${s.y.toFixed(2)} m`); assert.ok(s.x > 0.95, `${kind}: to the right, ${s.x.toFixed(2)} ${s.z.toFixed(2)}`); }
    assert.ok(turned < 0.05, `${kind} turned by ${turned.toFixed(2)}`); assert.ok(Math.hypot(v.position[0], v.position[2]) > 2, `${kind} goes on`);
  }
});
test('at the wheel of a car, a bus or a dirt bike nobody shoots, and a passenger does', () => {
  for (const kind of ['pickup', 'bus', 'dirtBike'] as const) assert.equal(ride(kind).shots.length, 0, kind);
  assert.ok(ride('pickup', 1, 2).shots.length >= 2, 'the passenger');
  assert.ok(canUseWeaponInSeat(4, undefined), 'on foot');
});

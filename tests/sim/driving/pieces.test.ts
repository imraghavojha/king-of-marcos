// A dirt bike along the garden wall of mission 11 lost 28 km/h at every other joint, until it burned. And two boats side by side had their roofs in each other.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const mount = (kind: VehicleId, setup: object[], more: object = {}) => {
  const g = new Game(config(3), { mission: arena({ start: [kind === 'glassBoat' ? 0 : kind === 'dirtBike' || kind === 'horse' ? -1.2 : -1.8, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }, ...setup] } as never), ...more }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0;
  const go = (n: number, f: object = {}, each: () => unknown = () => {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); if (each()) return; } };
  return { g, v, p, go };
};
const pace = (v: { velocity: number[] }) => Math.hypot(v.velocity[0], v.velocity[2]);

for (const kind of ['dirtBike', 'pickup', 'golfCart', 'horse'] as const) for (const tall of [0.45, 1.5]) test(`a ${kind} scrapes along a wall ${tall * 2} m high made of pieces and is not stopped at their joints`, () => {
  const run = (pieces: number) => {
    const long = 75 / pieces, side = outline[kind].wide + 0.35, walls = Array.from({ length: pieces }, (_, i) => wall([side, tall, 6 - long * (2 * i + 1)], [0.2, tall, long], { health: 1e9 }));
    const { v, p, go } = mount(kind, [], { buildings: [building(...walls)] });
    go(1, { buttons: B.use }); for (let t = 0; t < 150 && (p.vehicle === null || v.settles); t++) go(1);
    assert.equal(p.vehicle, 0);
    go(240, { moveY: 1 }, () => pace(v) > 8);
    let was = pace(v), worst = 0, deep = 0; const health = v.health;
    go(110, { moveY: 1, moveX: kind === 'horse' ? 0 : 0.05, yaw: -0.05 }, () => {
      worst = Math.max(worst, was - pace(v)); was = pace(v);
      const o = outline[kind], c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      for (const end of [-o.front, o.back]) deep = Math.max(deep, v.position[0] + o.wide * c + end * s - (side - 0.2));
    });
    return { worst, deep, ends: pace(v), cost: health - v.health };
  };
  const whole = run(1), parts = run(50), says = JSON.stringify({ whole, parts });
  assert.ok(parts.worst < whole.worst + 0.7, says);
  assert.ok(parts.ends > whole.ends * 0.85, says);
  assert.ok(parts.cost < whole.cost + 8, says);
  assert.ok(parts.deep < 0.09, says);
});
for (const [name, x, z, yaw] of [['into its side', 0.6, -14, Math.PI / 2], ['past it, side by side', 2.85, -14, 0], ['past it the other way', -2.8, -14, Math.PI], ['bow against bow', 1, -14, Math.PI]] as const) test(`a boat driven ${name}: neither hull nor roof goes into the other`, () => {
  const { g, v, p, go } = mount('glassBoat', [{ vehicle: 'glassBoat', at: [x, 0, z], yaw }]), o = g.s.vehicles[1], w = outline.glassBoat.wide, l = 4.1;
  p.vehicle = 0; v.occupants = [0]; p.stance = 'driving';
  const deep = () => {
    const axes = (a: number) => [[Math.cos(a), -Math.sin(a)], [-Math.sin(a), -Math.cos(a)]], A = axes(v.yaw), C = axes(o.yaw), dx = o.position[0] - v.position[0], dz = o.position[2] - v.position[2]; let least = Infinity;
    for (const [i, k] of [...A, ...C]) { const r = (E: number[][]) => w * Math.abs(E[0][0] * i + E[0][1] * k) + l * Math.abs(E[1][0] * i + E[1][1] * k); least = Math.min(least, r(A) + r(C) - Math.abs(dx * i + dz * k)); }
    return least;
  };
  let most = -Infinity, met = name.startsWith('past'); go(300, { moveY: 1 }, () => { const d = deep(); most = Math.max(most, d); met ||= d > -0.75; });
  assert.ok(met, `they never meet: ${most}`); assert.ok(most < 0.12, `${most.toFixed(2)} m in each other`);
});

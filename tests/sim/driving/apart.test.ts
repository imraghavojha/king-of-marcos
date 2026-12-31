// Two cars never stay in each other, however they got there: a crash with the foot held down, a mission, or everybody got out.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import type { VehicleId, VehicleState } from '../../../src/shared/types.ts';
import { handling, outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const was = cars.on;
after(() => { cars.on = was; });
/** How deep two of them are in each other, seen from above: the least of the four ways out. */
export function deep(a: VehicleState, b: VehicleState) {
  const box = (v: VehicleState) => { const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), { front, back, wide } = outline[v.kind], mid = (back - front) / 2; return { x: v.position[0] + Math.sin(yaw) * mid, z: v.position[2] + Math.cos(yaw) * mid, axes: [[Math.sin(yaw), Math.cos(yaw), (front + back) / 2], [Math.cos(yaw), -Math.sin(yaw), wide]] }; };
  const A = box(a), C = box(b);
  let least = 99;
  for (const [x, z] of [...A.axes, ...C.axes]) {
    const half = (o: typeof A) => o.axes.reduce((n, [u, w, l]) => n + Math.abs(u * x + w * z) * l, 0);
    least = Math.min(least, half(A) + half(C) - Math.abs((A.x - C.x) * x + (A.z - C.z) * z));
  }
  return Math.max(0, least);
}
function two(a: VehicleId, b: VehicleId, at: { x: number; z: number; yaw: number }, { kmh = 0, both = true, walls = [] as ReturnType<typeof building>[] } = {}) {
  const g = new Game(config(2, 3), { mission: arena({ setup: [{ vehicle: a, at: [0, 0, 0] }, { vehicle: b, at: [at.x, 0, at.z], yaw: at.yaw }] } as never), buildings: walls } as never);
  const [p, q] = g.s.players, [v, o] = g.s.vehicles;
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [p.id];
  if (both) { q.vehicle = 1; q.stance = 'driving'; o.occupants = [q.id]; } else q.position = [60, 0, 60];
  v.speed = v.driveSpeed = kmh / 3.6;
  let seq = 0;
  const go = (ticks: number, f: object = {}) => { let most = 0; for (let t = 0; t < ticks; t++) { seq++; g.input(p.id, keys({ seq, ...f })); g.input(q.id, keys({ seq })); g.tick(); most = Math.max(most, deep(v, o)); } return most; };
  return { g, v, o, p, q, go };
}
for (const tyres of [false, true]) test(`${tyres ? 'on tyres' : 'as they are'}: whoever keeps his foot down after a crash does not go into the other car`, () => {
  cars.on = tyres;
  for (const kmh of [15, 40, 80]) for (const [name, at] of Object.entries({ side: { x: 0, z: -14, yaw: Math.PI / 2 }, nose: { x: 0.5, z: -14, yaw: Math.PI }, tail: { x: -0.6, z: -14, yaw: 0 }, corner: { x: 1.2, z: -14, yaw: 0.8 } })) for (const both of [true, false]) {
    const r = two('pickup', 'sedan', at, { kmh, both }), [x, z] = [r.o.position[0], r.o.position[2]], crash = r.go(75, { moveY: 1 });
    assert.ok(Math.hypot(r.o.position[0] - x, r.o.position[2] - z) > 0.1, `${name} at ${kmh}: they never met`);
    assert.ok(crash < 0.95, `${name} at ${kmh}: ${crash.toFixed(2)} m deep in the crash`);
    const after = r.go(90, { moveY: 1 });
    assert.ok(after < 0.3, `${name} at ${kmh}, ${both ? 'two drivers' : 'one'}: still ${after.toFixed(2)} m deep`);
  }
});
for (const tyres of [false, true]) test(`${tyres ? 'on tyres' : 'as they are'}: two that stand in each other come apart within a second, with nobody at the pedals and with nobody in them`, () => {
  cars.on = tyres;
  for (const [a, b] of [['pickup', 'sedan'], ['suburban', 'pickup'], ['sedan', 'suburban']] as [VehicleId, VehicleId][]) for (const at of [{ x: 0.7, z: 0.4, yaw: 0.2 }, { x: 0, z: -3, yaw: 1.2 }]) {
    const r = two(a, b, at);
    assert.ok(deep(r.v, r.o) > 0.5, `${a} and ${b}: only ${deep(r.v, r.o).toFixed(2)}`);
    r.go(30); assert.ok(deep(r.v, r.o) < 0.12, `${a} and ${b}: ${deep(r.v, r.o).toFixed(2)}`);
    const e = two(a, b, at);
    for (const p of [e.p, e.q]) { p.vehicle = null; p.stance = 'stand'; p.position = [50, 0, 50]; } e.v.occupants = []; e.o.occupants = [];
    e.go(30); assert.ok(deep(e.v, e.o) < 0.25, `empty ${a} and ${b}: ${deep(e.v, e.o).toFixed(2)}`);
    const [x, z] = [e.v.position[0], e.v.position[2]]; e.go(30); assert.ok(Math.hypot(e.v.position[0] - x, e.v.position[2] - z) < 0.02, `and then they stand: ${a} and ${b}, ${Math.hypot(e.v.position[0] - x, e.v.position[2] - z).toFixed(3)} m`);
  }
});
for (const tyres of [false, true]) test(`${tyres ? 'on tyres' : 'as they are'}: nobody is pushed into a wall by it: then the other one goes`, () => {
  cars.on = tyres;
  const r = two('pickup', 'sedan', { x: 1.2, z: 0, yaw: 0 }, { walls: [building(wall([-handling.pickup.width - 0.35, 1.5, 0], [0.3, 1.5, 9], { health: 1e6 } as never))] as never });
  r.go(45);
  assert.ok(deep(r.v, r.o) < 0.12, deep(r.v, r.o).toFixed(2)); assert.ok(r.v.position[0] > -0.06, `${r.v.position[0]}`); assert.ok(r.o.position[0] > 1.6);
});
test('two that ride side by side do not ride in each other', () => {
  const r = two('horse', 'horse', { x: 0.3, z: 0.5, yaw: 0.1 }); r.go(45);
  assert.ok(deep(r.v, r.o) < 0.12, `${deep(r.v, r.o).toFixed(2)} m deep`); assert.ok(Math.hypot(r.v.position[0], r.v.position[2]) < 1.2, 'nobody is thrown away');
  const s = two('horse', 'horse', { x: 1.6, z: 0, yaw: 0.35 }), most = s.go(90, { moveY: 1 });
  assert.ok(most < 0.25, `${most.toFixed(2)} m deep on the way`);
});

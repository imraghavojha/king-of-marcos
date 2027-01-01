// The third independent review, point 7: whoever jumped out of a car at speed stood outside it in the next picture, upright beside a door that was still shut, and the door opened behind him.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

const mount = (kind: VehicleId, speed: number) => {
  const g = new Game(config(3), { mission: arena({ start: [kind === 'dirtBike' || kind === 'horse' ? -1.2 : -1.8, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never) }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0;
  const go = (n: number, f: object = {}, each: () => unknown = () => {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); if (each()) return; } };
  go(1, { buttons: B.use }); for (let t = 0; t < 150 && (p.vehicle === null || v.settles); t++) go(1);
  assert.equal(p.vehicle, 0, kind);
  const pace = () => Math.hypot(v.velocity[0], v.velocity[2]);
  for (let t = 0; t < 900 && pace() < speed; t++) go(1, { moveY: 1 });
  assert.ok(pace() >= speed, `${kind} never goes ${speed} m/s`);
  return { g, v, p, go, pace };
};
/** Ticks from the key until he is out, and in how many of them everybody was told that his door is open. */
const leaves = ({ p, go }: ReturnType<typeof mount>, f: object = {}) => {
  let ticks = 0, told = 0; go(1, { buttons: B.use }, () => { ticks++; told += +(p.leaves === true); });
  go(40, f, () => { if (p.vehicle === null) return true; ticks++; told += +(p.leaves === true); });
  return { ticks, told, out: p.vehicle === null };
};
for (const kind of ['pickup', 'sedan', 'suburban'] as const) test(`${kind}: at speed the door opens first, in the tick of the key, and a quarter of a second later he is out and rolls`, () => {
  const m = mount(kind, 14), r = leaves(m);
  assert.ok(r.out && r.ticks >= 7 && r.ticks <= 9 && r.told === r.ticks, JSON.stringify(r));
  assert.ok(m.p.floored && m.p.leaves === undefined && m.g.s.counters['fall/bail'] === 1, 'he rolls, once');
});
test('a second press does not take it back, the sign is gone at once, and keys held down change nothing', () => {
  const m = mount('sedan', 14); m.go(1, { buttons: B.use }); m.go(1); assert.equal(m.p.use, null);
  m.go(1, { buttons: B.use, moveY: 1 }); m.go(8, { moveY: 1, moveX: 1 });
  assert.ok(m.p.vehicle === null && m.p.floored && m.p.leaves === undefined);
  m.go(120); assert.equal(m.p.vehicle, null);
});
test('slowly, and where there is no door, he is out in the tick of the key as before', () => {
  for (const [kind, speed] of [['sedan', 0], ['pickup', 3], ['dirtBike', 14], ['horse', 12]] as const) { const r = leaves(mount(kind, speed)); assert.ok(r.out && r.ticks === 1 && !r.told, `${kind} ${speed}: ${JSON.stringify(r)}`); }
});
test('a car that burns out or throws him in that quarter of a second leaves nothing behind', () => {
  const m = mount('sedan', 14); m.go(2, { buttons: B.use }); assert.equal(m.p.leaves, true);
  m.v.health = 0; m.go(20); assert.ok(m.p.leaves === undefined, 'nobody holds a door that is no more');
  const n = mount('sedan', 14); n.go(1, { buttons: B.use }); n.p.health = 1; n.go(20); assert.ok(n.p.vehicle === null && n.p.leaves === undefined);
});

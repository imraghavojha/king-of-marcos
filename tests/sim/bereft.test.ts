import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { poses } from '../../src/sim/roles.ts';
import { anim } from '../../src/sim/state.ts';
import { arena, building, config, wall } from './arenas.ts';

// In mission 8 one hit broke the plate under a row of seats, and twelve men went on sitting 2.2 m up in the air. Who has a pose is not asked about his floor.
const UP = 2.3;
function hall(setup: object[]) {
  const plate = (x: number) => wall([x, UP - 0.1, -8], [2, 0.1, 2], { kind: 'floor', build: 'slab', surface: 'concrete' });
  const g = new Game(config(3), { mission: arena({ setup: setup as never }), buildings: [building(plate(0), plate(8))] }), a = g.s.army, b = a.view, p = g.s.players[0];
  let n = 0;
  const tick = (k = 1) => { while (k--) { p.position[0] = p.position[2] = 0; p.health = 100; g.input(0, { seq: ++n, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); } };
  // As in the game: within a tick, either as a part of a falling wall or by a hit.
  const breaks = (hit = false) => { if (hit) g.world.settle = (fx) => { g.world.damage(fx, 0, 1e6, [0, -10, 0], [0, UP, -8]); }; g.s.falls.push({ at: 0, building: 6, panels: [0], seed: 1 }); };
  return { g, a, b, tick, breaks };
}
const man = (pose: string, x: number, more = {}) => ({ spawn: { unit: 'levy', count: 1, at: [x, UP, -8], pose, fixed: true, ...more } });

for (const [pose, hit] of [['sit', true], ['guard', false], ['work', true], ['spectate', false]] as const) test(`${pose}: the floor breaks ${hit ? 'by a hit' : 'with the wall'}, he falls, lies and gets up`, () => {
  const { g, a, b, tick, breaks } = hall([man(pose, 0)]);
  tick(3); assert.ok(Math.abs(b.y[0] - UP) < 0.05 && b.pose[0], `he starts on the plate, at ${b.y[0]}`);
  breaks(hit);
  let down = -1, last = b.y[0], still = 0;
  for (let t = 0; t < 45 && down < 0; t++) { tick(); if (b.y[0] < 0.05) down = t; else if (t > 1 && b.y[0] > last - 0.005) still++; last = b.y[0]; }
  assert.ok(down >= 0, `after 1.5 s he is still ${b.y[0].toFixed(2)} m up`); assert.equal(still, 0, 'he stops in the air');
  assert.ok(a.stun[0] > 0, 'he lands on his feet'); tick(75);
  assert.ok(a.hp[0] > 0 && !a.thrown[0] && !a.stun[0], 'he does not get up'); assert.equal(b.pose[0], pose === 'spectate' ? poses.indexOf('flee') : 0); if (pose === 'spectate') assert.equal(b.anim[0], anim.flee, 'he runs as one who gets up');
});
test('from a height that kills he does not get up', () => {
  const { g, a, b, tick, breaks } = hall([man('sit', 0)]); tick(3);
  // The ground below is further down than the plate was high.
  const at = g.world.groundHeight.bind(g.world); g.world.groundHeight = (x, z, top, only) => { const h = at(x, z, top, only); return h > 1 ? h : -6; };
  breaks(); tick(60); assert.equal(a.hp[0], 0); assert.ok(b.y[0] < -5.9, `he lies at ${b.y[0]}`);
});
test('a rider and a man with a great shield come down too', () => {
  for (const unit of ['cavalry', 'porter']) { const { g, b, tick, breaks } = hall([man('guard', 0, { unit })]); tick(3); assert.ok(b.y[0] > UP - 0.05); breaks(); tick(45); assert.ok(b.y[0] < 0.05, `${unit} still ${b.y[0].toFixed(2)} m up`); }
});
test('his mission poses him again in every tick, and he comes down all the same', () => {
  const { g, b, tick, breaks } = hall([man('patrol', 0)]); tick(3); breaks();
  for (let t = 0; t < 45; t++) { tick(); b.pose[0] = 8; g.s.army.passive[0] = 1; } assert.ok(b.y[0] < 0.05, `still ${b.y[0].toFixed(2)} m up`);
});
test('whom something else holds stays where he is', () => {
  // On the other plate, on a rope over the broken one, on a boat, on a ladder.
  const { g, a, b, tick, breaks } = hall([man('guard', 8), man('guard', 0), man('guard', 0.8), man('guard', -0.8)]); tick(3);
  const hung = [1, 2, 3].map((i) => (i === 1 ? (b.y[i] = UP + 1.2) : b.y[i])); a.deck[2] = 1; a.climb[3] = 1;
  breaks(); tick(1); assert.ok(b.pose[0] && Math.abs(b.y[0] - UP) < 0.05);
  [1, 2, 3].forEach((i, k) => assert.ok(b.pose[i] && !a.thrown[i] && Math.abs(b.y[i] - hung[k]) < 0.05, `man ${i} at ${b.y[i]}`));
});
test('a row falls as one and gets up one after the other', () => {
  const { a, b, tick, breaks } = hall([-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x) => man('sit', x))); tick(3); breaks(); const up = new Map<number, number>();
  for (let t = 0; t < 110; t++) { tick(); for (let i = 0; i < b.count; i++) if (t > 5 && !a.thrown[i] && !up.has(i)) up.set(i, t); }
  assert.equal(up.size, 6); assert.ok(new Set(up.values()).size >= 3, `they are up at ${[...up.values()].join(', ')}`);
});

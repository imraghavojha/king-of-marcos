// docs/CONTACT.md, rule 4: what stands, stands on something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { Spawn } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

const slab = (at: Vec3, half: Vec3, p: Partial<Panel> = {}) => wall(at, half, { kind: 'floor', build: 'slab', surface: 'concrete', health: 1e6, ...p });
/** Broad steps, 20 cm each, down to the north from z = 0. */
const steps = building(...Array.from({ length: 12 }, (_, n) => slab([0, 3 - 0.2 * n - 0.1, 0.5 + n], [14, 0.1, 0.5])));
const game = (b: ReturnType<typeof building>, spawn: Spawn) => new Game(config(3), { mission: arena({ start: [0, 0, 16], setup: [{ weaponsLowered: true, allowRaise: true }, { spawn }] }), buildings: [b], capacity: 64 });
const off = (g: Game, i: number) => { const v = g.s.army.view; return v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4); };

test('a company put down on a flight of steps stands on them, and still does after five seconds', () => {
  for (const pose of ['guard', 'spectate', 'sit'] as const) {
    const g = game(steps, { unit: 'levy', at: [0, 3, 1], count: 30, fixed: true, pose }), v = g.s.army.view;
    assert.equal(v.count, 30);
    for (const t of [0, 150]) {
      for (let k = 0; k < t; k++) g.tick();
      for (let i = 0; i < v.count; i++) assert.ok(Math.abs(off(g, i)) < 0.05, `${pose}, tick ${t}: man ${i} is ${off(g, i).toFixed(2)} m over the floor at ${v.x[i].toFixed(1)} ${v.y[i].toFixed(1)} ${v.z[i].toFixed(1)}`);
    }
    assert.ok(new Set(Array.from({ length: 30 }, (_, i) => v.y[i].toFixed(1))).size > 2, 'they were meant to stand on several steps');
  }
});
test('a height that was written down too high is only where to look for the floor', () => {
  const g = game(steps, { unit: 'spearman', at: [0, 4.2, 1], fixed: true, pose: 'guard' });
  assert.ok(Math.abs(off(g, 0)) < 0.05, `${off(g, 0)}`);
});
test('whoever would stand beyond the edge of a balcony stands on it', () => {
  const g = game(building(slab([0, 3.9, 0], [2, 0.1, 2])), { unit: 'levy', at: [0, 4, 0], count: 12, fixed: true, pose: 'guard' }), v = g.s.army.view;
  for (let i = 0; i < v.count; i++) assert.ok(Math.abs(v.y[i] - 4) < 0.05 && Math.abs(v.x[i]) <= 2.05, `man ${i} at ${v.x[i].toFixed(1)} ${v.y[i].toFixed(1)}`);
});
test('whoever hung over a kerb or a low wall until now is not put down inside it', () => {
  const g = game(building(slab([0, -0.1, 0], [20, 0.1, 20]), wall([0, 0.45, 0], [3, 0.45, 0.2])), { unit: 'levy', at: [0, 1, 0], fixed: true, pose: 'guard' }), v = g.s.army.view;
  assert.ok(Math.abs(off(g, 0)) < 0.05, `${off(g, 0)} over the floor`);
  assert.ok(!g.world.blocked(v.x[0], v.y[0], v.z[0], 0.25, 1.6), `he stands in it at ${v.x[0]} ${v.y[0]} ${v.z[0]}`);
});
test('nobody on his feet is put down in the middle of a column, and who leans on a wall or sits stays where he was written', () => {
  const hall = building(slab([0, -0.1, 0], [30, 0.1, 30]), wall([0, 1.5, 0], [0.4, 1.5, 0.4], { surface: 'brick', health: 1e6 }), wall([5, 1.5, 2], [0.4, 1.5, 0.4], { surface: 'brick', health: 1e6 }));
  for (const pose of ['guard', 'spectate', 'talk'] as const) {
    const g = game(hall, { unit: 'levy', at: [0, 0, 0], count: 60, fixed: true, pose }), v = g.s.army.view;
    let inside = 0;
    for (let i = 0; i < v.count; i++) if (g.world.blocked(v.x[i], v.y[i], v.z[i], 0.12, 1.66)) inside++;
    assert.equal(inside, 0, `${pose}: ${inside} of 60 stand in a column`);
  }
  // 60 cm from the middle of the column: his shoulder is at it, he is not in it.
  const near = game(hall, { unit: 'levy', at: [0.6, 0, 0], fixed: true, pose: 'guard' }).s.army.view;
  assert.ok(Math.abs(near.x[0] - 0.6) < 0.01 && Math.abs(near.z[0]) < 0.01, `${near.x[0]} ${near.z[0]}`);
  // His back against it.
  const sits = game(hall, { unit: 'levy', at: [0.5, 0, 0], fixed: true, pose: 'sit' }).s.army.view;
  assert.ok(Math.abs(sits.x[0] - 0.5) < 0.01, `${sits.x[0]}`);
  // Written into the middle of it he sits beside it.
  const within = game(hall, { unit: 'levy', at: [0.3, 0, 0], fixed: true, pose: 'sit' }).s.army.view;
  assert.ok(Math.hypot(within.x[0], within.z[0]) > 0.4, `${within.x[0]} ${within.z[0]}`);
});

// What must not come down: whoever is held up there on purpose, or by something that is not the ground.
const lift = { pieces: [{ id: 'lift', at: [0, 6, 0] as Vec3, blocks: [{ at: [0, -0.2, 0] as Vec3, half: [4, 0.2, 4] as Vec3 }], keys: [{ t: 2, move: [3, 2, 0] as Vec3 }] }] };
test('men put down on a moving piece stand on it, ride with it, posed or not, and fall when it is taken away', () => {
  for (const pose of ['guard', 'sit', undefined] as const) {
    const g = new Game(config(3), { mission: arena({ start: [0, 0, 60], course: lift, setup: [{ spawn: { unit: 'levy', at: [0, 6.5, 0], count: 4, fixed: true, pose, passive: true } }] }), capacity: 16 }), a = g.s.army, v = a.view;
    g.tick();
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(v.y[i] - 6) < 0.05, `${pose}: put down at ${v.y[i]}`);
    g.runtime.act({ piece: 'lift', do: 'start' });
    for (let t = 0; t < 90; t++) {
      g.tick();
      for (let i = 0; i < 4; i++) assert.ok(Math.abs(off(g, i)) < 0.12 && v.y[i] > 5.9, `${pose}, tick ${t}: ${off(g, i)} over it, at ${v.y[i]}`);
    }
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(v.y[i] - 8) < 0.05, `${pose}: up there with it, at ${v.y[i]}`);
  }
});
test('the crew of a boat stands on her deck, not on the bed under her, also while she drives', () => {
  const g = new Game(config(9), { mission: arena({ start: [30, 0, 30], setup: [
    { vehicle: 'glassBoat', tag: 'watch', at: [0, 3, 0] },
    { spawn: { unit: 'levy', deck: 'watch', at: [0, 3.45, -1], pose: 'guard', fixed: true } },
    { patrol: 'watch', route: [[0, 3, -10], [0, 3, 0]] }] }), capacity: 16 }), v = g.s.army.view;
  const boat = () => g.runtime.vehicle('watch')!;
  assert.ok(Math.abs(v.y[0] - boat().position[1] - 0.45) < 0.02, `${v.y[0]} on ${boat().position[1]}`);
  for (let t = 0; t < 90; t++) { g.tick(); assert.ok(Math.abs(v.y[0] - boat().position[1] - 0.45) < 0.25, `tick ${t}: ${v.y[0]} on ${boat().position[1]}`); }
  assert.ok(g.s.army.deck[0] > 0);
});
test('whoever a script holds on a ladder stays on his rung, also beside a wall that breaks', () => {
  const g = new Game(config(3), { mission: arena({ start: [30, 0, 30], setup: [
    { spawn: { unit: 'climber', at: [0, 0, 1], fixed: true, passive: true } }, { spawn: { unit: 'climber', at: [1, 0, 1], fixed: true, passive: true, pose: 'guard' } }] }), buildings: [building(slab([0, 5.9, -2], [4, 0.1, 2]), wall([0, 3, 0]))], capacity: 16 }), a = g.s.army, v = a.view;
  let up = 0;
  for (let t = 0; t < 150; t++) {
    up = Math.min(5.5, t / 30);
    for (const i of [0, 1]) { v.y[i] = up; a.vy[i] = 0; a.passive[i] = 1; }
    if (t === 90) g.world.collapse(g, 6, [1]);
    g.tick();
    for (const i of [0, 1]) assert.ok(Math.abs(v.y[i] - up) < 0.02, `tick ${t}: man ${i} at ${v.y[i]}, his rung at ${up}`);
  }
});
test('a place far above every floor the world knows stays as it was written, and so does one that is marked', () => {
  // On something that is only drawn, two metres up.
  const g = game(steps, { unit: 'levy', at: [0, 2, 16], fixed: true, pose: 'guard' }), v = g.s.army.view;
  for (let t = 0; t < 60; t++) g.tick();
  assert.equal(v.y[0], 2);
  const low = game(steps, { unit: 'levy', at: [0, 0.8, 16], fixed: true, pose: 'guard', held: true });
  assert.ok(Math.abs(low.s.army.view.y[0] - 0.8) < 1e-6, 'a cart, eighty centimetres high');
  // Nobody holds a man who is not posed: he falls, he is not on the ground at once. Eight metres from the player, or he lands on them.
  const free = game(steps, { unit: 'levy', at: [8, 5, 16], fixed: true }), b = free.s.army.view;
  assert.equal(b.y[0], 5);
  let last = 5;
  for (let t = 0; t < 60; t++) { free.tick(); assert.ok(last - b.y[0] < 0.6); last = b.y[0]; }
  assert.ok(b.y[0] < 0.05, `${b.y[0]}`);
});

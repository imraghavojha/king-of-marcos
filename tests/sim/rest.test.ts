import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import type { Spawn } from '../../src/sim/mission.ts';
import { wound } from '../../src/sim/combat.ts';
import { ASKS, heldAt } from '../../src/sim/rest.ts';
import { carryDeck } from '../../src/sim/water.ts';
import type { Car } from '../../src/sim/state.ts';
import { arena, building, config, wall } from './arenas.ts';

// Whoever is dead and has nothing under him falls until something holds him (src/sim/rest.ts).
const man = (at: Vec3): { spawn: Spawn } => ({ spawn: { unit: 'levy', at, fixed: true, passive: true } });
/** A floor of four by four metres, five metres up, and something far away. */
const slab = building(wall([10, 5, 0], [2, 0.1, 2], { kind: 'floor' }), wall([80, 1, 80]));

test('a man who dies where a script has him, five metres up, lies on the ground a second later, and the one who lives stays', () => {
  const g = new Game(config(), { mission: arena({ start: [30, 0, 30], setup: [man([0, 0, 0]), man([4, 0, 0])] }), capacity: 8, buildings: [slab] }), a = g.s.army, v = a.view;
  const hold = (i: number) => { v.y[i] = 5; a.vy[i] = 0; a.passive[i] = 1; };
  for (let t = 0; t < 30; t++) { g.tick(); hold(0); hold(1); }
  wound(g, 0, 999, [0, 2, 0], 'bullet');
  let down = 0, last = v.y[0];
  for (let t = 1; t <= 60; t++) {
    g.tick(); hold(1);
    assert.ok(v.y[0] <= last && last - v.y[0] < 0.4, `tick ${t}: from ${last} to ${v.y[0]}`);
    last = v.y[0];
    if (!down && last < 0.01) down = t;
  }
  // Five metres take 1.01 s.
  assert.ok(down >= 28 && down <= 33, `down after ${down} ticks`);
  assert.equal(v.y[1], 5);
  assert.equal(a.vy[0], 0);
});

test('the dead on a floor stay there until it goes, and then they come down too, all of them within half a second of each other', () => {
  const men = [9, 10, 11].flatMap((x) => [-1, 0, 1].map((z) => man([x, 5.1, z] as Vec3)));
  const g = new Game(config(), { mission: arena({ start: [30, 0, 30], setup: men }), capacity: 16, buildings: [slab] }), a = g.s.army, v = a.view;
  g.tick();
  for (let i = 0; i < v.count; i++) wound(g, i, 999, [0, 0, 0], 'bullet');
  for (let t = 0; t < 90; t++) g.tick();
  for (let i = 0; i < v.count; i++) assert.ok(Math.abs(v.y[i] - 5.1) < 0.02, `man ${i} lies at ${v.y[i]}`);
  g.world.collapse(g, 6, [0]);
  let gone = 0;
  for (let t = 0; t < 200 && !gone; t++) { g.tick(); if (heldAt(g, 10, 5.1, 0) < 1) gone = g.s.time; }
  assert.ok(gone, 'the floor has gone');
  for (let t = 0; t < ASKS + 32; t++) g.tick();
  for (let i = 0; i < v.count; i++) assert.ok(v.y[i] - heldAt(g, v.x[i], v.y[i], v.z[i]) < 0.02 && v.y[i] < 1, `man ${i} hangs at ${v.y[i]}`);
});

test('nobody lies across the top of a fence: he slides off it and lies clear of it on the ground, and one on a broad wall stays there', () => {
  // A palisade 1.2 m high and 16 cm wide, and a block of the same height and two metres wide.
  const fences = building(wall([0, 0.6, 0], [4, 0.6, 0.08], { kind: 'parapet' }), wall([0, 0.6, 12], [4, 0.6, 1]), wall([80, 1, 80]));
  for (const push of [0, 2, -2]) {
    const g = new Game(config(), { mission: arena({ start: [30, 0, 30], setup: [man([0, 0, 3]), man([2, 0, 3]), man([0, 0, 9])] }), capacity: 8, buildings: [fences] }), a = g.s.army, v = a.view;
    g.tick();
    [[0, 0], [2, 0.03], [0, 12]].forEach(([x, z], i) => { (v.x[i] = x), (v.y[i] = 2), (v.z[i] = z), wound(g, i, 999, [0, 0, 0], 'bullet'); });
    a.vz[0] = push;
    let last = [...v.z].slice(0, 3), most = 0;
    for (let t = 0; t < 90; t++) { g.tick(); for (let i = 0; i < 3; i++) most = Math.max(most, Math.abs(v.z[i] - last[i])); last = [...v.z].slice(0, 3); }
    for (const i of [0, 1]) assert.ok(v.y[i] < 0.02 && Math.abs(v.z[i]) > 0.35, `push ${push}: man ${i} lies at ${v.y[i].toFixed(2)}, ${v.z[i].toFixed(2)} m from the middle of the fence`);
    if (push) assert.equal(Math.sign(v.z[0]), Math.sign(push));
    assert.ok(Math.abs(v.y[2] - 1.2) < 0.02, `on the broad one: ${v.y[2]}`);
    assert.ok(most < 0.1, `${most} m in a tick`);
    for (let i = 0; i < 3; i++) assert.ok(a.aboard[i] === 0 && !a.vx[i] && !a.vz[i], `man ${i} has come to rest`);
  }
});

test('the dead go with a piece that moves, and fall when it is taken away under them', () => {
  const course = { pieces: [{ id: 'lift', at: [0, 6, 0] as Vec3, blocks: [{ at: [0, -0.2, 0] as Vec3, half: [4, 0.2, 4] as Vec3 }], keys: [{ t: 2, move: [3, 2, 0] as Vec3 }] }] };
  const g = new Game(config(), { mission: arena({ start: [30, 0, 30], course, setup: [man([0, 6, 0])] }), capacity: 8, buildings: [slab] }), a = g.s.army, v = a.view;
  g.tick();
  wound(g, 0, 999, [0, 0, 0], 'bullet');
  g.runtime.act({ piece: 'lift', do: 'start' });
  for (let t = 0; t < 100; t++) g.tick();
  assert.ok(Math.abs(v.x[0] - 3) < 0.1 && Math.abs(v.y[0] - 8) < 0.1, `he lies at ${v.x[0].toFixed(2)}, ${v.y[0].toFixed(2)}`);
  g.runtime.act({ piece: 'lift', do: 'remove' });
  for (let t = 0; t < 70; t++) g.tick();
  assert.ok(v.y[0] < 0.01, `he hangs at ${v.y[0]}`);
  assert.equal(a.aboard[0], 0);
});

test('whoever dies in a boat goes with the boat', () => {
  const g = new Game(config(), { mission: arena({ start: [30, 0, 30], setup: [man([0, 0, 0])] }), capacity: 8, buildings: [slab] }), a = g.s.army, v = a.view;
  const boat = { id: 0, kind: 'glassBoat', position: [0, 3, 0] as Vec3, rotation: [0, 0, 0, 1], velocity: [0, 0, 0], health: 300, yaw: 0, occupants: [] } as unknown as Car;
  a.deck[0] = 1;
  wound(g, 0, 999, [0, 0, 0], 'bullet');
  boat.position = [5, 3, 2];
  carryDeck(g, boat, 0, 0, 0);
  assert.deepEqual([v.x[0], v.z[0], +v.y[0].toFixed(2)], [5, 2, 3.45]);
});

test('what lies on a floor to be taken comes down with it, and what lies a hand above the ground stays as it was put', () => {
  const setup = [{ reward: 'huntingRifle' as const, at: [10, 5.1, 0] as Vec3 }, { reward: 'heal' as const, at: [0, 0.6, 20] as Vec3 }];
  const g = new Game(config(), { mission: arena({ start: [30, 0, 30], setup }), capacity: 8, buildings: [slab] }), [gun, box] = g.s.pickups;
  for (let t = 0; t < 60; t++) g.tick();
  assert.deepEqual([gun.position[1], box.position[1]], [5.1, 0.6]);
  g.world.collapse(g, 6, [0]);
  let last = gun.position[1];
  for (let t = 0; t < 240; t++) { g.tick(); assert.ok(last - gun.position[1] < 0.45, `from ${last} to ${gun.position[1]} in one tick`); last = gun.position[1]; }
  assert.ok(last - heldAt(g, 10, last, 0) < 0.02 && last < 1, `the rifle hangs at ${last}`);
  assert.equal(box.position[1], 0.6);
});

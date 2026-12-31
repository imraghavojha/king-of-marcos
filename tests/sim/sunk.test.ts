import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

// A guard of mission 16 stood still for two seconds with his feet 35 cm in the edge of a slab. With his first step he came up onto it. Whoever stands takes no step.
const slab = (top: number) => building(wall([0, top / 2, -4], [2, top / 2, 2], { kind: 'floor', build: 'concrete', surface: 'concrete' } as never));
const game = (top: number, pose = false) => {
  const g = new Game(config(3), { buildings: [slab(top)], mission: arena({ setup: [{ spawn: { unit: 'spearman', count: 1, at: [0, top, -4], fixed: true, ...(pose && { pose: 'sit' }) } }] as never }) });
  let n = 0; return { g, a: g.s.army, b: g.s.army.view, tick: () => { g.s.players[0].health = 100; g.input(0, { seq: ++n, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); } };
};
test('whoever stands still in the edge of a low slab comes up onto it, a hand’s breadth at a time', () => {
  const { g, a, b, tick } = game(0.35);
  tick(); tick(); assert.ok(Math.abs(g.world.groundHeight(0, -4, 0.41) - 0.35) < 0.01, 'there is a slab');
  b.x[0] = 0; b.z[0] = -4; b.y[0] = 0; a.vy[0] = 0; a.passive[0] = 1;
  let leap = 0, was = 0; for (let t = 0; t < 20; t++) { tick(); leap = Math.max(leap, Math.abs(b.y[0] - was)); was = b.y[0]; }
  assert.ok(Math.abs(b.y[0] - 0.35) < 0.02, `after 20 ticks he is at ${b.y[0].toFixed(2)}`); assert.ok(leap < 0.15, `${leap.toFixed(2)} m in one tick`);
});
test('whom a mission tells his place in every tick stays there, and does not go up and down', () => {
  const { b, a, tick } = game(0.35); tick(); tick();
  let moves = 0; for (let t = 0; t < 40; t++) { b.x[0] = 0; b.z[0] = -4; b.y[0] = 0; a.vy[0] = 0; a.passive[0] = 1; tick(); if (t > 6 && b.y[0] > 0.02) moves++; }
  assert.equal(moves, 0);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

// A crossbowman who came over a breastwork took aim before he was down, and hung 1.2 m over the ground until he had shot. Whoever falls, falls.
gait.on = true;
for (const unit of ['crossbowman', 'levy'] as const) for (const draws of [true, false]) test(`${unit}, ${draws ? 'who draws while he falls' : 'who could strike while he falls'}, comes down without a stop`, () => {
  const g = new Game(config(3), { mission: arena({ setup: [{ spawn: { unit, count: 1, at: [0, 0, unit === 'levy' ? -1.6 : -9] } }] as never }) }), p = g.s.players[0], a = g.s.army, b = a.view;
  const tick = (n: number) => { p.position[0] = p.position[2] = 0; p.health = 100; g.input(0, { seq: n, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); };
  tick(1); tick(2); b.y[0] = 1.3; a.vy[0] = -0.6; a.delay[0] = 0; if (draws) { a.wind[0] = a.windup[0] = 40; a.target[0] = p.id; }
  let last = b.y[0], still = 0, down = -1; for (let t = 0; t < 45 && down < 0; t++) { tick(3 + t); if (b.y[0] < 0.05) down = t; else if (b.y[0] > last - 0.005) still++; last = b.y[0]; }
  assert.ok(down >= 0, `after 1.5 s he is still ${b.y[0].toFixed(2)} m up, wind ${a.wind[0]}`); assert.ok(still <= 1, `${still} ticks without falling`); assert.ok(down <= 24, `takes ${down} ticks for 1.3 m`);
});
// A pontoon, a rope, a raft of a mission: the world has no floor there, and the mission puts him back in every tick. He is not falling.
test('whoever a mission holds over nothing aims and shoots, and once it lets go he falls', () => {
  const g = new Game(config(3), { mission: arena({ setup: [{ spawn: { unit: 'crossbowman', count: 1, at: [0, 0, -9] } }] as never }) }), p = g.s.players[0], a = g.s.army, b = a.view; let n = 0, drew = 0, shot = 0;
  const tick = () => { p.position[0] = p.position[2] = 0; p.health = 100; g.input(0, { seq: ++n, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); };
  const [x, z] = [b.x[0], b.z[0]];
  for (let t = 0; t < 600 && !shot; t++) { const was = a.wind[0]; b.x[0] = x; b.y[0] = 1.3; b.z[0] = z; a.vx[0] = a.vy[0] = a.vz[0] = 0; tick(); drew = Math.max(drew, a.wind[0]); if (was === 1 && !a.wind[0]) shot = t; }
  assert.ok(drew > 10, `he never drew, at most ${drew}`); assert.ok(shot, 'he never shot');
  for (let t = 0; t < 600 && a.wind[0] < 10; t++) { b.x[0] = x; b.y[0] = 1.3; b.z[0] = z; a.vx[0] = a.vy[0] = a.vz[0] = 0; tick(); }
  assert.ok(a.wind[0] >= 10); let down = -1; for (let t = 0; t < 45 && down < 0; t++) { tick(); if (b.y[0] < 0.05) down = t; }
  assert.ok(down >= 0 && down <= 26, `lets go while he draws: ${down} ticks for 1.3 m, y ${b.y[0].toFixed(2)}`);
});

// A car that somebody drives comes along a row of soldiers: they step away from its side before it touches them. Who stands in the middle of its way is hit as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cars } from '../../../src/shared/solid.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

cars.on = true;
/** Eight men along the way, their middles `beside` metres from its side. Metres each had left when the car was level with him, and whether he stepped away, was hurt or thrown. */
function row(beside: number, speed: number) {
  const off = handling.pickup.width + beside, from = speed + 4, setup = [{ vehicle: 'pickup', at: [0, 0, from], tag: 'car' }, ...Array.from({ length: 8 }, (_, k) => ({ spawn: { unit: 'levy', at: [(k % 2 ? 1 : -1) * off, 0, -k * 1.5], count: 1, group: 'row' + k, pose: 'guard' } }))];
  const g = new Game(config(3), { mission: arena({ setup: setup as never }) }), v = g.s.vehicles[0], a = g.s.army, b = a.view; g.tick(); g.s.players[0].position = [60, 0, 60]; v.occupants = [9]; g.s.counters[`car/off/${v.id}`] = -60; const hp = Array.from(a.hp.slice(0, b.count)), least = Array(b.count).fill(9), steps = Array(b.count).fill(0); let z = from;
  for (let t = 0; t < ((from + 18) / speed) * 30; t++) {
    z -= speed / 30; const settle = g.world.settle; g.world.settle = () => { g.world.settle = settle; }; Object.assign(v, { position: [0, 0, z + speed / 30], yaw: 0, rotation: [0, 0, 0, 1], speed, health: 300, driveSpeed: speed, velocity: [0, 0, -speed] }); const was = Array.from(b.x.slice(0, b.count)); g.tick();
    for (let i = 0; i < b.count; i++) { if (Math.abs(b.z[i] - v.position[2]) < handling.pickup.length) least[i] = Math.min(least[i], Math.abs(b.x[i] - v.position[0]) - handling.pickup.width); steps[i] = Math.max(steps[i], Math.abs(b.x[i] - was[i])); }
  }
  const stands = Array.from({ length: b.count }, (_, i) => b.anim[i]); return { stands, least, steps, hurt: hp.map((h, i) => a.hp[i] < h), aside: g.s.counters['car/aside'] ?? 0, thrown: g.s.counters['car/threw'] ?? 0 };
}
for (const speed of [4, 9, 14]) test(`${speed} m/s along a row of men: everybody has stepped off its side`, () => {
  const r = row(0.3, speed); assert.ok(r.aside >= 7, `${r.aside} of 8 step aside`); assert.ok(r.least.every((d) => d > 0.42), `left between them: ${r.least.map((d) => d.toFixed(2))}`); assert.ok(r.steps.every((s) => s < 0.2), `a step of ${Math.max(...r.steps).toFixed(2)} m in one tick is no step`); assert.ok(r.hurt.every((h) => !h), 'somebody is hurt'); assert.ok(r.stands.every((a) => a !== 1), 'his legs walk on while he stands');
});
test('who stands before its middle is hit', () => { const r = row(-0.9, 14); assert.ok(r.hurt.filter(Boolean).length + r.thrown >= 5, `${r.hurt.filter(Boolean).length} of 8 are hurt, ${r.thrown} thrown`); });
test('a metre away nobody moves for it', () => { const r = row(1.4, 9); assert.equal(r.aside, 0); });

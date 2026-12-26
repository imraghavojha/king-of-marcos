// A rider's blow lands while his horse is beside the man, and what it does goes the way he rides (sim/lance.ts). SAY=1 prints every ride.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import type { BodyEvent, InputFrame } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

gait.on = true;
interface Ride { hit: boolean; warned: number; along: number; off: number; far: number; soon: number; fell: boolean; speed: number; hurt: number }
/** One rider from `deg`, by his own wits, until he has struck once and the man is at rest again. */
function ride(deg: number, seed: number, walk: (raised: number) => Partial<InputFrame> = () => ({})): Ride {
  const a0 = deg * Math.PI / 180, g = new Game(config(seed), { mission: arena({ day: 10, setup: [{ spawn: { unit: 'cavalry', count: 1, at: [Math.sin(a0) * (18 + seed * 1.7), 0, Math.cos(a0) * (18 + seed * 1.7)], fixed: true } }] }) }), a = g.s.army, b = a.view, p = g.s.players[0], out: Ride = { hit: false, warned: 0, along: 9, off: 180, far: 0, soon: -1, fell: false, speed: 0, hurt: 0 };
  let raised = 0, seq = 1, from: number[] = [], at = -1;
  for (let t = 0; t < 400; t++) {
    const was = p.health, up = a.wind[0] > 0; raised = up ? raised + 1 : 0; g.input(0, { seq: seq++, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...walk(raised) }); const x = p.position[0], z = p.position[2], e = g.tick().events;
    if (at < 0 && up && !a.wind[0]) { // his arm came down
      const v = Math.hypot(a.goX[0], a.goZ[0]) || 1; at = t; out.warned = raised; out.speed = v; out.along = ((x - b.x[0]) * a.goX[0] + (z - b.z[0]) * a.goZ[0]) / v; out.hit = p.health < was; out.hurt = was - p.health; if (!out.hit) return out;
      const told = e.filter((q): q is BodyEvent => q.type === 'body' && !!q.player).at(-1); if (told) { out.fell = told.what === 'fall'; const l = Math.hypot(told.push[0], told.push[2]) || 1; out.off = Math.acos(Math.max(-1, Math.min(1, (told.push[0] * a.goX[0] + told.push[2] * a.goZ[0]) / v / l))) * 57.3; } from = [x, z];
    }
    if (at >= 0) { const d = Math.hypot(p.position[0] - from[0], p.position[2] - from[1]); out.far = Math.max(out.far, d); if (out.soon < 0 && d > 0.05) out.soon = t - at; if (t > at + 40) return out; }
  }
  return out;
}
test('the lance lands while the horse is beside him, and throws him the way it runs', () => {
  const rows = [0, 40, 90, 135, 180, 220, 270, 320].map((deg, i) => ({ deg, ...ride(deg, i + 1) })); if (process.env.SAY) for (const r of rows) console.log(JSON.stringify(r, (_k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
  const hits = rows.filter((r) => r.hit); assert.ok(hits.length >= 6, `only ${hits.length} of ${rows.length} hit somebody who stands`);
  for (const r of hits) {
    assert.ok(r.warned >= 14, `from ${r.deg}: a warning of ${r.warned} ticks`); assert.ok(r.along > -0.9 && r.along < 1.7, `from ${r.deg}: he is ${r.along.toFixed(2)} m before the saddle`); assert.ok(r.off < 45, `from ${r.deg}: the push is ${r.off.toFixed(0)} degrees off the ride`); assert.ok(r.soon >= 0 && r.soon <= 1, `from ${r.deg}: he moves ${r.soon} ticks later`);
    if (r.speed > 7) { assert.ok(r.fell, `from ${r.deg}: at ${r.speed.toFixed(1)} m/s he stays on his feet`); assert.ok(r.far > 2.2 && r.far < 3.9, `from ${r.deg}: thrown ${r.far.toFixed(2)} m`); }
  }
});
test('whoever steps aside in time is not hit by it', () => {
  let was = 0, now = 0; for (const [i, deg] of [0, 90, 180, 270].entries()) { if (ride(deg, i + 1).hit) was++; for (const x of [1, -1]) if (ride(deg, i + 1, (raised) => (raised > 5 ? { [i % 2 ? 'moveY' : 'moveX']: x } : {})).hit) now++; }
  if (process.env.SAY) console.log('stands', was, 'of 4, steps aside', now, 'of 8'); assert.ok(now <= 5, `${now} of 8 hit all the same`);
});

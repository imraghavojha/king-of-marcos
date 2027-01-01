// The second independent review: at 71 to 79 km/h a motorbike went through a horse with its rider and lost 8 km/h, and through thirty soldiers, 79 to 34 km/h, and nobody fell off.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

function into(kmh: number, men: { at: [number, number, number]; mounted?: true }[]) {
  const g = new Game(config(4, 1), { mission: arena({ setup: [{ vehicle: 'dirtBike', at: [0, 0, 0] }] } as never) }), v = g.s.vehicles[0], p = g.s.players[0], a = g.s.army;
  for (const m of men) g.runtime.act({ spawn: { unit: 'levy', count: 1, at: m.at, fixed: true, pose: 'guard' } });
  for (const [i, m] of men.entries()) if (m.mounted) a.view.flags[i] |= 8;
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  let off = -1, lay = 0, least = 99;
  for (let t = 0; t < 120; t++) { g.input(0, keys({ seq: t + 1, moveY: off < 0 ? 1 : 0 })); g.tick(); if (off < 0) least = Math.min(least, Math.hypot(...v.velocity) * 3.6); if (off < 0 && p.vehicle === null) off = t; if (p.floored) lay++; }
  return { off, lay, health: p.health, least };
}
test('into a horse with its rider: he is thrown off, hurt, and lives', () => {
  for (const kmh of [45, 75]) { const r = into(kmh, [{ at: [0, 0, -14], mounted: true }]); assert.ok(r.off >= 0 && r.lay > 10 && r.health < 95 && r.health > 30, `${kmh}: ${JSON.stringify(r)}`); }
});
test('into thirty soldiers: he does not get through them on his bike', () => {
  const men = Array.from({ length: 30 }, (_, i) => ({ at: [((i % 5) - 2) * 0.8, 0, -14 - Math.floor(i / 5) * 1.3] as [number, number, number] })), r = into(79, men);
  assert.ok(r.off >= 0 && r.lay > 10 && r.health < 95 && r.health > 30, JSON.stringify(r));
});
test('one man at a trot does not throw him', () => { const r = into(25, [{ at: [0, 0, -10] }]); assert.ok(r.off < 0 && r.health === 100, JSON.stringify(r)); });

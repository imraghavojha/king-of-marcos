// The third independent review: a horse at 47 km/h into a rider of the enemy stops dead, and nobody falls. Half a ton that meets half a ton goes down, and who sat on it flies.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

/** `yaw`: how the other one stands across his way, `aside`: metres he is beside it, `rides`: metres a second at which it goes the same way. */
export function joust(kmh: number, yaw = Math.PI / 2, aside = 0) {
  const g = new Game(config(4, 1), { mission: arena({ setup: [{ vehicle: 'horse', at: [aside, 0, 0] }] } as never) }), v = g.s.vehicles[0], p = g.s.players[0], a = g.s.army;
  g.runtime.act({ spawn: { unit: 'cavalry', count: 1, at: [0, 0, -12], fixed: true, yaw } } as never); a.passive[0] = 1; a.view.yaw[0] = yaw;
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  const out = { off: -1, lay: 0, flew: 0, down: 0, up: -1, struck: 0, hp: a.hp[0], left: 0, health: 0, horse: 0 }; let from = 0;
  for (let t = 0; t < 240; t++) {
    a.herd[0] = 1; g.input(0, keys({ seq: t + 1, moveY: out.off < 0 ? kmh / 47 : 0 })); g.tick();
    if (out.off < 0 && p.vehicle === null) { out.off = t; from = p.position[2]; }
    if (p.floored) out.lay++;
    if (v.fell) out.down++; else if (out.down && out.up < 0) out.up = t;
    if (out.off >= 0) out.flew = Math.max(out.flew, from - p.position[2]);
  }
  out.left = a.hp[0]; out.health = p.health; out.horse = v.health;
  return out;
}
for (const [name, yaw] of [['its flank', Math.PI / 2], ['its nose', Math.PI], ['from behind', 0]] as const) test(`at a gallop into ${name}: both horses go down, both riders fly, and his own horse gets up again`, () => {
  const r = joust(47, yaw);
  assert.ok(r.off >= 0 && r.lay > 10 && r.flew > 2, 'he flies: ' + JSON.stringify(r)); assert.ok(r.health > 30 && r.health < 100, 'it hurts: ' + JSON.stringify(r));
  assert.ok(r.left <= 0, 'the other one is down: ' + JSON.stringify(r)); assert.ok(r.down > 20 && r.up > 0 && r.horse > 0, 'his horse falls and gets up: ' + JSON.stringify(r));
});
test('at a trot nobody falls', () => { const r = joust(14); assert.ok(r.off < 0 && !r.down && r.left > 0 && r.health === 100, JSON.stringify(r)); });

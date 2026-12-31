import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import type { InputFrame } from '../../../src/shared/types.ts';
import { shapeOf } from '../../../src/shared/vehicle.ts';
import { arena, config } from '../arenas.ts';

/** How near he gets to its middle, walking straight at it from this side. */
function near(health: number, side: number) {
  const g = new Game(config(3), { mission: arena({ start: [side * 3, 0, 0], setup: [{ vehicle: 'dirtBike', at: [0, 0, 0], tag: 'bike' }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
  v.health = health; let least = 9;
  for (let t = 0; t < 90; t++) { g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw: (side * Math.PI) / 2, pitch: 0, buttons: 0, weaponSlot: 0 } as InputFrame); g.tick(); v.health = health; least = Math.min(least, Math.abs(p.position[0]) + (Math.sign(p.position[0]) === side ? 0 : -9)); }
  return least;
}
test('a broken dirt bike lies on its side, and is as wide there as it is drawn', () => {
  for (const side of [-1, 1]) {
    const whole = near(100, side), broken = near(0, side);
    assert.ok(Math.abs(whole - (0.36 + 0.28)) < 0.05, `whole: ${whole.toFixed(2)} from side ${side}`);
    assert.ok(Math.abs(broken - (shapeOf({ kind: 'dirtBike', health: 0 }).wide + 0.28)) < 0.05, `broken: ${broken.toFixed(2)} from side ${side}`);
  }
});

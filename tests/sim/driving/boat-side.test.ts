// From the shore or the water into a boat: over its side with his hands. He used to be put to its helm and rose through its bottom.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

for (const [name, at] of Object.entries({ 'its left side': [-2.6, 0, 0.5], 'its right side': [2.7, 0, -1], 'slantwise behind it': [2.4, 0, 2.6], 'close to it': [-1.9, 0, -2] }) as [string, Vec3][])
  for (const yaw of [0, 2.2]) test(`into a boat from ${name}, turned by ${yaw}: over the side and not through it`, () => {
    const s = Math.sin(yaw), c = Math.cos(yaw), out = (x: number, z: number): Vec3 => [x * c + z * s, 0, z * c - x * s];
    const g = new Game(config(3, 1), { mission: arena({ start: out(at[0], at[2]), setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0];
    let seq = 0, leap = 0, top = 0, through = 0, ticks = 0, last: Vec3 = [...p.position];
    const tick = (buttons = 0) => { g.input(0, { seq: ++seq, buttons, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }); g.tick(); };
    for (let t = 0; t < 5; t++) tick();
    assert.equal(p.use, 'drive');
    for (; ticks < 120 && p.vehicle === null; ticks++) {
      last = [...p.position]; tick(ticks ? 0 : B.use);
      if (p.vehicle !== null) break;
      leap = Math.max(leap, Math.hypot(...p.position.map((q, i) => q - last[i])));
      top = Math.max(top, p.position[1] - v.position[1]);
      const x = p.position[0] - v.position[0], z = p.position[2] - v.position[2], right = Math.abs(x * c - z * s), ahead = Math.abs(x * s + z * c);
      if (right < 1.4 && ahead < 4.6 && p.position[1] < v.position[1] + 0.3) through++;
    }
    assert.equal(p.vehicle, 0, `after ${ticks} ticks at ${p.position}, ${p.stance}`);
    assert.ok(ticks > 10 && ticks < 75 && leap < 0.3 && top > 0.6 && !through, `${ticks} ticks, ${leap.toFixed(2)} m in one, ${top.toFixed(2)} m up, ${through} in the hull`);
  });

// Mission 16: after a slide off the bank one landed under the walk behind the wall. The only way out was up over a beam 1.2 m high, and a player lay there for 200 s.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('16-first-day'), g = new Game({ mission: '16-first-day', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0];
for (let t = 0; t < 30; t++) g.tick();

test('whoever has slid in under the walk behind the wall comes out again by following the marker, without a jump', () => {
  const out: string[] = [];
  // Just behind the beam one slides in over, and on the old boards behind that.
  for (const [x, y, z] of [[-318.6, -5.9, 46.65], [-318.3, -5.9, 46.65], [-318.5, -5.6, 47.4], [-318, -5.6, 47.6], [-318.2, -5.6, 49]]) {
    Object.assign(p, { position: [x, y, z], velocity: [0, 0, 0], stance: 'crouch', health: 100 });
    delete p.floored; delete p.stunt;
    let t = 0;
    for (; t < 300 && p.position[2] > 45.8; t++) {
      const to = g.s.objective?.target ?? [x, 0, 43];
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
    }
    if (t >= 300) out.push(`${x}, ${z}: still at ${p.position.map((v) => v.toFixed(1))}`);
  }
  assert.deepEqual(out, []);
});

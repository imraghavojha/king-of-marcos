// Mission 12: the ditch beside the front steps was filled but for its last metre and a half. Whoever walked along the front fell into that, and no direction led out of it, not even with a jump.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('12-quiet-floor'), g = new Game({ mission: '12-quiet-floor', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0];
g.tick();

test('whoever walks along the front to the steps does not fall into a hole he cannot leave', () => {
  const out: string[] = [];
  let over = 0;
  for (const [x, z] of [[-373.4, 28], [-373.4, 28.1], [-371.8, 28], [-371.8, 28.2], [-371.8, 29], [-371.8, 30]]) for (const jump of [0, 4]) {
    Object.assign(p, { position: [x, -2.2, z], velocity: [0, 0, 0], stance: 'stand', health: 100 });
    let low = 0;
    // East along the wall, over the place, and on down the steps.
    for (let t = 0; t < 120 && p.position[0] < -368.5; t++) {
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: t % 20 === 5 ? jump : 0 });
      g.tick();
      if (p.position[0] > -371.4 && p.position[0] < -370) over++;
      if (p.position[0] < -370) low = Math.min(low, p.position[1]);
    }
    if (low < -2.75) out.push(`${x}, ${z}, jump ${jump}: at ${p.position.map((v) => v.toFixed(1))}, as low as ${low.toFixed(2)}`);
  }
  assert.ok(over > 20, `only ${over} ticks over the place`);
  assert.deepEqual(out, []);
});

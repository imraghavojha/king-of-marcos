import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { arena, building, config, wall } from './arenas.ts';

test('whoever squeezes past does not shove a man away from his work', () => {
  // A passage of 1.6 m, one at work in the middle of it, and one who is after the player behind it. He used to be shoved half a metre.
  for (const seed of [3, 4]) {
    const g = new Game(config(seed), { capacity: 8, buildings: [building(wall([-0.9, 1.5, 0], [0.1, 1.5, 3])), building(wall([0.9, 1.5, 0], [0.1, 1.5, 3]))], mission: arena({ start: [0, 0, 7], setup: [{ spawn: { unit: 'levy', at: [0, 0, 0], fixed: true } }, { spawn: { unit: 'levy', at: [0, 0, -2], fixed: true } }] }) }),
      a = g.s.army, v = a.view;
    g.tick();
    v.x[0] = v.z[0] = 0;
    let most = 0, came = -9;
    for (let t = 0; t < 400; t++) {
      g.s.players[0].health = 100;
      a.calm[0] = 1; a.steady[0] = 4e9; v.pose[0] = 8; v.anim[0] = anim.operate;
      g.tick();
      most = Math.max(most, Math.hypot(v.x[0], v.z[0]));
      came = Math.max(came, v.z[1]);
    }
    assert.ok(came > 3, `the other one gets past him: ${came.toFixed(1)}`);
    assert.ok(most < 0.05, `he is ${most.toFixed(2)} m from his work`);
  }
});

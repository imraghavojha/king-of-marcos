import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { run } from '../../src/sim/nerve.ts';
import { arena, building, config, wall } from './arenas.ts';

test('whoever runs into a corner gives up there, and does not run on the spot', () => {
  const pen = [wall([0, 1.5, -13], [2, 1.5, 0.2], { health: 1e9 }), wall([-2, 1.5, -10], [0.2, 1.5, 3], { health: 1e9 }), wall([2, 1.5, -10], [0.2, 1.5, 3], { health: 1e9 })];
  for (const seed of [1, 2, 3]) {
    const g = new Game(config(seed), { capacity: 16, buildings: [building(...pen)], mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -11], yaw: Math.PI, fixed: true } }] }) }),
      a = g.s.army, v = a.view, p = g.s.players[0];
    let spot = 0, worst = 0, cowers = 0, x = v.x[0], z = v.z[0];
    for (let t = 0; t < 600; t++) {
      p.health = 100;
      p.position = [0, 0, -5];
      if (t === 5) run(g, 0, 500);
      g.tick();
      const name = ANIMS[v.anim[0]];
      if (Math.hypot(v.x[0] - x, v.z[0] - z) > 0.4) [x, z, spot] = [v.x[0], v.z[0], 0];
      // In one go: between two attempts he gives up.
      if (name === 'flee') worst = Math.max(worst, ++spot);
      else spot = 0;
      if (name === 'cower') cowers++;
    }
    assert.ok(worst < 75, `${seed}: ran on the spot for ${worst} ticks`);
    assert.ok(cowers > 60, `${seed}: gave up for ${cowers} ticks`);
  }
});

import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Stand on the actual paving, platform or sill and use the button.
// Activating a prop directly would miss a floor intercepting the reach.
for (const [mission, act, id, x, z, ticks] of [
  // As far from the bar and as far to its side as before it was moved into its doorway.
  ['02-toll-road', 'strip', 'bar', 2388.94, -358.8, 42],
  ['05-still-water', 'hall', 'key', 849.59, -549.45, 6],
  ['10-epiphany', 'court', 'nails', -159.9, 724.23, 155],
] as const) test(mission + ' can reach ' + id + ' from the built floor', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, act, seed: 1, players }, (await levelFor(mission))());
  const { game: g } = s, p = g.s.players[0];
  if (id === 'nails') g.s.counters['mo/done'] = 0;
  const prop = g.runtime.prop(id)!;
  const y = g.world.groundHeight(x, z, prop.position[1] + 0.1);
  assert.ok(!g.world.blocked(x, y + 0.1, z, 0.25, 1.55));
  p.vehicle = null;
  p.stance = 'stand';
  for (let i = 0; i < ticks && !g.runtime.used(id); i++) {
    p.position = [x, y, z];
    p.velocity = [0, 0, 0];
    p.health = 100;
    s.step([{ seq: s.tick + 1, moveX: 0, moveY: 0, yaw: Math.atan2(x - prop.position[0], z - prop.position[2]), pitch: 0, weaponSlot: 0, buttons: i ? Button.use : 0 }]);
  }
  assert.ok(g.runtime.used(id), id + ' at ' + prop.position + ' from ' + [x, y, z]);
});

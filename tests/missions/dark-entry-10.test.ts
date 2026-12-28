import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { pictured } from '../../src/sim/director.ts';
import { dark } from '../../content/missions/10-epiphany/dark.ts';

test('a blocked side street cannot put the next man on the lit side of the wall', async () => {
  const g = new Game({ mission: '10-epiphany', seed: 3, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('10-epiphany'))());
  const p = g.s.players[0], v = g.s.army.view;
  p.position = [-170.4, -25.4, 668.6];
  p.yaw = Math.PI / 2;
  g.s.time = 400;
  g.s.counters['dark/first'] = 1;
  g.s.counters['dark/sent'] = 9;
  const i = v.count;
  dark(g.runtime, p.position, 1, 4);
  assert.equal(v.count, i + 1);
  assert.ok(!pictured(g, p, v.x[i], v.y[i], v.z[i]), 'came into sight at ' + [v.x[i], v.y[i], v.z[i]]);
});

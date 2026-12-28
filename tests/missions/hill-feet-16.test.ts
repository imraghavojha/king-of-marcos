import test from 'node:test';
import assert from 'node:assert/strict';
import { hill } from '../../content/missions/16-first-day/hill.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('a man stepping off the kerb kneels on the street when the sky opens', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  const a = g.s.army, v = a.view, i = v.count;
  const x = -241.62, z = 16.12, top = -9.69, street = g.world.groundHeight(x, z, top + 0.42);
  assert.ok(top - street > 0.4);
  g.runtime.act({ spawn: { group: 'director', unit: 'penitent', at: [x, street, z], fixed: true, stays: true } });
  v.y[i] = top;
  hill(g.runtime);
  assert.equal(v.pose[i], 1);
  assert.ok(Math.abs(v.y[i] - street) < 0.01);
});

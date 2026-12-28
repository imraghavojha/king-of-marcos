import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { GROUND, things } from '../../content/missions/01-quiet-hours/dropped.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('what lies in the yard to run into stands on the ground there, and neither in it nor over it', { skip: existsSync('assets/built/' + INDEX_PATH) ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const g = new Game({ seed: 1, mission: '01-quiet-hours', players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor('01-quiet-hours'))() as never);
  for (const { at, half } of things.blocks) {
    const x = at[0] + things.at[0], z = at[2] + things.at[2], floor = g.world.groundHeight(x, z, GROUND + 0.7), foot = GROUND + at[1] - half[1];
    assert.ok(Math.abs(foot - floor) < 0.05, `${x}, ${z}: ${(foot - floor).toFixed(2)} m over the ground`);
  }
});

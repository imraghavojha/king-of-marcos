// The churned field of the stadium is drawn up to a quarter of a metre over the lawn he walks on (core/surface.ts). Whoever lies there lies on it.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { lies } from '../../src/client/core/surface.ts';
import { gait } from '../../src/shared/gait.ts';
import { real } from '../../tools/characters/physical/real.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
test('whoever is thrown down on drawn mud lies on top of it', { skip }, async () => {
  // Flat on his back or on his side his hips are 8 to 18 cm over what he lies on. Two falls end in two poses, so each is held against its own ground.
  const flat = (low: number, ground: number, on: string) => assert.ok(low - ground > 0.07 && low - ground < 0.2, `his hips lie at ${low} m, the ${on} is at ${ground}`);
  gait.on = true; flat((await real('blast', 0, 1, { dist: 1.2, last: true })).low, 0, 'lawn'); const clear = lies(() => 0.12);
  try { flat((await real('blast', 0, 1, { dist: 1.2, last: true })).low, 0.12, 'mud'); } finally { clear(); }
});

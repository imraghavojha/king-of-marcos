import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, scuffle } from '../../tools/characters/locomotion/scuffle.ts';
// Blows at arm's length with a wall at his back, and in a corridor: the lens hung over his cap, or behind the back of the man who struck him.
// Measured with the camera of 3d84cd351: at the wall 8 % of the pictures without him and 21 % with his cap only.
// `backed` was filmed: a cap at the lower edge for two seconds, 22 % of the pictures without him and 22 % with his cap only.
for (const name of ['wall', 'backed', 'corridor']) test(`in a fight at arm's length he stays in the picture: ${name}`, async () => {
  const r = await scuffle(SCENES[name]), said = JSON.stringify({ ...r, rows: 0 });
  assert.ok(r.lost <= 0.05, `out of the picture: ${said}`);
  assert.ok(r.low <= 0.1, `only his cap: ${said}`);
  assert.ok(r.covered <= 0.13, `somebody covers him: ${said}`);
  assert.ok(r.foe >= (name === 'backed' ? 0.4 : 0.75), `whoever strikes at him is in sight: ${said}`);
});

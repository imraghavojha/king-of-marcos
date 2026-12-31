import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, VARIANTS, scuffle, spread, varied } from '../../tools/characters/locomotion/scuffle.ts';
// Blows at arm's length with a wall at his back, and in a corridor: the lens hung over his cap, or behind the back of the man who struck him.
// Measured with the camera of 3d84cd351: at the wall 8 % of the pictures without him and 21 % with his cap only.
// `backed` was filmed: a cap at the lower edge for two seconds, 22 % of the pictures without him and 22 % with his cap only.
// One run proved nothing: a merge that moved a man by a hand broke it. So twelve fights each, other seeds and starts, and the worst of them counts.
const MOST = { lost: 0.05, low: 0.1, covered: 0.13 } as const;
for (const name of ['wall', 'backed']) test(`in twelve fights at arm's length he stays in the picture: ${name}`, async () => {
  const r = await spread(SCENES[name]), said = JSON.stringify({ ...r, all: 0 });
  assert.equal(r.all.length, VARIANTS);
  for (const k of ['lost', 'low', 'covered'] as const) assert.ok(r[k].worst <= MOST[k], `${k}: ${said}`);
});
test(`in a fight at arm's length he stays in the picture: corridor`, async () => {
  const r = await scuffle(...varied(SCENES.corridor, 0)), said = JSON.stringify({ ...r, rows: 0 });
  for (const k of ['lost', 'low', 'covered'] as const) assert.ok(r[k] <= MOST[k], `${k}: ${said}`);
  assert.ok(r.foe >= 0.75, `whoever strikes at him is in sight: ${said}`);
});

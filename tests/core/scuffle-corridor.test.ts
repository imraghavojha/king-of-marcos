import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, scuffle } from '../../tools/characters/locomotion/scuffle.ts';
test('in a fight in a corridor he and whoever strikes at him stay in the picture', async () => {
  const r = await scuffle(SCENES.corridor), said = JSON.stringify({ ...r, rows: 0 });
  assert.ok(r.lost <= 0.05 && r.low <= 0.1 && r.covered <= 0.13 && r.foe >= 0.75 && r.due >= 0.75, said);
});

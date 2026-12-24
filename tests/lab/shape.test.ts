import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { kindsOf } from '../../tools/lab/shape.ts';

for (const id of CAMPAIGN)
  test(`${id}: tools/lab/shape.ts knows what kind of play each act is`, async () => {
    const acts = ((await loadMission(id)).acts ?? []).map((a) => a.id), kinds = kindsOf(id);
    assert.ok(acts.length > 0, `${id} has no acts, so nothing was looked at`);
    assert.deepEqual(acts.filter((a) => !kinds.has(a)), [], `${id} has acts that KINDS in tools/lab/shape.ts does not know. Add each to its line there, with its main kind of play first`);
  });

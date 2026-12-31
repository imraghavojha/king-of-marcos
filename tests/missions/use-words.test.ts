import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { plain } from '../../src/client/ui/prompts.ts';

// The key stands at the thing itself, and beside it a word for what it does (docs/ACCEPTANCE.md, 8). The word is the `says` of the prop. Without one the
// screen can only say "Use", which says nothing. A red line here is a list for whoever has that mission, and not a reason to leave something out of it.
for (const id of CAMPAIGN) test(`${id}: everything the key can be used on says what it does, in three words at most`, async () => {
  const mission = await missionFor(id), dumb: string[] = [], long: string[] = [];
  for (const p of mission.props ?? []) {
    // So near to one place that nobody can stand in it: the mission sets it off itself.
    if (p.via !== 'use' || (p.radius ?? 2) < 0.5) continue;
    if (!p.says) dumb.push(p.id);
    else if (plain(p.says).split(' ').length > 3) long.push(`${p.id}: ${p.says}`);
  }
  assert.deepEqual({ dumb, long }, { dumb: [], long: [] });
});

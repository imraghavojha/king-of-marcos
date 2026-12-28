import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';

// Words that point at nothing somebody could look for.
const EMPTY = new Set('get let make push hold reach find stop put go turn press fetch lead bring stay keep wait look be the a it him her his them their on out in down up round around by until above for to of and more one two three hand inside counted'.split(' '));

test('a goal says in at most four words what is meant, by a name one can look for', async () => {
  for (const id of CAMPAIGN) {
    // PLAY-B2 is at work in these two.
    if (/^0[78]/.test(id)) continue;
    const m = await loadMission(id);
    for (const { id: act, goal } of m.acts ?? []) {
      if (!goal) continue;
      const words = goal.replace(/[.,’']s?/g, ' ').trim().toLowerCase().split(/\s+/);
      assert.ok(goal.split(' ').length <= 4, `${id} ${act}: ${goal}`);
      // On something that moves there is nothing to be found, only to be held.
      if (id.startsWith('11') && goal === 'Hold on') continue;
      assert.ok(words.some((w) => !EMPTY.has(w)), `${id} ${act}: ${goal}`);
    }
  }
});

// Ten minutes after these had been changed a patch with an older base brought the old ones back in four missions.
test('the goals that pointed at nothing stay gone', async () => {
  const old = ['Find her keys', 'Lead them away', 'Make no sound', 'Put it out', 'Make it hold', 'Press it by hand', 'Be counted', 'Push', 'Find who is knocking', 'Get him out', 'Turn it round', 'Let them go', 'Fetch them', 'Two more', 'One more'];
  for (const id of CAMPAIGN) for (const { goal } of (await loadMission(id)).acts ?? []) assert.ok(!goal || !old.includes(goal), `${id}: ${goal}`);
});

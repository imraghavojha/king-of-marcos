import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beaten, cleanCampaign, merge, record, type Campaign } from '../../content/missions/campaign.ts';
import { FRIENDS, helpers, here } from '../../content/missions/16-first-day/friends.ts';
import { read } from '../../src/client/core/save.ts';

const after = (...signals: string[]) => cleanCampaign(JSON.parse(JSON.stringify(signals.reduce(record, {} as Campaign))));

test('whether the copyists of mission 12 got out is seen in mission 16, and four people help in the breach all the same', () => {
  const binder = FRIENDS.find((f) => f.id === 'binder')!;
  assert.ok(here(binder, after('stacks/safe').freed));
  assert.ok(!here(binder, after('stacks/lost').freed));
  assert.equal(helpers(after('stacks/lost').freed).length, 4);
  // Played again, and better.
  assert.ok(here(binder, after('stacks/lost', 'stacks/safe').freed));
});

test('an older save, in which 10 and 15 are finished and nobody has written down who was beaten there', () => {
  const old = (done: string[], campaign = {}) => read(JSON.stringify({ version: 2, done, campaign }))!.campaign;
  assert.deepEqual(old(['09-top-down']), {});
  assert.deepEqual(old(['10-epiphany', '15-open-gym'], { freed: { kitchen: true } }), { freed: { kitchen: true }, captains: { pilgrims: 'paroled', orsola: 'paroled' } });
  assert.deepEqual(old(['10-epiphany'], { captains: { pilgrims: 'dead' } }), { captains: { pilgrims: 'dead' } });
  assert.deepEqual(beaten({}, []), {});
});

test('one mission more takes nothing away from what was decided before', () => {
  assert.deepEqual(merge(after('meal/load', 'pilgrims/dead'), after('road/end', 'orsola/paroled')), { freed: { kitchen: true, stadium: true }, captains: { pilgrims: 'dead', orsola: 'paroled' } });
  assert.deepEqual(merge({}, {}), {});
});

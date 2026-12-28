import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanCampaign, record, type Campaign } from '../../content/missions/campaign.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';

const waiting = (state: Campaign) => firstDay(state).acts!.flatMap((a) => a.arrive ?? []).flatMap((a) => ('spawn' in a && a.spawn.group?.startsWith('captain/') ? [a.spawn.group.slice(8)] : [])).sort();
test('a captain who was beaten in 10 or 15 does not stand on the field of the last mission', () => {
  assert.deepEqual(waiting({}), ['guild', 'orsola', 'pilgrims', 'redBoar']);
  const state = ['pilgrims/paroled', 'orsola/dead'].reduce(record, {} as Campaign);
  assert.deepEqual(waiting(cleanCampaign(state)), ['guild', 'redBoar']);
});
test('one who yielded and was shot all the same is dead', () => assert.deepEqual(['pilgrims/paroled', 'pilgrims/dead'].reduce(record, {} as Campaign), { captains: { pilgrims: 'dead' } }));

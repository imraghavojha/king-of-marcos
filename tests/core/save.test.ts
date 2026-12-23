import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { TITLES } from '../../content/missions/titles.ts';
import { upgrade } from '../../src/client/core/save.ts';

test('progress from before the renumbering keeps its missions, once', () => {
  const old = { done: ['13-bus-loop', '14-office-hours', '15-first-day'], name: 'x' };
  const now = upgrade(old);
  assert.deepEqual(now.done, ['13-bus-loop', '16-quad', '16-first-day']);
  assert.equal(now.name, 'x');
  // The new Office Hours has the old number. Finishing it must stay finished.
  const later = { ...now, done: [...now.done, '14-office-hours'] };
  assert.deepEqual(upgrade(later).done, later.done);
});
test('every mission in the campaign has a title', () => {
  for (const id of CAMPAIGN) assert.ok(TITLES[id], id);
});

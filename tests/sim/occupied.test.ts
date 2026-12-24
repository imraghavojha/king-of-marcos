import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { CityIndex } from '../../src/shared/city.ts';
import { initialSets } from '../../src/sim/hero-sets.ts';

const index = JSON.parse(readFileSync(new URL('../../assets/built/city/buildings/index.json', import.meta.url), 'utf8')) as CityIndex;
const held = Object.entries(index.sets ?? {}).filter(([, sets]) => 'occupied' in sets).map(([slug]) => slug);

test('no building is held by the army in a mission that has not asked for it', () => {
  assert.ok(held.length > 40, `only ${held.length} buildings have the set`);
  const always = new Set(['quad-nueces', 'quad-academic', 'quad-brazos']); // up to mission 12, by the campaign's schedule
  for (const mission of ['01-quiet-hours', '08-command-performance', '14-office-hours', '16-first-day']) {
    const sets = initialSets(index, mission);
    assert.deepEqual(held.filter((slug) => !always.has(slug) && sets[slug].occupied), [], mission);
    if (index.sets?.['old-main']?.after) assert.equal(sets['old-main'].after, false, mission);
  }
});
test('in Explore the army lives in them', () => {
  const sets = initialSets(index, 'explore:hill');
  assert.deepEqual(held.filter((slug) => !sets[slug].occupied), []);
});

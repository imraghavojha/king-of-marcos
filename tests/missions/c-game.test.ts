import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { record } from '../../content/missions/campaign.ts';
import mile from '../../content/missions/11-last-mile/index.ts';

test('campaign router covers standalone, saved, and walk sessions', async () => {
  const { missionFor } = await import('../../content/missions/campaign.ts');
  const { CAMPAIGN } = await import('../../content/missions/index.ts');
  for (const id of CAMPAIGN) assert.equal((await missionFor(id, {})).id, id);
  assert.deepEqual((await missionFor('walk:1,2,3')).start, [1, 2, 3]);
  const saved = record(record({}, 'bus/relief'), 'car/home');
  assert.notDeepEqual(saved, {});
  const absent = await missionFor(mile.id, { freed: { stadium: false } });
  assert.ok(!absent.setup?.some((a) => 'reward' in a && a.reward === 'repair'));
});

test('every flag of the campaign is still earned somewhere in its mission', () => {
  for (const [folder, key, place] of [
    ['03-dine-in', 'meal/load', 'kitchen'],
    ['04-new-year', 'stadium/encore', 'stadium'],
    ['06-home-court', 'front/coats', 'court'],
    ['07-high-water', 'rope/bank', 'river'],
    ['08-command-performance', 'actors/rope', 'theatre'],
    ['10-epiphany', 'freed/square', 'square'],
    ['12-quiet-floor', 'stacks/safe', 'binder'],
  ] as const) {
    const dir = new URL('../../content/missions/' + folder + '/', import.meta.url),
      source = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join();
    assert.ok(source.includes("'" + key + "'"), `${folder} never signals ${key}, so ${place} can no longer be freed`);
    assert.equal(record({}, key).freed?.[place], true);
  }
});


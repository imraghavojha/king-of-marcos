// The gate of docs/CONTACT.md: how many severe cases a player SEES in one whole game of a mission. The numbers in severe.json may only go down, and end at zero.
//
// Counted by the finder (npm run lab -- contact 01 --seed 1 --crew 1): the same game every time, one player who plays like a person. A change to a mission
// changes that game a little, so the number written down is the higher one of two seeds as it was measured, never a wish.
// It fails? Your change brought new cases: the message names the worst with time and place. Repair the way, the mover or the wall, never the number.
// It is far below? Write the new number into severe.json in the same patch, so that nobody can climb back up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { causes, insightOf, play, table } from '../../tools/lab/contact.ts';
import { levelFor } from '../../tools/lab/level.ts';

const most = JSON.parse(readFileSync(new URL('./severe.json', import.meta.url), 'utf8')) as Record<string, number>;
export function gate(...numbers: number[]) {
  for (const id of CAMPAIGN.filter((m) => numbers.includes(Number(m.slice(0, 2))))) test(`${id}: no more severe contact in sight than before`, async (t) => {
    const game = await play({ mission: id, seed: 1, crew: 1, minutes: 25, houses: false }, await levelFor(id), 700), seen = game.cases.filter((c) => c.severe && c.kind !== 'lost' && insightOf(c)).length;
    assert.ok(!game.stopped, `the game did not run: ${game.stopped}`); assert.ok(game.stage.startsWith('yes'), `the stage could not be read: ${game.stage}`);
    assert.ok(id in most, `${id} has no number in tests/contact/severe.json`);
    t.diagnostic(`${id}: ${seen} severe cases in sight, ${most[id]} allowed, ${game.seconds} s`);
    if (seen < most[id] * 0.8) t.diagnostic(`write ${seen} into tests/contact/severe.json for ${id}`);
    assert.ok(seen <= most[id], `${id}: ${seen} severe cases in sight, ${most[id]} allowed.\n${table([game])}\n${causes([game]).length} causes`);
  });
}

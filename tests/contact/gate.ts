// The gate of docs/CONTACT.md: how many severe cases a player SEES in one whole game of a mission, class by class. The numbers in severe.json may only
// go down, and end at zero.
//
// Counted by the finder (npm run lab -- contact 01 --seed 1 --crew 1): the same game every time, one player who plays like a person. A change to a mission
// changes that game a little, so a class may lie above its number by what chance does, and no more: see chance().
// It fails? Your change brought new cases: the message names the worst with time and place. Repair the way, the mover or the wall, never the number.
// It is far below? Write the new numbers into severe.json in the same patch, so that nobody can climb back up.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { insightOf, play, table, type Case } from '../../tools/lab/contact.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { placed } from './placed.ts';

const most = JSON.parse(readFileSync(new URL('./severe.json', import.meta.url), 'utf8')) as Record<string, Record<string, number>>;
/** The most a class may have when it had `before`: a rise of twice the square root of both together. Between seeds 1 and 2 of one and the same state (25 December) 188 of 203 classes stay within it; the others are mostly a whole scene that went another way. */
export function chance(before: number): number { let n = before; while (n + 1 - before <= 2 * Math.sqrt(before + n + 1)) n++; return n; }
/** Severe cases in sight by class: whose body, and what is wrong with it. */
export function classes(cases: Case[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of cases) if (c.severe && c.kind !== 'lost' && insightOf(c)) out[`${c.shape} ${c.kind}`] = (out[`${c.shape} ${c.kind}`] ?? 0) + 1;
  return out;
}
export function gate(...numbers: number[]) {
  for (const id of CAMPAIGN.filter((m) => numbers.includes(Number(m.slice(0, 2))))) test(`${id}: no class of severe contact in sight above its number`, async (t) => {
    const before = most[id]; assert.ok(before, `${id} has no numbers in tests/contact/severe.json`);
    const level = await levelFor(id), game = await placed(() => play({ mission: id, seed: 1, crew: 1, minutes: 25, houses: false }, level, 1100 /* seconds of the clock on the wall, for a count that hangs: on a full Mac 9 was cut off at 700 in the middle of a good game */)), now = classes(game.cases), sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
    assert.ok(!game.stopped, `the game did not run: ${game.stopped}`); assert.ok(game.stage.startsWith('yes'), `the stage could not be read: ${game.stage}`);
    // KOM_CASES=<folder>: every severe case in sight with its time and place, for whoever is to repair it.
    const into = process.env.KOM_CASES;
    if (into) { mkdirSync(into, { recursive: true }); writeFileSync(`${into}/${id}.json`, JSON.stringify(game.cases.filter((c) => c.severe && c.kind !== 'lost' && insightOf(c)).map(({ shape, kind, who, act, from, to, at, deep, what }) => ({ shape, kind, who, act, seconds: +(from / 30).toFixed(1), steps: to - from + 1, at, deep, what })), null, 1)); }
    t.diagnostic(`${id}: ${sum(now)} severe cases in sight, ${sum(before)} in severe.json, ${game.seconds} s`);
    if (sum(now) < sum(before) * 0.8) t.diagnostic(`write into tests/contact/severe.json for ${id}: ${JSON.stringify(now)}`);
    const worse = Object.entries(now).filter(([k, n]) => n > chance(before[k] ?? 0)).map(([k, n]) => `${k}: ${n}, was ${before[k] ?? 0}, at most ${chance(before[k] ?? 0)}`);
    if (sum(now) > chance(sum(before))) worse.push(`all together: ${sum(now)}, was ${sum(before)}, at most ${chance(sum(before))}`);
    assert.deepEqual(worse, [], `${id}: more severe contact in sight than chance explains.\n${worse.join('\n')}\n${table([game])}`);
  });
}

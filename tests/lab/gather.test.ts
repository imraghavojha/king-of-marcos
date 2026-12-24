import assert from 'node:assert/strict';
import test from 'node:test';
import { gather } from '../../tools/lab/gather.ts';
import type { Result } from '../../tools/lab/play.ts';

const game = (who: string, seconds: number, more: Partial<Result> = {}) => ({ job: { who, seed: 1 }, failures: [], acts: [{ id: 'cell', ticks: seconds * 30, end: seconds * 30, quiet: false }], track: [[1, 2]], ...more }) as unknown as Result;
const rules = (list: Result[]) => gather(list).map((p) => `${p.rule} ${p.act}`);

test('rule 6: an act that lasts the same for everybody is ended by a clock', () => {
  assert.deepEqual(rules([game('runner', 52), game('sitter', 52), game('vandal', 52)]), ['fixed wait cell']);
  assert.deepEqual(rules([game('runner', 52), game('sitter', 52), game('vandal', 31)]), [], 'somebody could end it sooner');
  assert.deepEqual(rules([game('runner', 52), game('runner', 52), game('runner', 52)]), [], 'one kind of player proves nothing');
  const big = { acts: [{ id: 'cell', ticks: 1560, end: 1560, quiet: false, big: true }] };
  assert.deepEqual(rules([game('runner', 52, big), game('sitter', 52, big), game('vandal', 52, big)]), [], 'in a big moment the clock may lead');
  assert.deepEqual(rules([game('runner', 8), game('sitter', 8), game('vandal', 8)]), [], 'a short pause is no wait');
});
test('the same failure in the same act is one problem, told by the earliest game, and the worst come first', () => {
  const fail = (rule: string, tick: number, at = [0, 0, 0]) => ({ rule, act: 'cell', what: '', at, tick });
  const found = gather([game('runner', 1, { failures: [fail('soldiers stacked', 10), fail('cannot finish', 900)] as never }), game('sitter', 2, { failures: [fail('cannot finish', 300)] as never }), game('jumper', 3, { failures: [fail('stuck', 5, [0, 0, 0]), fail('stuck', 5, [90, 0, 0])] as never })]);
  assert.deepEqual(found.map((p) => [p.rule, p.games, p.tick]), [['cannot finish', 2, 300], ['stuck', 1, 5], ['stuck', 1, 5], ['soldiers stacked', 1, 10]]);
});
test('a place that is not a number costs no results: it is where the player was, and it says so', () => {
  // As it comes out of the other process, where NaN and Infinity turn into null.
  const sent = JSON.parse(JSON.stringify(game('runner', 9, { track: [[1, 2], [3, 4], [5, 6]], failures: [{ rule: 'too few ways in', act: 'cell', what: 'no way', at: [7, -Infinity, NaN], tick: 16 }] as never }))) as Result, [p] = gather([sent]);
  assert.deepEqual(p.at, [7, 0, 4]);
  assert.match(p.what, /no way .*not a number/);
  assert.deepEqual(p.at.map((v) => +v.toFixed(2)), [7, 0, 4]);
});

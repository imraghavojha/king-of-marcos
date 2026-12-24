import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { Result } from '../../tools/lab/play.ts';
import { claim } from '../../tools/lab/stage.ts';
import { dealt, pack, shareOf, Shelf, unpack } from '../../tools/lab/share.ts';

const jobs = Array.from({ length: 41 }, (_, i) => ({ mission: `m${i % 5}`, seed: i }));
const result = (seed: number, file: string, bad: boolean) => ({ job: { mission: 'm', who: 'control', seed, minutes: 1, finish: 1 }, failures: bad ? [{ rule: 'stuck', what: 'w', at: [0, 0, 0], tick: 9, act: 'a' }] : [], recording: file }) as unknown as Result;

test('every game is played by exactly one machine, and the games of a mission follow each other', () => {
  const all = [1, 2, 3, 4].flatMap((k) => dealt(jobs, k, 4));
  assert.deepEqual(all.map((j) => j.seed).sort((a, b) => a - b), jobs.map((j) => j.seed));
  const mine = dealt(jobs, 2, 4).map((j) => j.mission); assert.equal(mine.filter((m, i) => m !== mine[i - 1]).length, new Set(mine).size);
  assert.ok(Math.max(...[1, 2, 3, 4].map((k) => dealt(jobs, k, 4).length)) - Math.min(...[1, 2, 3, 4].map((k) => dealt(jobs, k, 4).length)) <= 1);
});
test('a share is written as 2/6', () => { assert.deepEqual(shareOf('2/6'), [2, 6]); assert.equal(shareOf(''), null); for (const bad of ['7/6', '0/3', '2', 'a/b']) assert.throws(() => shareOf(bad)); });
test('what comes back: recordings of the games with faults, and the name of whatever is missing', () => {
  const home = mkdtempSync(join(tmpdir(), 'lab-share-test-'));
  try {
    const text = '{"ticks":9}';
    const part = (k: number, more = {}) => ({ share: [k, 3] as [number, number], build: 'b1', commit: 'c1', games: 9, mine: 3, minutes: k, results: [result(k, text, k === 1), { ...result(k + 10, text, false), recording: undefined }], broken: [{ job: result(k, text, false).job, error: 'e' }], ...more });
    pack(home, part(1)); pack(home, part(2, { broken: [] }));
    const all = unpack(home, home);
    assert.equal(all.results.length, 4); assert.equal(all.minutes, 2); assert.deepEqual(all.missing, ['share 3 of 3', '1 games of share 2/3']);
    assert.equal(readFileSync(all.results[0].recording, 'utf8'), '{"ticks":9}'); assert.equal(all.results[1].recording, '');
    pack(home, part(3, { build: 'b2' }));
    assert.throws(() => unpack(home, home), /do not belong together/); assert.throws(() => unpack(home, home, 'c9'), /no share of commit c9/);
  } finally { rmSync(home, { recursive: true, force: true }); }
});
test('a machine that was stopped goes on where it was, but not with the games of another build', () => {
  const home = mkdtempSync(join(tmpdir(), 'lab-share-test-'));
  try {
    const file = join(home, 'game.json'), at = join(home, 'shelf'), one = result(1, file, true), two = result(2, file, false), three = result(3, file, false);
    writeFileSync(file, '{"ticks":9}');
    const first = new Shelf(at, 'b1 1/2'); first.keep(one); first.fail({ job: two.job, error: 'e' }); first.add(3);
    // Stopped in the middle of writing.
    writeFileSync(join(at, 'm-control--3.json.part'), '{"resu');
    const again = new Shelf(at, 'b1 1/2'); again.add(2);
    assert.deepEqual([one, two, three].map((r) => again.has(r.job)), [true, true, false]);
    const all = again.all(); assert.equal(all.minutes, 5); assert.equal(all.broken.length, 1); assert.equal(all.results[0].recording, '{"ticks":9}');
    assert.equal(new Shelf(at, 'b2 1/2').has(one.job), false);
  } finally { rmSync(home, { recursive: true, force: true }); }
});
test('two runs in the same second get folders of their own', () => {
  const home = mkdtempSync(join(tmpdir(), 'lab-share-test-')), now = Date.UTC(2026, 11, 24, 12, 12, 59);
  try { const names = [1, 2, 3].map(() => claim(join(home, 'films'), now)); assert.deepEqual(names, ['20261224-121259', '20261224-121300', '20261224-121301']); } finally { rmSync(home, { recursive: true, force: true }); }
});

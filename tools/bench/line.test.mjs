import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { order } from './page.mjs';

const now = 1_800_000_000_000, ago = (minutes) => now - minutes * 60_000;
const timing = `${ago(170)}_1_timing`, old = `${ago(120)}_2_picture`, young = `${ago(5)}_3_picture`, first = '0_4_picture', second = '0_5_picture';

test('a timing that may not start holds nobody up', () => {
  assert.deepEqual(order([timing, old, young], { own: old, room: 1, now }), [old, young]);
  assert.deepEqual(order([timing, old, young], { own: old, room: 3, now }), [timing, old, young]);
});
test('jobs that go first keep their own order, after those of older copies', () => {
  const line = [young, `0a${ago(2)}_9_picture`, `0a${ago(8)}_7_picture`, '0_99999_picture'].sort();
  assert.deepEqual(order(line, { own: young, now }), ['0_99999_picture', `0a${ago(8)}_7_picture`, `0a${ago(2)}_9_picture`, young]);
});
test('a frozen job keeps nobody waiting', () => assert.deepEqual(order([old, young], { own: young, frozen: new Set(['2']), now }), [young]));
test('a job that goes first goes first', () => assert.deepEqual(order([first, old, young], { own: old, now }), [first, old, young]));
test('after one of those, a picture that has waited long has its turn', () => {
  assert.deepEqual(order([first, second, timing, old, young], { own: old, room: 1, urgentLast: true, now }), [old, first, second, young]);
  assert.deepEqual(order([first, second, young], { own: young, urgentLast: true, now }), [first, second, young]);
});
test('nobody waits for a job that does not know the rule, or for a frozen one', () => {
  assert.deepEqual(order([first, old, young], { own: first, urgentLast: true, knows: () => false, now }), [first, old, young]);
  assert.deepEqual(order([first, old, young], { own: first, urgentLast: true, frozen: new Set(['2']), now }), [first, young]);
});
test('right after a timing the other timings follow, but not before a job that goes first', () => {
  assert.deepEqual(order([old, `${ago(9)}_6_timing`, young], { own: old, together: true, now }), [`${ago(9)}_6_timing`, old, young]);
  assert.deepEqual(order([first, old, `${ago(9)}_6_timing`], { own: old, together: true, now }), [first, old, `${ago(9)}_6_timing`]);
});

/** Real processes in a line of their own. `power` is the level of the guard: at 2 one picture at a time, and timings wait. */
async function line(power, jobs) {
  const home = mkdtempSync(join(tmpdir(), 'line-')), guard = join(home, '.cache/kingofmarcos/guard'), log = [];
  mkdirSync(guard, { recursive: true }); writeFileSync(join(guard, 'level'), String(power));
  const job = `const { takeTurn } = await import(${JSON.stringify(new URL('./page.mjs', import.meta.url).href)});
    const [name, kind] = process.argv.slice(-2), done = await takeTurn(kind, 40000); console.log('+' + name); await new Promise((r) => setTimeout(r, 500)); console.log('-' + name); await done(); process.exit(0);`;
  const running = jobs.map(([name, kind, first, late = 0]) => {
    let child;
    const ended = new Promise((r) => setTimeout(() => {
      child = spawn(process.execPath, ['--input-type=module', '-e', job, name, kind], { env: { ...process.env, HOME: home, GPU_LINE_TEST: join(home, 'gpu'), ...(first ? { GPU_FIRST: '1' } : { GPU_FIRST: '' }) }, stdio: ['ignore', 'pipe', 'inherit'] });
      child.stdout.on('data', (d) => log.push(...String(d).trim().split('\n'))); child.on('exit', r);
    }, late));
    return { name, kind, ended, stop: () => child?.kill('SIGKILL') };
  });
  const must = running.filter((r) => r.kind === 'picture' || power === 0).map((r) => r.ended);
  const all = await Promise.race([Promise.all(must).then(() => true), new Promise((r) => setTimeout(() => r(false), 30_000).unref())]);
  for (const r of running) r.stop();
  rmSync(home, { recursive: true, force: true });
  return { all, log };
}
test('real jobs on a low battery: everybody gets a turn, one at a time, and a patient one is not passed for ever', { timeout: 45_000 }, async () => {
  const { all, log } = await line(2, [['clock', 'timing', 0], ['old', 'picture', 0, 300], ...[1, 2, 3, 4, 5, 6].map((n) => [`first${n}`, 'picture', 1, 0])]);
  assert.ok(all, `somebody never had a turn: ${log.join(' ')}`);
  assert.ok(!log.includes('+clock'), 'a timing ran on a low battery');
  for (let i = 0; i < log.length; i += 2) assert.equal(log[i + 1], `-${log[i].slice(1)}`, `two at once: ${log.join(' ')}`);
  assert.ok(log.indexOf('+old') < log.length - 2, `the patient one came last: ${log.join(' ')}`);
});
test('real jobs with full power: the timing runs alone, and nobody is forgotten', { timeout: 45_000 }, async () => {
  const { all, log } = await line(0, [['a', 'picture', 0], ['b', 'picture', 0, 100], ['clock', 'timing', 0, 200], ['c', 'picture', 0, 300], ['first', 'picture', 1, 300]]);
  assert.ok(all, `somebody never had a turn: ${log.join(' ')}`);
  assert.equal(log[log.indexOf('+clock') + 1], '-clock', `the timing was not alone: ${log.join(' ')}`);
});

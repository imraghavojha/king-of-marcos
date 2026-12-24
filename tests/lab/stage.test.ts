import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { claim, surplus } from '../../tools/lab/stage.ts';

const folder = mkdtempSync(join(tmpdir(), 'lab-stage-'));
test.after(() => rmSync(folder, { recursive: true, force: true }));

test('runs that still wait do not push finished films out', () => {
  const home = join(folder, 'films'), names = Array.from({ length: 9 }, (_, i) => claim(home, Date.UTC(2026, 0, 1, 0, 0, i)));
  assert.equal(new Set(names).size, 9);
  // Five are finished, and the four that began last are still waiting for the graphics chip.
  for (const n of names.slice(0, 5)) writeFileSync(join(home, n, 'FILM.md'), 'x');
  mkdirSync(join(home, 'mine'));
  assert.deepEqual(surplus(home, 'FILM.md', 4), names.slice(0, 1));
  assert.deepEqual(surplus(home, 'FILM.md', 6), []);
});
test('two in the same second get a folder each', () => {
  const now = Date.UTC(2026, 0, 2);
  assert.notEqual(claim(join(folder, 'same'), now), claim(join(folder, 'same'), now));
});
test('--detach answers at once, and the run goes on and says in its log how it ended', async () => {
  const run = fileURLToPath(new URL('../../tools/lab/run.ts', import.meta.url)), began = Date.now();
  // Without a mission `beside` only says so. That is enough to see a whole run.
  const said = execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', run, 'beside', 'nothing-like-this', '--detach'], { encoding: 'utf8', env: { ...process.env, LAB_REPORTS: folder } }), log = said.split('\n').find((l) => l.endsWith('.txt'))!;
  assert.match(said, /process \d+/); assert.ok(existsSync(log), said);
  const pid = Number(/process (\d+)/.exec(said)![1]);
  for (let alive = true; alive && Date.now() - began < 20_000;) { try { process.kill(pid, 0); await new Promise((r) => setTimeout(r, 100)); } catch { alive = false; } }
  assert.ok(readFileSync(log, 'utf8').length > 0);
});

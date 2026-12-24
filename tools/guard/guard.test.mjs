import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const guard = join(import.meta.dirname, 'guard.mjs');
const state = (pid) => execFileSync('/bin/ps', ['-o', 'stat=', '-p', String(pid)], { encoding: 'utf8' }).trim()[0];

test('fewer jobs below ten percent, none at five, and all of them back step by step above fifteen', async () => {
  const at = mkdtempSync(join(tmpdir(), 'guard-')), jobs = [];
  mkdirSync(join(at, 'heavy'), { recursive: true }); mkdirSync(join(at, 'inside'), { recursive: true });
  try {
    for (let i = 0; i < 5; i++) {
      const job = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
      jobs.push(job); mkdirSync(join(at, 'heavy', String(i))); writeFileSync(join(at, 'heavy', String(i), 'pid'), String(job.pid));
    }
    const tick = (percent) => execFileSync(process.execPath, [guard, 'battery', String(percent)], { env: { ...process.env, GUARD_TEST: at } });
    const running = () => jobs.filter((j) => state(j.pid) !== 'T').length, level = () => readFileSync(join(at, 'home', 'level'), 'utf8');
    const later = () => writeFileSync(join(at, 'home', 'changed'), '0');
    await new Promise((r) => setTimeout(r, 400));
    tick(9); assert.equal(running(), 4);
    tick(8); assert.equal(running(), 2);
    tick(6); assert.equal(running(), 1);
    tick(5); assert.equal(running(), 1, 'a full stop first saves and gives running jobs one more minute');
    tick(4); assert.equal(running(), 0);
    later(); tick(12); assert.equal(running(), 0, 'nothing wakes before fifteen percent');
    later(); tick(16); assert.equal(level(), '3'); assert.equal(running(), 1);
    tick(16); assert.equal(level(), '3', 'one step at a time');
    later(); tick(17); assert.equal(running(), 2);
    later(); tick(18); later(); tick(19); assert.equal(level(), '0'); assert.equal(running(), 5);
  } finally { for (const j of jobs) { j.kill('SIGCONT'); j.kill('SIGKILL'); } rmSync(at, { recursive: true, force: true }); }
});

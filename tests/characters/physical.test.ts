import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), folder = 'assets/built/characters/players';
const missing = existsSync(`${root}/${folder}/motion.json`) ? false : 'players are not built here';
test('a pushed body stays near the game, leaves the aim alone, comes to rest and does the same thing twice', { skip: missing }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/physical/check.mjs', folder], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

for (const how of ['crowd', 'slow', 'mixed']) test(`many soldiers die, ${how}: twelve bodies at most, nobody stuck, lost or left out of the picture`, () => {
  const run = spawnSync(process.execPath, ['tools/characters/physical/many.mjs', how], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

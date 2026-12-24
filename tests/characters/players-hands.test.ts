import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), missing = existsSync(`${root}/assets/built/characters/players/motion.json`) ? false : 'players are not built here';
test('nobody has claws: a hand that holds nothing is half closed, and on the ground it lies flat', { skip: missing }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/players/hands.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), missing = existsSync(`${root}/assets/built/characters/players/motion.json`) ? false : 'players are not built here';
test('whoever crawls, falls, rolls, kneels or gets up does it on the ground and not in it', { skip: missing }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/players/ground.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

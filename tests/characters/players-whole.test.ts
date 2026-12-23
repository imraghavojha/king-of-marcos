import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), folder = 'assets/built/characters/players';

test('every player is whole at every level of detail, in the poses of play', { skip: existsSync(`${root}/${folder}/motion.json`) ? false : 'players are not built here' }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/players/whole.mjs', folder], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

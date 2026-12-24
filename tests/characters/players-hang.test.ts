import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), missing = existsSync(`${root}/assets/built/characters/players/motion.json`) ? false : 'players are not built here';
test('the pack stays behind when he starts, comes on when he stops, bobs with the step and then hangs still; so does the hem', { skip: missing }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/players/hang.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

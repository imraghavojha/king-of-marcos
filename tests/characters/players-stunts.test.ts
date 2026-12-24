import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), missing = existsSync(`${root}/assets/built/characters/players/raghav.json`) && existsSync(`${root}/assets/built/characters/players/mohit.json`) ? false : 'players are not built here';
test('hanging, climbing, leaping, being held, hooked and dragged: hands stay on their holds and nothing jumps', { skip: missing }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/players/stunts.mjs', '--check'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

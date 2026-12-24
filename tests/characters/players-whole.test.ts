import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), folder = 'assets/built/characters/players';

const built = (name: string) => existsSync(`${root}/${folder}/${name}.json`);
// The clothes of the last mission came later than the first builds. On a machine that gets its players ready-made they may be older.
const missing = !built('motion') ? 'players are not built here' : !built('raghav_home') ? 'the players built here are older than this program: raghav_home is missing' : false;
test('every player is whole at every level of detail, in the poses of play', { skip: missing }, () => {
  const run = spawnSync(process.execPath, ['tools/characters/players/whole.mjs', folder], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

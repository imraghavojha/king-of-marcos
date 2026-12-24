import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { otherGame } from '../../src/lab/build.ts';
import { ROOT } from '../../tools/lab/level.ts';

test('a recording from another game is refused, and the sentence says which half has changed', () => {
  assert.equal(otherGame('aaaaaaaa-bbbbbbbb', 'aaaaaaaa-bbbbbbbb'), null);
  assert.match(otherGame('aaaaaaaa-bbbbbbbb', 'aaaaaaaa-cccccccc')!, /The city has changed since/);
  assert.match(otherGame('aaaaaaaa-bbbbbbbb', 'dddddddd-bbbbbbbb')!, /The code of the game or its missions has changed.*city is the same/);
  assert.match(otherGame('aaaaaaaa-bbbbbbbb', 'dddddddd-cccccccc')!, /both changed/);
  assert.match(otherGame('1664bc66', 'dddddddd-cccccccc')!, /before the city was counted/);
});

test('the build number notices one changed byte in a building tile or in the ground, and nothing else', () => {
  // A small game with its own city, so the real one stays as it is. Always the same folder, written over each time.
  const home = join(tmpdir(), 'kom-build-test'), frozen = join(home, 'frozen'), city = join(home, 'assets/built/city');
  const parts = ['src/sim', 'src/shared', 'src/lab', 'content', 'tools/lab', 'server/lab.ts', 'package.json'];
  for (const to of [home, frozen]) for (const part of parts) cpSync(join(ROOT, part), join(to, part), { recursive: true });
  mkdirSync(join(city, 'buildings/tiles'), { recursive: true }); mkdirSync(join(city, 'ground'), { recursive: true });
  const tile = join(city, 'buildings/tiles/1_1.bin'), ground = join(city, 'ground/height.bin');
  writeFileSync(tile, Buffer.alloc(100)); writeFileSync(ground, Buffer.alloc(21e6)); writeFileSync(join(city, 'buildings/index.json'), '{}');
  // The frozen copy that films are made from: another folder, with the city linked. A page built there must say the same as Node here.
  if (!existsSync(join(frozen, 'assets'))) symlinkSync(join(home, 'assets'), join(frozen, 'assets'));

  const build = (root = home) => execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', `import { simBuild } from ${JSON.stringify(join(root, 'tools/lab/level.ts'))}; console.log(simBuild())`]).toString().trim();
  const change = (path: string, at: number) => { const d = readFileSync(path); d[at] ^= 1; writeFileSync(path, d); }, first = build();
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{8}$/);
  assert.equal(build(frozen), first);
  utimesSync(tile, 1, 1); assert.equal(build(), first, 'only the date of a file is new');
  change(tile, 50); const second = build();
  assert.notEqual(second, first); assert.equal(second.split('-')[0], first.split('-')[0]);
  change(tile, 50); assert.equal(build(), first);
  change(ground, 2e7); assert.notEqual(build(), first);
});

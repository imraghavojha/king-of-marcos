import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { leaks } from '../../tools/app/leaks.ts';

const work = await mkdtemp(join(tmpdir(), 'kom-program-'));
after(() => rm(work, { recursive: true, force: true }));
const put = async (path: string, data: string | Uint8Array) => { await mkdir(join(work, path, '..'), { recursive: true }); await writeFile(join(work, path), data); };

test('nothing of ours goes out with the game: names, words and what lies packed', async () => {
  await put('clean/index.html', '<title>King of Marcos</title>'); await put('clean/assets/05-still-water-abcdefgh.js', 'export const a=1;');
  assert.deepEqual(leaks(join(work, 'clean')), []);
  const bad: [string, string | Uint8Array, RegExp][] = [
    ['assets/game-abcdefgh.js.map', '{}', /source map/], ['assets/lab-abcdefgh.js', '1', /lab, test or note/], ['content/NOTES.md', 'x', /note/], ['.DS_Store', 'x', /hidden/],
    ['assets/a.js', 'const at="/Us' + 'ers/somebody/game/a.ts"', /path of a computer/], ['assets/b.js', '// write to some.body@gmail.com', /e-mail/], ['assets/c.js', 'x\n//# sourceMappingURL=c.js.map', /pointer/],
    ['assets/d.js', 'fetch("/lab/reports")', /address of the lab/], ['assets/e.js', 'const y={id:`yard`,start:[1,2,3]}', /test yard/], ['assets/f.bin.gz', gzipSync('/home/somebody/x'), /path of a computer/],
  ];
  for (const [i, [name, data, what]] of bad.entries()) { await put(`bad${i}/${name}`, data); const found = leaks(join(work, `bad${i}`)); assert.equal(found.length, 1, `${name}: ${found}`); assert.match(found[0], what); }
  // The same inside a pack, where nobody would see it.
  const data = gzipSync(Buffer.from('made on /Us' + 'ers/somebody/models/horse.blend')), id = createHash('sha256').update(data).digest('hex').slice(0, 32);
  await put(`packed/packs/${id}.pack`, data); await put('packed/packs/old.pack', 'x');
  await put('packed/packs/manifest.json', JSON.stringify({ format: 1, build: 'x', shell: [], packs: [], shards: [{ id, size: data.length }], files: { 'things/horse.bin': { s: 0, o: 0, n: data.length, z: 42 } } }));
  assert.deepEqual(leaks(join(work, 'packed')).map((l) => l.split(':')[0]).sort(), ['packs/old.pack', 'things/horse.bin']);
});

test('a cached check never hides changed content under a reused file name', async () => {
  const cache = join(work, 'checks');
  await put('cached/game.js', 'console.log(1)');
  assert.deepEqual(leaks(join(work, 'cached'), false, cache), []);
  assert.deepEqual(leaks(join(work, 'cached'), false, cache), []);
  await put('cached/game.js', 'fetch("/lab/reports")');
  assert.equal(leaks(join(work, 'cached'), false, cache).length, 1);
});

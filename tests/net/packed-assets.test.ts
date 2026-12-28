import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { packedAssets } from '../../server/packed-assets.ts';
import { columns } from '../../src/shared/columns.ts';

test('installed host reads the same bytes as the renderer, including packed columns', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'kom pack '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = Uint8Array.from({ length: 1031 }, (_, i) => i * 7);
  const compressed = gzipSync(Buffer.from(columns(source.buffer, 32, false)));
  await writeFile(join(dir, 'city.pack'), Buffer.concat([Buffer.from('raw'), compressed]));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ shards: [{ id: 'city' }], files: {
    first: { s: 0, o: 0, n: 3 }, props: { s: 0, o: 3, n: compressed.length, z: source.length, stride: 32 },
    bad: { s: 0, o: 3, n: compressed.length + 1 },
  } }));
  const read = packedAssets(dir);
  assert.deepEqual(await read('props'), source.buffer);
  assert.equal(new TextDecoder().decode((await read('first'))!), 'raw');
  assert.equal(await read('absent'), null);
  await assert.rejects(read('bad'), /Incomplete/);
});

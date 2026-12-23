import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { shardsFor } from '../../src/client/core/install-manifest.ts';
import { assign, loadRules, pack } from '../../tools/pack/pack.ts';
import { makeZip } from '../../tools/pack/zip.ts';

const work = await mkdtemp(join(tmpdir(), 'kom-pack-')), built = join(work, 'built'), dist = join(work, 'dist');
after(() => rm(work, { recursive: true, force: true }));
const file = async (path: string, size: number, seed: number) => {
  const data = Buffer.alloc(size);
  for (let i = 0, x = seed; i < size; i += 4) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; data.writeInt32LE(x, i); }
  await mkdir(join(built, path, '..'), { recursive: true });
  await writeFile(join(built, path), data);
};
const none = { exclude: [], rules: [], areas: {} };

test('files go to the right pack and tier', async () => {
  const rules = await loadRules(), at = (p: string) => assign(p, rules, () => null).map((x) => `${x.pack}:${x.tier}`).join();
  assert.equal(at('audio/voices/herald.bin'), 'audio:all');
  assert.equal(at('characters/knight.high.bin'), 'characters:high');
  assert.equal(at('characters/low/knight.bin'), 'characters:low');
  assert.equal(at('characters/highwayman.bin'), 'characters:all');
  assert.equal(at('vegetation/bark_colour_1024.bin'), 'vegetation:medium,vegetation:high');
});

test('one changed or added file leaves nearly every pack alone, and the zip opens', async () => {
  await mkdir(dist, { recursive: true });
  await writeFile(join(dist, 'index.html'), '<title>x</title>');
  for (let i = 0; i < 80; i++) await file(`city/${i}.bin`, 1 << 20, i + 1);
  const run = () => pack({ built, dist, rules: none, log: () => {} });
  const first = await run(), same = await run();
  assert.equal(first.build, same.build, 'the same input gives the same build');
  await file('city/40.bin', 1 << 20, 999);
  await file('city/40a.bin', 1 << 20, 998);
  const next = await run(), old = new Set(first.shards.map((s) => s.id)), fresh = next.shards.filter((s) => !old.has(s.id));
  assert.ok(fresh.length <= 3, `${fresh.length} of ${next.shards.length} packs changed`);
  const entry = next.files['city/40.bin'], shard = await readFile(join(dist, 'packs', `${next.shards[entry.s].id}.pack`));
  assert.deepEqual(shard.subarray(entry.o, entry.o + entry.n), await readFile(join(built, 'city/40.bin')));
  assert.equal(shardsFor(next, 'low', 'city').length, next.shards.length);

  const zip = await makeZip({ dist, tier: 'low', log: () => {} });
  if (process.platform === 'win32') return;
  assert.match(execFileSync('unzip', ['-t', zip]).toString(), /No errors detected/);
  assert.equal(JSON.parse(execFileSync('unzip', ['-p', zip, '*/packs/manifest.json'], { maxBuffer: 1e8 }).toString()).local, 'low');
});

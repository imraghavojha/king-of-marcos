import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { firstPacks, placeOf, shardsFor } from '../../src/client/core/install-manifest.ts';
import { PLACES } from '../../content/missions/explore.ts';
import { assign, loadRules, pack } from '../../tools/pack/pack.ts';
import { makeZip } from '../../tools/pack/zip.ts';

const work = await mkdtemp(join(tmpdir(), 'kom-pack-'));
after(() => rm(work, { recursive: true, force: true }));
/** Every test has folders of its own, so that none of them needs what another one left behind. */
const folders = (name: string) => ({ built: join(work, name, 'built'), dist: join(work, name, 'dist') });
const file = async (built: string, path: string, size: number, seed: number) => {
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
  assert.equal(at('lean/men.bin'), 'lean:low');
  assert.equal(assign('lean/town/3_-4-far.bin', rules, () => 'area-x').map((x) => `${x.pack}:${x.tier}`).join(), 'area-x:low');
});

test('one changed or added file leaves nearly every pack alone, and the zip opens', async () => {
  const { built, dist } = folders('many');
  await mkdir(dist, { recursive: true });
  await writeFile(join(dist, 'index.html'), '<title>x</title>');
  for (let i = 0; i < 80; i++) await file(built, `city/${i}.bin`, 1 << 20, i + 1);
  const run = () => pack({ built, dist, rules: none, log: () => {} });
  const first = await run();
  await file(built, 'city/40.bin', 1 << 20, 999);
  await file(built, 'city/40a.bin', 1 << 20, 998);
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

test('a place names what it needs, stores nothing twice and refuses to be incomplete', async () => {
  const { built, dist } = folders('place');
  for (const id of [1, 2, 3, 4]) await file(built, `city/tile-${id}.bin`, 3 << 20, id + 50);
  const run = (paths: string[]) => pack({ built, dist, rules: none, log: () => {}, places: [{ place: 'explore-hill', paths }] });
  const plain = await pack({ built, dist, rules: none, log: () => {} }), m = await run(['city/tile-1.bin', 'city/tile-3.bin']);
  assert.deepEqual(m.shards, plain.shards, 'the same files on the server');
  assert.equal((await pack({ built, dist, rules: none, log: () => {} })).build, plain.build, 'the same input gives the same build');
  const wanted = shardsFor(m, 'low', 'place-explore-hill');
  assert.deepEqual(new Set(wanted), new Set([m.files['city/tile-1.bin'].s, m.files['city/tile-3.bin'].s]));
  assert.deepEqual(new Set(shardsFor(m, 'low')), new Set(shardsFor(plain, 'low')));
  await assert.rejects(run(['city/tile-9.bin']), /explore-hill needs files/);
});

test('ground and houses of the lean renderer are packed by neighbourhood', async () => {
  const { built, dist } = folders('near'), building = (tile: string, x: number) => ({ tile, source: tile, hero: false, min: [x, 0, 0], max: [x + 20, 9, 20] });
  await file(built, 'lean/ground/0_0.webp', 9000, 1); await file(built, 'lean/ground/1_1.webp', 9000, 2); await file(built, 'lean/ground/9_0.webp', 9000, 3); await file(built, 'lean/ground/3_3.far.webp', 9000, 4); await file(built, 'lean/ground/0_0.open', 9000, 5);
  await file(built, 'lean/town/a.bin', 9000, 6); await file(built, 'lean/town/b.bin', 9000, 7); await mkdir(join(built, 'city/buildings'), { recursive: true }); await writeFile(join(built, 'city/buildings/index.json'), JSON.stringify({ buildings: [building('a', 10), building('b', 900)] }));
  const { files } = await pack({ built, dist, rules: { ...none, areas: { all: [-1000, -1000, 1000, 1000] } }, log: () => {} }), shard = (p: string) => files[`lean/${p}`].s;
  assert.equal(shard('ground/0_0.webp'), shard('ground/1_1.webp')); assert.equal(shard('ground/0_0.webp'), shard('town/a.bin'));
  assert.notEqual(shard('ground/0_0.webp'), shard('ground/9_0.webp')); assert.notEqual(shard('town/a.bin'), shard('town/b.bin'));
  assert.equal(shard('ground/3_3.far.webp'), shard('ground/0_0.open')); assert.notEqual(shard('ground/0_0.open'), shard('ground/0_0.webp'));
});

test('every place to explore has its own bounds and asks for its own list', async () => {
  const { areas } = await loadRules();
  for (const { id } of PLACES) {
    assert.ok(areas[`explore-${id}`], id);
    const first = firstPacks(`explore:${id},14.5,fog`, 'raghav', false);
    assert.ok(first.includes(`place-explore-${id}`) && !first.some((p) => p.includes(':') || p.includes(',')));
  }
  assert.equal(placeOf('04-new-year'), '04-new-year');
  assert.equal(firstPacks('04-new-year', 'raghav', false)[0], 'place-04-new-year');
  assert.deepEqual(firstPacks('01-quiet-hours', 'raghav', false).slice(0, 2), ['area-01-quiet-hours', 'place-01-quiet-hours']);
  // Only the first morning needs what people slept in, and only one person's.
  const { rules } = await loadRules(), home = (mission: string, lean: boolean) => firstPacks(mission, 'mohit', false, lean).filter((p) => p.startsWith('player-home'));
  for (const lean of [false, true]) { assert.deepEqual(home('01-quiet-hours', lean), ['player-home-mohit']); assert.deepEqual(home('04-new-year', lean), []); }
  assert.equal(rules.find((r) => new RegExp(r.match).test('characters/players/mohit_home.bin.gz'))?.pack, 'player-home-mohit');
});

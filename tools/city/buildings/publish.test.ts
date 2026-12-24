import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { after, test } from 'node:test';
import { loadCityTile, tilesNear } from '../../../src/shared/city-load.ts';
import { writeLooks, type BuildingLook } from '../../../src/client/world/buildings/look.ts';
import { checkCity } from './compile.ts';
import { packTile } from './pack.ts';
import { sampleHouse } from './sample.ts';

// A city of one house and one hero, damaged in each way that has gone wrong before.
const folder = `${await mkdtemp(join(tmpdir(), 'city-'))}/`;
after(() => rm(folder, { recursive: true, force: true }));
const house = sampleHouse(0), hero = { ...sampleHouse(1, 200), hero: true }, mesh = new Uint8Array([1, 2, 3]), print = createHash('sha1').update(mesh).digest('hex').slice(0, 16);
const look = (extra: Partial<BuildingLook> = {}): BuildingLook => ({ family: 'ranch', seed: 0, skins: [], parts: [], texts: [], ...extra });
const tile = (b: typeof house, l: BuildingLook) => new Uint8Array(packTile([b], writeLooks({ looks: [l], panels: new Uint8Array(b.panels.length * 4) })));
const entry = (b: typeof house, source: string, at: string) => ({ source, tile: at, min: b.min, max: b.max, panels: b.panels.length, hero: b.hero });
const index = { version: 1, tileSize: 128, heroes: { h: 'hall' }, builds: { hall: print }, buildings: [entry(house, 'a', '0_0'), entry(hero, 'h', '1_0'), { ...entry(house, 'gone', '0_2'), min: [0, 0, 300] as [number, number, number], max: [0, 0, 300] as [number, number, number], panels: 0 }] };
/** A whole city again, without anything an earlier test has left. */
const good = async () => {
  for (const part of ['tiles', 'heroes']) { await rm(folder + part, { recursive: true, force: true }); await mkdir(folder + part); }
  await writeFile(`${folder}index.json`, JSON.stringify(index));
  await writeFile(`${folder}tiles/0_0.bin`, tile(house, look()));
  await writeFile(`${folder}tiles/1_0.bin`, tile(hero, look({ family: 'hero', hero: 'hall', build: print })));
  await writeFile(`${folder}heroes/hall.mesh`, mesh);
  await writeFile(`${folder}heroes/hall.panels`, new Uint8Array(packTile([hero])));
};

test('a sound city passes, and files from others are left alone', async () => {
  await good();
  await writeFile(`${folder}heroes/light.bin`, 'x');
  assert.match(await checkCity(folder), /2 tiles and 1 heroes, 1 files from others kept/);
  assert.equal(loadCityTile(tile(house, look()).buffer as ArrayBuffer).buildings.length, 1);
});

test('nobody asks for a tile that only absorbed buildings stood in', () => {
  assert.deepEqual(tilesNear(index, 0, 300, 50), []);
  assert.deepEqual(tilesNear(index, 0, 0, 50), ['0_0']);
});

test('a missing tile is refused', async () => {
  await good();
  await rename(`${folder}tiles/0_0.bin`, `${folder}moved`);
  await assert.rejects(checkCity(folder), /tiles\/0_0\.bin is in the index but not in the folder/);
  await rename(`${folder}moved`, `${folder}tiles/0_0.bin`);
});

test('a mesh newer than its walls is refused, and so is the reverse', async () => {
  await good();
  await writeFile(`${folder}heroes/hall.mesh`, new Uint8Array([1, 2, 4]));
  await assert.rejects(checkCity(folder), /mesh of hall is from another build/);
  await good();
  await writeFile(`${folder}tiles/1_0.bin`, tile(hero, look({ family: 'hero', hero: 'hall', build: 'older' })));
  await assert.rejects(checkCity(folder), /walls of hall are from another build/);
});

test('leftovers are refused', async () => {
  await good();
  await writeFile(`${folder}tiles/9_9.bin`, tile(house, look()));
  await assert.rejects(checkCity(folder), /tiles\/9_9\.bin is left over/);
});

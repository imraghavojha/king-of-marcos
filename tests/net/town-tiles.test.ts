import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { Town } from '../../src/client/lean/town.ts';
import { CITY_VERSION, type CityIndex } from '../../src/shared/city.ts';
import { INDEX_PATH, tilesNear } from '../../src/shared/city-load.ts';
import { leanFilesFor, places } from '../../tools/pack/places.ts';

// Exercise the actual stream selection without decoding a mesh or creating a graphics context.
function requests(index: CityIndex, locations: readonly number[][], has?: (path: string) => boolean) {
  const asked = new Set<string>(), previous = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: class {} });
  try {
    const gl = new Proxy({}, { get: () => () => {} }) as WebGL2RenderingContext;
    const town = new Town(gl, { has, async ensure() {}, async json() { throw new Error(); },
      buffer(path) { asked.add(path); return new Promise<ArrayBuffer>(() => {}); },
    }, index, { detail: 40, full: 150, plain: 620 });
    for (const [x, , z] of locations) town.stream(x, z, Infinity);
    return [...asked].sort();
  } finally {
    if (previous) Object.defineProperty(globalThis, 'Worker', previous);
    else Reflect.deleteProperty(globalThis, 'Worker');
  }
}

test('removed footprints neither request a tile nor extend the bounds of a mixed tile', () => {
  const index: CityIndex = { version: CITY_VERSION, tileSize: 128, buildings: [
    { source: 'gone', tile: 'empty', min: [0, 0, 0], max: [0, 0, 0], panels: 0, hero: false },
    { source: 'old', tile: 'shared', min: [0, 0, 0], max: [0, 0, 0], panels: 0, hero: false },
    { source: 'kept', tile: 'shared', min: [180, 0, 0], max: [192, 6, 10], panels: 4, hero: false },
  ] };
  const start = [0, 0, 0], expected = ['lean/town/shared-far.bin'];
  assert.deepEqual(tilesNear(index, 0, 0, 450), ['shared']);
  assert.deepEqual(requests(index, [start]), expected);
  assert.deepEqual(leanFilesFor(index, start).filter(p => p.startsWith('lean/town/')), expected);
});

test('a tile baked only for the skyline stays available when the camera gets close', () => {
  const index: CityIndex = { version: CITY_VERSION, tileSize: 128, buildings: [
    { source: 'edge', tile: 'edge', min: [0, 0, 0], max: [12, 6, 10], panels: 4, hero: false },
  ] };
  const far = 'lean/town/edge-far.bin';
  assert.deepEqual(requests(index, [[0, 0, 0]], path => path === far), [far]);
});

const built = 'assets/built', townDir = process.env.TOWN_TILE_DIR ?? built + '/lean/town';
test('the town index only requests files present in the build', { skip: !existsSync(townDir) || !existsSync(built + '/' + INDEX_PATH) }, async () => {
  const index: CityIndex = JSON.parse(readFileSync(built + '/' + INDEX_PATH, 'utf8'));
  const city = new Set(readdirSync(built + '/city/buildings/tiles'));
  const lean = new Set(readdirSync(townDir).map(name => 'lean/town/' + name));
  const tiles = tilesNear(index, 0, 0, Infinity);
  assert.ok(tiles.length && lean.size);
  assert.deepEqual(tiles.filter(name => !city.has(name + '.bin')), []);
  const locations = (await places()).flatMap(({ mission }) => [mission.start, ...Object.values(mission.areas).map(a => a.center)]);
  const asked = requests(index, locations, path => lean.has(path));
  assert.ok(asked.length);
  assert.deepEqual(asked.filter(path => !lean.has(path)), []);
});

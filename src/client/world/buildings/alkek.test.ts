// Mission 12: the floor of the gallery on seven was laid with the clay tile of the roofs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { answer } from './worker.ts';
import { layBakedGallery } from './alkek.ts';
import { layerOf } from './mesh.ts';

const index = new URL('../../../../assets/built/city/buildings/index.json', import.meta.url), hero = new URL('../../../../assets/built/city/buildings/heroes/alkek.mesh', import.meta.url);
const bytes = (u: URL) => { const b = readFileSync(u); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };

test('the gallery of the library is laid with floor tiles and not with those of a roof', { skip: !existsSync(hero) || !existsSync(index) }, () => {
  const city = JSON.parse(readFileSync(index, 'utf8')), id = city.buildings.findIndex((b: { source: string }) => city.heroes[b.source] === 'alkek'), b = city.buildings[id];
  assert.equal(id, 26, 'the lean renderer knows this house by its number');
  const tile = new URL(`../../../../assets/built/city/buildings/tiles/${b.tile}.bin`, import.meta.url);
  const made = answer({ kind: 'near', tile: b.tile, id, around: [{ at: [-413.3, 26.2, 12.4], radius: 60 }], broken: [], data: bytes(tile), heroes: [['alkek', bytes(hero)]] } as never) as { inside: { tint: Uint8Array; position: Float32Array } };
  const layers = new Set<number>(); let floor = 0;
  for (let i = 0; i < made.inside.tint.length; i += 4) { layers.add(made.inside.tint[i + 3]); if (made.inside.tint[i + 3] === layerOf('tileFloor')) floor++; }
  assert.ok(!layers.has(layerOf('clayTile')), 'no roof tile indoors'); assert.ok(floor >= 480, `${floor} corners of floor`);
});

test('the ready-made tile of the lean renderer too, and only what faces up', () => {
  const v = new Uint8Array(40); v[7] = v[27] = layerOf('clayTile'); v[9] = 127;
  layBakedGallery(v, Uint32Array.of(0, 1, 0), 0, 3);
  assert.deepEqual([v[7], v[27]], [layerOf('tileFloor'), layerOf('clayTile')]);
});

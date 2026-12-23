import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { tilePath } from '../../../src/shared/city-load.ts';
import { answer } from '../../../src/client/world/buildings/worker.ts';
import type { CityIndex } from '../../../src/shared/city.ts';

const read = async (path: string) => { const b = await readFile(new URL(`../../../assets/built/${path}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(new URL('../../../assets/built/city/buildings/index.json', import.meta.url), 'utf8')) as CityIndex;

// One tile with ordinary houses and one with a landmark, whose middle level is cut down from its full model.
const houses = index.buildings.find((b) => !b.hero && b.panels > 60)!.tile, landmark = index.buildings.find((b) => index.heroes?.[b.source] === 'arba-one')!;

for (const tile of [houses, landmark.tile]) test(`tile ${tile}: a break at a distance finds its panel in the shared mesh`, async () => {
  const slugs = index.buildings.filter((b) => b.tile === tile && b.hero).map((b) => index.heroes?.[b.source]).filter((s) => s !== undefined);
  const heroes = await Promise.all(slugs.map(async (s): Promise<[string, ArrayBuffer]> => [s, await read(`city/buildings/heroes/${s}.mesh`)]));
  const ask = { kind: 'mid' as const, tile, data: await read(tilePath(tile)), heroes, origin: [0, 0, 0] as [number, number, number], gone: [] as [number, number[]][], army: [] };
  const whole = answer(ask)!;
  let drawn = 0;
  for (const name of ['solid', 'glass'] as const) {
    const mesh = whole[name]!; let covered = 0;
    for (const [id, ranges] of mesh.parts!) for (let p = 0; p < ranges.length / 2; p++) {
      const at = ranges[p * 2], n = ranges[p * 2 + 1];
      covered += n; if (n) drawn++;
      for (let i = at; i < at + n; i++) assert.equal(mesh.slots[mesh.index[i] * 2], id, 'the range reaches into another building');
    }
    assert.equal(covered, mesh.index.length, 'some triangles belong to no panel');
  }
  assert.ok(drawn > 50);
  // Emptying a landmark's panel must leave exactly what a new mesh without it would have.
  const id = index.buildings.findIndex((b) => b.tile === tile && b.panels > 60), panels = [...Array(index.buildings[id].panels).keys()].filter((p) => p % 3 === 0);
  if (!index.buildings[id].hero) return;
  const rebuilt = answer({ ...ask, data: null, heroes: [], gone: [[id, panels]] })!;
  for (const name of ['solid', 'glass'] as const) {
    const ranges = whole[name]!.parts!.get(id)!, lost = panels.reduce((sum, p) => sum + (ranges[p * 2 + 1] ?? 0), 0);
    assert.equal(whole[name]!.index.length - lost, rebuilt[name]!.index.length);
  }
});

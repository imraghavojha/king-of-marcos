import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { loadCityTile } from '../../../src/shared/city-load.ts';
import { buildFar, buildMeshes, contextOf } from '../../../src/client/world/buildings/facade.ts';
import { readLooks, writeLooks } from '../../../src/client/world/buildings/look.ts';
import type { MeshData } from '../../../src/client/world/buildings/mesh.ts';
import { generate } from './grammar.ts';
import { familyOf, hash, random } from './style.ts';
import { loadCity } from './compile.ts';
import { packTile } from './pack.ts';

const { buildings, site } = await loadCity();
const seen = new Set<string>(), samples: ReturnType<typeof generate>[] = [];
buildings.forEach((b, i) => {
  if (b.underground) return;
  const s = site(i), family = familyOf(b, s.place, random(hash(b.id)));
  if (seen.has(family) || s.place.area > 1500) return;
  seen.add(family);
  samples.push(generate(b, i, s));
});

/** Every triangle must face the way its normals point, or walls vanish. */
function check(name: string, m: MeshData) {
  let wrong = 0;
  for (let i = 0; i < m.index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => m.index[i + k]), p = m.position, e = [0, 1, 2].map((k) => p[b * 3 + k] - p[a * 3 + k]), f = [0, 1, 2].map((k) => p[c * 3 + k] - p[a * 3 + k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (n[0] * m.normal[a * 4] + n[1] * m.normal[a * 4 + 1] + n[2] * m.normal[a * 4 + 2] < -1e-6) wrong++;
  }
  assert.equal(wrong, 0, `${name}: ${wrong} of ${m.index.length / 3} triangles are inside out`);
}

test('every family builds clean meshes at every level', () => {
  const rows: string[] = [];
  for (const g of samples) {
    const { family } = g.look, c = contextOf(g.building, g.look, g.meta), t = performance.now(), near = buildMeshes(c, 0, { at: g.building.panels[0].center, radius: 12 }), ms = performance.now() - t, mid = buildMeshes(c, 1, null), far = buildFar(c);
    for (const [k, m] of Object.entries({ near: near.solid, glass: near.glass, inside: near.inside, mid: mid.solid, midGlass: mid.glass, far: far.solid, farGlass: far.glass })) check(`${family} ${g.building.id} ${k}`, m);
    rows.push(`${family} ${g.building.panels.length}p: near ${near.solid.index.length / 3} glass ${near.glass.index.length / 3} inside ${near.inside.index.length / 3} mid ${(mid.solid.index.length + mid.glass.index.length) / 3} far ${(far.solid.index.length + far.glass.index.length) / 3} ${ms.toFixed(1)}ms`);
  }
  console.log(rows.join('\n'));
});

test('looks survive packing', () => {
  const g = samples[0], tile = loadCityTile(packTile([g.building], writeLooks({ looks: [g.look], panels: g.meta }))), back = readLooks(tile.extra);
  assert.deepEqual(back.looks, [JSON.parse(JSON.stringify(g.look))]);
  assert.deepEqual([...back.panels], [...g.meta]);
});

test('published tiles load and mesh', async () => {
  const index = JSON.parse(await readFile(new URL('../../../assets/built/city/buildings/index.json', import.meta.url), 'utf8')) as { buildings: { tile: string; panels: number }[] };
  for (const name of new Set(index.buildings.filter((b) => b.panels).map((b) => b.tile).filter((_, i) => i % 900 === 0))) {
    const file = await readFile(new URL(`../../../assets/built/city/buildings/tiles/${name}.bin`, import.meta.url)), tile = loadCityTile(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer), { looks, panels } = readLooks(tile.extra);
    assert.equal(looks.length, tile.buildings.length);
    let at = 0;
    tile.buildings.forEach((b, i) => { if (!looks[i].hero) buildFar(contextOf(b, looks[i], panels.subarray(at, at + b.panels.length * 4))); at += b.panels.length * 4; });
    assert.equal(at, panels.length);
  }
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Structure, loadCityTile } from '../../../src/shared/city-load.ts';
import { cutPanel } from '../../../src/client/world/buildings/chunks.ts';
import { buildFar, buildMeshes, contextOf } from '../../../src/client/world/buildings/facade.ts';
import { readLooks, writeLooks } from '../../../src/client/world/buildings/look.ts';
import type { MeshData } from '../../../src/client/world/buildings/mesh.ts';
import { panelArea } from './builds.ts';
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
    // Written out: this runs for some millions of triangles.
    const p = m.position, a = m.index[i], b = m.index[i + 1] * 3, c = m.index[i + 2] * 3, x = p[a * 3], y = p[a * 3 + 1], z = p[a * 3 + 2];
    const ex = p[b] - x, ey = p[b + 1] - y, ez = p[b + 2] - z, fx = p[c] - x, fy = p[c + 1] - y, fz = p[c + 2] - z;
    if ((ey * fz - ez * fy) * m.normal[a * 4] + (ez * fx - ex * fz) * m.normal[a * 4 + 1] + (ex * fy - ey * fx) * m.normal[a * 4 + 2] < -1e-6) wrong++;
  }
  assert.equal(wrong, 0, `${name}: ${wrong} of ${m.index.length / 3} triangles are inside out`);
}

test('every family builds clean meshes at every level', () => {
  const rows: string[] = [];
  for (const g of samples) {
    const { family } = g.look, c = contextOf(g.building, g.look, g.meta), t = performance.now(), near = buildMeshes(c, 0, [{ at: g.building.panels[0].center, radius: 12 }]), ms = performance.now() - t, mid = buildMeshes(c, 1, null), far = buildFar(c);
    for (const [k, m] of Object.entries({ near: near.solid, glass: near.glass, inside: near.inside, mid: mid.solid, midGlass: mid.glass, far: far.solid, farGlass: far.glass })) check(`${family} ${g.building.id} ${k}`, m);
    rows.push(`${family} ${g.building.panels.length}p: near ${near.solid.index.length / 3} glass ${near.glass.index.length / 3} inside ${near.inside.index.length / 3} mid ${(mid.solid.index.length + mid.glass.index.length) / 3} far ${(far.solid.index.length + far.glass.index.length) / 3} ${ms.toFixed(1)}ms`);
  }
  console.log(rows.join('\n'));
});

test('broken buildings show clean torn edges, and pieces fill the panel they came from', () => {
  for (const g of samples) {
    const c = contextOf(g.building, g.look, g.meta), wall = g.building.panels.findIndex((p) => p.kind === 'wall' && p.half[0] > 0.8), roof = g.building.panels.findIndex((p) => p.kind === 'roof' && !p.outline);
    const state = new Structure(g.building), gone = [wall, roof].filter((i) => i >= 0);
    state.remove(gone);
    const torn = buildMeshes(c, 0, gone.map((i) => ({ at: g.building.panels[i].center, radius: 6 })), state.standing);
    check(`${g.look.family} torn`, torn.solid); check(`${g.look.family} torn inside`, torn.inside);
    for (const i of gone) {
      assert.equal(torn.solid.ranges[i * 2 + 1], 0, 'a broken panel still draws');
      const p = g.building.panels[i], skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const }, chunks = cutPanel({ ...p, outer: skin, inner: skin, slabs: [] }, 5, 1), flat = p.kind === 'roof';
      // Broken concrete lies at every depth of the wall, and some of it went to dust: there it counts what somebody in front of it sees filled, not only what reaches the face.
      // What lies between pieces the size of a fist is dust on purpose (chunks.ts). Over 40 seeds and four sizes of wall 54 to 91 % are filled, 68 in the middle.
      if (p.build === 'concrete' || p.build === 'slab') {
        const [U, V] = [p.half[0], p.half[flat ? 2 : 1]], at = (i: number, half: number) => ((i + 0.5) / 30 - 1) * half; let seen = 0;
        for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) if (chunks.some((k) => Math.abs(k.x - at(i, U)) <= k.w / 2 && Math.abs((flat ? k.z : k.y) - at(j, V)) <= (flat ? k.d : k.h) / 2)) seen++;
        assert.ok(chunks.length > 3 && seen > 3600 * 0.5, `${g.look.family} ${p.build}: ${chunks.length} pieces fill ${(seen / 36).toFixed(0)} % of the wall`);
        continue;
      }
      const covered = chunks.filter((k) => Math.abs((flat ? k.y : -k.z) - p.half[flat ? 1 : 2]) < (flat ? k.h : k.d) * 0.6).reduce((s, k) => s + k.w * (flat ? k.d : k.h), 0), whole = panelArea(p);
      assert.ok(chunks.length > 3 && Math.abs(covered - whole) < whole * 0.15, `${g.look.family} ${p.build}: ${chunks.length} pieces cover ${covered.toFixed(2)} of ${whole.toFixed(2)}`);
    }
  }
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

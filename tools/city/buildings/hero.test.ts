import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Structure, cutGround, heroId, loadCityTile, placePanels, rayPanel, setPanels } from '../../../src/shared/city-load.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { readMeshes, writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { buildHero, parseMaterial } from './hero.ts';
import { packTile } from './pack.ts';

// The model is made on the Mac (tools/city/heroes/example/model.py) and is not in the repository.
const skip = !existsSync(new URL('../heroes/example/model.glb', import.meta.url)) && 'no model.glb here';
const { building, meshes, notes } = skip ? ({ building: { panels: [] }, meshes: null, notes: [] } as unknown as Awaited<ReturnType<typeof buildHero>>) : await buildHero('example', 3);
const { panels } = building;

const first = (o: Vec3, d: Vec3) => panels.map((p, i) => ({ i, p, t: rayPanel(p, o, d, 100) })).filter((h) => h.t >= 0).sort((a, b) => a.t - b.t)[0];

test('the example passes its own checks', { skip }, () => {
  assert.deepEqual(notes, []);
  assert.equal(loadCityTile(packTile([building])).buildings[0].panels.length, panels.length);
});

test('Blender axes arrive the right way round', { skip }, () => {
  const door = first([0, 1, -20], [0, 0, 1]);
  assert.equal(door.p.kind, 'door');
  assert.equal(first([-3, 1.6, -20], [0, 0, 1]).p.kind, 'window');
  assert.equal(first([-3, 1.6, 20], [0, 0, -1]).p.kind, 'window');
  const roof = first([1, 20, -2], [0, -1, 0]), slab = first([1, 2, 0], [0, -1, 0]);
  assert.equal(roof.p.kind, 'roof');
  // Lower towards the front, so a point nearer the eave is hit later.
  assert.ok(first([1, 20, -3], [0, -1, 0]).t > roof.t + 0.3);
  assert.equal(slab.p.kind, 'floor');
  assert.ok(Math.abs(slab.t - 2) < 1e-3, `floor is at ${2 - slab.t}`);
});

test('the mesh matches its panels', { skip }, () => {
  for (const [i, p] of panels.entries()) {
    const start = meshes.near.ranges[i * 2], count = meshes.near.ranges[i * 2 + 1];
    assert.ok(count > 0, `panel ${i} has no mesh`);
    const c = [0, 0, 0];
    for (let k = start; k < start + count; k++) for (let a = 0; a < 3; a++) c[a] += meshes.near.position[meshes.near.index[k] * 3 + a] / count;
    const reach = Math.hypot(...p.half);
    assert.ok(Math.hypot(c[0] - p.center[0], c[1] - p.center[1], c[2] - p.center[2]) < reach * 0.7 + 0.2, `panel ${i} (${p.kind}) mesh sits at ${c}, panel at ${p.center}`);
  }
  const again = readMeshes(writeMeshes(meshes).buffer as ArrayBuffer);
  assert.deepEqual(Object.keys(again), Object.keys(meshes));
  // Lossless for every array, including the ends of each number range.
  for (const [name, mesh] of Object.entries(meshes)) for (const [field, values] of Object.entries(mesh)) assert.deepEqual(again[name][field as 'index'], values, `${name}.${field}`);
  const edge = { position: Float32Array.of(-1200.5, 0, 4000.25, 3999, -0.0009765625, 7), normal: Int8Array.of(-127, 127, 0, -128, 127, -127, 1, 0), uv: Uint16Array.of(0, 65535, 65535, 0), tint: Uint8Array.of(0, 255, 0, 255, 255, 0, 255, 0), info: Uint8Array.of(1, 2, 3, 4, 250, 251, 252, 253), index: Uint32Array.of(0, 1, 70000), ranges: Uint32Array.of(0, 3, 3, 0) };
  assert.deepEqual(readMeshes(writeMeshes({ edge }).buffer as ArrayBuffer).edge, edge);
});

test('it stands with any one wall gone', { skip }, () => {
  for (const [i, p] of panels.entries()) {
    if (p.kind !== 'wall' || p.storey) continue;
    const fell = new Structure(building).remove([i]).map((j) => panels[j].kind);
    assert.ok(!fell.includes('roof') && !fell.includes('wall'), `wall ${i} brought down ${fell}`);
  }
});

test('material names', { skip }, () => {
  const read = (name: string) => parseMaterial({ getName: () => name } as never, 0);
  assert.equal(read('glass#aabbcc').glass, true);
  assert.deepEqual([read('ashlar#ffffff@0.6!0.2.001').look.dirt, read('ashlar#ffffff@0.6!0.2.001').look.glow], [0.6, 0.2]);
  assert.throws(() => read('marble#ffffff'), /palette/);
});

test('sets come away and return, and ground cuts stay inside their outline', { skip }, () => {
  const index = { version: 1, tileSize: 128, heroes: { a: 'x' }, sets: { x: { stage: [[1, 2]] as [number, number][] } }, buildings: [{ source: 'a', tile: '0_0', min: [0, 0, 0] as Vec3, max: [0, 0, 0] as Vec3, panels: 4, hero: true }] };
  assert.equal(heroId(index, 'x'), 0);
  assert.deepEqual(setPanels(index, 'x', 'stage'), [1, 2]);
  assert.throws(() => setPanels(index, 'x', 'stag'), /stage/);
  const world = { boxes: panels.map((panel) => ({ b: 0, base: 0, panel })), hp: Float32Array.from(panels, (p) => p.health), revision: 0 }, before = [...world.hp];
  placePanels(world, 0, [1, 2], false);
  assert.deepEqual([world.hp[0] > 0, world.hp[1], world.hp[2], world.revision], [true, 0, 0, 1]);
  placePanels(world, 0, [1, 2], true);
  assert.deepEqual([...world.hp], before);
  const fine = { x: 0, z: 0, width: 6, height: 6, step: 2, values: new Int16Array(36).fill(500) };
  cutGround({ fine }, [{ outline: [[1, 1], [7, 1], [7, 5], [1, 5]], top: 2 }]);
  assert.deepEqual([...fine.values].flatMap((v, i) => (v === 200 ? [i] : [])), [7, 8, 9, 13, 14, 15]);
});

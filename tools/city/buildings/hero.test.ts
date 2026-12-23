import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Structure, loadCityTile, rayPanel } from '../../../src/shared/city-load.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { readMeshes, writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { buildHero, parseMaterial } from './hero.ts';
import { packTile } from './pack.ts';

const { building, meshes, notes } = await buildHero('example', 3);
const { panels } = building;

const first = (o: Vec3, d: Vec3) => panels.map((p, i) => ({ i, p, t: rayPanel(p, o, d, 100) })).filter((h) => h.t >= 0).sort((a, b) => a.t - b.t)[0];

test('the example passes its own checks', () => {
  assert.deepEqual(notes, []);
  assert.equal(loadCityTile(packTile([building])).buildings[0].panels.length, panels.length);
});

test('Blender axes arrive the right way round', () => {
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

test('the mesh matches its panels', () => {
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
  assert.deepEqual(again.glass.index, meshes.glass.index);
});

test('it stands with any one wall gone', () => {
  for (const [i, p] of panels.entries()) {
    if (p.kind !== 'wall' || p.storey) continue;
    const fell = new Structure(building).remove([i]).map((j) => panels[j].kind);
    assert.ok(!fell.includes('roof') && !fell.includes('wall'), `wall ${i} brought down ${fell}`);
  }
});

test('material names', () => {
  const read = (name: string) => parseMaterial({ getName: () => name } as never, 0);
  assert.equal(read('glass#aabbcc').glass, true);
  assert.deepEqual([read('ashlar#ffffff@0.6!0.2.001').look.dirt, read('ashlar#ffffff@0.6!0.2.001').look.glow], [0.6, 0.2]);
  assert.throws(() => read('marble#ffffff'), /palette/);
});

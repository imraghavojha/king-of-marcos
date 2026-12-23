import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import { render } from '../../../../src/client/render/api.ts';
import { fixtures } from './fixtures.js';
import { spring } from '../lake-landing/seam.js';
import { g } from './levels.mjs';

const site = (slug) => JSON.parse(readFileSync(new URL('../' + slug + '/site.json', import.meta.url)));
const ctx = { scene: new T.Scene(), tier: 'low', level: { world: { ground: g } } };
const camera = new T.PerspectiveCamera();
function visit(at) {
  camera.position.fromArray(at);
  for (const pass of render.passes) if (pass.stage === 'beforeOpaque') pass.render({ camera, dt: 1 / 30 });
}
test('the restaurant loses just the struck pane, clears the poultry and restores both on reset', () => {
  const set = fixtures(ctx),
    data = site('strip-tapo');
  const apply = set.add(data),
    [pane, flock, steel] = ctx.scene.children;
  try {
    apply(new Set());
    visit(data.places.Poultry);
    assert.equal(pane.count, data.windows.length);
    assert.equal(flock.count, 3);
    assert.equal(steel.count, data.metal.length);
    const worn = Array.from(pane.geometry.attributes.impact.array);
    assert(worn.includes(1) && worn.filter(Boolean).length < worn.length / 3);
    assert(flock.visible && pane.visible);
    apply(new Set([data.windows[0][0], data.actors[0][0], data.metal[0][0]]));
    visit(data.places.Poultry);
    assert.equal(pane.count, data.windows.length - 1);
    assert(!flock.visible);
    assert.deepEqual(Array.from(pane.geometry.attributes.impact.array).slice(0, pane.count), worn.slice(1));
    assert.equal(steel.count, data.metal.filter(([owner]) => owner !== data.metal[0][0]).length);
    apply(new Set());
    visit(data.places.Poultry);
    assert.equal(pane.count, data.windows.length);
    assert(flock.visible);
    visit([0, 0, 0]);
    assert(!flock.visible && !pane.visible);
  } finally {
    set.dispose();
  }
  assert.equal(ctx.scene.children.length, 0);
  assert.equal(render.passes.length, 0);
});
test('all spring stations share buffers, follow the bed and leave no simulation or draw state behind', () => {
  const vents = Object.entries(site('lake-landing').places)
    .filter(([k]) => k.startsWith('Vent '))
    .map(([, v]) => v);
  const release = spring(ctx, vents);
  const root = ctx.scene.children[0],
    batches = root.children.filter((o) => o.isInstancedMesh);
  const original = batches.map((o) => o.geometry.uuid);
  try {
    assert.equal(batches.length, 6);
    for (const [x, y, z] of vents) {
      visit([x, -37.2, z]);
      assert(batches.every((o) => o.visible && o.count > 0 && o.count <= o.instanceMatrix.count));
      assert.deepEqual(
        batches.map((o) => o.geometry.uuid),
        original,
      );
      const [grass, stone, fish, turtle, shingle, bubbles] = batches;
      assert.equal(bubbles.position.x, x);
      assert.equal(bubbles.position.y, y);
      assert.equal(bubbles.position.z, z);
      for (const o of [grass, stone, fish, turtle, shingle]) {
        for (let j = 0; j < o.count; j++) {
          const px = o.instanceMatrix.array[j * 16 + 12],
            py = o.instanceMatrix.array[j * 16 + 13],
            pz = o.instanceMatrix.array[j * 16 + 14];
          assert(Math.hypot(x - px, z - pz) < 8);
          assert(py < -38.72 && py > y - 2);
        }
      }
      assert.equal(fish.count, 10);
      assert.equal(turtle.count, 1);
    }
    visit([840, -31, -542]);
    assert(batches.every((o) => !o.visible));
  } finally {
    release();
  }
  assert.equal(ctx.scene.children.length, 0);
  assert.equal(render.passes.length, 0);
});

test('close animal profiles have normalized normals, closed index ranges and distinct pigmentation', async () => {
  const { swimmer } = await import('../lake-landing/fauna.js');
  for (const turtle of [false, true]) {
    const geo = swimmer(turtle),
      { normal, color, position } = geo.attributes;
    const colours = new Set();
    for (let i = 0; i < normal.count; i++) {
      assert(Math.abs(new T.Vector3().fromBufferAttribute(normal, i).length() - 1) < 0.001);
      colours.add(new T.Color().fromBufferAttribute(color, i).getHex());
    }
    for (const i of geo.index.array) assert(i < position.count);
    assert(colours.size > 20);
    geo.dispose();
  }
});
test('the shared finish channels contain sparse, repeatable marks', async () => {
  const { wearSheet } = await import('./finishes.js');
  const a = wearSheet(),
    b = wearSheet();
  assert.deepEqual(a.image.data, b.image.data);
  const used = [0, 0, 0, 0];
  for (const [i, x] of a.image.data.entries()) if (x) used[i % 4]++;
  assert(used.every((n) => n > 500 && n < a.image.width * a.image.height * 0.14));
  a.dispose();
  b.dispose();
});

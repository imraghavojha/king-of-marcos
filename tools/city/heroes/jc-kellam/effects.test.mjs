// Run after hero.ts build jc-kellam with node --experimental-strip-types --test.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import * as T from 'three/webgpu';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { floorVisibility, failureEffects } from './effects.mjs';
import site from './site.json' with { type: 'json' };

test('moving between lobby, offices and roof reuses the index without resurrecting broken panels', () => {
  const { inside } = readMeshes(new Uint8Array(fs.readFileSync('assets/built/city/buildings/heroes/jc-kellam.mesh')).buffer);
  const ctx = { scene: new T.Scene(), camera: new T.PerspectiveCamera() };
  const geo = new T.BufferGeometry();
  geo.userData.ranges = inside.ranges;
  geo.setAttribute('slot', new T.BufferAttribute(new Uint16Array([12, 0]), 2, true));
  geo.setIndex(new T.BufferAttribute(inside.index.slice(), 1));
  const mesh = new T.Mesh(geo);
  ctx.scene.add(mesh);
  const broken = new Set(),
    cull = floorVisibility(ctx, 12, site, broken),
    buffer = geo.index;
  let largest = 0;
  for (const floor of [0, 4, 7, 10, 11, 8, 5, 2, 0]) {
    ctx.camera.position.y = site.levels[floor] + 1.6;
    cull.update(0.3);
    assert.equal(buffer, geo.index);
    const count = geo.drawRange.count;
    assert.ok(count > 0 && count < inside.index.length);
    largest = Math.max(largest, count / 3);
    const r = geo.userData.ranges;
    for (let id = 0; id < site.floors.length; id++) {
      if (Math.abs(site.floors[id] - floor) > 2) assert.equal(r[2 * id + 1], 0);
      else assert.equal(r[2 * id + 1], inside.ranges[2 * id + 1]);
    }
  }
  console.log('Peak intact interior triangles', largest, 'of', inside.index.length / 3);
  const target = site.floors.findIndex((f, i) => f === 0 && inside.ranges[2 * i + 1] && !site.protected.includes(i));
  broken.add(target);
  cull.update(0.3);
  assert.equal(geo.userData.ranges[target * 2 + 1], 0);
  cull.dispose();
  assert.equal(geo.drawRange.count, inside.index.length);
  const start = inside.ranges[2 * target];
  assert.ok(geo.index.array.slice(start, start + inside.ranges[2 * target + 1]).every((v) => v === 0));
  geo.dispose();
  mesh.material.dispose();
});

test('visual-only host can warn both landings, spray on breach, and reset without a level World', () => {
  const group = new T.Group(),
    fx = failureEffects(group, site, null, 12, new T.PerspectiveCamera());
  for (let stage = 0; stage < 7; stage++) {
    fx.warn(stage);
    fx.update(0.4);
    assert.ok(group.children.some((o) => o.count > 0));
    fx.reset();
    assert.ok(group.children.every((o) => o.count === 0));
  }
  fx.breach(site.stages[0].ids);
  fx.update(0.31);
  assert.ok(group.children.some((o) => o.count > 0));
  fx.update(10);
  assert.ok(group.children.every((o) => o.count === 0));
  fx.dispose();
  group.traverse((o) => o.geometry?.dispose());
});

test('solar film follows intact panes during lean and disappears when glass is broken', async () => {
  const { banquetGlazing } = await import('./effects.mjs');
  const g = new T.Group(),
    broken = new Set(),
    a = banquetGlazing(g, site, broken),
    m = g.children[0];
  const eye = new T.Vector3(...site.places.Banquet);
  a.update(eye, 0);
  assert.equal(m.count, 9);
  const before = m.instanceMatrix.array[12];
  a.update(eye, 0.01);
  assert.ok(m.instanceMatrix.array[12] > before);
  for (const gl of site.glazing) broken.add(gl.panel);
  a.update(eye, 0.01);
  assert.equal(m.count, 0);
  broken.clear();
  a.update(eye, 0);
  assert.equal(m.count, 9);
  a.dispose();
  assert.equal(g.children.length, 0);
});

// node --test tools/city/heroes/dorm-kit/hangs.test.mjs   Needs only the model.glb of both houses, which is made on the Mac; without it the test is skipped.
// Lamps and ceilings hang from the slab above them. They used to belong to the floor below, and stayed in the open sky when their slab had gone.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { NodeIO } from '@gltf-transform/core';

const GAP = 0.03;
/** Boxes of the parts of a mesh whose triangles hang together. */
function parts(mesh) {
  const out = [];
  for (const prim of mesh.listPrimitives()) {
    const p = prim.getAttribute('POSITION').getArray(), ix = prim.getIndices().getArray(), root = new Map(), own = new Map();
    const key = (i) => [0, 1, 2].map((k) => Math.round(p[i * 3 + k] * 500)).join(), find = (a) => { while (root.get(a) !== a) { root.set(a, root.get(root.get(a))); a = root.get(a); } return a; };
    const keys = Array.from({ length: p.length / 3 }, (_, i) => key(i)); keys.forEach((k) => root.set(k, k));
    for (let i = 0; i < ix.length; i += 3) for (const j of [1, 2]) root.set(find(keys[ix[i + j]]), find(keys[ix[i]]));
    keys.forEach((k, i) => { const r = find(k), b = own.get(r) ?? own.set(r, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]).get(r); for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], p[i * 3 + c]); b[c + 3] = Math.max(b[c + 3], p[i * 3 + c]); } });
    out.push(...own.values());
  }
  return out;
}
const touch = (a, b) => [0, 1, 2].every((c) => a[c] - GAP <= b[c + 3] && b[c] - GAP <= a[c + 3]);

for (const house of ['dorm-tower', 'dorm-jackson']) test(`${house}: what is over one's head hangs from its own slab, or stands on something`, { skip: !existsSync(new URL(`../${house}/model.glb`, import.meta.url)) && 'model.glb is made on the Mac: node model.mjs' }, async () => {
  const doc = await new NodeIO().read(new URL(`../${house}/model.glb`, import.meta.url).pathname), bad = [];
  let floors = 0;
  for (const node of doc.getRoot().listNodes()) {
    const x = node.getExtras(); if (x.panel !== 'floor' && x.panel !== 'roof' || x.storey > 2) continue;
    const [w, d, t] = x.size, reached = [[-w / 2, -t / 2, -d / 2, w / 2, t / 2, d / 2]], left = new Set(parts(node.getMesh()));
    floors++;
    for (let k = 0; k < reached.length; k++) for (const b of left) if (touch(reached[k], b)) { reached.push(b); left.delete(b); }
    const high = [...left].filter((b) => b[1] > 2.65 + t / 2 && Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.2);
    // Jackson has no floor over its first one: the ceilings of those rooms rest on their own partitions.
    if (house === 'dorm-jackson' && x.storey === 1) for (let i = high.length; i--; ) if (high[i][3] - high[i][0] > 3 || Math.abs(high[i][4] - high[i][1] - 0.09) < 0.01) high.splice(i, 1);
    if (high.length) bad.push(`${node.getName()}: ${high.length}, the first ${high[0].map((v) => v.toFixed(2)).join(' ')}`);
  }
  console.log(`${house}: ${floors} floors`);
  assert.ok(floors >= 7);
  assert.deepEqual(bad, []);
});

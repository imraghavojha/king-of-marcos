// node --test tools/city/heroes/jc-kellam/hangs.test.mjs   Needs only model.glb.
// A panel can break off alone, and then everything that was modelled with it goes too. So whatever belongs to a floor has to stand on it or hang
// from it. Lamps that belonged to the floor BELOW them stayed in the open sky when their ceiling had gone.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { NodeIO } from '@gltf-transform/core';

const GAP = 0.03;
/** Parts of a node that touch each other, by their boxes. The first one holds the panel itself. */
function groups(mesh) {
  const boxes = [];
  for (const prim of mesh.listPrimitives()) {
    const p = prim.getAttribute('POSITION').getArray(), ix = prim.getIndices().getArray(), root = new Map(), key = (i) => [0, 1, 2].map((k) => Math.round(p[i * 3 + k] * 500)).join(), find = (a) => { while (root.get(a) !== a) { root.set(a, root.get(root.get(a))); a = root.get(a); } return a; };
    const keys = Array.from({ length: p.length / 3 }, (_, i) => key(i)); keys.forEach((k) => root.set(k, k));
    for (let i = 0; i < ix.length; i += 3) for (const j of [1, 2]) root.set(find(keys[ix[i + j]]), find(keys[ix[i]]));
    const own = new Map();
    keys.forEach((k, i) => { const r = find(k), b = own.get(r) ?? own.set(r, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]).get(r); for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], p[i * 3 + c]); b[c + 3] = Math.max(b[c + 3], p[i * 3 + c]); } });
    boxes.push(...own.values());
  }
  return boxes;
}
const touch = (a, b) => [0, 1, 2].every((c) => a[c] - GAP <= b[c + 3] && b[c] - GAP <= a[c + 3]);

// Not the fire core, which never falls: its exit signs belong to the floor under them. Nor the hall on the eleventh: its folded ceiling is one with its floor, and no piece of a big moment takes that away.
test('what belongs to a floor stands on it or hangs from it', { skip: !existsSync(new URL('model.glb', import.meta.url)) && 'model.glb is made on the Mac: python3 model.py' }, async () => {
  const doc = await new NodeIO().read(new URL('model.glb', import.meta.url).pathname), bad = [];
  let floors = 0, parts = 0;
  for (const node of doc.getRoot().listNodes()) {
    const x = node.getExtras(); if (x.panel !== 'floor' || !(x.storey >= 1) || x.storey > 9 || node.getName().startsWith('core ')) continue;
    const [w, d, t] = x.size, all = groups(node.getMesh()), reached = [[-w / 2, -t / 2, -d / 2, w / 2, t / 2, d / 2]], left = new Set(all);
    floors++; parts += all.length;
    // The floor is one storey for the eye: a thing that stands on the tile beside it is as good.
    reached[0][0] -= 6; reached[0][2] -= 6; reached[0][3] += 6; reached[0][5] += 6;
    for (let k = 0; k < reached.length; k++) for (const b of left) if (touch(reached[k], b)) { reached.push(b); left.delete(b); }
    if (left.size) bad.push(`${node.getName()}: ${left.size}, the first ${(([a]) => a.map((v) => v.toFixed(2)).join(' '))([...left])}`);
  }
  console.log(`${floors} floors, ${parts} parts`);
  assert.ok(floors > 400);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} floors have something that touches nothing of theirs`);
});

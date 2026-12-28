import assert from 'node:assert/strict';
import test from 'node:test';
import { indexFaces } from '../../src/client/world/buildings/index-face.ts';
import { shape, VARIANTS } from '../../src/client/world/buildings/pieces.ts';

test('indexed fragments preserve every drawn corner, including its normal and paint', () => {
  let saved = 0;
  for (const kind of Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]) {
    for (let i = 0; i < VARIANTS[kind]; i++) {
      const g = shape(kind, i);
      assert.equal(g.index, null);
      indexFaces(g);
      if (!g.index) continue;
      const index = g.getIndex()!;
      assert.equal(index.count, g.attributes.position.count);
      for (const a of Object.values(g.attributes)) {
        for (let j = 0; j < index.count; j++) for (let k = 0; k < a.itemSize; k++)
          assert.ok(a.getComponent(index.getX(j), k) === a.getComponent(j, k));
      }
      saved += index.count - new Set(index.array).size;
    }
  }
  assert.ok(saved > 0);
});

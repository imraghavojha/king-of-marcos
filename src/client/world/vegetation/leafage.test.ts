// The lens in the crown of a tree: the plant goes away, and one it stands under or beside does not.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Leafage } from './leafage.ts';
import type { Variant } from './data.ts';

/** A plant with leaves as a ring from 1 to 2 m round its trunk and from 1.5 to 2.5 m up. `size`: square metres of one leaf, of which there are `count`. */
function plant(count: number, size: number, high = 6): { v: Variant; at: number[]; index: number[] } {
  const at: number[] = [], index: number[] = [], a = Math.sqrt(size * 2); let n = 7; const dice = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) { const turn = dice() * Math.PI * 2, r = Math.sqrt(1 + dice() * 3), x = Math.sin(turn) * r - a / 3, y = 1.5 + dice(), z = Math.cos(turn) * r - a / 3; index.push(i * 3, i * 3 + 1, i * 3 + 2); at.push(x, y, z, x + a, y, z, x, y, z + a); }
  return { v: { name: 'elm', height: high, radius: 2, trunk: 0.1, tree: true, boundRadius: 2, boundHeight: high, lods: [{ bark: [0, 0], leaf: [0, count * 3] }] }, at, index };
}
test('in the leaves, right beside them, under them, over them and at the trunk', () => {
  const p = plant(3000, 0.01), l = new Leafage([p.v], p.at, p.index); assert.equal(l.at(0, 1.6, 2.1), 2); assert.equal(l.at(0, 2.3, 2.1), 1); assert.equal(l.at(0, 1.6, 1.2), 1); assert.equal(l.at(0, 1.6, 0.6), 0); assert.equal(l.at(0, 0.1, 2.1), 0); assert.equal(l.at(0, 4, 2.1), 0); assert.equal(l.at(0, 1.6, 5), 0);
});
test('a few twigs do not take a tree away, and a plant lower than a lens is not asked at all', () => {
  const thin = plant(150, 0.01), low = plant(3000, 0.01, 1), l = new Leafage([thin.v, low.v], [...thin.at, ...low.at], [...thin.index, ...low.index.map((i) => i + 450)]); low.v.lods[0].leaf[0] = 450; assert.equal(l.at(0, 1.6, 2.1), 0); assert.equal(l.at(1, 1.6, 2.1), 0);
});

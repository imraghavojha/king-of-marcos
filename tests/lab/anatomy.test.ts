import assert from 'node:assert/strict';
import test from 'node:test';
import { joints, limbs, surface, torn, type Rigged, type Skin } from '../../src/client/lab/anatomy.ts';

// Hip, knee, foot: a leg of 1 m with a strip of skin along it.
const rig: Rigged = { parents: [-1, 0, 1], rest: [0, 1, 0, 0, 0.5, 0, 0, 0, 0] };
const still = () => { const m = new Float32Array(48); for (let b = 0; b < 3; b++) for (const k of [0, 5, 10, 15]) m[b * 16 + k] = 1; return m; };
const at = (m: Float32Array) => joints(rig, 3, (b, r, c) => m[b * 16 + c * 4 + r]);
const N = 21, leg: Skin = (() => {
  const position: number[] = [], joint: number[] = [], weight: number[] = [], index: number[] = [];
  for (let i = 0; i < N; i++) for (const x of [-0.05, 0.05]) { const y = 1 - i / (N - 1); position.push(x, y, 0); joint.push(y > 0.5 ? 0 : 1, 0, 0, 0); weight.push(255, 0, 0, 0); }
  for (let i = 0; i < N - 1; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  return { name: 'cloth', position, joint, weight, index, count: index.length };
})();
const all = (m: Float32Array) => [...limbs(rig, at(m), [0, 1, 2]), ...torn(leg, m, rig, at(m), 0, 1)];

test('a body at rest, and one that has turned and moved as a whole, is whole', () => {
  assert.deepEqual(all(still()), []);
  const m = still(), c = Math.cos(1), s = Math.sin(1);
  for (let b = 0; b < 3; b++) { m[b * 16] = c; m[b * 16 + 1] = s; m[b * 16 + 4] = -s; m[b * 16 + 5] = c; m[b * 16 + 12] = 40; m[b * 16 + 13] = -7; }
  assert.deepEqual(all(m), []);
});
test('a bent knee is whole', () => {
  const m = still();
  // The shin turns 90 degrees about the knee at (0, 0.5, 0).
  for (const b of [1, 2]) { m[b * 16 + 5] = 0; m[b * 16 + 6] = 1; m[b * 16 + 9] = -1; m[b * 16 + 10] = 0; m[b * 16 + 13] = 0.5; m[b * 16 + 14] = -0.5; }
  assert.deepEqual(all(m), []);
});
test('a foot that came off, and a shin that flew away with its skin, are noticed', () => {
  const foot = still(); foot[2 * 16 + 12] = 0.6;
  assert.match(all(foot)[0], /from where it is joined/);
  const shin = still(); shin[16 + 12] = shin[32 + 12] = 0.8;
  const what = all(shin); assert.ok(what.some((w) => /joined/.test(w)) && what.some((w) => /torn/.test(w)), what.join());
});
test('numbers that are none are noticed', () => { const m = still(); m[16 + 12] = NaN; assert.match(all(m).join(), /not a number/); });
test('skin far from its bone, and corners that do not exist, are noticed', () => {
  // The bone is where it should be, but the skin was made for another skeleton.
  const wrong: Skin = { ...leg, position: Array.from(leg.position, (v, i) => (i % 3 === 0 ? v + 0.02 : v)) }, m = still(), p = at(m); p[0] += 0.6; p[3] += 0.6;
  assert.ok(torn(wrong, m, rig, p, 0, 1).some((w) => /from its bone/.test(w)));
  assert.match(torn({ ...leg, index: [0, 1, 9999], count: 3 }, still(), rig, at(still()), 0, 1).join(), /past its vertices/);
});
test('missing triangles show in the surface of the part they belong to', () => {
  const full = surface([leg], 3), half = surface([{ ...leg, count: leg.count / 2 }], 3);
  assert.ok(Math.abs(full[0] + full[1] - 0.1) < 1e-6); assert.ok(half[0] > full[0] * 0.95 && half[1] < full[1] * 0.1);
});

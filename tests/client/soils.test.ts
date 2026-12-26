import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { HeightField } from '../../src/shared/height.ts';
import { soils } from '../../src/client/world/terrain/soil.ts';

const N = 9, field = (cover: number[], height = (_x: number, _z: number) => 0): HeightField =>
  ({ fine: { x: 0, z: 0, width: N, height: N, step: 2, values: Int16Array.from({ length: N * N }, (_, i) => Math.round(height(i % N, Math.floor(i / N)) * 100)) }, cover: Uint8Array.from(cover) }) as unknown as HeightField;
const map = (at: (x: number, z: number) => number): number[] => Array.from({ length: N * N }, (_, i) => at(i % N, Math.floor(i / N))), near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} instead of ${b}`);

test('a bed keeps its soil up to the edge of the path', () => {
  const h = field(map((x) => (x < 4 ? 2 : x === 4 ? 9 : 0)));
  near(soils(h, 3, 4, [0, 0, 0, 0])[0], 1); // beside the path
  near(soils(h, 4, 4, [0, 0, 0, 0])[0], 0.5); // under the path, so that nothing fades before it
  near(soils(h, 5, 4, [0, 0, 0, 0])[0], 0);
});
test('two soils change over in steps, and all shares together are never more than one', () => {
  const h = field(map((x, z) => (x + (z >> 1) < 5 ? 2 : 3)));
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) near(soils(h, x, z, [0, 0, 0, 0]).reduce((a, b) => a + b), 1);
  const [duff, sand] = soils(h, 3, 4, [0, 0, 0, 0]); assert.ok(duff > 0.12 && duff < 0.88 && sand > 0.12, `${duff} ${sand}`);
});
test('one single bed point stays a bed', () => { assert.ok(soils(field(map((x, z) => (x === 4 && z === 4 ? 2 : 0))), 4, 4, [0, 0, 0, 0])[0] > 0.5); });
test('gravel lies at the foot of a slope of leaves and not on it', () => {
  const h = field(map(() => 2), (x) => Math.max(0, x - 4) * 0.8);
  assert.ok(soils(h, 4, 4, [0, 0, 0, 0])[1] > 0.3); near(soils(h, 7, 4, [0, 0, 0, 0])[1], 0); near(soils(h, 2, 4, [0, 0, 0, 0])[1], 0);
});
test('paving alone has no soil', () => { assert.deepEqual(soils(field(map(() => 9)), 4, 4, [1, 1, 1, 1]), [0, 0, 0, 0]); });

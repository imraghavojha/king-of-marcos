import assert from 'node:assert/strict';
import test from 'node:test';
import { lowerBack } from './supper-chair.ts';
import { backTop } from '../../../shared/supper-chair.ts';

test('only the red back is shorter, including on a second visit to either city mesh', () => {
  for (const lean of [false, true]) {
    const stride = lean ? 10 : 3, scale = lean ? 128 : 1, floor = lean ? -32.29 : 0.26;
    const p = lean ? new Int16Array(6 * stride) : new Float32Array(6 * stride);
    const heights = [0.65, 1.035, 2.4, 2.595, 2.4, 0.3];
    heights.forEach((h, i) => { p[i * stride + 1] = lean ? Math.round((floor + h) * scale) : floor + h; });
    const index = Uint32Array.of(4, 0, 1, 2, 2, 3, 5, 4);
    const read = (i: number) => p[i * stride + 1] / scale - floor;
    lowerBack(p, index, 1, 6);
    for (const i of [0, 1, 4, 5]) assert.ok(Math.abs(read(i) - heights[i]) < 0.005);
    assert.ok(Math.abs(read(2) - backTop) < 0.01);
    assert.ok(read(3) > backTop && read(3) < backTop + 0.12);
    const once = p.slice();
    lowerBack(p, index, 1, 6);
    assert.deepEqual(p, once);
  }
});

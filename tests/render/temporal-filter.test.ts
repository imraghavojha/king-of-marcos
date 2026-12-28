import test from 'node:test';
import assert from 'node:assert/strict';
import { RECONSTRUCTION_LIMIT } from '../../src/client/render/post.ts';

// Match the signed weights used by the temporal reconstruction shader.
function weight(x: number, y: number, ratio: number) {
  let sum = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const dd = ((x-i)**2 + (y-j)**2) * ratio**2;
    sum += Math.max(0, 1 - dd * 0.25)**3 * (1 - dd);
  }
  return sum;
}

test('the reconstruction retains positive support through a whole jitter cycle on Retina', () => {
  assert.ok(weight(0.5, 0.5, 2560 / 1600) < 0);
  for (const width of [2560, 1920, 1600, 1248, 1024]) {
    const ratio = Math.min(RECONSTRUCTION_LIMIT, 2560 / width);
    if (width >= 1920) assert.equal(ratio, 2560 / width);
    for (let i = -32; i <= 32; i++) for (let j = -32; j <= 32; j++) {
      assert.ok(weight(i / 64, j / 64, ratio) > 0.02);
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { spot, inTower } from '../../content/missions/09-top-down/places.ts';
import { clearLanding } from '../../src/client/world/buildings/kellam.ts';

test('only the eighth-floor board moves out of the breach, once, in both city formats', () => {
  for (const packed of [false, true]) {
    const stride = packed ? 10 : 3, scale = packed ? 128 : 1;
    const origin = packed ? [128, 0, 0] : [141.855, -33.96, 59.71];
    const p = packed ? new Int16Array(4 * stride) : new Float32Array(4 * stride);
    const points = [[-3.86, 4.05, 0.01], [-1.90, 4.38, 2.12], [-3, 4.35, 1.4], [-3, 5, 0.8]];
    points.forEach(([x, z, up], i) => spot(8, x, z, up).forEach((v, k) => { p[i * stride + k] = Math.round((v - origin[k]) * scale * (packed ? 1 : 1024)) / (packed ? 1 : 1024); }));
    const index = Uint32Array.from([0, 1, 2, 2, 1, 0, 3, 3, 3]);
    assert.equal(clearLanding(p, index, 0, index.length, 1196), undefined);
    assert.ok(clearLanding(p, index, 0, index.length, 1197));
    assert.equal(clearLanding(p, index, 0, index.length, 1197), undefined);
    points.forEach(([x, z], i) => {
      const [u, v] = inTower(p[i * stride] / scale + origin[0], p[i * stride + 2] / scale + origin[2]);
      assert.ok(Math.abs(u - x) < 0.012);
      assert.ok(Math.abs(v - z - (i === 3 ? 0 : 6)) < 0.012);
    });
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three/webgpu';
import { vaultCut } from '../../src/client/world/terrain/land.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the uphill terrain stops at the wall of the Vault and stays under the floor inside', async () => {
  const { ground } = (await levelFor('13-bus-loop'))();
  assert.ok(ground && 'terrainHeight' in ground);
  const clipped = (x: number, y: number, z: number) => {
    const q = new Vector3(x, y, z).applyMatrix4(vaultCut);
    return Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) <= 1;
  };
  // Walk the inner face of the angled wall, then the same line outside.
  let peaks = 0;
  for (let step = 0; step <= 480; step++) {
    const t = step / 480;
    const x = -570.009 + t * 36.117, z = -8.523 + t * 36.276;
    for (const d of [0.16, 0.4, 0.8, 1.2]) {
      const u = x + d * 0.7087, v = z - d * 0.7055;
      const y = ground.terrainHeight(u, v);
      if (y > 5.12) {
        peaks++;
        assert.ok(clipped(u, y, v), 'terrain above the floor at ' + [u, y, v]);
      }
      assert.ok(!clipped(u, 4.83, v));
      assert.ok(!clipped(x - d * 0.7087, 6.2, z + d * 0.7055));
    }
  }
  assert.ok(peaks > 100, 'sampled the raised ground');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { fitBackline } from '../../src/client/world/buildings/backline.ts';

const file = 'assets/built/city/buildings/heroes/square-ne.mesh';
test('the three mics and two speakers retain their own panels and leave the stage and backdrop intact', { skip: !existsSync(file) }, () => {
  const m = readMeshes(readFileSync(file).buffer as ArrayBuffer, 'interior').inside;
  const vertex = m.position.length / 3, before = m.index, ranges = m.ranges.slice();
  fitBackline(m);
  const equipment = new Map([[965, 212], [966, 106], [975, 180], [976, 180]]);
  for (let i = 0; i < ranges.length; i += 2) {
    const indices = m.index.subarray(m.ranges[i], m.ranges[i] + m.ranges[i + 1]);
    if (equipment.has(i / 2)) {
      assert.equal(indices.filter(v => v < vertex).length, ranges[i + 1] - equipment.get(i / 2)! * 3);
      assert.ok(indices.some(v => v >= vertex));
    } else assert.deepEqual(indices, before.subarray(ranges[i], ranges[i] + ranges[i + 1]));
  }
  const heads = new Set<number>(), a = -2.995925193727107;
  for (let i = vertex * 3; i < m.position.length; i += 3) {
    const [x, y, z] = m.position.subarray(i, i + 3);
    assert.ok(y >= 1.405 && y < 3);
    if (y > 2.94) heads.add(Math.round((x * Math.cos(a) - z * Math.sin(a)) * 10));
  }
  assert.deepEqual(heads, new Set([108, 126, 144]));
});

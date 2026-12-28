import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { hangCostumes } from '../../src/client/world/buildings/costumes.ts';

const file = 'assets/built/city/buildings/heroes/theatre-center.mesh';
test('costumes replace just the 13 cardboard forms on each wardrobe deck', { skip: !existsSync(file) }, () => {
  const m = readMeshes(readFileSync(file).buffer as ArrayBuffer, 'interior').inside;
  const base = m.position.length / 3, before = m.index, ranges = m.ranges.slice();
  hangCostumes(m);
  let at = 0;
  for (let i = 0; i < ranges.length; i += 2) {
    const indices = m.index.subarray(at, at + m.ranges[i + 1]);
    assert.equal(m.ranges[i], at);
    if (i / 2 === 471 || i / 2 === 475) {
      assert.equal(indices.filter(v => v < base).length, ranges[i + 1] - 13 * 68 * 3);
      assert.ok(indices.some(v => v >= base));
    } else assert.deepEqual(indices, before.subarray(ranges[i], ranges[i] + ranges[i + 1]));
    at += indices.length;
  }
  assert.equal(at, m.index.length);
  assert.ok(m.index.every(i => i * 3 < m.position.length));
  assert.ok(m.position.every(Number.isFinite));
});

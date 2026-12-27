import assert from 'node:assert/strict';
import test from 'node:test';
import { readMeshes, writeMeshes } from './mesh-file.ts';
import { MeshSink, layerOf } from './mesh.ts';

test('an interior can use fewer triangles on Low without changing panel ids, print coordinates or shading', () => {
  const sink = new MeshSink(), look = { tint: [1, 0.5, 0.2] as const, layer: layerOf('prints'), dirt: 0 };
  for (const p of [0, 2]) {
    sink.panel(p);
    const a = sink.vertex([p, 0, 0], [0, 1, 0], 128, 128, look, 0.5);
    sink.vertex([p, 0, 1], [0, 1, 0], 128, 129, look);
    sink.vertex([p + 1, 0, 1], [0, 1, 0], 129, 129, look);
    sink.vertex([p + 1, 0, 0], [0, 1, 0], 129, 128, look);
    sink.triangle(a, a + 1, a + 2);
    sink.triangle(a, a + 2, a + 3);
  }
  const inside = sink.finish(3);
  const old = writeMeshes({ inside }).buffer as ArrayBuffer;
  assert.deepEqual(readMeshes(old, 'interior', true).inside, inside);
  inside.lowIndex = Uint32Array.of(0, 1, 2, 4, 6, 7);
  inside.lowRanges = Uint32Array.of(0, 3, 3, 0, 3, 3);
  const file = writeMeshes({ inside }).buffer as ArrayBuffer;
  assert.equal(readMeshes(file, 'exterior', true).inside, undefined);
  const full = readMeshes(file).inside, low = readMeshes(file, 'interior', true).inside;
  assert.deepEqual(full.index, inside.index);
  assert.deepEqual(full.ranges, inside.ranges);
  assert.deepEqual(low.index, inside.lowIndex);
  assert.deepEqual(low.ranges, inside.lowRanges);
  assert.deepEqual(low.uv, full.uv);
  assert.equal(low.tint[3], look.layer);
  assert.equal(low.info[0], 128);
  assert.equal(low.info[1], 0);
  assert.equal(full.lowIndex, undefined);
});

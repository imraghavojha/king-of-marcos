import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import test from 'node:test';
import { decode } from '../../src/client/lean/columns.ts';
import { moveBaked } from '../../src/client/world/buildings/room-moves.ts';
import { moves } from '../../src/shared/room-moves.ts';

const path = 'assets/built/lean/town/17_-3.bin';
test('prebaked rooms use the same doorway displacements and keep the floor', { skip: !existsSync(path) }, () => {
  const buf = gunzipSync(readFileSync(path)),
    n = buf.readUInt32LE(0),
    head = JSON.parse(buf.toString('utf8', 4, 4 + n));
  if (head.arranged) return;
  const { vertices, indices, runs, clusters } = decode(buf.subarray(4 + n), head);
  for (let i = 0; i < runs.length; i += 3) runs[i] = head.buildings[runs[i] >>> 16] * 65536 + (runs[i] & 65535);
  const before = indices.slice(),
    p = new Int16Array(vertices.buffer),
    v = p.slice();
  moveBaked(head.squares, vertices, indices, runs, clusters);
  let shifted = 0,
    removed = 0,
    slabs = 0;
  for (const [panel, height, dx, dz] of moves[1301].changes) {
    for (let i = 0; i < runs.length; i += 3)
      if (runs[i] === 1301 * 65536 + panel) {
        for (let j = runs[i + 1]; j < runs[i + 1] + runs[i + 2]; j += 3) {
          const corners = Array.from(before.subarray(j, j + 3), (i) => 10 * i);
          if (corners.every((k) => v[k + 1] <= height + 1)) {
            assert.deepEqual(indices.subarray(j, j + 3), before.subarray(j, j + 3));
            slabs++;
          } else if (dx === undefined) {
            assert.equal(indices[j], indices[j + 1]);
            assert.equal(indices[j], indices[j + 2]);
            removed++;
          } else
            for (const k of corners) {
              assert.equal(p[k] - v[k], dx * 128);
              assert.equal(p[k + 2] - v[k + 2], dz * 128);
              shifted++;
            }
        }
      }
  }
  assert.ok(shifted && removed && slabs);
});

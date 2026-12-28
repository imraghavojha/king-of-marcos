import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { uploadLive } from '../../src/client/combat/upload.ts';

test('an undrawn batch can shrink or grow without retaining a stale upload range', () => {
  for (const [a, vertices] of [
    [new T.BufferAttribute(new Float32Array(1200), 3), 4],
    [new T.BufferAttribute(new Uint8Array(1600), 4, true), 4],
    [new T.InstancedBufferAttribute(new Float32Array(1600), 16), 1],
  ] as const) {
    for (const count of [99, 1, 12, 100]) {
      const version = a.version;
      uploadLive(a, count * vertices);
      assert.deepEqual(a.updateRanges, [{ start: 0, count: count * vertices * a.itemSize }]);
      assert.equal(a.version, version + 1);
      assert.equal(a.usage, T.StaticDrawUsage);
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { uploadPoses } from '../../src/client/stage/folk/pose-upload.ts';

test('pose uploads keep even unused rows byte-identical through arrivals, exits and reuse', () => {
  const width = 459, height = 96, raw = new Float32Array(width * height * 4);
  const table = new T.DataTexture(raw, width, height, T.RGBAFormat, T.FloatType);
  const copy = raw.slice();
  let writes = 0;
  const texture = { width, height, format: 'rgba32float' };
  const device = { queue: {
    writeTexture(dest: { texture: object }, data: Float32Array, layout: { bytesPerRow: number }, size: number[]) {
      assert.equal(dest.texture, texture);
      assert.equal(layout.bytesPerRow, width * 16);
      assert.deepEqual(size, [width, data.length / (width * 4)]);
      copy.set(data); writes++;
    },
  } };
  const renderer = { backend: { isWebGPUBackend: true, device, get: () => ({ texture }) } } as unknown as T.WebGPURenderer;
  for (const rows of [2, 22, 4, 0, 1, 95, 30]) {
    for (let i = 0; i < rows * width * 4; i++) raw[i] = Math.sin(i + rows);
    uploadPoses(renderer, table, raw, rows);
    assert.deepEqual(copy, raw);
  }
  assert.equal(writes, 6);
  const version = table.version;
  texture.height = 1;
  uploadPoses(renderer, table, raw, 4);
  uploadPoses({} as T.WebGPURenderer, table, raw, 8);
  uploadPoses(renderer, table, raw, height);
  assert.equal(writes, 6);
  assert.equal(table.version, version + 3);
});

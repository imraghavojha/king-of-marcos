import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Arena } from '../../src/client/world/arena.ts';

test('a large arriving tile has all its rebased indices before the first draw and still loses panels', () => {
  const copies: number[] = [], gpu = new Uint32Array(196608);
  const queue = { writeBuffer(_buffer: unknown, at: number, data: ArrayBuffer, start: number, bytes: number) {
    copies.push(bytes);
    gpu.set(new Uint32Array(data, start, bytes / 4), at / 4);
  } };
  let uploaded: T.BufferAttribute | null = null;
  const renderer = { initTexture() {}, backend: { has: (a: object) => a === uploaded, get: () => ({ buffer: {} }), device: { queue } } } as unknown as T.WebGPURenderer;
  const arena = new Arena(renderer, [{ name: 'position', type: Float32Array, size: 3 }]);
  const lane = arena.lane({ material: new T.MeshBasicMaterial() }), origin = { x: 0, y: 0, z: 0 };
  const position = Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
  const first = Uint32Array.of(2, 0, 1);
  arena.add(lane, { position, index: first }, origin);
  uploaded = (arena.group.children[0] as T.Mesh).geometry.index!;
  gpu.set(uploaded.array as Uint32Array);
  first.fill(0);
  const index = Uint16Array.from({ length: 150003 }, (_, i) => i % 3);
  const piece = arena.add(lane, { position, index }, origin)!;
  assert.equal(piece.first, 3);
  assert.deepEqual(gpu.slice(0, 3), Uint32Array.of(2, 0, 1));
  assert.deepEqual(gpu.slice(3, 3 + index.length), Uint32Array.from(index, v => v + 3));
  assert.ok(copies.length > 1 && copies.every(bytes => bytes <= 256 * 1024));
  arena.blank(piece, 65535, 3);
  assert.deepEqual(gpu.slice(65537, 65542), Uint32Array.of(5, piece.vertex, piece.vertex, piece.vertex, 3));
});

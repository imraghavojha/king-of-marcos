import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Arena } from '../../src/client/world/arena.ts';

test('only a submitted page releases its uploaded attributes, once for all cameras', async () => {
  const copies = new Map<object, object>();
  let probes = 0;
  const renderer = { initTexture() {}, backend: {
    has(a: object) { probes++; return copies.has(a); },
    get(a: object) { return copies.get(a); },
  } } as unknown as T.WebGPURenderer;
  const arena = new Arena(renderer, [{ name: 'position', type: Float32Array, size: 3 }, { name: 'id', type: Uint32Array, size: 1 }]);
  const lane = arena.lane({ material: new T.MeshBasicMaterial() });
  const tile = { position: Float32Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9), index: Uint32Array.of(0, 1, 2), id: Uint32Array.of(5, 6, 7) };
  arena.add(lane, tile, { x: 0, y: 0, z: 0 });
  arena.add(lane, tile, { x: 2300, y: 0, z: 0 });
  probes = 0;
  for (let i = 0; i < 10; i++) arena.update();
  assert.equal(probes, 0);
  const [wall, hidden] = arena.group.children as T.Mesh[];
  const { position, id } = wall.geometry.attributes, index = wall.geometry.index!;
  copies.set(position, { buffer: {} }); copies.set(index, { bufferGPU: {} });
  for (let i = 0; i < 6; i++) (wall.onAfterRender as () => void)();
  assert.equal(probes, 0);
  assert.ok(position.array.length);
  await Promise.resolve();
  assert.equal(probes, 3);
  assert.equal(position.array.length, 0);
  assert.equal(index.array.length, 0);
  assert.equal(id.array[2], 7);
  assert.equal(hidden.geometry.attributes.id.array[2], 7);
  copies.set(id, { buffer: {} });
  (wall.onAfterRender as () => void)();
  await Promise.resolve();
  assert.equal(probes, 4);
  assert.equal(id.array.length, 0);
  assert.equal(wall.onAfterRender, T.Object3D.prototype.onAfterRender);
});

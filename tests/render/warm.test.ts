import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { Parade } from '../../src/client/render/warm.ts';

const shown = (scene: THREE.Scene): THREE.Object3D[] => scene.getObjectByName('Parade')?.children ?? [];

test('a stand-in whose shape was thrown away is not drawn, and the next of its kind is', () => {
  const scene = new THREE.Scene(), parade = new Parade(scene), material = new THREE.MeshStandardNodeMaterial(), first = new THREE.Mesh(new THREE.BoxGeometry(), material);
  scene.add(first);
  assert.equal(parade.scan(scene), 1);
  scene.remove(first); first.geometry.dispose();
  parade.enter(); assert.equal(shown(scene).length, 0); parade.leave();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(), material));
  assert.equal(parade.scan(scene), 1);
  parade.enter(); assert.equal(shown(scene).length, 1); parade.leave();
});

test('a mesh made for none gets no stand-in, and the next of its kind does', () => {
  const scene = new THREE.Scene(), parade = new Parade(scene), material = new THREE.MeshStandardNodeMaterial(), shape = new THREE.BoxGeometry();
  scene.add(new THREE.InstancedMesh(shape, material, 0));
  assert.equal(parade.scan(scene), 0);
  scene.add(new THREE.InstancedMesh(shape, material, 2));
  assert.ok(parade.scan(scene) > 0);
});

test('a draw that asks for more than its buffer has is left out and named once, everything else is drawn', async () => {
  const { guardBuffers } = await import('../../src/client/render/whole.ts');
  const sizes = new Map<object, { buffer: { size: number } }>(), drawn: string[] = [], said: string[] = [], old = console.error;
  const backend = {
    isWebGPUBackend: true, get: (o: object) => sizes.get(o) ?? {}, getBufferAttribute: (a: object) => a,
    attributeUtils: { createAttribute(a: THREE.BufferAttribute) { sizes.set(a, { buffer: { size: a.array.byteLength } }); } },
    _draw(o: { object: THREE.Object3D }) { drawn.push(o.object.name); },
  };
  for (const thorough of [false, true]) {
    backend.attributeUtils = { createAttribute(a) { sizes.set(a, { buffer: { size: a.array.byteLength } }); } };
    backend._draw = (o) => { drawn.push(o.object.name); };
    guardBuffers({ backend } as unknown as THREE.WebGPURenderer, thorough);
    const matrices = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); backend.attributeUtils.createAttribute(a); return a; };
    const ask = (name: string, list: object, pieces: number) => { const mesh = new THREE.Mesh(); mesh.name = name; (backend._draw as (...a: unknown[]) => void)({ object: mesh, geometry: mesh.geometry, material: mesh.material, getIndex: () => null }, 0, 0, 0, 0, [list], { vertexCount: 3, firstVertex: 0, instanceCount: pieces }); };
    drawn.length = said.length = 0; console.error = (s: string) => { said.push(s); };
    try { ask('whole', matrices(2), 2); ask('empty', matrices(0), 1); ask('empty', matrices(0), 1); ask('short', matrices(1), 2); } finally { console.error = old; }
    assert.deepEqual(drawn, thorough ? ['whole'] : ['whole', 'short']);
    assert.equal(said.length, thorough ? 2 : 1); assert.match(said[0], /empty/);
  }
});

test('moving pieces with the same shader each warm their own geometry only once', () => {
  const scene = new THREE.Scene(), parade = new Parade(scene), material = new THREE.MeshStandardNodeMaterial();
  const parts = Array.from({ length: 3 }, () => new THREE.Mesh(new THREE.BoxGeometry(), material));
  for (const m of parts) { m.geometry.userData.warmGeometry = true; m.visible = false; scene.add(m); }
  scene.add(parts[0].clone());
  assert.equal(parade.scan(scene), 3);
  assert.equal(parade.scan(scene), 0);
  parade.enter();
  assert.deepEqual(shown(scene).map((o) => (o as THREE.Mesh).geometry.id), parts.map((m) => m.geometry.id));
  parade.leave();
});

test('handover leaves intact buffers alone and restores only lost panels before the next attempt', async () => {
  const { changePanels } = await import('../../src/client/stage/heave-panels.ts');
  const original = Uint32Array.from([2, 4, 6, 3, 5, 7, 8, 9, 10]), ranges = Uint32Array.from([0, 3, 3, 3, 6, 3, 9, 0]);
  const index = new THREE.BufferAttribute(original.slice(), 1);
  changePanels(index, ranges, original, [], true);
  changePanels(index, ranges, original, [3], true);
  assert.equal(index.version, 0);
  changePanels(index, ranges, original, [1], true);
  assert.deepEqual(index.updateRanges, [{ start: 3, count: 3 }]);
  assert.deepEqual([...index.array], [2, 4, 6, 0, 0, 0, 8, 9, 10]);
  index.clearUpdateRanges();
  changePanels(index, ranges, original, [1], false);
  assert.deepEqual(index.array, original);
  changePanels(index, ranges, original, [0, 2], true);
  assert.deepEqual([...index.array], [0, 0, 0, 3, 5, 7, 0, 0, 0]);
  assert.deepEqual(index.updateRanges.map((r) => r.start), [3, 0, 6]);
});

test('landing triangles keep panel damage through a split and undo it at a checkpoint', async () => {
  const { changeFragments } = await import('../../src/client/stage/heave-panels.ts');
  const original = Uint32Array.from([1, 2, 3, 6, 3, 2, 4, 3, 2, 7, 1, 0]);
  const index = new THREE.BufferAttribute(original.slice(), 1), from = [1, 3], lost = new Set([1, 3]);
  changeFragments(index, original, 6, from, new Set([5]), true);
  assert.equal(index.version, 0);
  changeFragments(index, original, 6, from, lost, true);
  assert.deepEqual([...index.array], [1, 1, 1, 6, 6, 6, 4, 3, 2, 7, 7, 7]);
  assert.deepEqual(index.updateRanges, [{ start: 0, count: 6 }, { start: 9, count: 3 }]);
  index.clearUpdateRanges();
  changeFragments(index, original, 6, from, lost, false);
  assert.deepEqual(index.array, original);
  changeFragments(index, original, 6, from, new Set([4]), true);
  assert.deepEqual([...index.array], [1, 2, 3, 6, 3, 2, 4, 4, 4, 7, 1, 0]);
});

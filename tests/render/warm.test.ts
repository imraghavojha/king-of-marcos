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

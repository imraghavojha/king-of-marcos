import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Library, Model } from '../../src/client/vehicles/library.ts';
import { bodyIndices, Pool } from '../../src/client/vehicles/pool.ts';

function fixture(name: string, ids: number[]) {
  const info = new THREE.Uint8BufferAttribute(ids.flatMap(i => [i, 255, 0, 0]), 4);
  const index32 = new THREE.Uint32BufferAttribute(ids.map((_, i) => i), 1);
  const model = { name, class: 'hero', first: 0, parts: [], attributes: { info }, index32,
    radius: 2, min: new THREE.Vector3(-1,-1,-1), max: new THREE.Vector3(1,1,1),
    shadow: [0, 3], lods: [[[3, 6], [0, 0]]] } as unknown as Model;
  const library = { materials: ['paint','decal'], models: new Map([[name, model]]) } as unknown as Library;
  return { model, library };
}

test('only a contiguous tail of whole decal triangles splits off', () => {
  for (const [ids, n] of [[[0,0,0,1,1,1],3], [[0,0,0,0,0,0],6], [[0,0,1,1,1,1],0],
    [[1,1,1,0,0,0],0], [[1,1,1,1,1,1],0]] as const) {
    const { model } = fixture('car', [1,1,1,...ids]);
    assert.equal(bodyIndices(model, [3, 6], 1), n);
  }
});

test('one fading vehicle restores the cutout shader to the entire batch and the boat always keeps it', () => {
  for (const name of ['car', 'glassBoat']) {
    const { library } = fixture(name, [0,0,0,0,0,0,1,1,1]);
    const pool = new Pool(library, 2, true, 'high'), a = pool.take(name), b = pool.take(name);
    pool.spheres.set([0,0,-4,2, 0,0,-6,2]);
    const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 60);
    pool.cull(camera);
    const mesh = pool.group.children.find(o => o.visible && o.name === name + ' 2') as THREE.Mesh<THREE.InstancedBufferGeometry>;
    const original = mesh.material;
    assert.equal(Array.isArray(original), name === 'car');
    if (name === 'car') assert.deepEqual(mesh.geometry.groups, [{start:3,count:3,materialIndex:0},{start:6,count:3,materialIndex:1}]);
    for (const row of [a,b]) {
      pool.gone.set(row, 0.25);
      pool.cull(camera);
      assert.equal(mesh.geometry.instanceCount, 2);
      assert.equal(Array.isArray(mesh.material), false);
      assert.equal(mesh.geometry.drawRange.count, 6);
      pool.gone.clear();
      pool.cull(camera);
      assert.equal(mesh.material, original);
    }
  }
});

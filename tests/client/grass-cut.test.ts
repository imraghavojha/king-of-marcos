import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { registerHooks } from 'node:module';
import type { Grass as Field } from '../../src/client/world/vegetation/grass.ts';
import { TIERS } from '../../src/client/world/vegetation/tiers.ts';

// The optional terrain and render modules are found by Vite in the browser.
registerHooks({ load(url, context, next) {
  const file = next(url, context);
  return url.endsWith('/vegetation/materials.ts') ? { ...file, source: 'import.meta.glob=()=>({});\n' + file.source } : file;
} });

test('a rampart cut grows every visible tuft before drawing, including both wrapped edges', async () => {
  const { Grass } = await import('../../src/client/world/vegetation/grass.ts');
  const { shared } = await import('../../src/client/world/vegetation/materials.ts');
  const camera = new THREE.PerspectiveCamera(64, 1.6, 0.1, 600);
  const cover = { width: 1, height: 1, x: 0, z: 0, cells: new Uint8Array([1]), yard: new Uint8Array([3]) };
  const make = () => new Grass(cover, { count: 0, trees: 0, data: new Float32Array() },
    { variants: [], bark: new THREE.BufferGeometry(), leaf: new THREE.BufferGeometry(), bytes: 0 },
    TIERS.high, new THREE.Texture(), 0, ground);
  let samples = 0;
  function ground(x: number, z: number) { samples++; return x / 100 + z / 500; }
  const soil = () => 0, moving = make(), full = make();
  moving.useSoil(soil, ground);
  const windowOf = (g: Field) => (g as unknown as { window: { image: { data: Float32Array; width: number } } }).window.image;
  const { data, width } = windowOf(moving);
  const savedEye = shared.eye.value.clone();
  try {
    for (const [x, z, yaw] of [[-309.4, 22.5, 4.7], [-320.9, 46.9, -1.29], [-320.9, 46.9, 2.2], [-318, 42, 3], [-321, 47, -0.4]]) {
      camera.position.set(x, -2.7, z);
      camera.rotation.set(-0.14, yaw, 0, 'YXZ');
      camera.updateMatrixWorld();
      shared.eye.value.copy(camera.position);
      samples = 0;
      moving.update(1 / 60, camera, [0, 0, 0]);
      if (yaw === -1.29) assert.ok(samples < 6000, 'most of the new strips are behind the camera');
      full.useSoil(soil, ground);
      full.update(1 / 60, camera, [0, 0, 0]);
      const expected = windowOf(full).data;
      for (const [n, mesh] of moving.meshes.entries()) {
        const g = mesh.geometry as THREE.InstancedBufferGeometry, ref = full.meshes[n].geometry as THREE.InstancedBufferGeometry;
        assert.equal(g.instanceCount, ref.instanceCount);
        const places = g.getAttribute('place').array;
        assert.deepEqual(places.slice(0, g.instanceCount * 4), ref.getAttribute('place').array.slice(0, ref.instanceCount * 4));
        const wrap = (v: number) => (v % width + width) % width;
        for (let i = 0; i < g.instanceCount; i++) for (let a = -1; a <= 7; a++) for (let b = -1; b <= 7; b++) {
          const at = (wrap(places[i * 4 + 1] * 2 + b) * width + wrap(places[i * 4] * 2 + a)) * 4;
          for (let k = at; k < at + 4; k++) assert.equal(data[k], expected[k]);
        }
      }
    }
  } finally { shared.eye.value.copy(savedEye); }
});

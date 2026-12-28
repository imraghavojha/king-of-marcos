import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three/webgpu';
import { indexShadow } from '../../src/client/world/buildings/debris-shadow.ts';
import { shape, VARIANTS } from '../../src/client/world/buildings/pieces.ts';

test('every rubble shadow triangle keeps its precise three points and winding', () => {
  let total = 0, unique = 0;
  for (const kind of Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]) {
    for (let i = 0; i < VARIANTS[kind]; i++) {
      const g = shape(kind, i), mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(), 1);
      const cast: THREE.InstancedMesh = mesh;
      indexShadow(cast);
      (cast.onBeforeShadow as () => void)();
      const p = g.attributes.position, shadow = cast.geometry, indices = shadow.index!;
      assert.equal(shadow.attributes.position, p);
      assert.equal(indices.count, p.count);
      for (let j = 0; j < p.count; j++) for (let k = 0; k < 3; k++)
        assert.ok(p.getComponent(indices.getX(j), k) === p.getComponent(j, k));
      total += p.count;
      unique += new Set(indices.array).size;
      (cast.onAfterShadow as () => void)();
      assert.equal(cast.geometry, g);
      g.dispose(); mesh.dispose(); mesh.material.dispose();
    }
  }
  assert.ok(unique < total / 4);
});

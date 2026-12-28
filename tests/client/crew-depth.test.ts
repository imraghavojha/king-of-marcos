import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Layer } from '../../src/client/render/shadows.ts';
import { dressedShadow, releaseShadow } from '../../src/client/characters/players/depth.ts';

test('one depth mesh uses the same bones, weights, soles and clothing for all views', () => {
  const skeleton = new T.Skeleton([new T.Bone(), new T.Bone()]);
  function part(y: number) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([7, 7, 7, 0, y, 0, 1, y, 0, 1, y, 1], 3));
    g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('skinIndex', new T.Uint32BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0], 4));
    g.setAttribute('skinWeight', new T.Uint8BufferAttribute([255, 0, 0, 0, 191, 64, 0, 0, 212, 43, 0, 0, 127, 128, 0, 0], 4, true));
    g.setIndex([1, 2, 3]);
    const mesh = new T.SkinnedMesh(g, new T.MeshBasicMaterial());
    mesh.bind(skeleton, new T.Matrix4()); mesh.castShadow = true;
    return { mesh, shape: g };
  }
  const shoes = part(0), coat = part(0.96), hair = part(1.8);
  const depth = dressedShadow([shoes, coat, { ...hair, hair: true }], skeleton)!;
  assert.equal(depth.skeleton, skeleton);
  assert.equal(depth.bindMode, T.DetachedBindMode);
  assert.equal(depth.layers.mask, 1 << Layer.shadowOnly);
  assert.ok(depth.castShadow && !shoes.mesh.castShadow && !coat.mesh.castShadow && !hair.mesh.castShadow);
  const a = depth.geometry.attributes;
  assert.equal(a.position.count, 9);
  assert.equal(a.position.getY(0), 0);
  assert.ok(Math.abs(a.position.getY(3) - 0.958) < 1e-6);
  assert.ok(Math.abs(a.position.getY(6) - 1.79) < 1e-6);
  for (const [i, part] of [shoes, coat, hair].entries()) {
    for (let j = 0; j < 3; j++) for (const k of ['skinIndex', 'skinWeight']) {
      for (let c = 0; c < 4; c++) assert.equal(a[k].getComponent(3 * i + j, c), part.shape.attributes[k].getComponent(j + 1, c));
    }
    part.mesh.material.dispose(); part.shape.dispose();
  }
  const group = new T.Group(); group.add(depth);
  let releases = 0;
  depth.geometry.addEventListener('dispose', () => { releases++; });
  depth.material.addEventListener('dispose', () => { releases++; });
  releaseShadow(depth);
  assert.equal(group.children.length, 0);
  assert.equal(releases, 2);
  skeleton.dispose();
});

test('bare feet retain the original contact faces, without including the rest of the fine limb mesh', () => {
  const g = new T.BufferGeometry();
  const p = [0, 0.01, 0, 0.1, 0.01, 0, 0, 0.01, 0.1, 0, 0.002, -0.05, 0.04, 0.01, -0.03, 0, 0.5, 0.1];
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(24), 4));
  g.setAttribute('skinIndex', new T.Uint32BufferAttribute(new Uint32Array(24), 4));
  g.setAttribute('skinWeight', new T.Uint8BufferAttribute(Array.from({ length: 24 }, (_, i) => i % 4 ? 0 : 255), 4, true));
  g.setIndex([0, 1, 2]);
  const mesh = new T.SkinnedMesh(g, new T.MeshBasicMaterial());
  mesh.castShadow = true;
  const soles = new T.Uint32BufferAttribute([0, 3, 4, 0, 4, 1, 1, 2, 5], 1);
  const depth = dressedShadow([{ mesh, shape: g, soles }], new T.Skeleton([new T.Bone()]))!;
  assert.equal(depth.geometry.index!.count, 6);
  assert.equal(depth.geometry.attributes.position.count, 5);
  assert.equal(depth.geometry.attributes.position.getY(3), g.attributes.position.getY(3));
  assert.deepEqual(Array.from(g.index!.array), [0, 1, 2]);
  releaseShadow(depth);
  mesh.material.dispose(); g.dispose();
});

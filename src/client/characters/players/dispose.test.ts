import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Body } from './index.ts';
import { Worn } from './wear.ts';
import { Held } from './held.ts';

test('a departing player releases their four detail levels, outfit, skeleton and materials, keeping shared textures', () => {
  const scene = new THREE.Scene(), group = new THREE.Group(), mount = new THREE.Object3D();
  scene.add(group, mount);
  const worn = new Worn(), levels = () => Array.from({ length: 4 }, () => new THREE.BufferGeometry());
  const own = levels(), coat = levels(), skeleton = new THREE.Skeleton(), map = new THREE.Texture();
  Object.assign(worn, { shapes: coat });
  skeleton.computeBoneTexture();
  const materials = Object.fromEntries(['cloth', 'skin', 'limb', 'hair', 'brow', 'glass'].map(key => [key, new THREE.MeshBasicMaterial({ map })]));
  const released: string[] = [];
  for (const item of [...own, ...coat, ...Object.values(materials), skeleton.boneTexture!, map]) {
    item.addEventListener('dispose', () => released.push(item.uuid));
  }
  const body = Object.assign(Object.create(Body.prototype), { group, mount, worn, shapes: [own], materials, skeleton, held: new Held(), flesh: { rest() {} } });
  Body.prototype.dispose.call(body, { scene } as never);
  assert.equal(scene.children.length, 0);
  assert.equal(released.length, 15);
  assert.equal(new Set(released).size, 15);
  assert.ok(!released.includes(map.uuid));
});

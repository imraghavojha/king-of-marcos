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

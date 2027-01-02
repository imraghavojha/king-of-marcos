import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Bridge } from '../../src/client/lean/bridge.ts';
import { mat, perspective, planes, type GL } from '../../src/client/lean/gl.ts';

const gl = new Proxy({} as GL, { get: () => () => ({}) });
const vp = perspective(mat(), 90, 1, 0.1, 100);
const seen = planes(new Float32Array(24), vp);

function gather(mesh: THREE.Mesh) {
  const scene = new THREE.Scene(), bridge = new Bridge(gl);
  scene.add(mesh); scene.updateMatrixWorld();
  bridge.gather(scene, vp, [0, 0, 0], seen);
  return bridge;
}

test('a rigid sphere just off screen can still cast a shadow onto the picture', () => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1));
  // At z = -10 the right plane crosses x = 10. Centre distance is (x - 10) / sqrt(2).
  mesh.position.set(11.8, 0, -10);
  assert.equal(gather(mesh).objects, 0);
  mesh.castShadow = true;
  const bridge = gather(mesh);
  assert.equal(bridge['solid'].length, 0);
  assert.equal(bridge['casters'].length, 1);
  mesh.position.x = 11.3;
  assert.equal(gather(mesh)['solid'].length, 1);
  mesh.position.x = 11.8;
  mesh.morphTargetInfluences = [1];
  assert.equal(gather(mesh)['solid'].length, 1);
});

test('instance patches use the world scale at the edge of the picture', () => {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1), new THREE.MeshStandardMaterial(), 4);
  for (const [i, x] of [6.2, 21, 40, 60].entries()) mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, -5));
  mesh.scale.setScalar(2);
  assert.deepEqual(gather(mesh)['solid'][0]?.runs, [0, 1]);
});

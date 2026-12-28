import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { business } from '../../src/client/stage/business.ts';
import { slungPose } from '../../src/client/stage/carry.ts';
import { Part } from '../../src/client/stage/kit.ts';

test('the signal roll follows the pack joint, to the side of the neck and above the bedroll', () => {
  const scene = new T.Scene(), body = new T.Group(), rig = new T.SkinnedMesh();
  body.name = 'player:3';
  body.add(rig);
  scene.add(body);
  const matrix = new T.Matrix4(), bones = new Float32Array(49 * 16);
  rig.skeleton = { boneMatrices: bones } as T.Skeleton;
  const p = new Part();
  business.clothRoll(p);
  const roll = new T.Mesh(p.bake());
  for (const yaw of [0, 1.2, -2.6]) {
    body.rotation.y = yaw;
    body.position.set(81, -19, 45);
    scene.updateMatrixWorld();
    matrix.makeRotationX(0.36 * yaw).setPosition(0, yaw * 0.13, -0.08).toArray(bones, 48 * 16);
    slungPose({ scene } as never, { id: 3 } as never, roll);
    roll.updateMatrixWorld();
    const local = matrix.clone().invert().multiply(body.matrixWorld.clone().invert()).multiply(roll.matrixWorld);
    const box = new T.Box3().setFromBufferAttribute(roll.geometry.attributes.position as T.BufferAttribute).applyMatrix4(local);
    assert.ok(box.max.x < -0.1 && box.min.x > -0.34);
    assert.ok(box.min.y > 0.92 && box.max.y < 1.5);
    assert.ok(box.min.z > 0.12 && box.max.z < 0.37);
  }
  roll.geometry.dispose();
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { propPose } from '../../src/client/stage/prop-pose.ts';
import type { Note } from '../../src/client/stage/score.ts';

test('unchanged props keep their local matrix and still follow the parent and a handoff', () => {
  const group = new T.Group(), mesh = new T.Mesh(), ordinary = new T.Mesh();
  const note: Note = { key: 'net8/sill', model: 'plank', position: [143, -7.39, 65], yaw: 0.74, size: 0.8 };
  let calls = 0;
  mesh.updateMatrix = () => { calls++; T.Object3D.prototype.updateMatrix.call(mesh); };
  group.add(mesh, ordinary);
  function frame() {
    propPose(mesh, note);
    ordinary.position.fromArray(note.position);
    ordinary.rotation.set(note.pitch ?? 0, note.yaw, note.roll ?? 0, 'YXZ');
    ordinary.scale.setScalar(note.size ?? 1);
    group.updateMatrixWorld();
    assert.deepEqual(mesh.matrixWorld.elements, ordinary.matrixWorld.elements);
  }
  frame();
  group.position.set(100, 5, 6);
  for (let i = 0; i < 60; i++) frame();
  assert.equal(calls, 1);
  note.position[2] = 65.01; frame();
  note.roll = 1.5; frame();
  note.pitch = -0.01; frame();
  note.size = 0.5; frame();
  mesh.matrixAutoUpdate = true;
  mesh.position.set(10, 11, 12);
  group.updateMatrixWorld();
  frame();
  assert.equal(calls, 7);
});

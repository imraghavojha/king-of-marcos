import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three/webgpu';
import { backup } from '../../src/client/characters/army/standin.ts';
import { Body } from '../../src/client/stage/folk/body.ts';
import { BONES, type Motion, type Who } from '../../src/client/stage/folk/data.ts';
import { Transfer, drape } from '../../src/client/stage/folk/transfer.ts';

// The shared standing joints. The crowd rig omits finger and clothing joints.
function patient(height: number) {
  const rig = backup().skeletons[0], rest = new Float32Array(BONES * 3);
  rest.set(rig.rest);
  const parent = Array.from({ length: BONES }, (_, i) => rig.parents[i] ?? 0);
  return new Body({ rest, parent } as Motion, { size: [height, 1, 1, 1, 1], age: 26 } as Who, 13);
}

test('the wounded man folds across the shoulder, with his feet below it at every stride', () => {
  for (const tall of [1.55, 1.76, 1.91]) {
    const body = patient(tall);
    for (let i = 0; i < 60; i++) {
      drape(body, i / 30);
      assert.ok(Math.abs(body.p[1] * body.tall) < 0.01);
      for (const j of [22, 26]) assert.ok(body.p[3 * j + 1] * body.tall < -0.6);
      assert.ok(body.p[5 * 3 + 1] < 0, 'his head hangs down too');
    }
  }
});

test('both handovers start where he was last drawn and take the weight progressively', () => {
  const body = patient(1.76), world = new T.Matrix4();
  const hip = () => new T.Vector3().fromArray(body.p).applyMatrix4(world);
  function seated() {
    body.local.fill(0);
    for (let i = 3; i < body.local.length; i += 4) body.local[i] = 1;
    for (const thigh of [20, 24]) new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.54).toArray(body.local, thigh * 4);
    body.root.set([0, -0.8, 0]);
    body.again();
    world.identity();
  }
  seated();
  for (const up of [true, false]) {
    const move = new Transfer(body, world, up);
    let prev = hip(), done = false;
    for (let i = 0; i < 60; i++) {
      if (up) {
        drape(body, i / 60);
        world.makeTranslation(0.35 + i / 120, 1.52, 0.3);
      } else seated();
      done = move.step(body, world, 1 / 60);
      assert.ok(hip().distanceTo(prev) < 0.1);
      if (up) for (const j of [23, 27])
        assert.ok(new T.Vector3().fromArray(body.p, j * 3).applyMatrix4(world).y >= -0.001);
      prev = hip();
      if (i === 25) assert.ok(!done && prev.y > 0.3 && prev.y < 1.45);
    }
    assert.ok(done);
    assert.ok(Math.abs(prev.y - (up ? 1.52 : 0.1476)) < 0.01);
  }
});

test('put down in a jump he keeps the downward speed of the shoulder until his shoes touch', () => {
  const body = patient(1.76), world = new T.Matrix4().makeTranslation(0, 2, 0);
  drape(body, 0);
  const move = new Transfer(body, world, false, 2.5);
  for (let i = 1; i <= 45; i++) {
    body.root.fill(0);
    body.local.fill(0);
    for (let k = 3; k < body.local.length; k += 4) body.local[k] = 1;
    body.again();
    world.identity();
    move.step(body, world, 1 / 60, 0);
    const y = world.elements[13];
    if (i < 12) assert.ok(Math.abs(y + body.p[1] - (2 - 2.5 * i / 60 - 4.905 * (i / 60) ** 2)) < 0.001);
    for (const j of [23, 27]) assert.ok(y + body.p[j * 3 + 1] >= -0.001);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { Aside } from '../../src/client/stage/aside.ts';

test('a roll under the pack straps stays at the shoulder and clears the lens in a corner', () => {
  const camera = new T.PerspectiveCamera(), aside = new Aside();
  const ctx = { camera, local: { seen: [0, 0, 0], state: { vehicle: null } } } as unknown as ClientContext;
  const roll = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.46));
  roll.position.set(0.21, 1.37, 0.25);
  const shown = (z: number) => {
    camera.position.set(0.21, 1.37, z);
    for (let i = 0; i < 10; i++) {
      aside.begin(ctx); aside.ask(roll, true); aside.settle(1 / 60);
    }
    return camera.layers.test(roll.layers);
  };
  assert.ok(shown(1.1));
  assert.equal(shown(0.31), false);
  assert.ok(shown(1.1));
});

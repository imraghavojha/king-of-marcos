import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { World } from '../../src/sim/world.ts';

test('a guided impact orbit keeps its passenger in frame on the garage turn', () => {
  const view = new ChaseCamera(), lens = new PerspectiveCamera(56, 1.6, 0.08, 1000), world = new World();
  const player = { id: 0, position: [0, 0, 0], velocity: [7, 0, 7], health: 100, stance: 'stand', vehicle: null, deck: 1, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  view.guide = { at: [0, 1.6, -15], pull: 0.9, wider: 6, back: 0 };
  const step = () => view.update(1/60, player, player.position, world, lens);
  for (let i = 0; i < 30; i++) step();
  // Isolate the handoff from the impact camera to the final view. The
  // moving deck and the impact rotation are already present in the eye.
  let bearing = 0;
  Object.assign(view, { blows() {
    view.position[0] = player.position[0] + 3 * Math.sin(bearing);
    view.position[1] = 1.6;
    view.position[2] = player.position[2] + 3 * Math.cos(bearing);
    view.glance = bearing - view.yaw;
    return 1;
  } });
  for (let i = 0; i < 100; i++) {
    player.position[0] += 7/60;
    player.position[2] += 7/60;
    bearing = Math.min(i,100-i) * 0.06;
    step();
    const head = new Vector3(...player.position).add(new Vector3(0,1.6,0)).project(lens);
    assert.ok(head.z > 0 && head.z < 1 && Math.abs(head.x) < 0.3, 'head at ' + head.toArray());
  }
});

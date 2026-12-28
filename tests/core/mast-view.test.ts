import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { newMotion } from '../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import { DECK, course } from '../../content/missions/10-epiphany/moment.ts';
import { tip } from '../../content/missions/10-epiphany/mast.ts';
import { World } from '../../src/sim/world.ts';
import { Course } from '../../src/shared/course.ts';

test('the guided view from the platform shows the star while it lights and eases back afterwards', () => {
  const world = new World();
  world.install(new Course(course));
  const at: Vec3 = [DECK[0]+0.3, DECK[1]+0.12, DECK[2]-4.4];
  const p = { id: 0, position: at, velocity: [0,0,0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  const view = new ChaseCamera(), camera = new PerspectiveCamera(56, 1.6, 0.08, 1000);
  view.yaw = Math.PI; view.pitch = -0.06;
  view.finds.mission = '10-epiphany';
  const star = new Vector3(...tip(0,2).at);
  let last = view.pitch;
  for (let i = 0; i < 720; i++) {
    view.guide = i < 420 ? { at: [DECK[0]+1.5,DECK[1]+22,DECK[2]+4], pull: 0.95, wider: 8, back: 0 } : null;
    view.update(1/60,p,at,world,camera);
    if (i >= 240 && i < 420) {
      const q = star.clone().project(camera);
      assert.ok(q.z < 1 && Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.85, 'star at ' + q.toArray());
    }
    if (i > 420) assert.ok(Math.abs(camera.rotation.x-last) < 0.045, 'no abrupt pitch change at release');
    last = camera.rotation.x;
  }
  assert.ok(Math.abs(last+0.06) < 0.09);
});

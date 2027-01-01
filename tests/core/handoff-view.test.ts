// The real-time camera trace from the bedroom. A late automatic shoulder
// return moved the lens nearly a metre after the player had already stopped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Position in the picture at 100 ms intervals, after Tab, S, W+D and release.
const walk = [
  [3517.84,-294.47],[3517.842,-294.463],[3517.849,-294.432],[3517.864,-294.373],
  [3517.887,-294.278],[3517.92,-294.143],[3517.955,-294.015],[3518.012,-293.996],
  [3518.081,-293.955],[3518.158,-293.883],[3518.245,-293.833],[3518.334,-293.871],
  [3518.426,-293.973],[3518.516,-294.104],[3518.529,-294.223],[3518.573,-294.354],
  [3518.656,-294.49],[3518.736,-294.627],[3518.776,-294.724],[3518.746,-294.753],
  [3518.716,-294.783],[3518.685,-294.811],[3518.67,-294.826],
];
test('bedroom handoff clears the jamb and stays on the clear side after movement ends',
  { skip: !existsSync('assets/built/city/buildings/index.json') }, async () => {
  const mission = '01-quiet-hours', game = new Session({ mission, seed: 1,
    players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()).game;
  const view = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,100);
  view.yaw = 0.238366;
  view.pitch = -0.03;
  const p = structuredClone(game.s.players[0]);
  const tick = (at: Vec3, velocity: Vec3) => {
    p.position = at;
    p.velocity = velocity;
    view.update(1/60,p,at,game.world,lens);
  };
  for (let i = 0; i < 100; i++) tick([walk[0][0],-25.359375,walk[0][1]],[0,0,0]);
  const start = Math.hypot(lens.position.x-p.position[0],lens.position.y-p.position[1]-1.5,lens.position.z-p.position[2]);
  let near = 0; for (let a = 0; a < 10; a++) for (let b = 0; b < 5; b++) { const r = new Vector3((a+0.5)/5-1,(b+0.5)/2.5-1,0.5).unproject(lens).sub(lens.position).normalize(); if (solidRay(game.world,lens.position.toArray() as Vec3,r.toArray() as Vec3,0.8,true) < 0.8) near++; }
  // A calm last frame used to hide a metre-long step during W+D.
  // Check every frame as the eye passes the door, including before rest.
  let moving = 0;
  for (let k = 1; k < walk.length; k++) {
    const [x,z] = walk[k-1], dx = walk[k][0]-x, dz = walk[k][1]-z;
    for (let j=1; j<=6; j++) {
      const was = lens.position.clone();
      tick([x+dx*j/6,-25.359375,z+dz*j/6],[dx*10,0,dz*10]);
      // He goes 10 m/s here, 0.17 m in a picture, and the lens goes with him: what counts is how it moves against him.
      moving = Math.max(moving, Math.hypot(lens.position.x-was.x-dx/6, lens.position.y-was.y, lens.position.z-was.z-dz/6));
    }
  }
  let far = 0;
  for (let i=0;i<150;i++) {
    const was = lens.position.clone();
    tick(p.position,[0,0,0]);
    if (i>=10) far = Math.max(far, lens.position.distanceTo(was));
  }
  game.world.rest();
  // It was 0.15 with a lens that cut aside at the jamb. This one comes in along its arm, and may do so by 0.2 m in a picture (the measure of tools/characters/locomotion/turns.ts).
  assert.ok(moving < 0.2, 'largest step through the door ' + moving);
  // It may stand in the door now, 1.8 m behind him (it was 1.4): the frame is then at the very edges. What counts is that no more than a fifth of the picture is something near.
  assert.ok(near <= 10, near + ' of 50 looks end within 0.8 m');
  assert.ok(start < 1.9 && far < 0.09, 'initial distance '+start+', largest step after release '+far);
});

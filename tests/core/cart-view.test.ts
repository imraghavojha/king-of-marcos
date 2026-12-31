// The bowl. Same keys as the 30 Hz cart4 film, including reversing
// towards the parked pickup and getting out in the approaching levy.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { Session } from '../../src/lab/session.ts';
import { vehicleHeight, withinVehicle } from '../../src/shared/vehicle.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the cart camera clears the other cab and keeps the player in frame on exit', async () => {
  const mission = '04-new-year';
  const session = new Session({ mission, act: 'The bowl', seed: 1, players: [{id:0,character:'raghav',name:''}] }, (await levelFor(mission))());
  const camera = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,500);
  const cart = session.game.s.vehicles.find(v => v.kind === 'golfCart')!;
  camera.yaw = cart.yaw - Math.PI/2;
  session.do({do:'teleport',player:0,to:[cart.position[0]-Math.cos(cart.yaw)*2.4,cart.position[1]+0.1,cart.position[2]+Math.sin(cart.yaw)*2.4]});
  let seated = 0, after = 0, short = 0, lost = 0;
  for (const [moveX,moveY,buttons,n] of [
    [0,0,0,3],[0,0,Button.use,6],[0,0,0,48],[0,-1,0,60],[-1,-1,0,30],[0,1,0,75],
    [1,1,0,45],[0,1,Button.jump,15],[0,0,0,15],[0,0,Button.use,6],[0,0,0,36],
  ]) for (let i=0; i<n; i++) {
    const {snapshot} = session.step([{seq:session.tick+1,moveX,moveY,buttons,yaw:camera.yaw,pitch:camera.pitch,weaponSlot:0}]);
    const me = snapshot.players[0], vehicle = snapshot.vehicles.find(v => v.id === me.vehicle);
    camera.others = snapshot;
    camera.army = snapshot.soldiers;
    camera.update(1/30,me,me.position,session.game.world,lens,vehicle?.kind ?? null,false,vehicle ?? null);
    if (vehicle) {
      seated++;
      // Check against the actual roof, not against the easing band in
      // overCab, which also begins to lift before reaching a vehicle.
      const [x,y,z] = camera.position;
      for (const v of snapshot.vehicles) {
        if (v.id !== me.vehicle && withinVehicle(v,x,z,0.2)) {
          short = Math.max(short, v.position[1]+vehicleHeight[v.kind]+0.25-y);
        }
      }
    } else if (seated) {
      after++;
      const q = new Vector3(...me.position);
      q.y += 1.36;
      q.project(lens);
      if (Math.abs(q.x)>0.9 || Math.abs(q.y)>0.9 || Math.abs(q.z)>1) lost++;
    }
  }
  session.game.world.rest();
  assert.ok(seated > 200 && after > 30, 'must drive and leave the cart');
  assert.deepEqual({short,lost}, {short:0,lost:0});
});

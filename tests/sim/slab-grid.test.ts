import assert from 'node:assert/strict';
import test from 'node:test';
import { GRID, newMotion, stepMovement } from '../../src/shared/movement.ts';
import { gait } from '../../src/shared/gait.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';
import { building, wall } from './arenas.ts';

test('sliding along a diagonal slab stays outside it on the network grid', () => {
  const previous=gait.on;
  gait.on=true;
  try {
    // Mission 14, the angled landing outside the store.
    const u=-.5976127837021895, v=.8017848593954116, yaw=Math.atan2(u+v*.62,v-u*.62);
    // Its face runs through here, and it is half a metre thick behind it.
    const edge=(2.15625+.6005859375)/Math.SQRT2, off=edge-.5;
    const inside=(x:number,z:number)=>(x+714.62109375)*u+(z-148.71484375)*v < edge;
    const world=new World([building(wall([-714.62109375+u*off,1.5,148.71484375+v*off],[12,1.5,.5],{yaw:Math.atan2(u,v)}))]);
    const snap=(x:number)=>Math.round(x*GRID)/GRID;
    for (let i=-12;i<=12;i++) {
      let p={ id:0, position:[snap(-714.62+u*(edge+.38)+v*i*.002),0,snap(148.71+v*(edge+.38)-u*i*.002)],
        velocity:[-2*Math.sin(yaw),0,-2*Math.cos(yaw)], yaw, pitch:0, stance:'stand', health:100,
        weapon:'carbine', motion:newMotion(), hands:{}, aiming:false, vehicle:null, ackSeq:0 } as unknown as PlayerState;
      const start=p.position[0];
      for (let seq=0;seq<20;seq++) {
        const input={seq,moveX:0,moveY:1,buttons:0,yaw,pitch:0,weaponSlot:0};
        const predicted=stepMovement(p,input,world);
        p=stepMovement(p,input,world,p);
        assert.deepEqual(p.position,predicted.position);
        assert.ok(!inside(p.position[0]-u*.35,p.position[2]-v*.35),'a shoulder in the slab');
        assert.ok(p.position.every(x=>snap(x)===x));
      }
      assert.ok(Math.abs(start-p.position[0])>.1,'kept sliding along the slab');
    }
  } finally { gait.on=previous; }
});

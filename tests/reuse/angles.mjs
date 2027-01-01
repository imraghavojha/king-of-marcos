// Repeat contacts without animation or steering. Compare against the known
// plane, with a thin wall at world and city coordinates and several speeds.
import { building, wall } from '../sim/arenas.ts';
import { World } from '../../src/sim/world.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Button } from '../../src/shared/types.ts';

const clear = new World();
{
  for (const city of [0, 3500]) {
    let worst = 0, stuck = 0, through = 0, n = 0, ratio = 1, caseAt, slowest, slow = 0;
    for (const yaw of [0,.18,.63,1,1.57,2.14,2.8]) {
      const a = Math.sin(yaw), b = Math.cos(yaw);
      const world = new World([building(wall([city,1,0],[20,1,.035],{yaw}))]);
      for (const angle of [-60,-30,-15,0,15,30,60]) for (const buttons of [0,Button.sprint,Button.crouch]) {
        const h = angle*Math.PI/180;
        let p = { id:0, position:[city+a,0,b],velocity:[0,0,0],yaw:yaw+h,pitch:0,stance:'stand',health:100,weapon:'pistol',ammo:15,reserve:30,
          reloading:false,aiming:false,vehicle:null,ackSeq:0,motion:newMotion() };
        let free = structuredClone(p), away = 0, release = 0, tangent = 0;
        n++;
        for (let seq = 1; seq <= 68; seq++) {
          const input = {seq,moveX:0,moveY:seq<=60?1:-1,yaw:yaw+h,pitch:0,buttons,weaponSlot:0};
          p = stepMovement(p,input,world);
          if (seq<=60) free = stepMovement(free,input,clear);
          const dx = p.position[0]-city, z = p.position[2], distance = a*dx+b*z-.035;
          if (distance < 0) { through++; break; }
          if (.31-distance > worst) { worst = .31-distance; caseAt = {yaw,angle,buttons,seq}; }
          if (seq===60) { release = distance; tangent = Math.abs(dx*b-z*a); }
          if (seq===68) away = distance-release;
        }
        if (away<.01) stuck++;
        if (angle) {
          const want = Math.abs((free.position[0]-city)*b-free.position[2]*a);
          if (tangent < want * .9) slow++;
          if (tangent < want * ratio) { ratio=tangent/want; slowest={yaw,angle,buttons,tangent,want}; }
        }
      }
      world.rest();
    }
    console.log(JSON.stringify({city,n,worst,caseAt,stuck,through,ratio,slow,slowest}));
  }
}
clear.rest();

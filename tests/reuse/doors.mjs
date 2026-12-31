// Mission 01, act run. Keep the furnished flat unchanged and freeze the clock.
// Sprint from one metre inside each bedroom (or the flat) at the actual opening.
// 'aim' fans out from a fixed point. 'parallel' offsets the entire approach.
import assert from 'node:assert/strict';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { trials } from '../../src/physics/trials.ts';
import { stepMovement, newMotion } from '../../src/shared/movement.ts';
import { PACE } from '../../src/shared/gait.ts';
import { Button } from '../../src/shared/types.ts';

const mission='01-quiet-hours';
const session=new Session({mission,seed:2,act:'run',players:[{id:0,name:'',character:'raghav'}]},(await levelFor(mission))());
const world=session.game.world;
const panels=world.boxes.map(o=>o.panel).filter(p=>p.opening && p.kind==='partition' && Math.abs(p.center[1]+23.935)<.02);
const doors = [
  ['bed1',3518.686,-293.868,1],['bed2',3515.305,-290.398,1],
  ['bed3',3519.545,-291.712,-1],['bed4',3516.544,-288.632,-1],
  ['exit',3526.488,-292.834,1],
  ['bed4-in',3516.544,-288.632,1],
  ['bed4-near',3516.544,-288.632,-1,.65],
];
const template=structuredClone(session.game.s.players[0]);
for(const mode of ['game','rapier']) {
  trials.walker=mode;
  world.rest();
  for(const [name,x,z,sign,distance=1] of doors) {
    const panel=panels.find(p=>Math.hypot(x-p.center[0],z-p.center[2])<.005);
    assert.ok(panel, name);
    const [low,,high]=panel.opening, mid=(low+high)/2;
    const c=Math.cos(panel.yaw), s=Math.sin(panel.yaw);
    const cx=panel.center[0]+mid*c, cz=panel.center[2]-mid*s, fx=-s*sign, fz=-c*sign;
    for(const approach of ['aim','parallel']) {
      const line=[];
      for(let cm=-60; cm<=60; cm+=2) {
        const offset=sign*cm/100, lateral=approach==='parallel'?offset:0;
        const px=cx-distance*fx+lateral*c, pz=cz-distance*fz-lateral*s, y=world.groundHeight(px,pz,-25.1);
        const yaw=Math.atan2(px-cx-offset*c,pz-cz+offset*s);
        const p={...structuredClone(template),position:[px,y,pz],velocity:[-PACE.sprint*Math.sin(yaw),0,-PACE.sprint*Math.cos(yaw)],yaw,stance:'stand',motion:newMotion()};
        if(Math.abs(y+25.36)>.05 || world.walk(p).blocked(px,y,pz,.31,1.75)) {line.push('X'); continue;}
        let result='-';
        for(let seq=1;seq<=30;seq++) {
          stepMovement(p,{seq,moveX:0,moveY:1,yaw,pitch:0,buttons:Button.sprint,weaponSlot:0},world,p);
          const dx=p.position[0]-cx,dz=p.position[2]-cz;
          if(dx*fx+dz*fz>=.45) {result=seq<=12?'o':'+'; break;}
        }
        line.push(result);
      }
      const span=(dir,ok='o')=>{let i=30;while(ok.includes(line[i])) i+=dir;return 2*(Math.abs(i-30)-1);};
      console.log(mode,name,approach,Math.round(100*(high-low)),line[30]==='o'?[span(-1),span(1)]:'centre failed',line[30]==='X'?'obstructed':[span(-1,'o+'),span(1,'o+')],line.join(''));
    }
  }
}
world.rest();

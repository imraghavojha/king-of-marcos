// Both controllers get the same 270 inputs in Node. Separate from the films.

import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { Button } from '../../src/shared/types.ts';
import { trials } from '../../src/physics/trials.ts';
for (const [mission,act] of [['01-quiet-hours','drive'],['02-toll-road','out']]){
 const make=await levelFor(mission);
 for (const mode of ['game','rapier']) {
  trials.wheels=mode;
  const s=new Session({mission,seed:2,act,players:[{id:0,name:'',character:'raghav'}]},make());
  const {game:g}=s;
  const p=g.s.players[0];
  const frame=(seq,buttons=0,moveY=0,moveX=0,yaw=0)=>s.step([{seq,moveX,moveY,yaw,pitch:0,buttons,weaponSlot:0}]);
  for(let n=0;n<7;n++) frame(n);
  const v=g.s.vehicles.find(v=>v.kind==='pickup');
  const at=[...v.position], yaw=v.yaw-Math.PI/2;
  s.do({do:'teleport',player:0,to:[at[0]-Math.cos(v.yaw)*2.4,at[1]+.1,at[2]+Math.sin(v.yaw)*2.4]});
  let enter=0, distance=0, fastest=0, hp=v.health;
  for(let n=0;n<270;n++){
   const t=n-3;
   frame(n+7,t>=0&&t<12?Button.use:0,t<57?0:t<222?1:-1,t>=168&&t<198?(act==='out'?-1:1):0,yaw);
   if(!enter && p.vehicle!==null) enter=n;
   distance=Math.max(distance,Math.hypot(at[0]-v.position[0],at[2]-v.position[2]));
   fastest=Math.max(fastest,v.speed);
  }
  console.log(mission,mode,'entered',enter,'which',p.vehicle,v.id,'range',distance.toFixed(2),'fastest',fastest.toFixed(2),'damage',hp-v.health,'end',v.position);
  g.world.rest();
 }
}

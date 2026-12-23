import {clamp, type Score} from '../score.ts';
export const stillWater:Score=f=>{
  const hull=f.s.vehicles.find(v=>v.kind==='glassBoat');
  if(hull){
    const [x,y,z,w]=hull.rotation,yaw=Math.atan2(2*(x*z+w*y),1-2*(x*x+y*y));
    const local=(a:number,b:number,c:number)=>f.at(hull.position,a,b,c,yaw);
    f.put('helm','wheel',local(-.55,1.22,-3.05),{yaw});
    if(f.is('Look through the glass')||f.recent('glass/fade',2)){
      const size=f.has('glass/fade')?1-clamp(f.age('glass/fade')/2):1;
      f.put('sky','crack',local(0,.094,0),{yaw,size});
      f.light('well',local(0,.3,0),230*size,4,0x8bbfff);
    }
    if(f.is('Coast into the fog','Clear the propeller')&&!f.has('rope/free'))
      f.put('jam','rope',local(0,.14,4.29),{yaw,roll:1.45+Math.sin(f.t*4)*.16});
    if(f.is('Let the shadow pass','Wait for the last bubbles','Clear the propeller')&&!f.has('vent/silence'))
      f.put('wash','bubbles',local(.77*Math.sin(f.t),.064,-3.4+f.t%6),{yaw});
  }
  const army=f.s.soldiers;
  if(army.water)for(let i=0;i<army.count;i++)if(army.water[i]===2)
    f.put('diver'+army.id[i],'bubbles',[army.x[i],f.at('boat')[1]+.061,army.z[i]],{yaw:army.yaw[i],size:.95+.2*Math.sin(f.t*3)});
  if(!f.from('Cast off')){
    f.put('pier','post','booth');f.lamp('kiosk',f.at('booth',0,1.36),!f.has('lamp/out'),71);
    if(!f.has('boat/loose'))f.put('knot','rope',f.at('landing',0,.39),{roll:-1.58});
  }
  if(f.is('Pass the reeds','Let the shadow pass','Drift past the patrol','Lose the patrol','Round the island')){
    const a=f.is('Round the island')?'bend':f.from('Drift past the patrol')?'patrol':'reeds';
    const p=f.at(a,Math.sin(f.t*.58)*5,.74,1.91);
    f.lamp('watch',p,true,f.recent('watch/answer',4)?350:82);
  }
  if(f.is('Pass between the floats','Slip past the lanterns','Duck under the chain')){
    for(const s of [-1,1]){
      const p=f.at(f.is('Pass between the floats')?'floats':'narrows',s*4,.091);
      f.put('float'+s,'crate',p,{pitch:.07*Math.sin(f.t+s)});
      f.lamp('lamp'+s,f.at(p,0,.49),true,140);
    }
    if(f.is('Duck under the chain'))for(let i=-2;i<3;i++)
      f.put('span'+i,'chain',f.at('net',2*i-1,f.has('chain/slack')?.06:f.has('chain/dip')?.69:1.92),{roll:1.57});
  }
  f.put('post','post','lamp');f.lamp('last',f.at('lamp',0,1.36),!f.is('complete')&&!f.has('lamp/snuff'),120);
  if(f.active('rope')||f.has('boat/moored')||f.is('Put out the lamp'))f.put('line','rope',f.at('steps',0,.32),{roll:f.active('rope')?1.28:1.58});
};

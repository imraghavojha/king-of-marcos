import {clamp,face,type Score} from '../score.ts';
export const banks=['westLow','westHigh','north','south','eastLow','eastHigh'];
export const newYear:Score=f=>{
  const yaw=f.m.yaw??0;
  for(const [id,angle,on] of [
    ['breaker',yaw,f.from('Keep the relay closed')||f.has('stadium/relay')],
    ['banks',yaw+1.57,f.from('Watch the west stand')||f.has('switch/clack')],
    ['wire',yaw-1.57,f.from('Run the firing wire')||f.has('wire/live')],
  ] as const){
    const p=f.at(id,0,1.16);
    f.put(id,'breaker',p,{yaw:angle});
    f.put(id+'switch','lever',f.at(p,0,0,.164,angle),{yaw:angle,pitch:on?-.96:.96});
    if(on||Math.sin(f.t*5)>-.44)f.put(id+'lamp','led',f.at(p,0,.246,.154,angle),{yaw:angle});
    f.light(id+'spill',f.at(p,0,.4,.64,angle),f.active(id)?71:17,3,0xffd098);
  }
  if(f.is('Keep the relay closed')&&!f.has('relay/settle'))
    f.light('arc',f.at('relay',0,1),Math.sin(f.t*23)>.79?520:30,5,0xb2dfff);
  if(f.is('Pass behind the shutters'))f.put('shutter','door',f.at('shutter',0,f.has('shutter/drop')?0:1.42),{yaw});
  if(f.from('Enter the ring')&&!f.from('Open the horse line')){
    const a=f.at('dais'), turn=face(a,f.at('gauntlet'));
    f.actor('herald','herald',a,'read',turn);
    f.put('terms','paper',f.at(a,0,1.28,-.47,turn),{yaw:turn,pitch:-.49});
    f.light('dais',f.at(a,0,2,-.87,turn),186);
    f.put('standard','flag',f.at(a,-.81,0,0,turn),{yaw,roll:f.has('flag/lean')&&!f.has('flag/return')?.84:.09*Math.sin(f.t*2)});
  }
  if(f.active('lists'))f.put('lists','rail','lists',{yaw});
  if(f.active('pennant'))f.put('pennant','flag','pennant',{yaw,roll:.19*Math.cos(3*f.t)});
  if(f.is('Open the horse line')&&!f.has('tether/snap'))f.put('tether','rope',f.at('tether',0,1),{roll:1.58,yaw});
  if(!f.is('complete')){
    const turn=yaw-1.57;
    const p=f.at('touchOff',0,-.68);
    f.put('box','control',p,{yaw:turn});
    f.put('push','plunger',f.at(p,0,.797),{yaw:turn});
    f.put('rack','rockets',f.at('fuse',0,-1.14,-.31,yaw),{yaw});
    f.put('fuse','fuse','lightFuse',{yaw:turn});
    if(f.s.bossPhase==='midnight'||f.has('rack/sparks')){
      f.light('ember','fuse',130+120*Math.sin(13*f.t),3,0xff7b36);
      f.put('spark','flame',f.at('fuse',.21,.037),{size:.4+.21*Math.sin(f.t*13)});
      f.light('plunger',f.at('plunger',0,.44),112,3);
    }
  }
  if(f.recent('stadium/salvo',2.3))f.light('burst',f.at('rack',0,4+f.age('stadium/salvo')*9),45000,32,0xff6536);
};

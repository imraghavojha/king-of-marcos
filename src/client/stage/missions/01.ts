import { clamp, mix, type Score } from '../score.ts';
export const quietHours:Score=f=>{
  const yaw=(f.m.yaw??0)-Math.PI;
  const resident=f.s.people?.find(p=>p.id==='resident');
  const opened=f.has('neighbours/stairs')||resident?.mode==='follow'||f.is('Brace the frame');
  const a=f.age('neighbours/stairs');
  const door=f.at('door',-.48,-.8,-.62,yaw);
  const knock=f.is('Help next door')&&f.elapsed%3<.6?.015*Math.sin(f.t*39):0;
  f.put('front','door',door,{yaw:yaw+knock+(opened?1.52*(a<0?1:clamp(a*1.55)):0)});
  f.light('hallway',f.at('door',0,1.19,.38,yaw),f.active('door')?112:39,5);
  if(f.is('Brace the frame')) {
    f.actor('helper','student',f.at('door',.68,-.8,0,yaw),f.has('door/free')?'wave':'work',yaw);
    if(f.has('door/wedge'))f.put('wedge','pin',f.at(door,.1,.125,-.76,yaw),{roll:1.46,size:.5});
  }
  if(f.has('neighbours/window'))f.actor('lookout','roommate',f.at('wall',0,-1.2,-.55,yaw),'wave',yaw+Math.PI);
  if(f.recent('stone/window',.4))f.light('impact','wall',350,6,0xffcf91);
  if(f.active('unhook'))f.put('hook','latch','unhook',{yaw:yaw+Math.PI});
  if(f.is('Take the stairs','Get downstairs','Watch the balconies')){
    f.light('stairwell',f.at('rail',0,.88,.66,yaw),215,5,0xffcd86);
    const u=clamp((f.elapsed-.6)/1.7);
    if(f.is('Take the stairs')&&u<1){
      const p=mix(f.at('stair',-2.9,0,0,yaw),f.at('stair',.83,0,0,yaw),u);
      f.actor('vault','roommate',f.at(p,0,.64*Math.sin(Math.PI*u)),u>.24&&u<.79?'vault':'run',yaw-Math.PI/2);
    }
  }
  if(f.is('Silence the car alarm','Get him clear')){
    f.light('indicator',f.at('bonnet',0,.5),Math.sin(f.t*10)>0?380:14,5,0xff761e);
    if(!f.has('car/cut'))f.put('belt','band','belt',{roll:-.42});
    if(f.has('car/trapped')||f.active('belt'))f.actor('rescue','student',f.at('bonnet',.2,-.5,.5),'work');
  }
  if(f.is('Keep the passage clear','Swing the stretcher round','Carry him to cover')){
    const u=f.has('stretcher/lift')||!f.is('Keep the passage clear');
    const start=f.is('Keep the passage clear')?'fence':f.is('Swing the stretcher round')?'paving':'grill';
    const end=f.is('Keep the passage clear')?'paving':f.is('Swing the stretcher round')?'grill':'clinic';
    const pos=mix(f.at(start),f.at(end),clamp((f.elapsed-(start==='fence'?17:0))/18));
    f.put('cot','litter',f.at(pos,0,u?1.01:.07));
    for(const s of [-1,1])f.actor('porter'+s,s===1?'owner':'roommate',f.at(pos,0,0,s*1.42),u?'carry':'hide',s===1?0:Math.PI);
  }
  if(f.is('Open the pool gate')&&f.active('gateLatch')){
    f.put('pool','latch','gateLatch',{size:1.6});f.put('gate','rail',f.at('hose',0,-.4));
  }
  if(f.from('Carry him to cover')){
    const latched=f.is('complete')||f.has('clubhouse/latched');
    f.put('clinic','door',f.at('clinic',-.52,0,-.83),{yaw:latched?1.52*(1-clamp(f.age('clubhouse/latched')<0?1:f.age('clubhouse/latched')*2)):1.52});
    f.actor('nurse','roommate',f.at('clinic',1.03,0,-.38),f.is('Carry him to cover')?'work':'wave',-.55);
    f.light('porch',f.at('clinic',0,2),125);
    if(f.is('Hold the courtyard')){
      for(let i=0;i<6;i++){
        const u=(f.elapsed-i*19)/10;
        if(u>=0&&u<1)f.route('escape'+i,i%2?'prisoner':'student',i%2?'flagstones':'grill','clinic',u,i===3?'carry':'run');
      }
    }
  }
};

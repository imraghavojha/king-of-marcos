import {clamp,mix,face,type Score} from '../score.ts';
export const tollRoad:Score=f=>{
  const yaw=-.667;
  if(!f.from('Get under the bridge')||f.is('Wave the ambulance through','complete')){
    const final=f.from('Wave the ambulance through');
    const start=f.at(final?'cart':'glass'), end=f.at(final?'open':'cover');
    const t=final?clamp(f.age('siren/through')/15):f.is('Shadow the ambulance')?clamp(f.elapsed/31):0;
    const at=mix(start,end,t);
    f.put('van','siren',at,{yaw:face(start,end)});
    f.light('beacon',f.at(at,0,2.99),Math.sin(f.t*14)>0?3600:80,10,0xff3932);
    if(f.is('Get the driver out'))f.put('pry','door',f.at(at,1,.3,1.14),{yaw:f.has('glass/give')?1.3:0,size:.74});
    if(final)f.actor('marshal','student',f.at('nurse',2),'wave',yaw+Math.PI);
  }
  if(f.active('axlePin')){
    f.put('pin','pin','axlePin',{size:1.52,yaw:1.28,roll:.1*Math.sin(f.t*8)});
    f.light('axle',f.at('axlePin',.42,.36),265,3);
  }
  if(f.is('Hook the tow line')){
    f.put('hook','pin','winch',{roll:f.has('tow/hook')?1.45:.2});
    f.put('cable','rope','winch',{roll:f.has('tow/tight')?1.52:1.9});
    f.actor('helper','mechanic',f.at('winch',0,-.6,.63),f.has('tow/clear')?'wave':'pull');
  }
  if(f.is('Bring the battery uphill','Get it turning','Take the pickup')){
    const pos=mix(f.at('jump'),f.at('truck',1.36),f.is('Bring the battery uphill')?clamp(f.elapsed/30):1);
    f.actor('fix','mechanic',pos,f.is('Bring the battery uphill')?'carry':'work',yaw);
    f.put('battery','ammo',f.at(pos,0,.93,-.4,yaw),{yaw});
    if(f.has('engine/lights'))f.light('headlights',f.at('truck',0,1,-3,yaw),4500,13,0xffe6ca);
  }
  if(f.active('shieldCrash'))f.put('pike','rail','shieldCrash',{yaw,size:1.17});
  if(f.active('tollCart')&&!f.has('toll/broken')&&!f.from('Open the northbound lanes'))f.put('toll','cart','tollCart',{yaw});
  if(f.has('cart/splinters')||f.has('toll/broken')||f.from('Open the northbound lanes')){
    const u=f.has('cart/splinters')?clamp(f.age('cart/splinters')*1.54):1;
    for(const i of [-1,1])f.put('boards'+i,'crate',f.at('cart',3*u*i,.95*Math.sin(u*Math.PI),-2*u,yaw),{yaw:i*u*3,roll:i*u*1.49});
  }
  if(f.active('padlock')){
    f.put('axleChain','chain',f.at('padlock',-1.02,.84),{roll:1.57});
    f.put('lock','latch',f.at('padlock',0,.88),{yaw,size:1.43});
  }
};

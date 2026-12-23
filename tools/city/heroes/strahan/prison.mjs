import {sides,turn,wood,iron,range} from '../stadium/kit.mjs';

export function prison(m,X,Y,Z){
  // Each leaf, railing and timber frame is a separate destructible panel.
  function bars(x,z,w,a){
    const g=m.wall('palisade',x,z,w,Y,Y+2.58,null,a,{kind:'partition',build:'woodDoor',health:55},.15);
    const count=Math.ceil(w/.24);
    for(const k of range(count))g.box(wood,(k+.5)*w/count-w/2,0,0,.088,2.58,.12);
    for(const s of sides)g.box(wood,0,s*1.03,0,w,.14,.19);
    g.box(iron,-w/2+.1,0,0,.073,2.56,.17);
  }
  for(const s of sides)for(const t of sides){
    const x=X+4.6*s,z=Z+7.7*t;
    for(const d of sides){
      bars(x,z+d*3.1,4.6,0);bars(x+s*2.3,z+1.55*d,3.1,turn);
    }
    bars(x-s*2.3,z+t*s*1.03,4.14,turn);
    m.place('Cell',x,Y,z);
  }
  for(const s of sides){
    const x=X+s*5.75,z=Z-s*13;
    const posts=sides.flatMap(i=>sides.map(j=>m.post(x+i*1.43,z+j*1.3,Y+2.3,.23,wood,Y,{build:'woodPost',health:80})));
    const g=m.slab('sentry',x,Y+2.5,z,3.38,3,'planks#9f7245',{support:posts,build:'woodFloor',health:92});
    for(const k of sides){
      const r=m.wall('guard rail',x,z+k*1.39,3.3,Y+2.5,Y+3.6,null,0,{kind:'rail',build:'woodDoor',support:[g]},.12);
      r.rail(0,-.55,0,3.3,1.02,0,wood);
    }
    m.ramp('Guard stair',[x-s*5.8,Y,z],[x-s*1.6,Y+2.5,z],2.05,posts,true,wood);
    m.place('Guard platform',x,Y+2.5,z);
  }
  for(let j=-1;j<=1;j++){
    const g=m.wall('mess',X+2.6*j,Z,2.6,Y,Y+.91,null,0,{build:'woodDoor',health:38},1.12);
    g.box('planks#966e42',0,.39,0,2.6,.13,1.12);
    for(const s of sides){
      for(const t of sides)g.box(wood,s*1.09,-.036,t*.4,.12,.82,.12);
      g.box(iron,s*.67,.49,0,.24,.07,.24);
    }
  }
  m.place('Mess table',X,Y+.91,Z);
}

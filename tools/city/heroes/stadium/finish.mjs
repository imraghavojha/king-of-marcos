import { NAMES } from '../../../../content/names.ts';
import {turn,C,trim,tan,iron,steel,white,red,gold,range,pi,sides} from './kit.mjs';

// Field-facing precast loggia, raised above the top walkway, in three bays.
export function northArcade(m,level){
  const posts=[];
  for(const x of [-17,-7,7,17]){
    const p=m.post(x,-66,23,1.55,trim);
    posts.push(p);
    for(const y of [14.3,20.4,22.5])p.box(C,0,y-p.at[1],0,1.96,.39,2.17);
    p.box(tan,0,17.7-p.at[1],.86,.87,6,.29);
  }
  for(const x of [-12,0,12]){
    const w=x===0?14:10,top=x===0?24.4:21.8,r=w/2-.73;
    const g=m.wall('north gallery',x,-66,w,level,top,null,0,{support:posts,opening:[-r,-(top-level)/2,r,-(top-level)/2+2.92]},.7);
    const spring=level+3.12-g.at[1];
    g.box(trim,0,top-g.at[1]-.45,0,w,.91,1.07);
    g.box(C,0,top-g.at[1]-.05,0,w+.22,.3,1.48);
    g.arc(trim,0,spring,.49,r-.48,.78,0,pi,24,true);
    for(const i of range(24)){
      const p=j=>[r*Math.cos(j*pi/24),spring+r*Math.sin(j*pi/24),.36];
      const a=p(i),b=p(i+1);
      g.face(tan,a,[a[0],top-g.at[1]-.78,.36],[b[0],top-g.at[1]-.78,.36],b);
      g.face(trim,a,b,[b[0],b[1],-.36],[a[0],a[1],-.36]);
    }
    for(const s of sides)g.box(trim,s*(r-.17),spring-1.56,0,.64,3.14,.91);
    if(!x){
      g.box(red,0,spring+4.7,.54,3.7,1.92,.22);g.text(NAMES.TXST,gold,0,spring+4.7,.69,3.21,1.19);
    }
  }
  // Southern face of the old tower and a flagstaff above the arch.
  for(const s of sides){
    const p=m.post(14*s,-70,24,.14,steel);
    p.box(red,1.5,11.48,0,3,1.78,.04);
    p.text(NAMES.TXST,white,1.5,11.48,.04,2.39,.93);
  }
  m.far.box(trim,0,18,-66,34,9,2);
}
export function bleacherDetails(m){
  // The lower perimeter is a kick wall and a rail, with open cross aisles.
  for(const p of m.panels){
    if(!p.name.startsWith('raker'))continue;
    const w=p.props.size[0],length=p.props.size[1],a=-p.pitch;
    const c=Math.cos(a),s=Math.sin(a);
    const at=(x,y,z)=>[x,.13+c*(y-6.46)-s*(z-13.6),s*(y-6.46)+c*(z-13.6)];
    // Front row, removable seat-end barriers, rail at the upper break.
    for(const j of [0,17]){
      const y=j*.38,z=j*.8;
      // The blocks beside a tunnel, the four narrow ones and the north end of the east stand, touch no aisle. Their wall leaves a way in, or nobody gets to these seats.
      const shut=w<9.5||p.at[0]>45&&Math.abs(p.at[2]+12.5)<2;
      const from=-w/2+(!j&&shut?2.2:0);
      p.beam(j?iron:tan,at(from,y+.62,z),at(w/2,y+.62,z),.13,j?.079:.95);
      for(const y0 of [.83,1.12])p.beam(iron,at(from,y+y0,z),at(w/2,y+y0,z),.053);
      for(const k of range(8)){
        const x=from+(w/2-from)*k/7;
        p.beam(iron,at(x,y,z),at(x,y+1.12,z),.045);
      }
    }
    for(const end of sides){
      p.box(C,end*(w/2-.045),-.13,0,.14,.44,length);
      for(const i of range(5)){
        const z=4.2+i*5.3,y=.475*z;
        const x=end*(w*.5-.08);
        p.beam(iron,at(x,y+.14,z),at(x,y+1.07,z),.055);
        p.beam(iron,at(x,y+1.07,z),at(x,y+1.07+1.62,z+3.4),.056);
      }
    }
  }
}

// A separate cantilever shades the rear of the lower east seats. Leave the
// intermediate concourse open between the rakers and the two access stairs.
export function eastDeck(m,bank,lower){
  const y=13.48,upper=y+18*.38;
  const columns=[];
  for(const j of range(7)){
    const z=-12.5+13*j;
    const supports=[m.post(60,z,15.26,.49,C),m.post(69,z,19.65,.64,C)];
    columns.push(...supports);
    bank(m,'east upper',[56,y,z],turn,10.7,18,.38,.8,steel,supports);
    const fascia=m.wall('east parapet',56,z,12.98,y-.9,y+.81,trim,turn,{support:supports});
    fascia.box(C,0,.69,0,13,.26,.51);
    fascia.box(red,0,-.23,0,13,.46,.31);
    fascia.rail(0,.86,0,12.91,.67);
    const cap=m.slab('east walk',72.5,upper,z,4.3,13,C,{storey:2,support:supports});
    cap.rail(2.03,.12,0,13,1.08,turn);
    if(j<6)m.ramp('Upper aisle',[56.63,y+.3,z+6.5],[70.4,upper,z+6.5],2.08,supports);
    const p=columns.at(-1);
    p.beam(C,[-10,3,0],[0,9.92,0],.61,.56);
    p.box(C,4.48,3.6,0,.46,14.7,.62);
    p.beam(C,[.14,2.5,0],[4.56,10.29,0],.37,.45);
  }
  for(const z of [-6,43]){
    // Two flights run beside the back walkway.
    const cap=m.panels.filter(g=>g.name.startsWith('east walk')).find(g=>Math.abs(g.at[2]-(z+6))<7);
    m.ramp('East gallery',[79.6,lower,z],[79.6,upper,z+12.5],2.8,columns);
    const a=m.slab('lower turn',76,lower,z-1.67,10.4,3.48,C,{support:columns,storey:1});
    const b=m.slab('upper turn',76,upper,z+14.1,10.4,3.3,C,{support:[cap],storey:2});
    for(const s of [a,b])s.rail(5.12,.12,0,3.26,1.1,turn);
  }
  m.far.box(C,65,16.3,26.5,18,6.4,91);
}

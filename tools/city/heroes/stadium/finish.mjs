import {C,trim,tan,iron,steel,white,red,gold,range,pi,sides} from './kit.mjs';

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
      g.box(red,0,spring+4.7,.54,3.7,1.92,.22);g.text('TXSR',gold,0,spring+4.7,.69,3.21,1.19);
    }
  }
  // Southern face of the old tower and a flagstaff above the arch.
  for(const s of sides){
    const p=m.post(14*s,-70,24,.14,steel);
    p.box(red,1.5,11.48,0,3,1.78,.04);
    p.text('TXSR',white,1.5,11.48,.04,2.39,.93);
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
      p.beam(j?iron:tan,at(-w/2,y+.62,z),at(w/2,y+.62,z),.13,j?.079:.95);
      for(const y0 of [.83,1.12])p.beam(iron,at(-w/2,y+y0,z),at(w/2,y+y0,z),.053);
      for(const k of range(8)){
        const x=w*(k/7-.5);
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

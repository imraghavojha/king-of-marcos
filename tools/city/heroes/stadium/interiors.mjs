import { NAMES } from '../../../../content/names.ts';
// Fixtures belong to the deck overhead. Each 600 x 1200 diffuser is about
// 4000 lm. Group direct lighting in pairs, leaving individual lenses visible.
import {white,red,iron,steel,gold,black,oak,wood,trim,range,sides,turn} from './kit.mjs';
const ivory='paint#f0eadd',frost='paint#fff5e0!0.42';
export function panels(m,g,cols,rows,y,temperature=0xffefd4){
  for(const z of rows){
    for(const x of cols){
      g.box(ivory,x,y,z,.66,.086,1.26);
      g.mark(frost,x,y+.045,z,.6,1.2);
      g.face(frost,[x-.3,y-.045,z-.6],[x+.3,y-.045,z-.6],[x+.3,y-.045,z+.6],[x-.3,y-.045,z+.6]);
    }
    for(let i=0;i<cols.length;i+=2){
      const last=Math.min(i+1,cols.length-1),x=(cols[i]+cols[last])/2;
      m.lamp(g.at[0]+x,g.at[1]+y-.23,g.at[2]+z,1250*(last+1-i),8.2,temperature,'diffuser');
    }
  }
}
export function vent(g,x,y,z,w=1.24){
  g.box(iron,x,y,z,w,.045,.51);
  for(let i=0;i<6;i++)g.box(white,x,y-.025,z-.22+i*.087,w-.06,.026,.034);
}
export function cable(g){
  for(const s of sides){
    for(const t of sides)g.box(steel,.72*s,-.03,t*.51,.029,2.39,.029);
    g.box(iron,s*.53,1.12,-.62,.18,.24,.12);
    g.beam(steel,[s*.53,-.83,-.62],[s*.53,1.08,-.62],.018);
    g.beam(black,[s*.53,1.12,-.57],[s*.32,.65,.15],.021);
    g.beam(steel,[s*.32,.65,.15],[s*.13,.53,.15],.04);
    for(const k of range(8))g.box(k===5?gold:iron,s*.56,-1.2+.066*k,-.57,.32,.052,.23);
    g.box(black,s*.78,.51,.79,.14,.18,.26);
    g.box(gold,s*1.135,.13,.69,.038,.104,.1);
  }
  g.box(steel,0,.52,.15,.3,.043,.041);
  g.box('carpet#642031',0,-.79,.46,.42,.06,.32);
}
export function ceilingServices(g){
  for(const [x,tint] of [[-5.75,red],[-5.48,white],[.75,steel],[5.32,white]]){
    g.box(tint,x,-.82,0,.105,.11,6.01);
    g.box(iron,x,-.82,-2.32,.16,.16,.13);
  }
  g.box('paint#bfc6c4',2,-.86,0,.72,.48,6.02);
  for(const k of sides){
    g.box(white,2,-.87,k*2.4,.765,.54,.077);
    g.box(white,0,-1.18,k*2.61,13.5,.1,.115);
    for(let j=0;j<7;j++)g.beam(white,[j*1.9-6.65,-1.16,k*2.61],[j*1.9-5.7,-.41,k*2.61],.068);
  }
  vent(g,2,-1.14,0,.64);
}
export function chair(g,x,y,z,m=red){
  g.box(m,x,y+.46,z,.61,.14,.56);
  g.box(m,x,y+.79,z+.235,.62,.59,.115);
  for(const s of sides)for(const t of sides)g.beam(iron,[x+s*.25,y,z+t*.22],[x+s*.216,y+.43,z+t*.19],.038);
  for(const s of sides)g.box(iron,x+s*.285,y+.64,z,.04,.058,.53);
}
export function lounge(g){
  for(const i of [-1,0,1]){
    g.box('carpet#f1e6cd',i*1.28,.24,.045,1.24,.13,.81);
    g.box('carpet#e8ddcc',i*1.28,.59,-.31,1.24,.59,.22);
  }
  for(const s of sides){
    g.box('carpet#e7d9bc',s*1.89,.4,0,.18,.5,1.08);
    g.box(black,s*.76,.38,1.62,.34,.04,.24);
    g.box('paint#fff7e6',s*.76,.405,1.62,.32,.022,.22);
    chair(g,s*1.18,-.23,2.55,'carpet#813747');
  }

}
export function doors(g,x,y,z,a=0){
  g.box(iron,x,y+1.18,z,2.62,2.36,.17,a);
  for(const s of sides){
    const X=x+.625*s*Math.cos(a),Z=z-.625*s*Math.sin(a);
    g.box(oak,X,y+1.14,Z,1.217,2.27,.19,a);
    g.box('paint#324852',X,y+1.64,Z,.5,.68,.215,a);
    g.box(steel,X,y+.98,Z,.93,.065,.25,a);
    g.box(steel,X,y+.16,Z,1.18,.25,.21,a);
  }
  g.box(red,x,y+2.57,z,.88,.32,.2,a);
  g.text('EXIT',white,x+.11*Math.sin(a),y+2.57,z+.11*Math.cos(a),.65,.19,a);
}
export function lockerTrim(g){
  g.box(steel,0,.71,.33,.73,.027,.03);
  for(const s of sides){
    g.box(oak,s*.392,-.04,.31,.044,1.89,.19);
    g.beam(wood,[0,.66,.34],[s*.264,.5,.34],.036);
  }
  g.box(iron,0,-1,.25,.31,.048,.068);
  g.box(white,0,.17,.38,.055,.26,.025);
  g.box(black,0,-.64,.35,.26,.09,.19);
}
export function raisedLetters(g){
  // Monument letters on a shallow plinth. Work in the visitor's frame,
  // looking through the doors towards the media wall.
  const strokes={
    E:['0030','0006','0333','0636'],A:['0016','1626','2630','0323'],
    T:['0636','1610'],
    U:['0601','0110','1020','2031','3136'],P:['0006','0626','2635','3534','3423','2303'],
  };
  const base=-2.025;
  g.box(white,0,base-.083,-.79,11.3,.113,.47);
  let next=5.32;
  for(const ch of 'EAT EM UP'){
    if(ch===' '){next-=.65;continue}
    const pt=(x,y)=>[next-.33*x,base+.281*y,-.89];
    if(ch==='M'){
      const middle=pt(1.5,3);
      g.beam(white,pt(0,0),pt(0,6),.35,.236);
      g.beam(white,pt(0,6),middle,.35,.236);
      g.beam(white,middle,pt(3,6),.35,.236);
      g.beam(white,pt(3,6),pt(3,0),.35,.236);
    }else{
      for(const seg of strokes[ch]){
        let [x,y,u,v]=[...seg].map(Number);
        if(ch==='T'&&x===u)x=u=1.5;
        const from=pt(x,y),to=pt(u,v);
        const d=Math.hypot(to[0]-from[0],to[1]-from[1]);
        const dx=.095*(to[0]-from[0])/d,dy=.095*(to[1]-from[1])/d;
        g.beam(white,[from[0]-dx,from[1]-dy,-.89],[to[0]+dx,to[1]+dy,-.89],.35,.236);
      }
    }
    next-=1.37;
  }
  g.box(iron,0,.11,-.17,11.63,3.91,.045);
  g.box('paint#2a3540',0,.16,-.21,11.44,3.7,.05);
}
export function furnish(m){
  const slug=m.info.slug;
  // Leave glass as an independent breakable collider. The venue supplies true
  // transparent glazing rather than a generic exterior window with a fake room.
  m.windows=[];
  for(const [i,g] of m.panels.entries()){
    if(i>=m.firstSet){
      g.props.set=slug==='stadium'?'tournament':'prison';
      g.props.inside=1;
    }
    if(g.props.panel==='window'){
      const [w,h]=g.props.size;
      for(const key of g.parts.keys())if(key.startsWith('glass'))g.parts.delete(key);
      for(const s of sides)g.box(steel,0,s*(h/2-.05),0,w,.094,.119);
      const n=Math.ceil(w/1.43);
      for(let k=1;k<n;k++)g.box(iron,w*(k/n-.5),0,0,.073,h,.105);
      if(h>4)g.box(iron,0,3-h/2,0,w,.14,.15);
      m.windows.push({panel:i,position:m.world(g.at),yaw:m.info.yaw+g.yaw,w,h});
    }
    const name=g.name.replace(/-\d+$/,'');
    if(name==='training'&&g.at[2]===87){
      for(const key of g.parts.keys())if(key.startsWith('glass'))g.parts.delete(key);
      m.windows.push({panel:i,position:m.world([g.at[0],g.at[1]+.24,g.at[2]]),yaw:m.info.yaw,w:g.props.size[0],h:3.7});
    }
    if(name==='welcome'){
      g.box('paint#e1dccb',6.94,.1,-.84,2.43,3.9,.15);
      for(const k of sides)g.box(steel,6.95+k*.93,.29,-.95,.06,2.66,.14);
      g.box('paint#46606c',6.95,.29,-.951,1.8,2.66,.075);
    }
    if(name==='locker')lockerTrim(g);
    if(name==='rack')cable(g);
    if(name==='club sofa'){
      lounge(g);
      g.box('drywall#f0e5d1',0,2.24,-5.814,6.99,4.92,.071);
      g.box(iron,0,1.98,-5.72,2.78,1.49,.066);
      g.box('paint#40754b!0.016',0,1.98,-5.678,2.65,1.36,.016);
      for(const x of range(11))g.box(white,(x-5)*.22,1.98,-5.66,.012,1.16,.012);
      g.box(red,0,1.98,-5.64,.76,.35,.014);
      g.text(NAMES.TXST,white,0,1.98,-5.61,.62,.21);
      g.box(wood,2.82,.74,-2.64,1.12,.097,1.12);
      g.box(iron,2.82,.24,-2.64,.11,1,.11);
      g.box(iron,2.82,-.186,-2.64,.51,.093,.51);
      for(const u of sides)chair(g,2.82,-.23,-2.64+.94*u,red);
    }
    if(name==='soffit'){
      panels(m,g,[-5.1,-2.58,0,2.58,5.1],[-2.34,0,2.34],-.2,0xfff4e7);
      vent(g,-2.1,-.105,0);
      g.box(white,-6.1,-.53,0,.21,1.01,7);
    }
    if(name==='press desk')for(const k of [-2,0,2]){
      chair(g,k,-.41,-1.15,'carpet#39404a');
      g.box(iron,k,.431,-.24,.41,.03,.142);
      g.box(steel,k,.51,-.13,.68,.055,.065);
    }
    if(name==='terrace'){
      ceilingServices(g);
      panels(m,g,[-5.17,-2.63,0,2.63,5.17],[-1.88,0,1.88],-.66,0xfff8ed);
    }
    if(name==='training'&&g.at[2]===115&&g.props.size[0]>9){
      for(const s of sides)doors(g,0,-2.28,s*.18,s===1?0:Math.PI);
    }
    if(name==='slats'){
      panels(m,g,[-13.4,-10.3,-7.3,-4.3,-1.32,1.32,4.3,7.3,10.3,13.4],[-3.32,0,3.32],-.17);
      for(const x of [-8,8])vent(g,x,-.13,1.9);
    }
    if(name==='ceiling'){
      panels(m,g,range(18).map(j=>(j-8.5)*3.13),[-5,-1.7,1.7,5],-.19);
      for(const x of [-23,-14,4,14,25])vent(g,x,-.17,0);
      if(g.at[2]===38){
        for(const k of range(4))g.box(k===1?red:white,-7+k*2.7,-.53,0,.114,.115,14);
      }
    }
    if(name==='entry bay'){
      const high=g.props.size[1]/2;
      g.box('drywall#f2ebde',0,high-.63,-.48,7.54,1.16,.16);
      g.box(frost,0,high-1.24,-.52,6.7,.083,.11);
    }
    if(name==='entry ceiling')panels(m,g,[-1.34,1.34],range(7).map(j=>j*3-9),-.42);
    if((name==='Electrical'||name==='Restroom')&&g.props.panel==='roof'){
      panels(m,g,[-2.8,0,2.8],[-3,0,3],-.22);vent(g,1.55,-.17,1.3);
    }
    if(name==='passage'){
      for(let j=0;j<20;j++){
        const u=(j-9.5)*3.23,v=g.at[0]<0?3.3:-3.3;
        g.box(ivory,u,2.52,v,1.26,.086,.66);
        g.box(frost,u,2.47,v,1.2,.04,.6);
        m.lamp(g.at[0]+v,5.05,-u,2500,8.2,0xfff1d9,'diffuser');
      }
      for(const k of range(10)){
        g.box(steel,0,2.43,k*6-28,.6,.09,1.28);
        g.box(frost,0,2.38,k*6-28,.58,.04,1.24);
      }
      for(const s of sides)g.box(red,s*.13,-1.8,0,.05,.22,65);
    }
  }
}

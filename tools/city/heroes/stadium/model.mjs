import { NAMES } from '../../../../content/names.ts';
import {Model,range,turn,pi,sides,offset,bank,kiosk,lockers,racks,C,steel,red,gold,trim,glass,oak,wood,iron,white,black,tan,roof,tile,turf,rubber,light} from './kit.mjs';
import {northArcade,bleacherDetails,eastDeck} from './finish.mjs';
import {wildcat,number} from './field.mjs';
import {returns} from './masonry.mjs';
import {raisedLetters} from './interiors.mjs';
import {tournament} from './tournament.mjs';
const m=new Model(new URL('./',import.meta.url));
const mid=27,yd=.9144,edge=80*yd/3;
const top=.18+34*.38;
m.place('Midfield',0,.14,mid);
// Turf is cut along the five yard bands. A whole stripe and its marks disappear together.
for(let i=-12;i<12;i++){
  const z=mid+(i+.5)*5*yd;
  const g=m.slab('stripe',0,.14,z,76,5*yd,i%2?'carpet#48894b':'carpet#306e3b',{surface:'grass'});
  for(const s of sides){
    g.mark(white,s*(edge+.46),.135,0,.92,yd*5);
    if(i>=-6&&i<6)g.mark(red,s*28.6,.134,0,4.6,yd*5);
  }
  if(i>=-10&&i<10){
    g.mark(white,0,.14,-2.5*yd,edge*2,.102);
    if(i===9)g.mark(white,0,.14,2.5*yd,edge*2,.19);
    for(const s of sides){
      for(let j=1;j<5;j++)for(const x of [6.096,edge-.41])g.mark(white,s*x,.139,(j-2.5)*yd,.61,.103);
      if(i%2===0&&i>-10){
        const v=50-Math.abs(i)*5;
        number(g,v,s,Math.sign(i));
      }
    }
  }else g.mark(red,0,.133,0,edge*2,5*yd);
}
for(const s of sides){
  const g=m.slab('run-off',0,.14,mid+s*56.5,76,3.272,turf,{surface:'grass'});
  g.mark(white,0,.14,-s*1.4,51,.52);
  const t=s<0?NAMES['TEXAS STATE']:NAMES.BOBCATS;
  g.text(t,gold,0,.149,-s*6.2,40,5.55,s<0?0:pi,true);
  g.text(t,white,0,.151,-s*6.2,39.82,5.18,s<0?0:pi,true);
  const p=m.post(0,mid+s*56,3,.33,red);
  p.box(gold,0,2,-s*.55,.15,.17,1.2);
  p.box(gold,0,2.05,-s*1.15,5.64,.13,.13);
  for(const i of sides)p.box(gold,i*2.82,6.1,-s*1.15,.1,8.2,.1);
  for(const i of sides)for(const d of [50,60])g.box('paint#fc7123',i*edge,.35,s*(d*yd-56.5),.11,.44,.11);
}
wildcat(m.panels[12]);

function arcade(x,z,yaw,n,w,H,entries=[],material=trim){
  for(let j=0;j<n;j++){
    const gate=entries.includes(j),p=offset([x,0,z],yaw,(j-(n-1)/2)*w,0,0);
    const g=m.wall('arcade',p[0],p[2],w,-1.4,H,null,yaw,gate?{opening:[-2,-(H+1.4)/2,2,5-(H-1.4)/2]}:{});
    const y=-(H-1.4)/2,a=w/2-.72;
    for(const s of sides)g.box(material,s*(a+.36),0,0,.72,H+1.4,.66);
    if(!gate){
      g.box(tan,0,y+1.7,0,w-1.35,6.2,.4);
      g.box(trim,0,y+4.83,0,w-1.22,.3,.64);
    }else{
      m.place('Ticket gate',p[0],.18,p[2]);
      for(const s of sides)g.box(iron,s*(a-.13),y+2.3,0,.24,4.6,.35);
    }
    const head=H/2-2.1-a;
    g.box(material,0,H/2-1,0,w,2.1,.73);
    g.box(C,0,H/2-.13,0,w+.02,.26,.96);
    for(const s of sides){
      g.arc(trim,0,head,s*.35,a-.29,.39,0,pi,12,true);
      if(s===-1)g.arc(trim,0,head,s*.36,a+.1,-.39,0,pi,12,true);
      for(let k=0;k<12;k++){
        const arc=i=>[a*Math.cos(i*pi/12),head+a*Math.sin(i*pi/12),s*.31];
        const q=arc(k),r=arc(k+1);
        const pts=[q,[q[0],head+a+.05,q[2]],[r[0],head+a+.05,q[2]],r];
        g.face(material,...(s>0?pts:pts.reverse()));
      }
    }
  }
}
arcade(0,-75,-pi,12,5.8,15,[1,5,6,10]);
for(const s of sides){
  arcade(s*52,-55,s*3*pi/4,7,6,15,[3]);
  for(const x of [s*33,s*6.5]){
    const t=m.post(x,-75,18,3.6,tan);
    t.box(trim,0,9.2,0,4,.55,4);
    t.box(trim,0,7.5,0,3.8,.28,3.8);
  }
}
for(const x of [-20.25,-6.75,6.75,20.25]){
  const col=m.post(x,-65,top-.23);
  m.slab('north landing',x,top,-65.1,13.5,11.9,C,{support:[col],storey:1});
}
const crown=m.wall('north loggia',0,-71,14,-1,18,null,0,{opening:[-5,-9.5,5,1]});
crown.box(trim,0,8,0,14,3,1.2);
crown.arc(trim,0,1.5,.7,4.7,1.4,0,pi,24,true);
for(const s of sides)crown.box(tan,5.8*s,-4,0,2.45,11,1);
crown.text(NAMES.TXST,red,0,8,.62,6,1.7);
m.far.box(trim,0,7,-69,72,14,12);
function stands(front,a,n,pitch,side){
  const loc=(x,y,z)=>offset(front,a,x,y,z);
  for(let j=0;j<n;j++){
    const u=(j-(n-1)/2)*pitch,gate=side&&[1,5].includes(j);
    const piers=[10,23].map(d=>{
      const [x,,z]=loc(u,0,d);
      return m.post(x,z,d*.475,.75,C);
    });
    const origin=loc(u,0,0);
    bank(m,'raker',origin,a,pitch-(gate?4:2.5),34,.38,.8,side<0&&j>=1&&j<=5?i=>i<20?red:steel:steel,piers);
    if(j===n-1)continue;
    const x=u+pitch/2;
    if(gate){
      const [px,,pz]=loc(x,0,9);
      const g=m.slab('vomitory',px,.18,pz,3.2,18,C,{yaw:a});
      for(const s of sides){
        g.box(C,1.55*s,2.17,0,.18,4.1,18);
        g.box(red,1.55*s,1.13,0,.2,.18,18);
      }
      g.box(C,0,4.2,0,3.25,.26,18);
      // The upper rows span the passage, leaving full headroom at its mouth.
      bank(m,'bridge seats',loc(x,4.56,9.6),a,2.82,22,.38,.8,steel,piers);
      for(const s of sides)g.box(red,1.55*s,2.32,-8.93,.28,4.45,.29);
      for(const d of [-1,3,7]){g.box(light,0,4,d,.23,.08,2);m.lamp(...loc(x,3.6,9+d))}
      m.place('Stand tunnel',...loc(x,0,0));
    }else m.ramp('Bowl aisle',loc(x,0,0),loc(x,top-.18,27.2),2.32,piers);
  }
}
stands([0,.18,-32],pi,4,13.5,0);
for(const s of sides){
  stands([s*40,.18,26.5],s*turn,7,13,s);
  const supports=[m.post(s*50,-29,6),m.post(s*53,-36,10)];
  bank(m,'corner',[s*33.5,.18,-25.5],s*3*pi/4,18.25,34,.38,.8,steel,supports,{flare:38});
  // A diagonal return fills each seam at the polygonal north corners.
  for(const [x,z,a] of [[s*28.7,-47,s*7*pi/8],[s*54.7,-19.2,s*5*pi/8]]){
    const pier=m.post(x,z,7,.64,tan);
    const g=m.wall('return',x,z,3,-.7,13.28,trim,a,{support:[pier]});
    g.box(tan,0,6.37,.12,3.2,.67,.26);
  }
  const base=s===1?74: -81;
  for(let j=0;j<13;j++){
    const z=-15+j*7;
    const p=m.post(base,z,top+1,.85);
    const g=m.slab('concourse',s*(s===1?70.8:74.15),top,z,s===1?7.2:14,7,C,{support:[p],storey:1});
    // The parapet ends where the east stair, the ramp and its landing come up: it stood across all three.
    for(const [a,b] of s===1?[[-Infinity,-9.5],[-5.8,35.9],[43.2,Infinity]]:[[-Infinity,Infinity]]){
      const from=Math.max(a,z-3.5),to=Math.min(b,z+3.5);
      if(to-from>.05)g.box(trim,s*(s===1?3.5:6.9),.44,(from+to)/2-z,.46,1.74,to-from);
    }
    if(s===1)g.beam(C,[3,-5,0],[-3.6,-.12,0],.6,.55);
    if(s===1&&j%2===0){
      g.box(steel,3.6,9.7,0,.07,5.76,.07);
      g.box([gold,red,'paint#214d75'][j%3],3.6,11.8,.99,.05,1.25,2.05);
    }
    if(j<8&&j%3===0)kiosk(m,s*57,z,.21,-s*turn);
    if(j<8&&j%2===0)m.lamp(s*62,5,z,1400,11);
  }
  for(const z of [-15,68]){
    const x=s===1?73:-73, h=s===1?38.1:38.45;
    const p=m.post(x,z,h-1,.54,steel);
    const b=m.wall('bank',x,z,8,h-3.3,h,iron,-s*turn,{build:'metalSheet',support:[p]},.48);
    for(let i=0;i<10;i++)for(let j=0;j<4;j++)b.box(steel,(i-4.5)*.76,(j-1.5)*.75,.31,.62,.61,.19);
    m.banks.push({position:m.world([x-s*.45,h-1.65,z]),target:m.world([s*5,.2,27+(z-27)*.8]),yaw:m.info.yaw-s*turn,panel:m.panels.indexOf(b)});
    m.far.box(iron,x,h/2,z,.5,h,.5);m.far.box(iron,x,h-1.65,z,.7,3.3,8);
  }
  m.far.box(C,s*59,6,26,30,12,91);m.far.box(trim,s*51,6,-49,40,12,19,-s*pi/4);
  // Straight inclined access along the outer elevation, outside of the rake.
  const x=s===1?76:-83;
  const brace=m.post(x,25,10,.56);
  m.ramp('Outer ramp',[x,.14,-17],[x,top,36],3.4,[brace],false);
  const landing=m.post(x,38,top-.15);
  m.slab('landing',x-s*1.5,top,38,6.5,4,C,{storey:1,support:[landing]});
  for(let j=0;j<14;j++){
    if([2,5,9].includes(j))continue;
    const fence=m.wall('fence',s*73,-15+j*6,6,-.75,2.6,null,turn,{kind:'rail',build:'railing'},.12);
    for(const k of range(20))fence.box(iron,k*.3-2.95,0,0,.035,3.35,.035);
    for(const k of sides)fence.box(iron,0,k*1.34,0,6,.08,.09);
  }
}
for(const z of [-8,7,46,65]){
  const g=m.slab('west lip',-67.58,top,z,1.02,4,C,{support:m.panels.filter(p=>p.name.startsWith('concourse')&&p.at[0]<0)});
}
const east=m.wall('letter band',74,27,45,17.5,20.54,trim,turn,{support:m.panels.filter(g=>g.name.startsWith('pier')&&g.at[0]===74)});
east.text(NAMES['TEXAS STATE']+' '+NAMES.BOBCATS,red,0,0,.158,40,1.78);
m.place('North access',3,.17,-77);
m.place('East concourse',59.3,.58,39);
m.place('West concourse',-62,.3,15);
m.place('East counter',55,.2,6);
m.place('West counter',-55,.2,6);
m.place('Field relay',35,.14,-6);
m.place('Pickup tunnel line',1.65,.18,95);
m.place('Horse tunnel line',-1.65,.18,95);
m.place('Lists south turn',6,.14,77);
m.place('Lists north turn',6,.14,-20);
m.place('Terrace lounge',10,6.12,132);
m.place('South truck gate',48,.17,94);
// Three ribbons, with a recessed loge, an overhanging press floor and two open stair ends.
const west=[];
for(let j=0;j<10;j++){
  const z=-4.5+j*7;
  let below=[m.post(-79,z,top,1.15),m.post(-69,z,top,1.1)];
  west.push(...below);
  for(let i=0;i<3;i++){
    const y=top+5.6*i,face=[-68,-69,-65.5][i];
    const a=m.slab('club deck',(-81+face)/2,y,z,face+81,7,'carpet#c1bbb0',{storey:i+1,support:below});
    const b=m.wall('press rear',-81,z,7,y,y+5.6,tan,turn,{storey:i+1,support:[a]});
    const w=m.wall('spandrel',face,z,7,y,y+1.18,trim,turn,{storey:i+1,support:[a]});
    const win=m.wall('suite glass',face,z,7,y+1.18,y+4.38,glass,turn,{kind:'window',build:'curtainWall',storey:i+1,support:[w]},.07);
    for(const k of range(5))win.box(iron,k*1.4-3.5,0,0,.075,3.23,.12);
    const lintel=m.wall('lintel',face,z,7,y+4.38,y+5.6,trim,turn,{support:[b,w],storey:i+1});
    const pier=m.post(face-.36,z-3.32,y+5.6,.53,C,y,{support:[a],storey:i+1});
    below=[b,lintel,pier];
    if(i===1){
      const deck=m.slab('balcony',-67.3,y,z,3.5,7,C,{support:[a],storey:2});
      deck.rail(1.6,.13,0,7,1.08,turn);
    }

    if(i===0&&j===5)lintel.text('1981 NATIONAL CHAMPIONS 1982',red,0,0,.16,28,.73);
    if(i===1)w.rail(0,.59,.23,6.85,1,0,steel);
    if(i===2)for(const s of sides)lintel.box(gold,s*2.4,.28,.161,2.2,.13,.035);
    const room=m.slab('soffit',-74,y+5.32,z,12.9,7,i===2?'ceilingTile#dad6c6':oak,{kind:'roof',inside:true,support:[b,pier],storey:i+1},.08);


    if(i===2){
      for(const x of [-71,-68]){
        const desk=m.wall('press desk',x,z,6,y,y+.82,oak,turn,{build:'woodDoor',inside:true,support:[a]},.82);
        for(let k=-2;k<=2;k++){
          desk.box(iron,k,.6,0,.08,.41,.07);desk.box(black,k,.86,0,.72,.43,.08);
          desk.front('paint#5085a5',k,.86,-.05,.65,.34,pi);
        }
      }
    }else{
      const sofa=m.wall('club sofa',-75,z,3.9,y,y+.47,'carpet#e0cab0',turn,{build:'studSiding',inside:true,support:[a]},1);
      sofa.box('carpet#dbc8aa',0,.48,-.38,3.9,.62,.33);
      for(const k of [-1,1])sofa.box(red,k*1.6,.49,-.13,.48,.48,.26);
      sofa.box(wood,0,.31,1.66,2.17,.1,.76);
      for(const k of sides)sofa.box(black,k*.92,.04,1.66,.08,.55,.61);
      sofa.box(black,0,1.98,-5.8,2.77,1.53,.12);
    }
  }
  const cap=m.slab('press roof',-73.3,top+17.45,z,16.6,7,'membrane#d9d6ca',{kind:'roof',support:below,storey:4},.65);
  cap.box(trim,7.91,.08,0,.52,1.35,7);
  for(let k=0;k<3;k++)cap.box(gold,8.18,.11+k*.17,0,.04,.068,6.63);
  if(j===5){
    cap.box(trim,8.2,.16,0,.12,1.48,16);
    cap.text(NAMES.UFCU+' STADIUM',iron,8.28,.21,0,13.53,1.1,turn);
  }
  if(j%2===0)cap.box(iron,-3,1.23,0,2.45,2.1,4);
}
for(const z of [-5,3,11,19,27,35,43,51,59]){
  const p=m.wall('club frieze',-67.87,z,8,12.04,13.21,trim,turn,{support:west});
  p.box(C,0,.53,.18,8,.19,.36);
  p.box(red,0,.22,.16,8,.23,.08);
  for(const i of range(6))p.box(steel,-3.8+1.31*i,.99,.13,.042,.86,.052);
  p.box(iron,0,1.42,.13,8,.053,.064);
}
m.far.box(trim,-73,21.7,27,16,17.45,70);
for(const s of sides){
  const z=27+s*35;
  for(let i=0;i<2;i++){
    const y=top+i*5.6,a=i===0?-78:-69;
    m.ramp('Press stair',[a,y,z+s*(2+i*3.2)],[a+(i===0?9:-9),y+5.6,z+s*(2+i*3.2)],3,west.slice(s===1?-2:0,s===1?undefined:2));
    m.slab('press landing',a+(i===0?10.4:-10.4),y+5.6,z+s*3.6,3,7.2,C,{storey:i+2,support:west.slice(s===1?-2:0,s===1?undefined:2)});
  }
}
m.place('Suite',-72,top,25);m.place('Press',-74,top+11.2,27);
m.volume('press',[-81,top,-8],[-65,top+17,62]);
// End-zone performance centre. A through tunnel divides the two halves.
for(const s of sides){
  for(const x of [3.3,29.8])m.wall('tunnel wall',s*x,114,54,-1,5.9,tan,turn);
  for(const z of [87,115,141]){
    for(const [a,b] of [[3.3,8],[11,23],[26,30]]){
      const w=m.wall('training',s*(a+b)/2,z,b-a,-1,5.9,z===87?null:'drywall#e3ded4');
    if(z===87){
      w.box(tan,0,-2.54,0,b-a,1.82,.28);
      w.box(trim,0,2.78,0,b-a,1.34,.31);
      w.box(iron,0,-1.61,0,b-a,.12,.38);
      w.box(iron,0,2.09,0,b-a,.12,.38);
      w.box(glass,0,.24,0,b-a,3.7,.07);
    }
      w.box(red,0,-1,-.16,b-a,.22,.07);
      if(z===87)for(let i=1;i<b-a;i+=2){
        w.box(iron,-(b-a)/2+i,.24,0,.085,3.72,.16);
      }
    }
  }
  for(const z of [98,110,122,134])for(const x of [3.3,29.8,14.8])m.post(x*s,z,5.9,.5,trim);
  for(const j of range(9)){
    const z=90+6*j;
    for(const x of [-1,1]){
      const X=s*(16.5+6.75*x);
      m.slab('training floor',X,.18,z,13.5,6,j<5?rubber:tile);
      const g=m.slab('terrace',X,6.12,z,13.5,6,tile,{storey:1},.36);
      g.box(white,0,-.46,0,13.5,.23,.21);


      if(j===0)g.rail(0,.18,-2.97,13.5,1.04,0,steel);
      if(j<4&&x===1){
        g.mark(turf,0,.2,0,3,6);
        g.box(trim,2,.65,0,1,.94,3.8);
        for(const k of sides){
          g.box(wood,2,1.75,k,.135,1.58,.14);
          g.box('paint#637d4f',2,2.53,k,1.18,1.7,1.19);
        }
      }
    }
  }
  for(const z of [96,105,114,123,132,141])m.slab('tunnel roof',s*1.55,6.12,z-4.5,3.1,9,tile,{storey:1},.36);
  const mat=m.slab('tunnel',s*1.55,.18,114,3.1,54,rubber);
  mat.mark(gold,s*1,.14,0,.09,54);
  for(const z of range(9)){mat.box(light,s*.5,5.58,z*6-24,.12,.11,2.6);m.lamp(s*1.55,4.85,90+z*6)}
  m.inside=true;
  if(s===1){
    for(const x of [6,13,20,27])racks(m,x,91,.18,7);
    const strip=m.slab('lifting strip',16.78,.21,101,3,24,black,{},.04);
    for(const k of range(16))for(const t of sides)strip.mark(white,t*1.26,.028,k*1.5-11,.47,.07);
    strip.text(NAMES.TXST,white,0,.03,0,7,1.65,turn,true);
  }else{
    for(const z of [88,100,102,114])lockers(m,-16.5,z,.18,z===88||z===102?0:pi,14);
    for(const z of [94,108])m.wall('bench',-16.5,z,10,.18,.65,oak,0,{build:'woodDoor'},.68);
  }
  m.inside=false;
  m.ramp('Terrace ramp',[s*32,.17,90],[s*32,6.12,110],3,[m.post(s*32,106,4.74)],false);
  m.slab('terrace link',s*31.7,6.12,112,4,4,C,{support:[...m.panels.filter(g=>g.name.startsWith('tunnel wall')&&g.at[0]===s*29.8)]});
  // Narrow piers beneath the hospitality terrace and a recessed steel rail.
  for(let j=0;j<7;j++){
    const x=s*(4.3+j*4.12);
    const t=m.post(x,86.7,6.15,.44,trim);
    t.box(trim,0,3.17,0,1.11,.83,.91);
    t.box(C,0,-1.78,0,.84,1.84,.78);
    t.box(trim,s*2.06,3.69,0,4.12,.65,.91);
    t.box(iron,s*2.06,4.69,0,4.12,.08,.08);
    for(const i of range(7))t.box(iron,s*i*.59,4.26,0,.045,.98,.045);
  }
  const support=sides.map(k=>m.post(s*39+k*5,87.89,20.75,.96,iron));
  const tv=m.wall('video board',s*39,87,19,9.3,20.8,black,pi,{build:'metalSheet',support},.84);
  tv.box(iron,0,0,-.52,19.4,11.7,.32);
  tv.box(gold,0,-5.59,.45,18.94,.12,.04);
  m.screens.push({position:m.world([s*39,15.05,86.54]),yaw:m.info.yaw+pi,width:18.2,height:10.7,panel:m.panels.indexOf(tv)});
  m.far.box(black,s*39,15,87,19,11.5,1);
}
for(const x of [-24.5,-9.5,0,9.5,24.5])m.slab('apron',x,.035,143, x===0?6.5:3.6,4.7,C);
m.place('South tunnel',0,.18,87);m.place('Rear tunnel gate',0,.18,141);
m.place('Weight room',16.8,.21,98);m.place('Locker room',-12,.18,94);
m.place('Terrace',0,6.12,99);
m.volume('training',[-30,0,87],[30,6,141]);
m.volume('hospitality',[-18,6,113],[18,15,141]);
const frames=[];
for(const x of [-18,18])frames.push(m.wall('hospitality end',x,127,28,6.1,12,'drywall#e8dfcf',turn,{storey:1}));
for(let j=-4;j<=4;j++){
  const x=j*4,h=15.5-.011*x*x;
  for(const z of [113,141]){
    const pier=m.post(x-1.9,z,h,.31,trim,6.1,{storey:1});frames.push(pier);
    if(Math.abs(j)!==2)m.wall('club glass',x,z,3.85,6.1,h,glass,0,{kind:'window',build:'glass',support:[pier]},.08);
  }
  const a=Math.atan(-.022*x);
  const segment=m.slab('barrel roof',x,h,127,31,4.15/Math.cos(a),roof,{kind:'roof',yaw:turn,pitch:-a,storey:2,support:frames.slice(-2)},.55);
  segment.box(trim,15.44,-.13,0,.27,.84,4.17/Math.cos(a));
  segment.box(white,14.82,-.29,0,1.47,.07,4.17/Math.cos(a));
  segment.box(red,15.63,.22,0,.21,.22,4.19/Math.cos(a));
  for(let k=-2;k<=2;k++)segment.box('seamMetal#873f41',0,.31,k*.8,31,.07,.046);
  
}
m.far.box(tan,0,3,114,60,6,54);m.far.box(roof,0,11,127,36,7,28);
for(const x of [-12,-4,4,12]){
  const deck=m.slab('club terrace',x,10.77,111.5,8,3.6,trim,{support:frames,storey:2});
  deck.rail(0,.12,-1.68,8,1.07,0,steel);
  for(let j=0;j<16;j++)deck.box(iron,j*.5-3.8,.61,-1.68,.029,.96,.04);
  deck.box(red,0,-.04,-1.76,8,.38,.14);
  deck.box(light,0,-.17,-.87,6.5,.06,.16);
  m.lamp(x,9.8,110,1750,10,0xfff0d9);
}
m.wall('lift tower',-21,121,5,-1,16.6,red,0,{},5);
const media=m.wall('welcome',0,128,17,6.12,10.4,'paint#512936',0,{storey:1,build:'drywall'});
raisedLetters(media);
for(const x of [-7,0,7]){
  m.lamp(x,9.9,124,1550,9);m.lamp(x,9.9,134,1550,9);
}
const welcome=m.wall('reception',10,123,5,6.12,7.27,oak,0,{support:frames,build:'woodDoor'},1.15);
welcome.box(iron,0,.6,0,5.1,.085,1.25);
welcome.box(black,0,.88,0,.7,.46,.13);
for(const x of [-11,11]){
  const couch=m.wall('lounge',x,135,4,6.12,6.62,'carpet#777777',0,{support:frames,build:'woodDoor'},1.15);
  couch.box('carpet#707070',0,.45,.47,4,.63,.29);
  couch.box(wood,0,.2,-1.45,2,.1,.92);
  for(const k of sides)couch.box(iron,k*.78,.03,-1.45,.12,.46,.74);
}
for(const z of [119,136]){
  const g=m.slab('slats',0,10.7,z,30,10,oak,{inside:true,support:[media]},.12);
  for(let i=-58;i<=58;i++)g.box(wood,i*.25,-.066,0,.025,.025,10);
  for(const x of [-12,-6,0,6,12])g.box(light,x,-.1,0,.09,.06,9.5);
}
m.place('Club lobby',0,6.12,121);
// Service rooms under the east stand, accessible from either side.
for(const [z,name] of [[-5,'Electrical'],[14,'Restroom'],[32,'Restroom']]){
  const x=65;
  m.slab(name,x,.26,z,9,10,tile);
  for(const s of sides){
    m.wall(name,x,z+s*5,9,-.6,4.3,'block#d2cabc');
    for(const k of sides)m.wall(name,x+s*4.5,z+k*3.2,3.6,-.6,4.3,'block#d2cabc',turn);
  }
  m.slab(name,x,4.42,z,9,10,C,{kind:'roof'});

  m.place(name,x,.26,z);
  for(const i of range(5)){
    const g=m.wall(name,x-3+i*1.5,z-4,1.38,.36,2.72,name==='Electrical'?iron:trim,0,{inside:true,build:'metalSheet'},.82);
    if(name==='Electrical'){
      g.box(steel,0,0,.43,1.21,2.16,.06);
      for(const k of range(6))g.box(black,0,k*.18-.36,.48,.74,.08,.06);
      g.box(red,0,.1,.61,.14,.77,.19);g.box(gold,0,.85,.48,.33,.18,.04);
    }else{
      g.box(iron,.45,-.11,.5,.14,.08,.12);
      g.box(white,0,-.48,7.69,1.47,.31,.86);
      g.box(steel,0,-.18,7.91,.08,.4,.11);
    }
  }
  m.volume(name+z,[60,.2,z-5],[70,4.4,z+5]);
}
m.place('Breaker',65,.26,-7.9);
northArcade(m,top);bleacherDetails(m);eastDeck(m,bank,top);
returns(m);
m.firstSet=m.panels.length;
if(!process.argv.includes('--clean'))tournament(m);
await m.save();

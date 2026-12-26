import { NAMES } from '../../../../content/names.ts';
import {Model,range,turn,pi,sides,offset,bank,kiosk,lockers,racks,C,steel,red,gold,trim,glass,oak,wood,iron,white,black,tan,brick,roof,tile,rubber,light} from '../stadium/kit.mjs';
import {prison} from './prison.mjs';
import {end,aisleEdge,under,frames,back as concourse,lintel,services,column,bar,yard,eaves,painted,crate,paving,tracks} from './stands.mjs';
const m=new Model(new URL('./',import.meta.url));
const X=-36,Z=-4,Y=.32,back='paint#412f34',maple='woodFloor#e3bd7e';
/** Metres the drawn rows lie below the top of a step's own rise: the middle of the slope that carries people. */
const SINK=.2;
const ring=m.info.footprints[0].map(([x,y])=>[x,-y]);
const exterior=[];
for(let j=0;j<ring.length;j++){
  const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length];
  if(j===6)continue; // glazed entrance
  const angle=Math.atan2(z-v,u-x),length=Math.hypot(x-u,z-v);
  const n=Math.ceil(length/6),w=length/n;
  for(let k=0;k<n;k++){
    const a=x+(u-x)*(k+.5)/n,b=z+(v-z)*(k+.5)/n;
    const H=a<-52&&b<30||b< -42&&a<10?14.8:7.6;
    const dock=a<-66&&Math.abs(b+4)<3,gate=dock||b>76&&Math.abs(a+39)<5||a<-66&&Math.abs(b-22)<3||a>8&&Math.abs(b-44)<3||b< -43&&Math.abs(a+36)<3;
    const h=H+4.75,y=4.75-h/2;
    const g=m.wall('masonry',a,b,w,-4.75,H,gate?null:brick,angle,gate?{build:'brick',opening:[-w*.42,-h/2,w*.42,y+4.6]}:{build:'brick'},.42);
    exterior.push(g);
    if(gate){
      g.box(brick,0,y+(H+4.6)/2,0,w,H-4.6,.42);
      for(const s of sides)g.box(trim,s*w*.46,y-.07,0,w*.08,9.35,.52);
      m.place(dock?'Loading dock':'Service gate',a,Y,b);
      if(dock){g.box(iron,0,y+4.65,1.4,w+.31,.29,3);g.box(steel,0,y+4,0,w,.93,.36)}
    }else{
      // Omit the two coincident cheeks where the buff base continues into the next bay.
      crate(g,tan,0,y-1.65,0,w,5.23,.53,[...(k?[4]:[]),...(k<n-1?[5]:[])]);
      if(w>2.6&&H<10){
        for(const s of sides){
          g.box(iron,s*.73,y+3.9,.222,1.4,2.73,.08);
          g.front('paint#36505a',s*.73,y+3.9,.269,1.22,2.51);
          g.box(trim,s*.73,y+2.5,.27,1.44,.15,.24);
        }
      }
    }
    g.box(trim,0,h/2-.25,0,w,.5,.66);
    if(w>2.5)g.box(tan,-w/2+.224,0,.24,.42,h-.54,.25);
  }
}
// Seen from the yard between the hall and the pool these are the walls of a house too.
const courtWalls=exterior.filter(g=>g.at[0]>-3.5&&g.at[0]<15&&g.at[2]>6&&g.at[2]<33&&!g.props.opening&&g.props.size[0]>1.5);
courtWalls.forEach((g,i)=>{
  const w=g.props.size[0],kind=i===5?'door':i===1||i===3?'vent':'pipe';
  yard(g,w,Y,7.6,kind,w>3.5&&kind==='pipe');
});
// Roof on the surveyed square, smaller covers over the link, rotunda and diagonal wing.
for(let i=0;i<14;i++){
  const x=-64.65+i*4.58,ht=17.32-Math.abs(x+32)*.072;
  const supports=exterior.filter(g=>Math.abs(g.at[0]-x)<6&&(g.at[2]<-26||g.at[2]>25));
  const g=m.slab('standing seam',x,ht,-5,78,4.64,roof,{kind:'roof',build:'trussMetal',pitch:x<-32?-.072:.072,yaw:turn,storey:2,support:supports.length?supports:[exterior[0],exterior.at(-1)]},.42);
  if(i%2)for(const a of sides)g.box(steel,a*15,.29,0,1.75,.26,.94);
}
m.far.box(brick,-32,7,-5,70,14,78);m.far.box(roof,-32,15,-5,70,1.2,78);
for(const [x,z,w,d,a] of [[-22,40,63,15,0],[-29.4,62,77.2,30,0],[18,-35,27,10,0],[49,-56,48,13.7,pi/4],[7.3,22,13.6,16,0],[6.5,-29.5,9,18,0]]){
  const ends=exterior.filter(g=>Math.hypot(g.at[0]-x,g.at[2]-z)<Math.max(w,d)*.58&&g.at[1]<2);
  const lid=m.slab('annex roof',x,7.54,z,w,d,'membrane#b79084',{kind:'roof',yaw:a,support:ends,storey:1});
  eaves(lid,[x,7.54,z],a,w,d);
  m.far.box(brick,x,3.7,z,w,7.4,d,a);
}
for(let i=0;i<12;i++){
  const a=pi*i/6;
  const g=m.wall('rotunda',24+8*Math.sin(a),-41+8*Math.cos(a),4.3,-4.5,9,tan,a,{build:'brick'});
  g.box(iron,0,2,.23,3.8,4,.21);g.front('paint#2d464c',0,2,.35,3.53,3.7);
  g.box(trim,0,6.38,0,4.4,.62,.79);
  g.box(roof,0,6.32,-4,4.22,.21,8);
}
// East entry arch, deep pale reveals, continuous bronze mullions above the open door pairs.
const facade=[];
for(let j=-1;j<=1;j++){
  const z=-5.2+j*7.6,h=j===0?13.2:9.6,cy=(h-4.6)/2;
  const g=m.wall('entry bay',-3.42,z,7.61,-4.6,h,null,turn,{opening:[-2.96,-(h+4.6)/2,2.96,3.26-cy],build:'brick'});
  facade.push(g);
  for(const t of sides){
    g.box('drywall#eeeae0',t*3.48,1,-.49,.78,9,.16);
    g.box(iron,t*2.85,1.69-cy,-.025,.22,3.28,.35);
    g.box(steel,t*1.88,1.36-cy,-.15,.58,.09,.34);
  }
  const spring=h-4.23;
  for(const s of sides){
    g.box(brick,3.44*s,0,0,.75,h+4.6,.85);
    g.box(trim,3.15*s,(spring-4.6)/2-cy,.44,.43,spring+4.6,.6);
    g.box(iron,2.81*s,1.73-cy,.13,.15,3.4,.3);
    g.box(iron,1.55*s,1.69-cy,.14,.11,3.31,.2);
    g.box(iron,2.2*s,2.9-cy,.13,1.27,.12,.2);
    g.box(steel,1.63*s,1.41-cy,.32,.06,.68,.07);
  }
  g.box(tan,0,h-cy-.6,0,7.62,1.2,.91);
  g.box(trim,0,h-cy-.15,0,7.8,.33,1.14);
  g.arc(trim,0,spring-cy,.77,2.93,.57,0,pi,24,true);
  for(let k=-3;k<=3;k++){
    const ht=spring+Math.sqrt(Math.max(0,9-(k*.86)**2));
    g.box(iron,k*.86,(ht+3.21)/2-cy,.17,.084,ht-3.21,.16);
  }
  g.box(iron,0,3.21-cy,.22,6,.19,.21);
  g.box(iron,0,spring-cy,.22,6,.13,.21);
  const window=m.wall('arch light',-3.42,z,6,3.24,spring+3,null,turn,{kind:'window',build:'curtainWall',support:[g]},.1);
  const y=(spring-6.24)/2;
  window.box(glass,0,-1.5,0,6,spring-3.24,.08);
  for(let k=0;k<24;k++){
    const p=t=>[3*Math.cos(t*pi/24),y+3*Math.sin(t*pi/24),0];
    window.face(glass,[0,y,0],p(k),p(k+1));window.face(glass,[0,y,0],p(k+1),p(k));
    const a=p(k),b=p(k+1);
    g.face(brick,[a[0],a[1]+window.at[1]-cy,.3],[a[0],h-cy-1,.3],[b[0],h-cy-1,.3],[b[0],b[1]+window.at[1]-cy,.3]);
  }
  if(j===0)g.text('UNIVERSITY EVENTS CENTER',iron,0,h-cy-.77,.47,7.26,.43);
  m.place('Lobby door',-3.42,Y,z);
}
function star(g,x,y,z,r,m1,m2){
  const at=i=>[x+Math.sin(i*pi/5)*r*(i%2?.43:1),y,z-Math.cos(i*pi/5)*r*(i%2?.43:1)];
  for(let i=0;i<10;i++)g.face(i%2?m1:m2,[x,y,z],at(i+1),at(i));
}
// The orthophoto forecourt sits on fill above the lower side of the ground grid.
for(const z of [-19.6,9.2]){
  const wall=m.wall('seat wall',11,z,27,-5,.65,trim);
  wall.box(C,0,2.8,0,27,.15,.68);
}
m.slab('entry fill',11,.21,-5.2,28,29,tan,{},5);
m.slab('walk to street',31.55,.22,-5.2,13.3,13,tile,{},4.8);
for(const s of sides){
  const wing=m.slab('entry wing',2.75,7.55,-5.2+s*17.6,11.8,9.6,roof,{kind:'roof',support:facade});
  wing.box(trim,5.82,0,0,.22,.42,9.8);
  const clerestory=m.wall('high return',-3.87,-5.2+s*12.5,16,7.44,15.14,brick,turn,{support:facade});
  clerestory.box(trim,0,3.58,0,16,.52,.76);
}
const lobbyLid=m.slab('entry ceiling',-5.52,13.51,-5.2,5.35,23,white,{kind:'roof',support:facade});
lobbyLid.box(white,0,-.21,0,5.2,.19,22.7);
const plaza=m.slab('plaza',11,.26,-5.2,28,24,tile,{},.52);
plaza.arc(iron,0,.271,0,7.9,.95,0,2*pi,60);
for(let j=0;j<10;j++){
  const a=j*pi/5;
  plaza.mark(iron,Math.sin(a)*9.4,.272,Math.cos(a)*9.4,.21,4,a);
}
for(let j=0;j<5;j++){
  const a=pi+j*2*pi/5,x=11+6.6*Math.sin(a),z=-5.2+6.6*Math.cos(a);
  const col=m.post(x,z,5.25,.63,trim,-4.6);
  col.box(trim,0,4.47,0,1.02,.52,1.02);col.box(trim,0,.36,0,.96,.66,.96);
  m.lamp(x,1,z,320,4);
  const point=k=>[11+Math.sin(pi+k*pi/5)*(k%2?3:6.6),k%2?6:5.31,-5.2+Math.cos(pi+k*pi/5)*(k%2?3:6.6)];
  for(const k of [2*j,2*j+1]){
    const local=p=>p.map((u,i)=>u-col.at[i]),A=local(point(k)),B=local(point(k+1)),O=local([11,9.7,-5.2]);
    col.beam(steel,A,B,.09);col.beam(iron,A,O,.074);
    for(let t=1;t<18;t++){
      const lerp=p=>p.map((u,i)=>u+(O[i]-u)*t/18);
      col.beam(t%3?'paint#bd597a!0.24':'paint#edbd69!0.3',lerp(A),lerp(B),.052);
      for(const j of range(3)){
        const u=lerp(A),v=lerp(B);
        col.box('paint#ffd9ed!1',...u.map((x,i)=>x+(v[i]-x)*(j+.1)/3),.079,.096,.079);
      }
    }
  }
}
for(const s of sides){
  const wall=m.wall('planter',9,-5.2+s*10,13,.23,.85,trim);
  wall.box('paint#586342',0,.54,0,12,.63,.73);
  for(const i of range(5))wall.box(light,(i-2)*2.5,.08,-s*.16,.37,.11,.04);
}
m.place('Rising star',11,.26,-5.2);
m.lamp(11,5,-5,1900,13,0xff8ebd);
m.place('Lobby',-6.7,Y,-5);
for(const z of [-12.5,-5,2.5]){
  const fascia=m.wall('entry transom',-3.41,z,5.94,2.95,3.17,iron,turn,{support:facade});
  for(const u of [-2.45,2.45]){
    fascia.box(steel,u,-1.43,0,.079,2.72,.28);
    fascia.box(iron,u,-1.72,0,.76,.11,.28);
  }
  fascia.box('paint#f8f6e9',0,.26,-.32,6,.41,.52);
  fascia.box(light,0,.13,-.64,5.16,.079,.08);
  m.lamp(-4.2,3.25,z,1250,6,0xfff7ee);
}
const reception=m.wall('event desk',-6.68,-12.6,3.27,Y,1.35,oak,0,{build:'woodDoor'},.87);
reception.box(iron,0,.56,0,3.5,.1,1);
reception.box(black,.31,.88,0,.72,.48,.11);
for(const z of [-9,-1]){
  const p=m.wall('lobby reveal',-9.33,z,4,Y,5.4,white,turn,{build:'drywall'});
  p.rail(0,2.5,.23,4,1.1,0,gold);
}
m.inside=true;
for(const [x,z,w,d] of [[-32,-5,70,77],[-22,40,63,14],[-29.4,62,77,30]]){
  for(const j of range(6)){
    // Sealed concrete in the hall. The paving stays in the halls behind it and before the front doors, and gives way where the two lie over each other.
    // The east bay bridges the exposed footing of the team wall at z=31. Stop the tile at the edge of the hall.
    const bay=z===40&&j===5,extra=bay?2.4:0;
    const g=m.slab('terrazzo',x+(j-2.5)*w/6,Y,z-extra/2,w/6,d+extra,null,{},.45);
    if(d>70){
      // The two east bays are also the first yard. They need to show before the inside of the arena loads.
      if(j>=4)delete g.props.inside;
      crate(g,'concrete#a39b8e',0,0,0,w/6,.45,d,[1]);
      const limit=j===5?16.5:d/2;
      paving(g,-w/12,w/12,-d/2,limit);
      if(limit<d/2)paving(g,-w/12,w/12,limit,d/2,true);
      tracks(g);
    }else{
      const overlap=z===40 ? .5 : 0;
      g.box(tile,0,0,(overlap+extra)/2,w/6,.45,d-overlap);
      if(bay){
        crate(g,'concrete#a39b8e',2,0,-d/2+overlap/2,6.5,.45,extra+overlap,[1]);
        paving(g,-1.25,5.25,-d/2-extra/2,-d/2+overlap+extra/2,true);
      }
    }
  }
}
const lobby=m.slab('inlay',-6.6,Y+.018,-5,6.1,21,tile,{},.04);
star(lobby,0,.032,0,2.86,iron,'granite#888485');
const sign=m.wall('lobby sign',-8.71,-5,12,6,7.33,red,turn,{support:facade});
sign.text('STRAHAN ARENA',gold,0,0,.16,10,.83);
for(const z of [-13,-5,3])m.lamp(-6,4.3,z,1550,7);
const upper=m.slab('lobby gallery',-7,5.85,-4,6.6,3,tile,{support:facade,storey:1});
upper.rail(0,.12,-1.4,6.5,1.08,0,gold);
upper.box(white,0,-.33,-1.3,6.6,.54,.36);
for(const s of sides){
  upper.box(light,s*1.47,-.47,-.64,2.45,.14,.59);
  for(const i of range(5))upper.box(white,s*1.47,-.57,-.86+.11*i,2.45,.037,.016);
}
m.ramp('Lobby stair',[-5.5,Y,6],[-5.5,5.85,-2.5],2.64,facade);
m.volume('entry',[-10,0,-17],[0,8,7]);
m.volume('bowl',[-65,0,-40],[-9,16,31],1.8);
m.volume('link',[-53,0,31],[8,7,76],1.8);
m.place('Court',X,Y+.06,Z);
// Clerestory trusses and lighting bridges
for(let j=-5;j<=5;j++){
  const z=Z+6.45*j;
  const g=m.wall('truss',X,z,60,13,14.8,null,0,{build:'steelColumn',support:exterior.filter(p=>Math.abs(p.at[2]-z)<5)},.37);
  for(const s of sides)g.box(iron,0,s*.8,0,60,.16,.26);
  for(let i=-13;i<13;i++)bar(g,iron,[i*2.3,i%2?.8:-.8,0],[(i+1)*2.3,i%2?-.8:.8,0],.13);
  if(j%2===0)for(const x of [-11,0,11]){
    // The nine frames over the court swing and burst in mission 6. They are things of the stage: src/client/stage/missions/06-fall.ts.
    if(Math.abs(j)>2)for(const t of range(4)){
      const u=x+t*.7-1;
      g.box('paint#8f938c',u,-.93,0,.58,.03,.7);
      for(const s of sides){g.box('paint#8f938c',u+s*.285,-.99,0,.02,.13,.7);g.box('paint#34393b',u,-.99,s*.345,.64,.05,.02);g.box('paint#fff6de!1',u,-.99,s*.15,.5,.04,.045)}
      for(const k of [-1,0,1]){g.box(iron,u+k*.16,-1.05,0,.008,.008,.7);g.box(iron,u,-1.05,k*.2,.58,.008,.008)}
    }
    // Render one source per cluster rather than a light per lens. Keep the
    // near-camera light lists small enough to retain the opposite side.
    if(x!==0&&Math.abs(j)<=2)m.lamp(X+x*.7,12.2,z,275000,22,0xfff2dc);
  }
}
// High side walls behind the bowl. Gaps below the ring connect the service circulation.
for(const s of sides){
  const support=exterior.filter(p=>Math.sign(p.at[0]-X)===s);
  for(const i of range(12)){
    const x=X+28*s,z=Z-33+i*6;
    if(i%2===1)m.lamp(X+18*s,11.95,z,14600,15,0xfff2d9);
    const fascia=m.wall('upper side',x,z,6,5.4,16.7,back,turn,{support});
    fascia.box(red,0,-1.7,0,6,.74,.37);
    m.wall('upper end',X-27.5+i*5,Z+s*36,5,5.4,17,back,0,{support});
  }
}
for(const j of range(11)){
  const ceiling=m.slab('acoustic deck',X,14.78,Z+(j-5)*6.6,56.4,6.65,'paint#332f33',{kind:'roof',support:m.panels.filter(p=>p.name.startsWith('truss'))});
  for(const a of [-19,-10,0,10,19])ceiling.box(iron,a,-.29,0,.2,.44,6.65);
}
const hub=m.wall('display',X,Z,5,8.9,12.8,black,0,{build:'metalSheet',support:m.panels.filter(g=>g.name.startsWith('truss'))},5);
// Below the lid: two faces at one height fight.
hub.box(red,0,1.74,0,5.2,.34,5.2);
for(const i of range(4)){
  const a=i*turn;
  m.screens.push({panel:m.panels.indexOf(hub),position:m.world(offset(hub.at,a,0,0,2.53)),yaw:m.info.yaw+a,width:4.85,height:3.08});
}
// An army has lived here. Always the same seats, from their number alone: one in nine gone, one in eight folded on to the seat, every back a little different.
const luck=(...k)=>{const x=Math.sin(k.reduce((sum,v,i)=>sum+v*[127.1,311.7,74.7,41.3][i],0))*43758.5453;return x-Math.floor(x)};
const used=(where,tints)=>(row,seat)=>{const a=luck(where,row,seat,1),b=luck(where,row,seat,2);return a<.11?{gone:true}:{lean:a<.235?1.52+.1*b:.2*b-.07,tint:b>.72?tints[seat%tints.length]:undefined}};
const LOW=['paint#4a3036','paint#63483f'],HIGH=['paint#a1814b','paint#8c7549'];
for(const s of sides){
  for(const side of [true,false]){
    const a=side?s*turn:s===1?0:pi,f=offset([X,Y,Z],a,0,0,side?10.7:18.3);
    const length=side?34:21,n=side?4:2,pitch=length/n;
    for(const j of range(n)){
      const u=(j-(n-1)/2)*pitch,loc=(x,y,z)=>offset(f,a,x,y,z),feet=[5.5,13].map(d=>{
        const [x,,z]=loc(u,0,d),g=m.post(x,z,Y+d*.53,.34,iron,-.5,{build:'steelColumn'});column(g,.34,Y-g.at[1],d*.53,false);return g;
      });
      // Leave room for the offset routes through the west, north and south mouths. The outer edge still meets the aisle.
      // West goes to z=1.75. The wings on the short sides turn past the hoop at x=±1.7.
      const trimIn=j===n/2&&(!side||s<0) ? .71 : 0;
      const base=loc(u+trimIn/2,0,0);
      const lower=bank(m,'telescopic',base,a,pitch-2.3-trimIn,10,.395,.78,'paint#593543',feet,{closed:true,arms:6,sink:SINK,used:used(s*10+(side?1:2)+j*.37,LOW)});
      lower.props.set='bleachers';
      const foldedAt=loc(u,0,7.76);
      const folded=m.wall('folded risers',foldedAt[0],foldedAt[2],pitch-2.34,Y,Y+3.91,null,a,{build:'metalSheet',support:feet},.19);
      folded.box(red,0,-.12,0,pitch-2.34,3.67,.19);
      // Only the rows beside the west tunnel ever push in and show this.
      const shows=side&&s<0&&(j===1||j===2);
      for(let k=0;k<10;k++){
        folded.box(iron,0,k*.389-1.85,-.121,pitch-2.35,.086,.08);
        if(shows)for(const t of sides)folded.box(steel,t*(pitch/2-1.53),k*.389-1.86,-.18,.225,.11,.18);
      }
      if(shows)folded.text(NAMES.TXST,gold,0,.14,-.21,3.41,1.32,pi);
      const upper=bank(m,'upper',loc(u,3.95,7.8),a,pitch-2.3,10,.42,.78,'paint#c59950',feet,{closed:true,arms:2,sink:SINK,used:used(s*10+(side?3:4)+j*.37,HIGH)});
      // Sections count on from the south end of the east stand. An end is one that no aisle runs along: beside a way in, or at a corner.
      const section=String((side?(s>0?101:109):(s>0?105:113))+j),low=lower.bank,high=upper.bank;
      for(const t of sides){
        const aisle=side&&(t>0?j===0||j===2:j===1||j===3);
        if(aisle){aisleEdge(lower,low,t);aisleEdge(upper,high,t);continue}
        end(lower,low,t,{closed:5.2,rail:!side,capRail:side&&s>0,number:section});end(upper,high,t,{rail:!side});
      }
      frames(lower,low,3,5.2);
      under(lower,low,{from:0});
      under(upper,high,{beams:side?[-1,0,1]:[-1,-.4,.4,1],cross:[5.2]});
      services(upper,high,2.3);
      concourse(folded,pitch-2.34,3.91,['doors','games','notices','store'][(j+(side?0:1)+(s>0?0:2))%4],section);
      // Over the ways in between the banks, behind the lowest place a head could be.
      if(j===n/2-1)lintel(folded,loc(u+pitch/2,0,7.76),a,2.3,2.65,3.95,section);
      if(j===n-1||j===n/2-1)continue;
      m.ramp('Bleacher aisle',loc(u+pitch/2,0,0),loc(u+pitch/2,8.15,15.6),2.18,feet);
    }
    for(let j=-4;j<=4;j++){
      const [x,,z]=offset(f,a,j*3.3,0,15.8);
      const banner=m.wall('banner',x,z,2.7,10.45,13.32,j%3?red:white,a+pi,{build:'metalSheet',support:[hub]},.08);
      for(const t of sides)banner.front(gold,t*1.264,0,.062,.072,2.8);
      banner.front(gold,0,1.34,.066,2.55,.07);
      banner.box(gold,0,-1.55,0,2.69,.14,.09);
      banner.front('paint#efdca0',0,.023,.07,1.97,.043);
      banner.text(NAMES.TXST,j%3?gold:red,0,.64,.055,2,.78);
      banner.text(String(1981+j*3),j%3?white:red,0,-.62,.055,2,.57);
    }
  }
  for(const t of sides){
    const a=Math.atan2(s,t),f=[X+11.55*s,Y,Z+18.15*t];
    const [x,,z]=offset(f,a,0,0,7);
    const p=m.post(x,z,3.5,.62,C);
    column(p,.62,Y-p.at[1],2.95,true);
    const fan=bank(m,'corner fan',f,a,2.25,20,.4075,.78,'paint#bf934d',[p],{flare:20.4,closed:true,arms:7,sink:SINK}),corner=String(s>0?(t>0?100:104):(t>0?116:112));
    for(const k of sides)end(fan,fan.bank,k,{closed:5.2,rail:true,number:corner});
    under(fan,fan.bank,{beams:[-1,-.34,.34,1],cross:[7,12.4],from:3});
  }
  const strip=m.wall('scorer',X+s*9.63,Z+4.6,7,.34,1.22,black,-s*turn,{build:'metalSheet'},.33);
  strip.front(red,0,0,.19,6.83,.74);strip.text('HOME OF THE '+NAMES.BOBCATS,gold,0,0,.21,6.5,.46);
  const g=m.wall('goal',X,Z+s*16.7,1.22,.32,2.2,red,s===1?pi:0,{build:'steelColumn'},1.82);
  g.beam(iron,[0,.12,0],[0,2.65,3.42],.32,.31);
  g.box(white,0,2.62,3.45,1.83,1.07,.082);
  g.front('paint#627177',0,2.62,3.51,1.69,.92);
  for(const s of sides){
    g.box(white,s*.287,2.38,3.527,.032,.42,.029);
    g.box(white,0,2.38+s*.198,3.527,.61,.038,.029);
  }
  for(const j of range(9)){
    const a=j*Math.PI*2/9;
    g.beam(white,[.24*Math.sin(a),2.1,3.79+.24*Math.cos(a)],[.14*Math.sin(a-.65),1.68,3.79+.14*Math.cos(a-.65)],.012);
  }
  g.box(red,0,3.65,3.4,1,.8,.21);g.text('24',gold,0,3.65,3.52,.78,.57);
  g.arc('paint#d16533',0,2.11,3.79,.22,.045);
  for(let i=0;i<10;i++){
    const a=i*pi/5;
    g.beam(white,[.24*Math.sin(a),2.1,3.79+.24*Math.cos(a)],[.14*Math.sin(a+.6),1.68,3.79+.14*Math.cos(a+.6)],.014);
  }
}
const court=m.slab('maple',X,Y+.055,Z,19,34,maple,{build:'woodFloor'},.09);
// The hardwood goes on under the first rows, one board's thickness lower than the playing surface.
for(const [x,z,w,d] of [[-10.35,0,1.7,37.4],[10.35,0,1.7,37.4],[0,-17.85,19,1.7],[0,17.85,19,1.7]])court.mark('woodFloor#cfa968',x,-.002,z,w,d);
for(let i=-31;i<=31;i++)court.mark('woodFloor#dcb574',i*.296,.047,0,.011,34);
court.mark(iron,0,.052,0,15.24,.055);
court.arc(iron,0,.052,0,1.83,.055);
for(const s of sides){
  court.mark(iron,7.62*s,.052,0,.065,28.65);
  court.mark(iron,0,.053,14.325*s,15.24,.065);
  court.mark(red,0,.052,11.425*s,3.66,5.8);
  court.arc(iron,0,.056,8.525*s,1.83,.052);
  court.arc(iron,0,.054,12.7*s,6.75,.055,s===1?0:pi,s===1?pi:2*pi);
  for(const k of sides){
    court.mark(iron,k*6.78,.055,s*13.5,.055,1.62);
    court.mark(white,k*1.83,.055,s*11.43,.06,5.8);
  }
}
court.mark(gold,0,.058,0,3.53,6.34);court.mark(red,0,.06,0,3.24,6.08);
court.text(NAMES.TXST,white,0,.063,0,5.65,2.37,turn,true);
// Link hall, team suites and paired openings. Service circulation stays clear down X=-39.
for(const z of [31,45,60,74]){
  for(const [a,b] of [[-53,-50],[-47,-42],[-36,-23],[-20,-10],[-7,9]]){
    // The first row looks into the hall and the yard, so it is drawn from afar as well.
    m.inside=z!==31;
    const g=m.wall('team wall',(a+b)/2,z,b-a,Y,5,'drywall#e7dfd3',0,{build:'drywall',kind:'partition'});
    painted(g,b-a,5-Y,z===31?(b-a>12?['notices','games']:b-a>4?['doors']:[]):null);
    m.inside=true;
  }
}
for(const x of [-41.5,-36.5,-12]){
  for(const z of [33,41,48,56,63,71]){
    const g=m.wall('service',x,z,4,Y,5,white,turn,{build:'block'});
    if(x===-12)painted(g,4,5-Y,null);
  }
}
for(const z of [38,53,67]){
  for(const x of [-47,-39,-29,-19,-6,4])m.lamp(x,4.57,z,1250,7);
  const g=m.slab('ceiling',-23,5.2,z,60,14,'ceilingTile#e9e2d8',{kind:'roof',support:m.panels.filter(p=>p.name.startsWith('service')&&Math.abs(p.at[2]-z)<8)});
  for(let i=-5;i<=5;i++)g.box(light,i*5,-.15,0,.25,.07,8);
}
for(const [x,z,n] of [[-47,38,6],[-26,53,12]]){
  const g=m.slab('changing room',x,Y+.05,z,n+2,10,'carpet#696563',{},.08);
  for(const s of sides)lockers(m,x,z+s*5.75,Y,s===1?pi:0,n);
  for(const i of range(32)){
    const point=(k,y)=>[Math.sin(k*pi/16)*n*.48,y,Math.cos(k*pi/16)*3.65];
    g.beam(oak,point(i,4.27),point(i+1,4.27),.25,.33);
    g.beam(light,point(i,4.05),point(i+1,4.05),.2,.12);
    if(i<12)g.beam('carpet#847e78',point(i,.32),point(i+1,.32),.84,.51);
  }
  g.box('ceilingTile#f5efdf',0,4.59,0,n+1,.12,10);
  g.box(oak,0,4.4,0,n*.64,.13,5.1);
  g.box(red,0,4.18,0,n*.4,.1,1.08);
  for(const k of sides)g.box(gold,0,4.151,k*.61,n*.4,.056,.095);
  for(const k of range(10)){
    const angle=k*Math.PI/5;
    g.box('paint#fff6df!1',Math.sin(angle)*n*.59,4.26,Math.cos(angle)*4.4,.2,.082,.2);
  }
  // A continuous recessed cove and the inset ceiling strip over the cubbies.
  for(const k of range(32)){
    const a=k*Math.PI/16,b=(k+1)*Math.PI/16;
    const pt=(u,height)=>[Math.sin(u)*n*.46,height,Math.cos(u)*3.64];
    g.beam('paint#fff2c8!1',pt(a,3.92),pt(b,3.92),.29,.11);
  }
  for(const k of [-1,1]){
    g.box('paint#fff1d7!1',0,3.32,k*5.22,n,.12,.12);
    m.lamp(x,3.5,z+k*4.92,1850,6,0xffedcd,'diffuser');
  }
  for(let k=0;k<12;k++){
    const a=k*Math.PI/6,u=Math.sin(a)*n*.456,v=Math.cos(a)*3.51;
    g.box('paint#ffeab4!1',u,4.01,v,.26,.1,.26);
    if(k%2===0)m.lamp(x+u,4.17,z+v,1250,6,0xffeed7,'diffuser');
  }
  for(const j of range(11))g.box(wood,(j-5)*n*.058,4.31,0,.027,.02,5.1);
  g.box('drywall#f0dab5',-n*.5-.24,2.21,0,.24,4.5,8.48);
  for(const k of sides){
    g.box('drywall#f0eadd',0,3.52,5.72*k,n*.92,1.94,.47);
    for(const j of range(n))g.box('paint#ffe2a4!0.6',(j-(n-1)/2)*.89,2.7,5.38*k,.67,.09,.24);
  }
  g.box(light,-n*.5-.09,3.86,0,.06,.08,8.28);
  for(const s of sides){
    g.box(oak,-n*.5+.11,.56,2.8*s,.7,.12,1.86);
    g.box(iron,-n*.5+.11,.28,2.8*s,.16,.62,.16);
  }
  for(const j of range(n+2)){
    const u=j-(n+1)/2;
    g.box('paint#eee5cd',u,3.51,-4,.88,.09,.88);
    g.box(light,u,3.44,-4,.15,.073,.15);
  }
  for(const t of sides){
    g.box(black,-n*.5,1.96,t*1.47,.09,1.36,2.55);
    g.box('paint#293039',-n*.5+.06,1.96,t*1.47,.035,1.23,2.38);
  }
  for(const k of sides)m.lamp(x+k*1.72,4.23,z,1250,5.5,0xffeedd);
  m.place('Team lockers',x,Y+.05,z);
}
for(const x of [-32,-26,-19])racks(m,x,33,Y,4);
m.place('Weight room',-29,Y,38);
for(const z of [-29,22]){
  kiosk(m,-63,z,Y,turn);
  m.lamp(-62,5,z,1300,10);
}
for(const x of [-41.5,-36.5])for(const z of [33,41,48,56,63,71]){
  const g=m.wall('service wainscot',x,z,4,Y,1.42,red,turn,{build:'drywall'},.308);
  g.box(gold,0,.42,0,4,.072,.323);
}
m.place('West concourse',-65,Y,4);m.place('Jowers passage',-39,Y,66);
m.firstSet=m.panels.length;
if(!process.argv.includes('--clean'))prison(m,X,Y+.055,Z);
await m.save();

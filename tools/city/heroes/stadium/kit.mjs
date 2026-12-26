import { NAMES } from '../../../../content/names.ts';
// Small procedural GLB authoring kit. Right handed, Y up, Z towards the south end.
import {furnish} from './interiors.mjs';
import { Document, NodeIO } from '@gltf-transform/core';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const C='concrete#c9c1b5', trim='ashlar#dfd4bb', brick='brickRed#995e49', tan='brickTan#c3a17b',
  red='paint#692137', gold='paint#d2ac61', iron='paint#383b40', steel='steel#babbb7', white='paint#ebe8dd',
  glass='glass#426372', wood='lumber#905e39', oak='woodFloor#cda373', light='paint#fff2cd!0.2', black='paint#28282c',
  tile='tileFloor#ded6c8', roof='seamMetal#a54e4b', turf='carpet#387c45', rubber='carpet#39393c';
export const pi=Math.PI, turn=pi/2, sides=[-1,1], range=n=>Array.from({length:n},(_,i)=>i);
export function offset([x,y,z],a,u,v,w) {
  return [x+u*Math.cos(a)+w*Math.sin(a),y+v,z-u*Math.sin(a)+w*Math.cos(a)];
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
const glyph={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
 G:'0f10101711110e',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f',0:'0e11111111110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e'
};
class Geometry {
  parts=new Map();
  face(m,...p){
    const n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));
    if(!Number.isFinite(n[0])) return;
    if(!this.parts.has(m))this.parts.set(m,{pos:[],norm:[],idx:[]});
    const {pos,norm,idx}=this.parts.get(m),k=pos.length/3;
    for(const q of p){pos.push(...q);norm.push(...n)}
    for(let j=2;j<p.length;j++)idx.push(k,k+j-1,k+j);
  }
  prism(m,at,x,y,z){
    const pts=range(8).map(i=>at.map((u,j)=>u+((i&1)-.5)*x[j]+(((i>>1)&1)-.5)*y[j]+((i>>2)-.5)*z[j]));
    for(const face of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])this.face(m,...face.map(i=>pts[i]));
  }
  box(m,x,y,z,w,h,d,a=0){
    this.prism(m,[x,y,z],[w*Math.cos(a),0,-w*Math.sin(a)],[0,h,0],[d*Math.sin(a),0,d*Math.cos(a)]);
  }
  beam(m,p,q,w,h=w){
    const v=sub(q,p),r=unit(cross(v,Math.abs(v[1])>.99*Math.hypot(...v)?[0,0,1]:[0,1,0]));
    this.prism(m,p.map((x,i)=>(x+q[i])/2),v,unit(cross(r,v)).map(x=>x*h),r.map(x=>x*w));
  }
  // Top face. Separate paint geometry shares the slab's panel, including when destroyed.
  mark(m,x,y,z,w,d,a=0){
    this.face(m,...[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>offset([x,y,z],a,i*w/2,0,j*d/2)));
  }
  front(m,x,y,z,w,h,a=0){
    this.face(m,...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>offset([x,y,z],a,i*w/2,j*h/2,0)));
  }
  text(t,m,x,y,z,w,h,a=0,flat=false){
    const dx=w/(6*t.length-1),dy=h/7;
    [...t].forEach((l,i)=>{
      if(!glyph[l])return;
      // Join runs of equal width down a letter so the straight strokes of the signs are single faces.
      const rows=range(7).map(j=>parseInt(glyph[l].slice(j*2,j*2+2),16));
      for(let j=0;j<7;j++){
        const bits=rows[j];
        for(let k=0;k<5;k++)if(bits&(16>>k)){
          let b=k;
          while(b<4 && (bits&(8>>b)))b++;
          let last=j;
          if(this.joinLetters){
            const mask=((1<<(b-k+1))-1)<<(4-b);
            while(last<6&&(rows[last+1]&mask)===mask)rows[++last]&=~mask;
          }
          const u=(i*6+(b+k+1)/2)*dx-w/2,v=(3-(j+last)/2)*dy;
          const p=offset([x,y,z],a,u,flat?0:v,flat?-v:0);
          (flat?this.mark:this.front).call(this,m,...p,(b-k+1)*dx,(last-j+1)*dy,a);
          k=b;
        }
      }
    });
  }
  arc(m,x,y,z,r,width,start=0,end=pi*2,n=36,vertical=false){
    const p=(i,b)=>{const a=start+(end-start)*i/n;return [x+Math.cos(a)*b,y+(vertical?Math.sin(a)*b:0),z+(vertical?0:-Math.sin(a)*b)]};
    for(let i=0;i<n;i++)this.face(m,p(i,r),p(i,r+width),p(i+1,r+width),p(i+1,r));
  }
  rail(x,y,z,w,h=1.07,a=0,m=iron){
    const count=Math.ceil(w/1.8);
    for(let j=0;j<=count;j++)this.box(m,...offset([x,y,z],a,w*(j/count-.5),h/2,0),.055,h,.055,a);
    for(const dy of [.48,h])this.box(m,x,y+dy,z,w,.055,.055,a);
  }
}
export class Model {
  panels=[];far=new Geometry();places=[]; lamps=[];banks=[];screens=[];volumes=[];
  constructor(dir){
    this.dir=dir;
    this.info=JSON.parse(readFileSync(new URL('hero.json',dir)));
  }
  world(p){return offset(this.info.origin,this.info.yaw,...p).map(v=>+v.toFixed(3))}
  place(label,...p){this.places.push([label,this.world(p)])}
  add(name,kind,build,pos,size,mat,options={}){
    const {yaw=0,pitch=0,inside=false,storey=0,support=[],...props}=options;
    const g=new Geometry();
    g.name=name+'-'+this.panels.length; g.at=pos;g.yaw=yaw;g.pitch=pitch;
    const [w,h,d]=size;
    g.props={panel:kind,build,size:['floor','roof','stair'].includes(kind)?[w,d,h]:size,storey,...props};
    if(inside||this.inside)g.props.inside=1;
    if(support.length)g.props.supports=support.map(p=>p.name).join(',');
    if(mat)g.box(mat,0,0,0,w,h,d);
    // A piece that hangs on this panel, upright in a frame of its own (model metres). `solid`: a box of its own size that nobody walks through.
    g.joinLetters=this.info.slug==='strahan';
    g.parts_=[];
    g.part=(label,at,yaw,solid=false)=>{const c=new Geometry();c.name=g.name+' '+label+' '+g.parts_.length;c.at=at;c.yaw=yaw;c.joinLetters=g.joinLetters;c.props={furniture:solid?1:0};g.parts_.push(c);return c};
    this.panels.push(g);
    return g;
  }
  slab(name,x,y,z,w,d,m=C,o={},h=.24){
    const {kind='floor',build='slab',...opts}=o;
    return this.add(name,kind,build,[x,y-h/2,z],[w,h,d],m,opts);
  }
  wall(name,x,z,w,base,top,m=C,yaw=0,o={},thick=.28){
    const {kind='wall',build='concrete',...opts}=o;
    return this.add(name,kind,build,[x,(base+top)/2,z],[w,top-base,thick],m,{yaw,...opts});
  }
  post(x,z,h,w=.6,m=C,base=-1,o={}){
    return this.wall('pier',x,z,w,base,h,m,0,{kind:'column',...o},w);
  }
  ramp(name,p,q,width,support=[],stairs=true,m=C){
    const [x,y,z]=sub(q,p),len=Math.hypot(x,z),a=Math.atan2(x,z),b=-Math.atan2(y,len);
    if(Math.abs(b)>38*pi/180)throw Error('steep '+name);
    const center=p.map((v,i)=>v+[x,y,z][i]/2);
    const r=this.add(name,'stair','slab',offset(center,a,0,-.12*Math.cos(b),-.12*Math.sin(b)),[width,.24,Math.hypot(y,len)+.065],m,{yaw:a,pitch:b,support});
    const n=Math.ceil(Math.abs(y)/.17),d=len/n;
    if(stairs)for(let j=0;j<n;j++){
      const v=(j+.5)*d-len/2,u=y*v/len;
      const pt=(s,h,t)=>[s,h*Math.cos(b)+t*Math.sin(b)+.12,t*Math.cos(b)-h*Math.sin(b)];
      const h=u+Math.abs(y/n)/2;
      r.face(m,pt(-width/2,h,v-d/2),pt(-width/2,h,v+d/2),pt(width/2,h,v+d/2),pt(width/2,h,v-d/2));
      const t=v-Math.sign(y)*d/2;
      r.face(trim,pt(-width/2,h,t),pt(width/2,h,t),pt(width/2,h-y/n,t),pt(-width/2,h-y/n,t));
    }
    for(const s of sides)r.rail(s*(width/2-.05),.12,0,Math.hypot(y,len),1,turn);
    this.place(name+' foot',...p);this.place(name+' head',...q);
    return r;
  }
  lamp(x,y,z,candela=800,radius=8,color=0xffdfa8,group='house'){
    this.lamps.push({position:this.world([x,y,z]),candela,radius,color,group});
  }
  volume(name,low,high,spacing=1.6){
    const pts=range(8).map(i=>this.world(low.map((l,j)=>(i&(1<<j))?high[j]:l)));
    this.volumes.push({name,low:low.map((_,j)=>Math.min(...pts.map(p=>p[j]))),high:high.map((_,j)=>Math.max(...pts.map(p=>p[j]))),spacing});
  }
  async save(){
    furnish(this);
    const doc=new Document(),scene=doc.createScene(),buffer=doc.createBuffer(),materials=new Map();
    const attr=(type,values)=>doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
    const node=g=>{
      const mesh=doc.createMesh();
      for(const [m,{pos,norm,idx}] of g.parts){
        if(!materials.has(m))materials.set(m,doc.createMaterial(m));
        mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(pos)))
          .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm))).setIndices(attr('SCALAR',pos.length<196605?new Uint16Array(idx):new Uint32Array(idx))).setMaterial(materials.get(m)));
      }
      const a=(g.yaw||0)/2,b=(g.pitch||0)/2;
      return doc.createNode(g.name||'far').setMesh(mesh).setExtras(g.props||{}).setTranslation(g.at||[0,0,0])
        .setRotation([Math.cos(a)*Math.sin(b),Math.sin(a)*Math.cos(b),-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.cos(b)]);
    };
    for(const g of [...this.panels,this.far]){
      const n=node(g);
      scene.addChild(n);
      // Its parts are given in the model's frame. The node wants them in the panel's: turned back about the vertical, then tilted back.
      for(const c of g.parts_??[])if(c.parts.size){
        const [x,y,z]=offset([0,0,0],-g.yaw,...sub(c.at,g.at)),q=-g.pitch,t=(c.yaw-g.yaw)/2;
        const [cx,sx]=[Math.cos(q/2),Math.sin(q/2)];
        n.addChild(node(c).setTranslation([x,y*Math.cos(q)-z*Math.sin(q),y*Math.sin(q)+z*Math.cos(q)]).setRotation([sx*Math.cos(t),cx*Math.sin(t),sx*Math.sin(t),cx*Math.cos(t)]));
      }
    }
    const {lamps,banks,screens,volumes,places,firstSet}=this;
    for(const volume of volumes)volume.file=volume.name+'.bin';
    writeFileSync(new URL('venue.json',this.dir),JSON.stringify({court:this.panels.findIndex(p=>p.name.startsWith('maple-')),slug:this.info.slug,origin:this.info.origin,yaw:this.info.yaw,windows:this.windows,lamps,banks,screens,volumes,places,firstSet,panels:this.panels.length},null,1)+'\n');
    await new NodeIO().write(fileURLToPath(new URL('model.glb',this.dir)),doc);
  }
}

// Rows share a sloped collision slab. A row costs four triangles plus the seat profile.
// In this frame the field is -Z and the highest tread is +Z.
export function bank(model,name,front,yaw,width,count,rise,depth,seat,support,opts={}){
  const len=count*depth,H=rise*count,theta=Math.atan2(H,len),c=Math.cos(theta),s=Math.sin(theta);
  const at=(u,v,w)=>offset(front,yaw,u,v,w);
  const slab=model.add(name,'stair','steelDeck',at(0,H/2-.13*c,len/2+.13*s),[width,.26,Math.hypot(len,H)],null,{yaw,pitch:-theta,support});
  // Centre each drawn step on the walking slope. At the two edges the error is now half a rise.
  const sink=opts.sink??0,p=(u,V,w)=>{const v=V-sink;return [u,(v-H/2)*c-(w-len/2)*s+.13,(w-len/2)*c+(v-H/2)*s]};
  const edge=d=>(width+(opts.flare||0)*d/len)/2;
  const l=edge(0),r=edge(len);
  if(opts.flare){
    const half=slab.props.size[1]/2;
    slab.props.size[0]=2*r;
    // The hero importer reverses the second outline coordinate for flat panels.
    slab.props.outline=[-l,half,l,half,r,-half,-r,-half];
  }
  for(let i=0;i<count;i++){
    const a=depth*i,b=a+depth,y=rise*(i+1),u=edge(a),v=edge(b);
    slab.face('concreteWorn#978e80',p(-u,y,a),p(u,y,a),p(u,y-rise,a),p(-u,y-rise,a));
    slab.face('concreteWorn#978e80',p(-u,y,a),p(-v,y,b),p(v,y,b),p(u,y,a));
    for(const sign of opts.closed?[]:sides){
      const q=[p(u*sign,y,a),p(v*sign,y,b),p(v*sign,y-.5,b),p(u*sign,y-.5,a)];
      slab.face(C,...(sign>0?q:q.reverse()));
    }
    const style=typeof seat==='function'?seat(i):seat;
    const inset=u-(opts.closed ? .15 : .1);
    // `used(row, seat)`: what years and an army have done to it. Nothing is added: a seat that is gone costs less than one that is there.
    const count_=Math.floor(inset*2/.51),worn=opts.used&&style!==steel?range(count_).map(j=>opts.used(i,j)??{}):[];
    const strips=worn.some(w=>w.gone)?worn.reduce((all,w,j)=>{const x=-inset+2*inset*j/count_,X=x+2*inset/count_,last=all.at(-1);if(!w.gone)last&&Math.abs(last[1]-x)<1e-6?last[1]=X:all.push([x,X]);return all},[]):[[-inset,inset]];
    for(const [f,t] of strips){
    if(opts.closed){
      // A dark folded pedestal under each unbroken stretch of seat pans. No metal across an empty place.
      slab.face(iron,p(f,y+.32,a+.2),p(t,y+.32,a+.2),p(t,y,a+.2),p(f,y,a+.2));
    }
    slab.face(style,p(f,y+.32,a+.07),p(f,y+.32,a+.47),p(t,y+.32,a+.47),p(t,y+.32,a+.07));
    slab.face(style,p(f,y+.32,a+.07),p(t,y+.32,a+.07),p(t,y+.24,a+.07),p(f,y+.24,a+.07));
    }
    if(i%5===0){
      const row=String(i+1).padStart(2,'0');
      const x=-inset+.19;
      slab.face(iron,p(x-.15,y-.055,a-.012),p(x+.15,y-.055,a-.012),p(x+.15,y-.26,a-.012),p(x-.15,y-.26,a-.012));
      for(const [k,num] of [...row].entries())for(const j of ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'][+num]){
        const idx='abcdefg'.indexOf(j);
        const U=x+(k-.5)*.12+[0,.04,.04,0,-.04,-.04,0][idx],V=y-.157+[.067,.034,-.034,-.067,-.034,.034,0][idx];
        const horizontal=[0,3,6].includes(idx),w=horizontal?.042:.009,h=horizontal?.009:.034;
        slab.face(white,p(U-w,V+h,a-.018),p(U+w,V+h,a-.018),p(U+w,V-h,a-.018),p(U-w,V-h,a-.018));
      }
    }
    if(style===steel){
      slab.face(iron,p(-inset,y+.235,a+.12),p(inset,y+.235,a+.12),p(inset,y+.173,a+.12),p(-inset,y+.173,a+.12));
      for(let j=-inset+.4;j<inset;j+=2.08)slab.face(iron,p(j,y+.29,a+.17),p(j+.058,y+.29,a+.17),p(j+.058,y,a+.17),p(j,y,a+.17));
    }
    if(style!==steel){
      const n=Math.floor(inset*2/.51),step=2*inset/n;
      for(let j=0;j<n;j++){
        const x=j*step-inset+.018,U=x+step-.036;
        const w=worn[j]??{};
        if(w.gone)continue;
        // How far its back leans from the usual, in radians: 0.1 is worn out, 1.5 lies on the seat.
        const lean=w.lean??0,own=w.tint??style,high=y+.79+(j%3)*.004,turn_=(v,d)=>lean?[y+.34+(v-y-.34)*Math.cos(lean)+(d-a-.45)*Math.sin(lean),a+.45+(d-a-.45)*Math.cos(lean)-(v-y-.34)*Math.sin(lean)]:[v,d],P=(u,v,d)=>p(u,...turn_(v,d));
        const q=[P(x+.043,high,a+.54),P(U-.043,high,a+.54),P(U,y+.34,a+.45),P(x,y+.34,a+.45)];
        slab.face(own,...q);slab.face(own,...q.reverse());
        slab.face(style===red?'paint#9b4354':'paint#c6a161',P(x+.043,high,a+.54),P(x+.043,high+.024,a+.588),P(U-.043,high+.024,a+.588),P(U-.043,high,a+.54));
        // The arm is four centimetres wide: from below nobody sees it any more in the rows further up.
        if(i<(opts.arms??Infinity))slab.face(iron,p(x,y+.42,a+.02),p(x,y+.42,a+.465),p(x+.037,y+.42,a+.465),p(x+.037,y+.42,a+.02));
      }
    }
  }
  if(!opts.closed)slab.face(C,p(-l,-.27,0),p(l,-.27,0),p(r,H-.27,len),p(-r,H-.27,len));
  slab.face(C,p(-r,H-.27,len),p(r,H-.27,len),p(r,H,len),p(-r,H,len));
  // What closes it (`closed`) is put on by the hall itself, see strahan/stands.mjs.
  slab.bank={front,yaw,width,count,rise,depth,flare:opts.flare??0,sink};
  return slab;
}
export function kiosk(m,x,z,y,yaw,support=[],width=6){
  const p=m.wall('counter',x,z,width,y,y+1,red,yaw,{support,build:'block'},.78);
  p.box(steel,0,.54,0,width+.12,.1,1);
  for(const s of sides)p.box(steel,s*(width/2-.1),1.56,0,.17,2.25,.68);
  p.box(iron,0,2.62,0,width,.88,.63);
  for(let i=0;i<6;i++)p.box(steel,0,2.23+i*.105,.33,width,.08,.06);
  p.box(red,0,3.14,0,width,.56,.69);
  p.text(NAMES.BOBCATS,gold,0,3.13,.36,3.6,.36);
  for(const s of sides){
    p.box(black,s*1.3,.76,0,.42,.35,.18);
    p.front('paint#83bfbf',s*1.3,.76,.1,.35,.25);
  }
  m.lamp(...offset([x,y,z],yaw,0,3,1.3),500,6);
}
export function lockers(m,x,z,base,yaw,n,support=[]){
  for(let i=0;i<n;i++){
    const [u,,v]=offset([x,base,z],yaw,(i-(n-1)/2)*.89,0,0);
    const g=m.wall('locker',u,v,.88,base,base+2.5,oak,yaw,{support,build:'woodDoor'},.48);
    g.front('lumber#71503c',0,.05,.25,.76,1.74);
    g.box(oak,0,-.78,.34,.87,.12,.42);
    g.box(light,0,.89,.28,.73,.04,.07);
    g.front(red,0,1.08,.25,.38,.2);
    g.text(String(i+10),white,0,1.08,.26,.25,.14);
    g.box(i%2?red:white,0,.14,.33,.38,.73,.09);
    for(const s of sides)g.box(i%2?red:white,s*.25,.36,.33,.15,.28,.09);
  }
}
export function racks(m,x,z,base,n,support=[]){
  for(let i=0;i<n;i++){
    const g=m.wall('rack',x,z+i*3,2,base,base+2.65,null,0,{support,build:'steelColumn',kind:'column'},1.45);
    for(const s of sides){
      for(const t of sides)g.box(iron,s*.8,0,t*.65,.095,2.65,.095);
      g.box(black,s*.8,1.27,0,.115,.12,1.5);
      g.box(iron,s*.8,-1.26,0,.16,.13,1.82);
      g.box(steel,0,1.18,s*.65,1.6,.05,.05);
      for(let k=0;k<3;k++){
        const X=s*(.9+k*.086);
        for(let j=0;j<12;j++){
          const a=j*pi/6,b=a+pi/6;
          const p=(x,t)=>[x,.13+.23*Math.cos(t),.69+.23*Math.sin(t)];
          g.face(k===2?iron:black,p(X-.04,a),p(X-.04,b),p(X+.04,b),p(X+.04,a));
          // The inner two are covered by the next one.
          if(m.info.slug==='strahan'&&k<2)continue;
          const cap=[[X+s*.04,.13,.69],p(X+s*.04,a),p(X+s*.04,b)];g.face(iron,...(s>0?cap:cap.reverse()));
        }
      }
    }
    g.box(steel,0,.13,.69,2.42,.046,.046);
    g.box(black,0,-.88,0,.44,.15,1.42);
    g.box(iron,0,-1.13,0,.16,.44,1.1);
  }
}

import * as T from 'three/webgpu';
import type { LocalLight } from '../../render/api.ts';
import { api, shared, changed, fixed, type Scans } from './finish.ts';
import { masonry } from './masonry.ts';
import { trim,gutter } from './trim.ts';
import { cables } from './wires.ts';
import type { ClientContext } from '../../core/context.ts';
import { STRIDE, type HeightField } from '../../../shared/height.ts';
import type { Vec3 } from '../../../shared/types.ts';

const swatches=[0xb3afa3,0x8c9290,0x484748,0xebe6cb,0xf2bd32,0x624439,0x908876,0x865037,
  0x292c2e,0x912b25,0x246344,0xc03f2a,0xc8d8d9,0xe6e7d5,0x8d2123,0x253c2c,0x703f37,0xac826c,0x866039,0xa78139,0x666538].map(n=>new T.Color(n));

export class Batch {
  finishes:number[]=[]; joint:number[]=[];
  kind=-1;
  pos:number[]=[]; col:number[]=[]; idx:number[]=[];
  face(a:Vec3,b:Vec3,c:Vec3,d:Vec3,tint:number,shade=1) {
    const i=this.pos.length/3;
    this.pos.push(...a,...b,...c,...d);
    this.idx.push(i,i+1,i+2,i,i+2,i+3);
    const rgb=swatches[tint];
    const coat=tint===13?5:this.kind===0&&tint===2?2:tint===0||tint===6?1:tint===1?4:tint===3||tint===4?3:0;
    this.finishes.push(coat,coat,coat,coat);
    this.joint.push(1,1,1,1);
    for(let k=0;k<4;k++)this.col.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
  }
  prism(a:Vec3,b:Vec3,c:Vec3,d:Vec3,depth:number,tint:number,closed=true){
    const walk=this.kind===2||this.kind===3;
    const along=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const reverse=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2])<0;
    if(reverse)[b,d]=[d,b];
    if(walk){
      // Centre stations reset the score distance at each expansion joint.
      const u=reverse?d:b,v=reverse?b:d;
      const mid=(p:Vec3,q:Vec3):Vec3=>[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];
      const m=mid(a,u),n=mid(c,v);
      for(const [p,q,r,s] of [[a,m,n,v],[u,m,n,c]]){
        this.face(p,q,r,s,tint);
        this.joint.splice(-4,4,0,along*.5,along*.5,0);
      }
    }else this.face(a,b,c,d,tint);
    const lower=([x,y,z]:Vec3):Vec3=>[x,y-depth,z];
    const e=lower(a),f=lower(b),g=lower(c),h=lower(d);
    this.face(a,e,f,b,tint,.86); this.face(c,g,h,d,tint,.86);
    if(closed){
      this.face(b,f,g,c,tint,.83); this.face(d,h,e,a,tint,.83);
      this.face(e,h,g,f,tint,.6);
    }
  }
  props(data:Float32Array,p:number,h:HeightField){
    const x=data[p],y=data[p+1],z=data[p+2],u=data[p+3],v=data[p+4],type=data[p+5],w=data[p+6];
    const at=(along:number,s:number,rise:number):Vec3=>[x+along*u-s*v,y+rise,z+along*v+s*u];
    const box=(a:number,s:number,r:number,l:number,b:number,d:number,t:number)=>{
      this.prism(at(a-l/2,s-b/2,r),at(a+l/2,s-b/2,r),at(a+l/2,s+b/2,r),at(a-l/2,s+b/2,r),d,t);
    };
    const cylinder=(a:number,s:number,r:number,radius:number,depth:number,tint:number)=>{
      for(let i=0;i<8;i++){
        const p=(j:number,height:number)=>at(a+radius*Math.sin(j*Math.PI/4),s+radius*Math.cos(j*Math.PI/4),height);
        this.face(p(i,r),p(i+1,r),p(i+1,r-depth),p(i,r-depth),tint);
        this.face(at(a,s,r),p(i,r),p(i+1,r),at(a,s,r),tint);
      }
    };
    if(type===0){
      cylinder(0,0,7.76,.119,7.92,1);
      cylinder(0,0,.6,.23,.75,6);
      box(0,-w*.62,7.34,.16,w*1.3,.17,1);
      for(let i=0;i<Math.max(1,Math.round(w/3.4));i++){
        const s=-2.04-i*3.27;
        box(0,s,7.21,.26,.51,1.26,8);
        for(let k=0;k<3;k++){
          box(-.16,s,7.09-k*.385,.14,.292,.29,k===(u>.45?0:2)?(k===0?11:10):2);
          box(-.24,s,7.13-k*.385,.28,.335,.05,8);
        }
      }
      box(0,-1.03,5.74,.095,2.21,.53,10);
      box(-.06,-1.03,5.72,.02,2.18,.027,3);
    }else if(type===1){
      cylinder(0,0,8.62,.142,8.94,5);
      box(0,0,8.18,.13,2.2,.16,5);
      for(const s of [-.88,0,.88]){
        cylinder(0,s,8.42,.083,.25,8);
      }
    }else if(type===2){
      cylinder(0,0,8,.087,8.24,1);
      cylinder(0,0,.7,.175,.82,2);
      box(0,-1.1,7.99,.085,2.27,.086,1);
      box(0,-2.2,8.07,.45,.88,.16,1);
      box(0,-2.2,7.93,.38,.74,.076,13);
      box(0,-.12,2.41,.03,.54,.69,12);
      box(-.023,-.12,2.32,.016,.44,.072,9);
    }else if(type===3){
      cylinder(0,0,.68,.124,.78,11);
      cylinder(0,0,.76,.165,.14,11);
      cylinder(0,0,.824,.087,.12,9);
      box(0,0,.52,.43,.128,.134,9);
      if(x%3>0){
        cylinder(1.15,.18,1.04,.356,1.15,15);
        cylinder(1.15,.18,1.12,.38,.15,8);
        box(1.15,-.205,1.08,.38,.067,.126,8);
      }
    }else if(type===5){
      const side=data[p+7];
      cylinder(0,0,4.08,.069,4.25,8);
      cylinder(0,0,.7,.137,.8,8);
      cylinder(0,0,.18,.20,.34,8);
      cylinder(0,0,4.23,.19,.22,8);
      cylinder(0,0,4.72,.255,.5,13);
      cylinder(0,0,4.84,.32,.12,8);
      cylinder(0,0,4.95,.2,.11,8);
      for(const a of [-.19,.19])box(a,0,4.76,.033,.35,.5,8);
      box(0,.34*side,3.86,.035,.65,.04,8);
      box(0,.34*side,3.80,.028,.46,1.04,14);
      box(0,.34*side,3.05,.035,.47,.054,4);
      if(side===1){
        cylinder(1.22,0,.98,.33,1.14,8);
        cylinder(1.22,0,1.06,.37,.1,2);
        for(const a of [-1.9,-1.12])cylinder(a,0,.89,.078,1.02,8);
      }
    }else{
      box(0,0,3.91,.12,.12,4,1);
      for(const d of [-1,1]){
        this.face(at(0,-.81,3.31+d*.6),at(0,.81,3.31-d*.6),at(0,.81,3.12-d*.6),at(0,-.81,3.12+d*.6),3);
        box(0,d*.28,2.62,.21,.37,.38,8);
        box(-.119,d*.28,2.57,.06,.25,.26,9);
      }
    }
  }
  mesh(material:T.Material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('joint',new T.Float32BufferAttribute(this.joint,1));
    g.setAttribute('finish',new T.Float32BufferAttribute(this.finishes,1));
    g.setAttribute('tint',new T.Float32BufferAttribute(this.col,3));
    g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.receiveShadow=true;mesh.castShadow=true;
    return mesh;
  }
}

interface Chunk {solids:number[]; props:number[]; mesh?:T.Mesh; touched:number}
const size=96;
const key=(i:number,j:number)=>i+j*65536;
export class Streets {
  private chunks=new Map<number,Chunk>();
  private active=new Set<Chunk>();
  private h:HeightField;
  private props:Float32Array;
  private mat:T.MeshStandardNodeMaterial;
  private wires:ReturnType<typeof cables>;
  private lamps=new Map<number,LocalLight>();
  private night=false;
  private epoch=0;
  private lastX=Infinity;
  private lastZ=Infinity;
  constructor(ctx:ClientContext,h:HeightField,props:Float32Array,scans:Scans){
    this.h=h;this.props=props;
    const add=(data:Float32Array,p:number,kind:'props'|'solids')=>{
      const id=key(Math.floor(data[p]/size),Math.floor(data[p+2]/size));
      let c=this.chunks.get(id);
      if(!c)this.chunks.set(id,c={solids:[],props:[],touched:0});
      c[kind].push(p);
    };
    for(let p=0;p<h.solids.length;p+=STRIDE)add(h.solids,p,'solids');
    for(let p=0;p<props.length;p+=8)add(props,p,'props');
    this.mat=masonry(scans);
    this.wires=cables(props,h);ctx.scene.add(this.wires.mesh);
  }
  update(ctx:ClientContext){
    const {x,z}=ctx.camera.position;
    const night=shared&&(ctx.environment.hour<7.35||ctx.environment.hour>17.85);
    if(night===this.night&&Math.hypot(x-this.lastX,z-this.lastZ)<9)return;
    this.night=night;
    const props=this.props;
    for(const [p,light] of this.lamps){
      if(!night||Math.hypot(props[p]-x,props[p+2]-z)>122){light.remove();this.lamps.delete(p);}
    }
    this.wires.update(x,z);
    this.lastX=x;this.lastZ=z;this.epoch++;
    const n=ctx.tier==='low'?3:ctx.tier==='medium'?4:5;
    const a=this.h.solids;
    for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
      if(i*i+j*j>(n+.5)**2)continue;
      const c=this.chunks.get(key(Math.floor(x/size)+i,Math.floor(z/size)+j));
      if(!c)continue;
      c.touched=this.epoch;
      if(night)for(const p of c.props){
        const type=props[p+5];
        if((type!==2&&type!==5)||this.lamps.has(p)||Math.hypot(props[p]-x,props[p+2]-z)>112)continue;
        const road=type===2,offset=road?2.2:0;
        this.lamps.set(p,api.render.lights.add({
          position:[props[p]+offset*props[p+4],props[p+1]+(road?7.75:4.25),props[p+2]-offset*props[p+3]],
          direction:[0,-1,0],angle:road?1.04:1.39,softness:.58,radius:road?21:12,
          color:road?0xffd499:0xffb975,candela:road?2500:530
        }));
      }
      if(c.mesh){c.mesh.visible=true;continue;}
      const batch=new Batch();
      for(const p of c.solids){
        const pt=(k:number):Vec3=>[a[p+k],a[p+k+1],a[p+k+2]];
        batch.kind=a[p+13];
        const v0=pt(0),v1=pt(3),v2=pt(6),v3=pt(9);
        if(trim(batch,this.h,p,v0,v1,v2,v3))continue;
        batch.prism(v0,v1,v2,v3,a[p+12],a[p+15]);
        if(batch.kind===2)gutter(batch,this.h,p,v0,v1,v3);
      }
      batch.kind=-1;
      for(const p of c.props)batch.props(this.props,p,this.h);
      c.mesh=batch.mesh(this.mat);
      fixed(c.mesh); changed(c.mesh);ctx.scene.add(c.mesh);this.active.add(c);
    }
    for(const c of this.active){
      if(c.touched===this.epoch)continue;
      c.mesh!.visible=false;
      if(c.touched+2<this.epoch){
        changed(c.mesh!);c.mesh!.removeFromParent();c.mesh!.geometry.dispose();c.mesh=undefined;this.active.delete(c);
      }
    }
  }
}

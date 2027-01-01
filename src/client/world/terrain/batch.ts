import * as T from 'three/webgpu';
import { discardUploaded } from '../immutable.ts';
import { lid } from './prism.ts';
import type { Vec3 } from '../../../shared/types.ts';

// The shapes of kerbs, walls and what stands in the streets. Both renderers build them here: what is solid in the rules is seen in either picture.
const swatches=[0xb3afa3,0x8c9290,0x484748,0xebe6cb,0xf2bd32,0x624439,0x908876,0x865037,
  0x292c2e,0x912b25,0x246344,0xc03f2a,0xc8d8d9,0xe6e7d5,0x8d2123,0x253c2c,0x703f37,0xac826c,0x866039,0xa78139,0x666538,0x948250].map(n=>new T.Color(n));

/** Where the light of a street lamp hangs. The arm of a road lamp holds it 2.2 m off the post. */
export const head=(d:Float32Array,p:number):[number,number]=>d[p+5]===2?[d[p]+2.2*d[p+4],d[p+2]-2.2*d[p+3]]:[d[p],d[p+2]];

export class Batch {
  finishes:number[]=[]; joint:number[]=[];
  kind=-1;
  head:[number,number]=[1,1];
  pos:number[]=[]; col:number[]=[]; idx:number[]=[];
  face(a:Vec3,b:Vec3,c:Vec3,d:Vec3,tint:number,shade=1) {
    const i=this.pos.length/3;
    this.pos.push(...a,...b,...c,...d);
    this.idx.push(i,i+1,i+2,i,i+2,i+3);
    const rgb=swatches[tint];
    const coat=tint===21?6:tint===13?5:this.kind===0&&tint===2?2:tint===0||tint===6?1:tint===1?4:tint===3||tint===4?3:0;
    this.finishes.push(coat,coat,coat,coat);
    const [u,v]=tint===13?this.head:[1,1];
    this.joint.push(u,v,u,v,u,v,u,v);
    for(let k=0;k<4;k++)this.col.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
  }
  prism(a:Vec3,b:Vec3,c:Vec3,d:Vec3,depth:number,tint:number,closed=true){
    if(lid(this,a,b,c,d,tint,this.kind===2||this.kind===3)) [b,d]=[d,b];
    const lower=([x,y,z]:Vec3):Vec3=>[x,y-depth,z];
    const e=lower(a),f=lower(b),g=lower(c),h=lower(d);
    this.face(a,e,f,b,tint,.86); this.face(c,g,h,d,tint,.86);
    if(closed){
      this.face(b,f,g,c,tint,.83); this.face(d,h,e,a,tint,.83);
      this.face(e,h,g,f,tint,.6);
    }
  }
  /** `part`: what breaks off when a car runs into it, or only what stands beside it and stays. A lamp that lies has gone out. */
  props(data:Float32Array,p:number,part?:'post'|'rest'){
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
    this.head=head(data,p);
    const glass=part==='post'?12:13;
    if(part==='rest'&&type!==3&&type!==5)return;
    if(type===0){
      cylinder(0,0,7.76,.119,7.92,1);
      cylinder(0,0,.6,.23,.75,6);
      const inset=Math.max(.42,data[p+7]-w);
      const arm=inset+w+.47;
      box(0,-arm*.5,7.34,.16,arm+.12,.17,1);
      for(let i=0;i<Math.max(1,Math.round(w/3.4));i++){
        const s=-inset-(i+.5)*w/Math.max(1,Math.round(w/3.4));
        box(0,s,7.21,.26,.51,1.26,8);
        for(let k=0;k<3;k++){
          box(-.16,s,7.09-k*.385,.14,.292,.29,k===(u>.45?0:2)?(k===0?11:10):2);
          box(-.24,s,7.13-k*.385,.28,.335,.05,8);
        }
      }
      for(const r of [4.92,5.61])cylinder(0,0,r+.081,.137,.163,2);
    }else if(type===6){
      // Double-head meter, galvanized foot and coin slot.
      cylinder(0,0,1.13,.044,1.28,1);
      cylinder(0,0,.19,.115,.29,2);
      for(const s of [-.114,.114]){
        box(s,0,1.35,.21,.17,.327,15);
        cylinder(s,0,1.4,.106,.084,15);
        box(s,-.089,1.322,.146,.016,.102,12);
        box(s,-.1,1.194,.093,.026,.026,8);
      }
    }else if(type===7){
      // Tree well with stone coping, recessed mulch and iron grate.
      cylinder(0,0,.029,1.23,.23,5);
      for(const s of [-1,1]){
        box(0,s*1.08,.23,2.36,.185,.41,6);
        box(s*1.08,0,.23,.185,2,.41,6);
        box(0,s*1.08,.276,2.37,.208,.05,0);
        box(s*1.08,0,.276,.208,1.99,.05,0);
        for(let j=-5;j<=5;j++)box(j*.167,s*.715,.087,.035,.5,.054,8);
      }
      for(let j=0;j<18;j++){
        const a=j*2.4,t=.28+.16*(j%4);
        cylinder(Math.cos(a)*t,Math.sin(a)*t,.33+.12*Math.sin(a*5),.17,.38,15);
      }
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
      box(0,-2.2,7.93,.38,.74,.076,glass);
      box(0,-.12,2.41,.03,.54,.69,12);
      box(-.023,-.12,2.32,.016,.44,.072,9);
    }else if(type===3){
      if(part!=='rest'){
        cylinder(0,0,.68,.124,.78,11);
        cylinder(0,0,.76,.165,.14,11);
        cylinder(0,0,.824,.087,.12,9);
        box(0,0,.52,.43,.128,.134,9);
      }
      if(x%3>0&&part!=='post'){
        cylinder(1.15,.18,1.04,.356,1.15,15);
        cylinder(1.15,.18,1.12,.38,.15,8);
        box(1.15,-.205,1.08,.38,.067,.126,8);
      }
    }else if(type===5){
      const side=data[p+7];
      if(part!=='rest'){
        cylinder(0,0,4.08,.069,4.25,8);
        cylinder(0,0,.7,.137,.8,8);
        cylinder(0,0,.18,.20,.34,8);
        cylinder(0,0,4.23,.19,.22,8);
        cylinder(0,0,4.72,.255,.5,glass);
        cylinder(0,0,4.84,.32,.12,8);
        cylinder(0,0,4.95,.2,.11,8);
        for(const a of [-.19,.19])box(a,0,4.76,.033,.35,.5,8);
        box(0,.34*side,3.86,.035,.65,.04,8);
        box(0,.34*side,3.80,.028,.46,1.04,14);
        box(0,.34*side,3.05,.035,.47,.054,4);
      }
      if(side===1&&part!=='post'){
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
  /** `plain`: for the simple renderer, which knows colours of corners and no finishes. */
  mesh(material:T.Material,plain=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    if(!plain){
      g.setAttribute('joint',new T.Float32BufferAttribute(this.joint,2));
      g.setAttribute('finish',new T.Float32BufferAttribute(this.finishes,1));
    }
    g.setAttribute(plain?'color':'tint',new T.Float32BufferAttribute(this.col,3));
    g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    if(!plain)discardUploaded(mesh);
    mesh.receiveShadow=true;mesh.castShadow=true;
    return mesh;
  }
}

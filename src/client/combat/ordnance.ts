import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { render } from '../render/api.ts';
import { arms, parts } from '../stage/small.ts';

const iron=0x424044,steel=0x949594,rope=0xb49365,brass=0xcc9851,oak=0x844729;
const up=new T.Vector3(0,1,0);
/** Every other board is a quarter darker. */
const shade=(c:number)=>(c>>2&0x3f3f3f)*3;

/** What tools/models/things has for this file, and how many of each are drawn at most. Until it is loaded, and without the files, the boxes, rods and balls below stand for them. */
const MODELS={cord:704,sinker:192,hook:24,grapple:24,pavise:48,pavise1:48,pavise2:48,pavise4:48,pavise8:48,sewer:24,cardoor:24,siphon:24};
type Model=keyof typeof MODELS;
interface Batch { mesh:T.InstancedMesh; levels:T.BufferGeometry[]; near:number }

// Local coordinates for each actor are transformed into the same three shared draws.
export class Ordnance {
  private readonly batches:T.InstancedMesh[];
  private readonly matrix=new T.Matrix4();
  private readonly color=new T.Color();
  private readonly part=new T.Object3D();
  private readonly root=new T.Object3D();
  private readonly a=new T.Vector3();
  private readonly b=new T.Vector3();
  private readonly c=new T.Vector3();
  private readonly dir=new T.Vector3();
  private readonly points=Array.from({length:81},()=>new T.Vector3());
  private readonly real=new Map<Model,Batch>();
  private readonly ctx:ClientContext;
  readonly ready:Promise<void>;
  constructor(ctx:ClientContext) {
    this.ctx=ctx;
    const cap=ctx.tier==='low'?640:1664;
    const mat=new T.MeshStandardNodeMaterial({roughness:.69});
    this.batches=[new T.InstancedMesh(new T.BoxGeometry(),mat,cap),
      new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,8),mat,cap),
      new T.InstancedMesh(new T.SphereGeometry(.5,9,6),mat,cap>>2)];
    for (const batch of this.batches) {
      batch.frustumCulled=false; batch.visible=false;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.setColorAt(0,this.color);
      ctx.scene.add(batch);
    }
    // What comes in the middle of play waits for the next mission: a new shader would cost a visible jerk.
    this.ready=arms(ctx).then(came=>{if(came&&!render.playing)this.furnish();});
  }

  private furnish() {
    const low=this.ctx.tier==='low';
    for(const name of Object.keys(MODELS) as Model[]) {
      const got=parts(name,low);if(!got)continue;
      const mesh=new T.InstancedMesh(got.levels[0],got.look,low?MODELS[name]>>1:MODELS[name]);
      mesh.name=name;mesh.frustumCulled=mesh.visible=false;mesh.count=0;mesh.castShadow=mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.ctx.scene.add(mesh);this.real.set(name,{mesh,levels:got.levels,near:Infinity});
    }
    render.prepare(...[...this.real.values()].map(b=>b.mesh));
  }
  /** Puts a model where `root` and `part` are. False: there is none, draw it by hand. */
  private model(name:Model) {
    const b=this.real.get(name);if(!b)return false;
    const {mesh}=b;if(mesh.count===mesh.instanceMatrix.count)return true;
    this.part.updateMatrix();this.matrix.multiplyMatrices(this.root.matrix,this.part.matrix);
    const e=this.matrix.elements,c=this.ctx.camera.position;b.near=Math.min(b.near,Math.hypot(e[12]-c.x,e[13]-c.y,e[14]-c.z));
    mesh.setMatrixAt(mesh.count++,this.matrix);return true;
  }
  private whole(name:Model) {
    this.part.position.set(0,0,0);this.part.rotation.set(0,0,0);this.part.scale.setScalar(1);
    return this.model(name);
  }

  start() { for (const mesh of this.batches) mesh.count=0; for(const b of this.real.values()) {b.mesh.count=0;b.near=Infinity;} }
  finish() {
    for (const mesh of this.batches) {
      mesh.visible=mesh.count>0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;
    }
    for(const {mesh,levels,near} of this.real.values()) {
      mesh.visible=mesh.count>0;if(!mesh.visible)continue;
      // All of a kind have the shape that the nearest of them needs.
      mesh.geometry=levels[near<5?0:near<14?1:2];mesh.instanceMatrix.needsUpdate=true;
    }
  }

  private place(pos:T.Vector3,yaw=0,pitch=0,roll=0) {
    this.root.position.copy(pos);
    this.root.rotation.set(pitch,yaw,roll,'YXZ');
    this.root.updateMatrix();
  }
  private stamp(kind:number,color:number) {
    const mesh=this.batches[kind];
    if (mesh.count===mesh.instanceMatrix.count) return;
    this.part.updateMatrix();
    mesh.setMatrixAt(mesh.count,this.matrix.multiplyMatrices(this.root.matrix,this.part.matrix));
    mesh.setColorAt(mesh.count++,this.color.setHex(color));
  }
  private piece(kind:number,x:number,y:number,z:number,w:number,h:number,d:number,color:number,roll=0,pitch=0,yaw=0) {
    this.part.position.set(x,y,z);
    this.part.scale.set(w,h,d);
    this.part.rotation.set(pitch,yaw,roll);
    this.stamp(kind,color);
  }
  private line(a:T.Vector3,b:T.Vector3,width:number,color:number) {
    const axis=this.dir.subVectors(b,a);
    const len=axis.length();
    if (len<.0001) return;
    this.part.position.addVectors(a,b).multiplyScalar(.5);
    this.part.quaternion.setFromUnitVectors(up,axis.multiplyScalar(1/len));
    this.part.scale.set(width,len,width);
    if(color!==rope||!this.model('cord'))this.stamp(1,color);
  }

  net(pos:T.Vector3,yaw:number,flight:number,landed:number) {
    this.place(pos,yaw,0,.4*Math.sin(flight*Math.PI));
    const spread=.15+.97*Math.min(1,flight*2);
    for (let j=0;j<=8;j++) for (let i=0;i<=8;i++) {
      const u=(i-4)/4,v=(j-4)/4,m=Math.max(Math.abs(u),Math.abs(v));
      const h=(1-m)*(.44+.18*Math.sin(6*flight))-(1.23*m-.54)*landed;
      const k=i+9*j,p=this.points[k].set(u*spread*(1-.39*landed),h,v*spread*(1-.39*landed));
      if (i) this.line(this.points[k-1],p,j===0||j===8?.023:.012,rope);
      if (j) this.line(this.points[k-9],p,i===0||i===8?.023:.012,rope);
      if (m===1 && (i+j)%2===0) {
        this.part.position.set(p.x,p.y-.05,p.z);this.part.rotation.set(.2*Math.sin(i*5+j),i*2.1+j,.2*Math.cos(j*7+i));this.part.scale.setScalar(.8);
        if(!this.model('sinker'))this.piece(2,p.x,p.y-.048,p.z,.103,.14,.103,iron);
      }
    }
  }

  hook(from:T.Vector3,to:T.Vector3,sag:number,grapple:boolean) {
    this.root.matrix.identity();
    this.a.copy(from);
    for (let i=1;i<=16;i++) {
      const t=i/16;
      this.b.lerpVectors(from,to,t);
      this.b.y-=sag*4*t*(1-t);
      this.line(this.a,this.b,.024,rope);
      this.a.copy(this.b);
    }
    this.place(to,Math.atan2(to.x-from.x,to.z-from.z));
    if(this.whole(grapple?'grapple':'hook'))return;
    this.piece(1,0,.092,0,.042,.37,.042,iron);
    this.piece(2,0,-.09,0,.087,.086,.087,brass);
    for(let j=0;j<(grapple?3:1);j++) {
      const a=j*2.0944;
      this.a.set(0,.18,0);
      for(let k=1;k<=6;k++) {
        const u=k*Math.PI/6,rad=.102*(1-Math.cos(u));
        this.b.set(rad*Math.cos(a),.18+.116*Math.sin(u),rad*Math.sin(a));
        this.line(this.a,this.b,.041-.003*k,steel);
        this.a.copy(this.b);
      }
    }
  }

  shield(pos:T.Vector3,yaw:number,fall:number,mask:number) {
    this.place(pos,yaw,-fall*1.515);
    if(this.real.has('pavise')) {
      for(const bit of [1,2,4,8] as const) if(mask&bit)this.whole(`pavise${bit}`);
      this.whole('pavise');return;
    }
    for (let j=0;j<2;j++) for (let i=0;i<8;i++) {
      const bit=(i<4?1:2)<<2*j;
      if (!(mask&bit)) continue;
      const x=(i-3.5)*.126, h=.882-(j===1?.45*x*x:0), y=.05+.88*j+h*.5;
      const z=-.48*x*x;
      this.piece(0,x,y,z,.123,h,.078,i%2?0x723627:0x8a4431);
      this.piece(0,x,y,z+.045,.123,.14,.014,0xd7bd85,i<4?.47:-.47);
      const band=j===1?1.53:.25;
      this.piece(0,x,band,z,.128,.065,.108,iron);
      this.piece(2,x,band,z+.059,.026,.026,.026,brass);
      if (i===0||i===7) this.piece(0,x,y,z,.035,h,.101,iron);
    }
    this.piece(0,0,.928,.056,.092,1.808,.077,oak);
    this.piece(2,0,.99,.095,.249,.253,.136,brass);
    this.piece(1,0,.72,-.235,.058,1.5,.058,oak,0,.39);
  }

  burden(pos:T.Vector3,yaw:number,turn:number,door:boolean) {
    this.place(pos,yaw,turn,door?.33*Math.sin(turn):0);
    if(this.whole(door?'cardoor':'sewer'))return;
    if (!door) {
      this.piece(1,0,0,0,.804,.071,.804,iron);
      this.piece(1,0,.036,0,.747,.02,.747,0x605b54);
      for (let i=-3;i<=3;i++) {
        const len=Math.sqrt(.126-i*i*.0078)*2;
        this.piece(0,i*.088,.051,0,.013,.016,len,iron);
        this.piece(0,0,.051,i*.088,len,.016,.013,iron);
      }
      return;
    }
    this.piece(0,0,-.215,0,1.15,.636,.12,0x456771);
    this.piece(0,0,-.116,.073,1.14,.053,.037,steel);
    this.piece(0,-.412,-.023,.087,.206,.041,.044,iron);
    this.piece(0,0,.093,0,1.18,.078,.15,iron);
    this.piece(0,-.546,.369,0,.056,.556,.071,0x456771);
    this.piece(0,.411,.363,0,.063,.615,.074,0x456771,.49);
    this.piece(0,-.136,.629,0,.854,.057,.072,0x456771);
    this.piece(0,.63,.126,.098,.21,.124,.139,iron,.12);
  }

  /** A shield off somebody's arm: boards with an iron rim, or a sheet of tin off a post. Upright and facing z at turn 0. */
  board(pos:T.Vector3,yaw:number,turn:number,shape:string,tint:number) {
    this.place(pos,yaw,turn);
    if(shape.startsWith('sign')) {
      const wide=shape==='signRect'?.46:.58,high=shape==='signRect'?.62:.58;
      this.piece(0,0,0,0,wide,high,.018,tint||0xb9b4a6,shape==='signDiamond'?.785:0);
      if(shape==='signOctagon')this.piece(0,0,0,0,wide*.98,high*.98,.017,tint||0xb9b4a6,.785);
      this.piece(0,0,0,-.03,.05,.34,.03,oak);
      return;
    }
    const round=shape==='round'||shape==='buckler',half=shape==='buckler'?.17:round?.36:.29,tall=shape==='kite'?.5:round?half:.38;
    for(let i=0;i<7;i++) {
      const x=(i-3)/3.5*half,u=Math.abs(x)/half,h=round?2*Math.sqrt(Math.max(.02,half*half-x*x)):tall*2*(1-.55*u*u),y=round?0:tall-h/2;
      this.piece(0,x,y,-.06*u*u,half*2/7+.004,h,.024,i%2?tint:shade(tint));
      this.piece(0,x,y+h/2,-.06*u*u,half*2/7+.006,.026,.034,iron);
      this.piece(0,x,y-h/2,-.06*u*u,half*2/7+.006,.026,.034,iron);
    }
    this.piece(2,0,round?0:.06,.03,.11,.11,.06,iron);
    this.piece(0,0,0,-.05,.05,.24,.03,oak);
  }

  bird(pos:T.Vector3,yaw:number,pitch:number,flap:number,dive:number) {
    this.place(pos,yaw,pitch,.19*Math.sin(flap*.54));
    this.piece(2,0,0,0,.184,.17,.428,0x614838);
    this.piece(2,0,.03,.189,.142,.145,.163,0x443731);
    this.piece(2,0,.006,.264,.058,.055,.078,0xd89436);
    for (let j=-2;j<=2;j++) this.piece(2,j*.036,0,-.233,.06,.027,.271,0x463830,0,0,-j*.13);
    for (let s=-1;s<=1;s+=2) {
      const angle=.64*Math.sin(flap)*(1-dive)-.21*dive;
      this.piece(2,s*.177,.152*Math.sin(angle),0,.379,.061,.243,0x674e39,s*angle);
      for (let i=0;i<9;i++) {
        const u=i/8;
        const x=(.285+u*(.31-.22*dive))*Math.cos(angle);
        this.piece(2,s*x,(x-.09)*Math.sin(angle),-.032-u*(.12+.16*dive),
          .094,.022,.324-.18*u,i%2?0x392e27:0x534333,s*angle,0,-s*(.33+u*.45));
      }
      this.piece(1,s*.05,-.088,.091,.024,.113,.023,0xcf9432,0,-.52);
    }
  }

  siphon(from:T.Vector3,to:T.Vector3) {
    this.place(from,Math.atan2(to.x-from.x,to.z-from.z));
    if(this.whole('siphon'))return;
    this.piece(1,0,0,-.37,.34,.684,.34,0x967043);
    this.piece(2,0,.333,-.37,.333,.181,.333,brass);
    for(const y of [-.266,.248]) this.piece(1,0,y,-.37,.357,.061,.357,iron);
    this.piece(1,0,.461,-.37,.072,.125,.072,brass);
    this.line(this.a.set(0,.412,-.37),this.b.set(.31,.125,-.18),.046,iron);
    this.line(this.b,this.c.set(.19,-.075,.125),.052,iron);
    this.line(this.c,this.b.set(0,0,.452),.062,brass);
  }
}

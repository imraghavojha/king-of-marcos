import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { render } from '../render/api.ts';
import { fetch, type Bone } from '../stage/small.ts';

/**
 * The falconer's bird: a peregrine from tools/models/things/made/falcon.py. ordnance.ts drew it before and still does while the files are not there.
 * It gets what that drawing got: where, which way, how far in the beat, how far in the dive. The bones are moved here.
 */
const PRIM=10,SEC=9,TAIL=12,ROOM=16;
/** No part of it comes nearer to the lens than about half a metre: this far away its middle stays with folded and with open wings, and from CARE metres on it begins to swerve. */
const CLOSE=.78,OPEN=1.04,CARE=1.9;
const smooth=(v:number,a:number,b:number)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const turned=(a:number)=>a-Math.round(a/(2*Math.PI))*2*Math.PI;
/** Where each hand feather and each arm feather points in the shape as it was drawn: 0 straight out, a quarter turn straight back. The same numbers as in falcon.py. */
const PRIM_TURN=Array.from({length:PRIM},(_,k)=>1.36-1.06*(k/9)**.8),SEC_TURN=Array.from({length:SEC},(_,k)=>1.62-.2*k/8);

export interface Pose { beat:number; power:number; fold:number; strike:number; pitch:number }

/** One bird: its bones, and what it was doing a moment ago. */
export class Bird {
  readonly mesh:T.SkinnedMesh;
  readonly shapes:T.BufferGeometry[];
  private readonly body:T.Bone[];
  private readonly wings:{ s:number; shoulder:T.Bone; wrist:T.Bone; tip:T.Bone; leg:T.Bone; foot:T.Bone; jess:T.Bone; prim:T.Bone[]; sec:T.Bone[]; from:T.Vector3; home:T.Vector3[] }[];
  private readonly tail:T.Bone[];
  owner:unknown=null;used=false;
  private flap=0;private dive=0;private yaw=0;private pitch=0;private roll=0;private fold=0;private strike=0;private power=0;private readonly offset:number;private readonly at=new T.Vector3();
  constructor(shapes:T.BufferGeometry[],look:T.Material,index:number) {
    this.shapes=shapes;
    const list=shapes[0].userData.bones as Bone[];
    const bones=list.map(([name])=>{const b=new T.Bone();b.name=name;b.rotation.order='ZYX';return b;}),named=(name:string)=>bones[list.findIndex(b=>b[0]===name)];
    list.forEach(([,up,x,y,z],i)=>{const b=bones[i];b.position.set(x,y,z);if(up>=0){const [,,a,c,d]=list[up];b.position.set(x-a,y-c,z-d);bones[up].add(b);}});
    this.body=[named('head'),named('tail')];this.tail=Array.from({length:TAIL},(_,k)=>named(`tail${k}`));
    this.wings=[1,-1].map(s=>{
      const side=s>0?'.r':'.l',at=(n:string)=>named(n+side),sec=Array.from({length:SEC},(_,k)=>at(`sec${k}`));
      return {s,shoulder:at('shoulder'),wrist:at('wrist'),tip:at('tip'),leg:at('leg'),foot:at('foot'),jess:at('jess'),prim:Array.from({length:PRIM},(_,k)=>at(`prim${k}`)),sec,from:at('wrist').position.clone(),home:sec.map(b=>b.position.clone())};
    });
    const m=this.mesh=new T.SkinnedMesh(shapes[0],look);m.name='falcon';m.add(bones[0]);m.updateMatrixWorld(true);m.bind(new T.Skeleton(bones));
    m.boundingSphere=new T.Sphere(new T.Vector3(),.75);m.castShadow=m.receiveShadow=true;m.rotation.order='YXZ';m.visible=false;
    this.offset=index*2.4;
  }

  /** Moves the bones. Everything here is in the bird's own frame: its left and right along x, z forward. */
  pose({beat,power,fold:f,strike,pitch}:Pose) {
    const open=1-f,b=power*open;
    // The hand follows the arm, the tip follows the hand. On the way up the wing is half drawn in.
    const arm=b*.72*Math.sin(beat),hand=b*.42*Math.sin(beat-.9),tip=b*.34*Math.sin(beat-1.5),lift=b*.34*Math.max(0,Math.cos(beat-.35));
    const glide=(1-power)*open;
    for(const wing of this.wings) {
      const {s,shoulder:a,wrist:w,tip:t,from,leg,foot,jess}=wing,in_=Math.max(f,lift*.5);
      a.rotation.set(-strike*.42,s*(.12*f-.12*strike+.1*lift),s*(arm+.09*glide+.5*strike-.82*f));
      // A real wing closes like a Z. Here the elbow is left out and the wrist comes in along the arm.
      w.position.set(from.x*(1-.66*in_),from.y,from.z-.012*in_);
      const back=1.32*f+.55*lift-.1*strike;
      w.rotation.set(0,s*back,s*(hand-.05*glide+.12*strike-.1*f));t.rotation.set(0,s*(.1*f+.16*lift),s*(tip+.1*glide+.16*strike));
      const whole=.12*f+back;
      for(let k=0;k<PRIM;k++) {
        const q=wing.prim[k],own=whole+(k>6?.1*f+.16*lift:0);
        // Closed, all of them lie over each other and point back.
        q.rotation.set(0,s*(Math.max(f,lift*.35)*(1.53+.006*k-own-PRIM_TURN[k])-strike*.09*(k/9)),-s*(b*.16*Math.sin(beat-1.9)*(k/9)));
      }
      for(let k=0;k<SEC;k++) {
        const q=wing.sec[k],h=wing.home[k];q.position.set(h.x*(1-.62*in_),h.y+.0012*k*f,h.z);
        q.rotation.set(0,s*f*(1.5-.12*f-SEC_TURN[k]),0);
      }
      // Drawn up under the tail, or stretched out ahead of the breast with open claws.
      const tuck=1.3*(1-strike)-1.05*strike;
      leg.rotation.set(tuck,s*.05*strike,s*.16*strike);foot.rotation.set(1.05*(1-strike)-.12*strike,0,0);
      jess.rotation.set(-tuck-(1.05*(1-strike)-.12*strike)-pitch*.6-.35+.16*Math.sin(beat*.8+s),s*.12*Math.sin(beat*.53),0);
    }
    const spread=.016+.066*strike+.03*(1-f)*(1-power)-.036*f;
    for(let k=0;k<TAIL;k++) this.tail[k].rotation.set(0,-(k-5.5)*spread,0);
    this.body[1].rotation.set(-.62*strike+.05*b*Math.sin(beat+2.2),0,0);
    // The eyes stay level and on the prey, whatever the body does.
    this.body[0].rotation.set(Math.max(-.6,Math.min(.6,-pitch*.75))+.1*strike,0,0);
  }

  /** One frame. `flap` runs with the time, 23 a second; `side` is the camera's right. */
  fly(owner:unknown,pos:T.Vector3,yaw:number,pitch:number,flap:number,dive:number,eye:T.Vector3,side:T.Vector3) {
    let dt=(flap-this.flap)/23;const fresh=this.owner!==owner||dt<0||dt>.5;
    this.flap=flap;this.used=true;
    if(fresh) {this.owner=owner;this.yaw=yaw;this.pitch=pitch;this.dive=dive;this.roll=this.fold=this.strike=0;this.power=1;dt=0;}
    const falls=dive>this.dive+1e-5,turn=turned(yaw-this.yaw);this.dive=dive;
    const near=(rate:number)=>1-Math.exp(-dt*rate);
    // Right above its prey the way to it changes with every step. It wheels round instead of jumping.
    const wheel=Math.max(-3.2,Math.min(3.2,turn*5))*(1-.7*smooth(dive,.1,.5));this.yaw+=wheel*dt;
    this.fold+=((falls?smooth(dive,.03,.2)*(1-smooth(dive,.62,.9)):0)-this.fold)*near(falls?16:11);
    this.strike+=((falls?smooth(dive,.6,.93):smooth(dive,.45,.95))-this.strike)*near(18);
    this.pitch+=(pitch*(dive<.02?.25:1)+.5*this.fold-.75*this.strike-this.pitch)*near(9);
    this.roll+=(wheel*-.2-this.roll)*near(6);
    // Falcons beat a few times and then glide. On the way up again they work without a rest.
    const beat=flap+this.offset,group=(beat/(2*Math.PI)+this.offset)%10,works=dive>.02&&!falls?1:smooth(group,0,.8)*(1-smooth(group,5.2,6.2));
    this.power+=(works*(1-.6*this.strike)-this.power)*near(12);
    this.pose({beat,power:this.power,fold:this.fold,strike:this.strike,pitch:this.pitch});
    const m=this.mesh;m.visible=true;
    // It strikes at the crown of the head and not at the eyes: the claws hang a hand below its middle. A beat lifts the body.
    this.at.copy(pos);this.at.y+=.36*dive-.014*this.power*Math.sin(beat-.5);
    clear(this.at,eye,side,OPEN+(CLOSE-OPEN)*this.fold,this.offset);
    m.position.copy(this.at);m.rotation.set(this.pitch,this.yaw,this.roll);
    const far=m.position.distanceTo(eye),l=this.shapes;m.geometry=far<5?l[0]:far<13?l[1]:l[2];
  }
}

const way=new T.Vector3();
/** Keeps `at` further than `least` from the lens. It goes round it in an arc: straight through the eye would be a jump from one side to the other. */
export function clear(at:T.Vector3,eye:T.Vector3,side:T.Vector3,least:number,which=0) {
  way.subVectors(at,eye);const d=way.length();if(d>=CARE)return;
  const k=1-d/CARE,s=Math.round(which)%2?-1:1;
  way.addScaledVector(side,.8*k*s);way.y+=.45*k;
  at.copy(eye).addScaledVector(way.normalize(),least+(CARE-least)*(d/CARE)**2);
}

let coming:ReturnType<typeof fetch>|undefined;

export class Falcons {
  private readonly ctx:ClientContext;
  private readonly birds:Bird[]=[];
  private shapes?:T.BufferGeometry[];
  private look?:T.Material;
  private readonly side=new T.Vector3();
  readonly ready:Promise<void>;
  constructor(ctx:ClientContext) {
    this.ctx=ctx;
    // Kept from one mission to the next: the shaders belong to the material.
    this.ready=(coming??=fetch(ctx,'falcon','falcon','falcon-relief')).then(got=>{
      const shapes=got?.made.get('falcon');
      // The bones stand in the finest shape only, and Low never draws that one.
      if(shapes) {
        shapes[1].userData.bones??=shapes[0].userData.bones;
        this.use(ctx.tier==='low'?[shapes[1],shapes[1],shapes[2]]:shapes,got!.look);
      }
    }).catch(e=>{coming=undefined;console.info('Falcon: the older drawing stays.',String(e));});
  }
  use(shapes:T.BufferGeometry[],look:T.Material) {
    shapes[0].userData.bones??=shapes.map(g=>g.userData.bones).find(Boolean);
    this.shapes=shapes;this.look=look;
    // Two are the most one usually meets. They are drawn once behind the title card.
    const first=[this.more(),this.more()].map(b=>b.mesh);if(!render.playing)render.prepare(...first);
  }
  private more() {const b=new Bird(this.shapes!,this.look!,this.birds.length);this.birds.push(b);this.ctx.scene.add(b.mesh);return b;}
  /** False: there is no model, draw it the old way. */
  bird(owner:unknown,pos:T.Vector3,yaw:number,pitch:number,flap:number,dive:number) {
    if(!this.shapes)return false;
    const b=this.birds.find(b=>b.owner===owner)??this.birds.find(b=>!b.owner)??(this.birds.length<ROOM?this.more():null);if(!b)return true;
    const camera=this.ctx.camera;this.side.setFromMatrixColumn(camera.matrixWorld,0);
    b.fly(owner,pos,yaw,pitch,flap,dive,camera.position,this.side);return true;
  }
  /** After the last one of this frame. */
  finish() {for(const b of this.birds) {if(!b.used) {b.owner=null;b.mesh.visible=false;}b.used=false;}}
}

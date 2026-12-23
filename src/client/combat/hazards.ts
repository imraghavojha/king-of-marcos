import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import { soldierPose } from '../characters/index.ts';
import type { Effects, EventOf } from './effects.ts';

const up:Vec3=[0,1,0],down:Vec3=[0,-1,0],fall:Vec3=[0,-2.6,0];

class Warning {
  private readonly edge=document.createElement('div');
  private readonly v=new T.Vector3();
  private readonly inverse=new T.Quaternion();
  readonly from:Vec3=[0,0,0];
  soldier=-1;
  left=0;
  duration=1;
  constructor(ctx:ClientContext) {
    this.edge.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0';
    ctx.ui.appendChild(this.edge);
  }
  clear(){this.left=0;this.edge.style.opacity='0';}
  update(dt:number,ctx:ClientContext){
    if(this.left<=0)return;
    this.left=Math.max(0,this.left-dt);
    const from=soldierPose(ctx,this.soldier)?.head??this.from;
    const p=this.v.fromArray(from).sub(ctx.camera.position).applyQuaternion(this.inverse.copy(ctx.camera.quaternion).invert());
    const angle=Math.atan2(p.x,-p.z);
    const x=Math.round(50+50*Math.sin(angle)), y=Math.round(50-50*Math.cos(angle));
    const grad='radial-gradient(ellipse 18% 12% at '+x+'% '+y+'%,rgba(255,194,105,.61),transparent 98%)';
    if(grad!==this.last){this.edge.style.background=grad;this.last=grad;}
    const t=this.left/this.duration;
    this.edge.style.opacity=String(Math.min(1,t*9)*(.22+.64*(1-t)));
  }
  private last='';
}

export class Hazards {
  private readonly warnings:Warning[];
  private readonly ctx:ClientContext;
  private readonly fx:Effects;
  private readonly point:Vec3=[0,0,0];
  private readonly axis=new T.Vector3();
  private shedding=0;
  private next=0;
  private waveTick=-1;
  private waveZ=-Infinity;
  private stage=-1;

  constructor(ctx:ClientContext,fx:Effects) {
    this.ctx=ctx;this.fx=fx;
    this.warnings=Array.from({length:3},()=>new Warning(ctx));
  }

  reset() {
    for(const w of this.warnings)w.clear();
    this.shedding=this.next=0;this.waveZ=-Infinity;this.waveTick=this.stage=-1;
  }

  warn(e:EventOf<'rangedWarning'>) {
    if(e.player!==this.ctx.transport.playerId || e.ticks<=0)return;
    let active=this.warnings[0];
    for(const w of this.warnings) {
      if(w.soldier===e.soldier){active=w;break;}
      if(w.left<active.left)active=w;
    }
    active.soldier=e.soldier;
    this.axis.fromArray(e.position).toArray(active.from);
    active.duration=active.left=e.ticks/30;
    if(e.unit==='firePot'||e.unit==='siphoneer') {
      this.fx.light(active.from,0xff7e32,6,2,.28);
      this.fx.particles.emit(4,active.from,0xffae51,.45,.39,.71,1.8);
    }
  }

  cue(phase:string) {
    if(phase.startsWith('kellam/warn/')) {
      this.stage=Number(phase.slice(12));this.shedding=13;this.next=0;
    }
    if(phase.startsWith('kellam/fall/'))this.shedding=0;
  }

  update(dt:number) {
    const ctx=this.ctx,s=ctx.snapshot,cam=ctx.camera.position;
    for(const warning of this.warnings)warning.update(dt,ctx);
    const fx=this.fx.particles,r=fx.random,p=this.point;
    if(this.shedding>0 && (this.next-=dt)<=0){
      r.seed=(s?.tick??0)*2053+this.stage;
      this.next=.18+r.next()*.33;
      p[0]=cam.x+r.signed()*3.1;p[1]=cam.y;p[2]=cam.z+r.signed()*3.1;
      const ceiling=ctx.world.raycast(p,up,6);
      const slab=ceiling??ctx.world.raycast(p,down,3.5);
      if(slab && slab.building>=0) {
        p[1]=slab.point[1]+(ceiling?-.065:.085);
        const dust=fx.emit(r.seed%4,p,0xb39f86,.31,1.34,.59);
        dust.growth=1.29;dust.vel.y=ceiling?-1.19:.89;dust.gravity=1;dust.wind=.07;
        this.fx.debris.burst(p,ceiling?fall:up,slab.surface,r.seed,6,.042);
      }
    }
    this.shedding=Math.max(0,this.shedding-dt);
    const wave=s?.flood,ground=ctx.level?.world.ground;
    if(!s||!wave||!ground||wave.crest<=0||wave.frontZ<wave.startZ||wave.frontZ>wave.endZ||
       Math.abs(wave.frontZ-cam.z)>56||s.tick===this.waveTick||wave.frontZ===this.waveZ)return;
    this.waveTick=s.tick;this.waveZ=wave.frontZ;
    r.seed=Math.imul(s.tick,7127);
    for(let i=0;i<(ctx.tier==='low'?8:16);i++){
      const x=cam.x+r.signed()*24,z=wave.frontZ+r.signed()*2;
      const h=ground.waterLevel(x,z);
      if(!(h>ground.terrainHeight(x,z)+.15))continue;
      p[0]=x;p[1]=h;p[2]=z;
      const foam=fx.emit(i%4,p,0xdfe8dd,.53+r.next(),.73,.59);
      foam.growth=1.6;foam.vel.set(r.signed(),2.8*r.next(),6.8);foam.gravity=6.7;foam.wind=.09;
      const spray=fx.emit(9,p,0xeaf3ef,.036,.54,.82);
      spray.vel.set(2*r.signed(),2+r.next()*3,5.6);spray.gravity=11;spray.stretch=.037;
    }
  }
}

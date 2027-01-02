import { TILE } from './particles.ts';
import { dimmed, indoors } from './shade.ts';
import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import { soldierPose } from '../characters/index.ts';
import { tossArc } from '../../shared/toss.ts';
import { chargeAt, charging } from '../../shared/charges.ts';
import { head } from '../world/terrain/head.ts';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { Effects, EventOf } from './effects.ts';

const up:Vec3=[0,1,0],down:Vec3=[0,-1,0],fall:Vec3=[0,-2.6,0];

/** Units whose weapon has a steel point that catches the light while they draw. */
const POINTS=new Set<string>(['longbowman','crossbowman']);
const RIM='linear-gradient(#000 0 0)';

const TALL:Record<string,number>={crouch:1.25,slide:1,dive:.7,downed:.7,dead:.4};
/** Whether the player's own body stands between the lens behind his shoulder and that point. `tall`: from his feet to his cap. */
export function behindHim(lens:Vec3,feet:Vec3,point:Vec3,tall=1.8,wide=.27) {
  const dx=point[0]-lens[0],dz=point[2]-lens[2],flat=dx*dx+dz*dz;
  if(flat<1e-6)return false;
  const s=((feet[0]-lens[0])*dx+(feet[2]-lens[2])*dz)/flat;
  if(s<=0||s>=1)return false;
  const y=lens[1]+(point[1]-lens[1])*s-feet[1];
  return y>0&&y<tall&&Math.hypot(lens[0]+dx*s-feet[0],lens[2]+dz*s-feet[2])<wide;
}

/**
 * Somebody aims at him. Whoever can see the archer sees it on the archer: the drawn bow, and a glint on its point that grows until he looses.
 * Only one who is out of the picture or behind something has a mark, a thin line on the very edge of the screen towards him, never a patch of colour
 * in the picture. It was an oval of yellow light 18% wide, and for an archer straight ahead it hung in the sky.
 */
class Warning {
  private readonly edge=document.createElement('div');
  private readonly v=new T.Vector3();
  private readonly w=new T.Vector3();
  private readonly inverse=new T.Quaternion();
  readonly from:Vec3=[0,0,0];
  soldier=-1;
  unit='';
  left=0;
  duration=1;
  /** How much of the line shows, 0 while he can be seen. */
  private shown=0;
  private look=0;
  private spark=0;
  private seen=false;
  private last='';
  constructor(ctx:ClientContext) {
    this.edge.style.cssText=`position:absolute;inset:0;padding:4px;pointer-events:none;opacity:0;-webkit-mask:${RIM} content-box,${RIM};-webkit-mask-composite:xor;mask:${RIM} content-box exclude,${RIM}`;
    ctx.ui.appendChild(this.edge);
  }
  clear(){this.left=this.shown=0;this.edge.style.opacity='0';}
  start(ctx:ClientContext,fx:Effects){this.look=this.spark=0;this.seen=this.visible(ctx,fx);this.shown=this.seen?0:1;}

  /** In the picture, with nothing between him and the lens and not deep in dust. */
  private visible(ctx:ClientContext,fx:Effects) {
    const head=soldierPose(ctx,this.soldier)?.head,cam=ctx.camera;
    if(!head)return false;
    const p=this.v.fromArray(head).project(cam);
    // `project` mirrors what is behind the lens.
    if(Math.abs(p.x)>.96||Math.abs(p.y)>.96||this.w.fromArray(head).sub(cam.position).dot(cam.getWorldDirection(this.v))<=0)return false;
    if(fx.haze.chokes(head[0],head[1],head[2]))return false;
    // Exactly behind his own back there was neither a glint nor a line.
    const me=ctx.local;
    if(me&&me.state.vehicle===null&&behindHim(cam.position.toArray(),me.position,head,TALL[me.state.stance]??1.8))return false;
    const away=this.w.length();
    return !ctx.world.raycast(cam.position.toArray(),this.w.divideScalar(away).toArray(),away-.35);
  }

  update(dt:number,ctx:ClientContext,fx:Effects){
    if(this.left<=0)return;
    this.left=Math.max(0,this.left-dt);
    if((this.look-=dt)<=0){this.look=.1;this.seen=this.visible(ctx,fx);}
    this.shown+=((this.seen?0:1)-this.shown)*Math.min(1,dt*12);
    const t=this.left/this.duration,pose=soldierPose(ctx,this.soldier);
    // Shot before he could loose.
    if(pose&&!pose.alive){this.clear();return;}
    if(this.seen&&pose&&POINTS.has(this.unit)&&(this.spark-=dt)<=0)this.glint(1-t,pose,ctx,fx);
    if(this.shown<.02){this.edge.style.opacity='0';return;}
    const p=this.v.fromArray(pose?.head??this.from).sub(ctx.camera.position).applyQuaternion(this.inverse.copy(ctx.camera.quaternion).invert());
    // In steps of two degrees: the browser paints the line again only when it has moved.
    const angle=Math.round(Math.atan2(p.x,-p.z)*90/Math.PI)*2;
    const line=`conic-gradient(from ${angle-15}deg,transparent,rgba(255,202,128,.95) 15deg,transparent 30deg)`;
    if(line!==this.last){this.edge.style.background=line;this.last=line;}
    this.edge.style.opacity=String(this.shown*Math.min(1,t*9)*(.3+.6*(1-t)));
  }

  /** The point of his arrow, a forearm in front of the hand with the bow. As large to the eye at forty metres as at ten. */
  private glint(k:number,pose:NonNullable<ReturnType<typeof soldierPose>>,ctx:ClientContext,fx:Effects) {
    this.spark=.04;
    if(k<.22)return;
    const g=Math.min(1,(k-.22)/.6),r=fx.particles.random,at=this.from;
    const reach=this.unit==='longbowman'?.82:.7;
    at[0]=pose.chest[0]-Math.sin(pose.yaw)*reach;at[1]=(pose.chest[1]+pose.head[1])*.5;at[2]=pose.chest[2]-Math.cos(pose.yaw)*reach;
    const away=this.w.fromArray(at).distanceTo(ctx.camera.position);
    // He is not a lamp: it trembles as his arm does, and is at its brightest just before he looses.
    // Steel in the sun is brighter than the asphalt around it. As it was, right for the night, nobody found it at forty metres by day.
    const day=Math.min(1,Math.max(0,Math.sin((ctx.environment.hour-6)*Math.PI/12)*5));
    const star=fx.particles.emit(TILE.glint,at,0xfff0d4,(.06+.022*away)*(1+.8*day)*(.45+.55*g)*(.75+r.next()*.4),.075,.9,(1.6+3.4*g)*(1+2.2*day));
    star.nearer=.25;star.angle=r.signed()*.12;
  }
}

export class Hazards {
  private readonly warnings:Warning[];
  private readonly ctx:ClientContext;
  private readonly fx:Effects;
  private readonly point:Vec3=[0,0,0];
  private readonly axis=new T.Vector3();
  private shine=0;
  private dots=0;
  private readonly arc=new Float32Array(3*60);
  private readonly look=new T.Vector3();
  private shedding=0;
  private next=0;
  private waveTick=-1;
  private waveZ=-Infinity;
  private stage=-1;
  private readonly eye:number[]=[0,0,0];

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
    active.soldier=e.soldier;active.unit=e.unit;
    this.axis.fromArray(e.position).toArray(active.from);
    active.duration=active.left=e.ticks/30;
    active.start(this.ctx,this.fx);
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

  /** A pot, lamp or powder charge about to be used burns brighter by the moment, exactly where a bullet can hit it. */
  private charges(dt:number) {
    const ctx=this.ctx,b=ctx.snapshot?.soldiers,cam=ctx.camera.position,p=this.point,fx=this.fx.particles;
    if(!b||(this.shine-=dt)>0)return;
    this.shine=.045;
    for(let i=0;i<b.count;i++) {
      const unit=UNITS[b.unit[i]],k=b.phase[i];
      if(!charging(unit,ANIMS[b.anim[i]],k)||(b.x[i]-cam.x)**2+(b.z[i]-cam.z)**2>60*60)continue;
      const pose=soldierPose(ctx,b.id[i]),at=pose?.position;
      if(!chargeAt(unit,pose?.phase??k,at?at[0]:b.x[i],at?at[1]:b.y[i],at?at[2]:b.z[i],pose?.yaw??b.yaw[i],p))continue;
      const hot=unit==='lantern'?0xffe9b8:0xff8a2c;
      // In the dark library the raised wick gives away the charge. Keep
      // the warning on the hand as the eye adjusts, clear of the whole room.
      const wick=unit==='lantern' && ctx.level?.mission.id==='12-quiet-floor';
      fx.emit(8,p,hot,wick?.12+.12*k:.34+.42*k,.1,wick?.55:.9,2.2+2.4*k);
      p[1]+=.1;
      const flame=fx.emit(4,p,0xffb452,.2+.16*k,.17,.95,2.6);flame.vel.y=.7;flame.growth=.3;
      this.fx.light(p,hot,5+9*k,3,.08,false,wick?1.1+2.4*k:Infinity);
    }
  }

  /** Where the thing in his raised hand will land. */
  private toss(dt:number) {
    const ctx=this.ctx,me=ctx.snapshot?.players.find(p=>p.id===ctx.transport.playerId),fx=this.fx.particles,p=this.point;
    if(!me?.arming||!me.holding||(this.dots-=dt)>0)return;
    this.dots=.03;
    const look=this.look,d=look.set(0,0,-1).applyQuaternion(ctx.camera.quaternion),arc=this.arc,step:Vec3=[0,0,0];
    let x=0,y=0,z=0;
    const n=tossArc({...me,yaw:Math.atan2(-d.x,-d.z),pitch:Math.asin(d.y)},arc,(X,Y,Z)=>{
      const k=Math.hypot(X-x,Y-y,Z-z);
      p[0]=x;p[1]=y;p[2]=z;step[0]=(X-x)/k;step[1]=(Y-y)/k;step[2]=(Z-z)/k;
      const wall=x||y||z?ctx.world.raycast(p,step,k):null;
      if(wall)return true;
      x=X;y=Y;z=Z;return false;
    });
    for(let i=2;i<n;i++) {
      p[0]=arc[i*3];p[1]=arc[i*3+1];p[2]=arc[i*3+2];
      // Equally large to the eye along the whole arc.
      const away=ctx.camera.position.distanceTo(look.fromArray(p));
      fx.emit(8,p,0xfff2cf,i===n-1?.3+.04*away:.05+.012*away,.09,.95,i===n-1?4:2.6);
    }
  }

  update(dt:number) {
    const ctx=this.ctx,s=ctx.snapshot,cam=ctx.camera.position;
    this.charges(dt);
    this.toss(dt);
    for(const warning of this.warnings)warning.update(dt,ctx,this.fx);
    const fx=this.fx.particles,r=fx.random,p=this.point;
    if(this.shedding>0 && (this.next-=dt)<=0){
      r.seed=(s?.tick??0)*2053+this.stage;
      this.next=.18+r.next()*.33;
      p[0]=cam.x+r.signed()*3.1;p[1]=cam.y;p[2]=cam.z+r.signed()*3.1;
      const ceiling=ctx.world.raycast(p,up,6);
      const slab=ceiling??ctx.world.raycast(p,down,3.5);
      if(slab && slab.building>=0) {
        p[1]=slab.point[1]+(ceiling?-.065:.085);
        const dark=ceiling?indoors(ctx,cam.toArray(this.eye) as Vec3):1,dust=fx.emit(r.seed%4,p,dimmed(0xb39f86,dark),.31,1.34,.59);
        dust.growth=1.29;dust.vel.y=ceiling?-1.19:.89;dust.gravity=1;dust.wind=.07;
        // Grit runs out of the crack, and now and then a scale of plaster comes with it. Six solid lumps every time were white dice.
        const low=ctx.world.floorBelow?.(p[0],p[2],cam.y)??ctx.world.groundHeight(p[0],p[2]);
        for(let i=0,n=ctx.tier==='low'?6:14;i<n;i++) {
          const grit=fx.emit(TILE.lump+(i&3),p,dimmed(i%3?0x8b8070:0x6b6256,dark),.006+r.next()**3*.022,.7+r.next()*.5,1,0,ceiling?r.next()*.35:0);
          grit.vel.set(r.signed()*.35,ceiling?-.2-r.next()*.8:.8+r.next()*1.4,r.signed()*.35);grit.gravity=9.81;grit.stretch=.02;grit.floor=low+.01;
        }
        if(ceiling&&r.next()<.3)this.fx.debris.burst(p,fall,'drywall',r.seed,1,.09);
      }
    }
    this.shedding=Math.max(0,this.shedding-dt);
    const wave=s?.flood,ground=ctx.level?.world.ground;
    // A wave with a body of its own throws its own spray (stage/flood.ts). This one is lit like dust, and before that wave it looked like smoke.
    if(head.on||!s||!wave||!ground||wave.crest<=0||wave.frontZ<wave.startZ||wave.frontZ>wave.endZ||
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

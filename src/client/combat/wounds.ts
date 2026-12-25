import * as T from 'three/webgpu';
import { soldierPose } from '../characters/index.ts';
import type { ClientContext } from '../core/context.ts';
import type { Hit, Vec3 } from '../../shared/types.ts';
import { DECAL_PARTS } from '../render/decals.ts';
import { lighting } from './lighting.ts';
import type { EventOf } from './effects.ts';
import { TILE, type Particles } from './particles.ts';

const down:Vec3=[0,-1,0];

class Bleed {
  point:Vec3=[0,0,0];
  normal:Vec3=[0,1,0];
  age=0; life=0; next=0; id=-1; pool=-1; seed=0; size=0;
  behind=false;
}

/** Static marks belong to the renderer. Only active drips and spreading pools cost update time. */
export class Wounds {
  private readonly ctx:ClientContext;
  private readonly fx:Particles;
  private readonly slots:Bleed[];
  private cursor=0;
  private readonly pos:Vec3=[0,0,0];
  private readonly landing:Vec3=[0,0,0];
  private readonly dir:Vec3=[0,0,0];
  private readonly v=new T.Vector3();
  /** Blood in the air on its way to a surface. It marks it when it gets there. */
  private readonly flying=Array.from({length:48},()=>({due:0,size:0,seed:0,amount:0,hit:{point:[0,0,0] as Vec3,normal:[0,1,0] as Vec3,distance:0,surface:'concrete',building:-1,panel:-1} as Hit}));
  private nextFlying=0;
  private readonly decals;
  private readonly hitTime=new Float32Array(65536);
  private clock=1;

  constructor(ctx:ClientContext,fx:Particles){
    this.ctx=ctx;
    this.fx=fx;
    this.decals=lighting(ctx)?.render.decals;
    this.slots=Array.from({length:ctx.tier==='low'?32:80},()=>new Bleed());
  }

  reset(){
    this.hitTime.fill(0);
    for(const p of this.slots)p.life=0;
    for(const f of this.flying)f.due=0;
    this.clock=1;this.cursor=0;
  }

  private take(point:Vec3,id:number,seed:number,life:number,size:number,behind=false){
    const p=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    p.age=p.next=0;p.id=id;p.life=life;p.seed=seed;p.size=size;p.pool=-1;p.behind=behind;
    p.point[0]=point[0];p.point[1]=point[1];p.point[2]=point[2];
    return p;
  }

  hit(e:EventOf<'soldierHit'>,seed:number,scale:number) {
    // Multiple pellets in one tick leave a single wound.
    if (this.clock-this.hitTime[e.soldier]<.065)return;
    this.hitTime[e.soldier]=this.clock;
    const m=soldierPose(this.ctx,e.soldier);
    const pos=this.pos;
    this.v.fromArray(e.position);
    if(m) {
      const center=e.part==='head'?m.head:m.chest;
      const blend=e.part==='head'?.77:e.part==='torso'?.47:0;
      this.v.x+=blend*(center[0]-this.v.x);
      this.v.y+=blend*(center[1]-this.v.y);
      this.v.z+=blend*(center[2]-this.v.z);
    }
    this.v.toArray(pos);
    // The exit mist is frequently occluded from over the shooter's shoulder.
    // A small puff on the entrance face shows the actual point of contact.
    const radius=e.part==='head'?.16:e.part==='arm'||e.part==='leg'?.11:.215;
    const incoming=this.v.fromArray(e.impulse).normalize();
    this.fx.random.seed=seed;
    // Towards the shooter: a short splash out of the hole, which is what the player sees first.
    const entry=this.fx.emit(TILE.spray+(seed&3),pos,0x8e1511,.42,.2,1);
    entry.pos.addScaledVector(incoming,-radius);
    entry.along.copy(incoming).multiplyScalar(-1);entry.along.y+=.35;entry.along.normalize();
    entry.long=.62*Math.min(scale,1.5);entry.growth=.5;entry.gravity=3;entry.nearer=.3;
    if(e.part!=='head'){const tuft=this.fx.emit(TILE.thread+(seed&1),pos,0x8d7a5e,.1,.42,.9);
      tuft.pos.addScaledVector(incoming,-radius);tuft.vel.copy(incoming).multiplyScalar(-1.2);tuft.growth=.4;tuft.gravity=1.6;tuft.drag=3;}
    this.spray(pos,e.impulse,seed,scale,e.soldier);
  }

  spray(pos:Vec3,impulse:Vec3,seed:number,scale:number,source=-1) {
    const d=this.v.fromArray(impulse).normalize().toArray(this.dir);
    const fx=this.fx,r=fx.random;
    r.seed=seed;
    const low=this.ctx.tier==='low';
    // Red mist, and it means the round went in. The puff where he was hit is a hand wide and gone in a fifth of a second; the rest goes with the round
    // and thins out behind him. It must never cover him: how he takes it is what the player looks at. Seen in a real fight at dusk it was a bright
    // red cloud a metre wide that hung for a quarter of a second; now two hands wide, dark, and gone in ten pictures.
    for(let i=0;i<(low?2:3);i++) {
      const mist=fx.emit(TILE.smoke,pos,i?0x4c100d:0x7e1510,(i?.24+i*.06:.26)*(.85+r.next()*.3)*Math.min(scale,1.3),i?.17+r.next()*.08:.15,i?.6-i*.12:.8);
      mist.pos.addScaledVector(this.v,i?.2+i*.14:0);mist.nearer=i?0:.38;
      mist.vel.copy(this.v).multiplyScalar((.6+i*2.6)*scale);mist.vel.y+=.2;
      mist.vel.x+=this.v.z*r.signed()*1.2;mist.vel.z-=this.v.x*r.signed()*1.2;
      mist.growth=(i?.45:.3)*(.8+r.next()*.4)*Math.min(scale,1.3);mist.drag=5;mist.gravity=2.2;mist.wind=.25;
    }
    // Out of the back: threads that fly with the round.
    const exit=fx.emit(TILE.spray+(seed>>2&3),pos,0x5e0c0a,.36*Math.min(scale,1.3),.18,.9);
    exit.pos.addScaledVector(this.v,.1);exit.along.copy(this.v);exit.along.y+=.12;exit.along.normalize();
    exit.long=1.15*scale;exit.vel.copy(this.v).multiplyScalar(2.4*scale);exit.growth=.4;exit.gravity=4;exit.nearer=.2;
    const spatter=fx.emit(TILE.drops+(seed&1),pos,0x7a0b09,.3*scale,.34,1);
    spatter.vel.copy(this.v).multiplyScalar(3*scale);spatter.vel.y+=.5;spatter.growth=1.1*scale;spatter.gravity=6;spatter.drag=2;spatter.nearer=.3;
    const count=Math.round((low?6:14)*scale);
    for(let i=0;i<count;i++) {
      const drop=fx.emit(TILE.streak,pos,i%2?0x8c0d0b:0x5c090a,.014+r.next()*.022,.25+r.next()*.4,1);
      drop.vel.set(d[0]+r.signed()*.45,d[1]+r.signed()*.4+.25,d[2]+r.signed()*.45)
        .multiplyScalar((2.4+r.next()*4.5)*scale);
      drop.stretch=.02;drop.gravity=9.81;drop.drag=.54;
    }
    const wall=this.ctx.world.raycast(pos,d,3.8);
    const target=this.intercept(pos,d,source,wall?.distance??3.8);
    if(target>=0) {
      const chest=soldierPose(this.ctx,target)!.chest;
      this.take(chest,target,seed,1.35,0,true);
      fx.emit(12,chest,0x600608,.32,.27,.83).pos.addScaledVector(this.v.fromArray(d),-.18);
    } else if(wall) {
      this.land(wall,.62*scale,seed,.85,.04+wall.distance/9);
      if(Math.abs(wall.normal[1])<.5) {
        const run=this.take(wall.point,-1,seed,.8,0);
        this.v.fromArray(wall.normal).toArray(run.normal);
      }
    } else {
      const at=this.landing;
      const far=.5+r.next()*1.5,off=r.signed()*.55;
      at[0]=pos[0]+d[0]*far+d[2]*off;at[1]=pos[1];at[2]=pos[2]+d[2]*far-d[0]*off;
      const floor=this.ctx.world.raycast(at,down,3.1);
      // Several drops of different size, each when it comes down.
      if(floor)this.land(floor,(.28+r.next()*.4)*scale,seed,.8,.24+far*.1);
      const more=this.ctx.world.raycast([at[0]+r.signed()*.5,at[1],at[2]+r.signed()*.5],down,3.1);
      if(more)this.land(more,(.1+r.next()*.2)*scale,seed^91,.75,.34+far*.1);
    }
    if(source>=0)this.take(soldierPose(this.ctx,source)?.chest??pos,source,seed,1.16,0);
  }

  private intercept(pos:Vec3,d:Vec3,source:number,limit:number) {
    const army=this.ctx.snapshot?.soldiers;
    let target=-1;
    if(!army)return target;
    for(let i=0;i<army.count;i++) {
      if(army.id[i]===source || Math.abs(army.x[i]-pos[0])>4 || Math.abs(army.z[i]-pos[2])>4)continue;
      const m=soldierPose(this.ctx,army.id[i]);
      if(!m?.alive)continue;
      const x=m.chest[0]-pos[0],y=m.chest[1]-pos[1],z=m.chest[2]-pos[2];
      const t=d[0]*x+d[1]*y+d[2]*z;
      if(t>.12&&t<limit && (x-d[0]*t)**2+(z-d[2]*t)**2<.105 && Math.abs(y-d[1]*t)<.46){
        limit=t;target=m.id;
      }
    }
    return target;
  }

  death(e:EventOf<'soldierDeath'>) {
    if(e.cause==='fire'||e.cause==='fall'||this.v.fromArray(e.position).distanceToSquared(this.ctx.camera.position)>1600)return;
    const p=this.take(e.position,e.soldier,e.look^e.soldier,5.8,.36+Math.min(.35,this.v.fromArray(e.impulse).length()*.025));
    p.next=.88;
  }

  private land(h:Hit,size:number,seed:number,amount:number,seconds:number) {
    const f=this.flying[this.nextFlying];
    this.nextFlying=(this.nextFlying+1)%this.flying.length;
    f.due=this.clock+seconds;f.size=size;f.seed=seed;f.amount=amount;
    // The world lends its answer until the next question.
    for(let i=0;i<3;i++){f.hit.point[i]=h.point[i];f.hit.normal[i]=h.normal[i];}
    f.hit.distance=h.distance;f.hit.surface=h.surface;f.hit.building=h.building;f.hit.panel=h.panel;
  }

  private mark(h:Hit,size:number,seed:number,amount:number) {
    if (h.surface==='water')return;
    this.fx.random.seed=seed;
    this.fx.mark(h.point,h.normal,12,0x640908,size*.5,amount,h);
  }

  update(dt:number) {
    this.clock+=dt;
    for(const f of this.flying)if(f.due&&this.clock>=f.due){f.due=0;this.mark(f.hit,f.size,f.seed,f.amount);}
    for(const p of this.slots) {
      if(p.age>=p.life)continue;
      p.age+=dt;
      if(p.age<p.next)continue;
      const m=p.id>=0?soldierPose(this.ctx,p.id):undefined;
      if(p.size===0) {
        const point=m?.chest??p.point;
        this.fx.random.seed=p.seed+Math.floor(p.next*100);
        const drop=this.fx.emit(9,point,0x510708,.013,.4,.86);
        drop.vel.y=-.57;drop.gravity=9.81;drop.stretch=.015;
        if(m)drop.pos.addScaledVector(this.v.set(Math.sin(m.yaw),0,Math.cos(m.yaw)),p.behind?-.18:.16);
        if(p.id<0) {
          p.point[1]-=.027;
          this.fx.mark(p.point,p.normal,12,0x610903,.028,.45);
        } else {
          const floor=this.ctx.world.raycast(drop.pos.toArray(this.pos),down,2.2);
          if(floor)this.mark(floor,.046,p.seed,.52);
        }
        p.next+=.29;
        continue;
      }
      if(!this.decals){p.life=0;continue;}
      if(p.pool<0) {
        const point=m?.chest??p.point;
        this.v.fromArray(point).toArray(this.pos);this.pos[1]+=.45;
        const h=this.ctx.world.raycast(this.pos,down,2.75);
        if(!h || h.normal[1]<.65 || h.surface==='water'){p.life=0;continue;}
        p.pool=this.decals.add({kind:'bloodPool',position:h.point,normal:h.normal,size:p.size,amount:.12,seed:p.seed,
          owner:h.building>=0?h.building*65536+h.panel:undefined});
      }
      // The renderer recycles the oldest decal. Do not touch a replaced or removed slot.
      const i=p.pool*DECAL_PARTS,data=this.decals.data;
      if(data[i+8]!==3 || data[i+9]!==p.seed%1000 || !data[i+3]){p.life=0;continue;}
      data[i+10]=.12+(.72+this.ctx.environment.wetness*.15)*(1-Math.exp(-.66*(p.age-.88)));
      this.decals.version++;
      p.next+=.16;
    }
  }
}

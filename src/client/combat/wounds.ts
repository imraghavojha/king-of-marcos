import * as T from 'three/webgpu';
import { soldierPose } from '../characters/index.ts';
import type { ClientContext } from '../core/context.ts';
import type { Hit, Vec3 } from '../../shared/types.ts';
import { DECAL_KINDS, DECAL_PARTS } from '../render/decals.ts';
import { lighting } from './lighting.ts';
import type { EventOf } from './effects.ts';
import { TILE, type Particles } from './particles.ts';
import type { DecalKind } from '../render/decals.ts';

const down:Vec3=[0,-1,0],up:Vec3=[0,1,0];
/** Ground that drinks: less of it stands there, and it is soon as large as it gets. */
const DRINKS=new Set<string>(['grass','dirt','mud','sand','snow','carpet','cloth','foliage']);
/** Metres across at most, whoever lies there. A man is 1.75 long and half a metre wide. */
const POOL=.95;

class Bleed {
  point:Vec3=[0,0,0];
  age=0; life=0; next=0; id=-1; seed=0;
  behind=false;
}
/** What runs out of one man on the ground, or down a wall. */
class Spread { slot=-1; seed=0; kind=0; age=0; from=0; to=0; pace=0; id=-1; wait=0; size=0; readonly point:Vec3=[0,0,0]; }

/** Static marks belong to the renderer. Only active drips, spreading pools and runs cost update time. */
export class Wounds {
  private readonly ctx:ClientContext;
  private readonly fx:Particles;
  private readonly slots:Bleed[];
  private cursor=0;
  /** Pools and runs grow for a third of a minute, so they have places of their own: a fight would have taken them for its drips.
   * The first quarter is for runs, or a burst against a wall would take the pools of those who just fell. */
  private readonly spreads:Spread[];
  private nextSpread=0;
  private nextRun=0;
  private beat=0;
  private readonly pos:Vec3=[0,0,0];
  private readonly landing:Vec3=[0,0,0];
  private readonly dir:Vec3=[0,0,0];
  private readonly v=new T.Vector3();
  /** Blood in the air on its way to a surface. It marks it when it gets there. */
  private readonly flying=Array.from({length:48},()=>({due:0,size:0,seed:0,amount:0,kind:'blood' as DecalKind,along:[0,0,0] as Vec3,hit:{point:[0,0,0] as Vec3,normal:[0,1,0] as Vec3,distance:0,surface:'concrete',building:-1,panel:-1} as Hit}));
  private nextFlying=0;
  private readonly decals;
  private readonly hitTime=new Float32Array(65536);
  private clock=1;

  constructor(ctx:ClientContext,fx:Particles){
    this.ctx=ctx;
    this.fx=fx;
    this.decals=lighting(ctx)?.render.decals;
    this.slots=Array.from({length:ctx.tier==='low'?32:80},()=>new Bleed());
    this.spreads=Array.from({length:ctx.tier==='low'?20:64},()=>new Spread());
  }

  reset(){
    this.hitTime.fill(0);
    for(const p of this.slots)p.life=0;
    for(const f of this.flying)f.due=0;
    for(const o of this.spreads){o.slot=-1;o.wait=0;}
    this.clock=1;this.beat=0;this.cursor=0;
  }

  private take(point:Vec3,id:number,seed:number,life:number,behind=false){
    const p=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    p.age=p.next=0;p.id=id;p.life=life;p.seed=seed;p.behind=behind;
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
      this.take(chest,target,seed,1.35,true);
      fx.emit(12,chest,0x600608,.32,.27,.83).pos.addScaledVector(this.v.fromArray(d),-.18);
    } else if(wall) {
      // Close to the wall it is one torn stain as wide as two hands, further off only drops; along the wall it is drawn out. It was a solid patch a metre
      // wide wherever it struck, and high up over a ladder that is a red balloon.
      const n=wall.normal,straight=Math.abs(d[0]*n[0]+d[1]*n[1]+d[2]*n[2]),far=Math.min(1,wall.distance/3.8);
      const size=Math.min(.62,(.3+.16*r.next()+.14*far)*Math.min(scale,1.35));
      if(straight<.72||far>.45)this.land(wall,size*1.25,seed,.95-.5*far,.04+wall.distance/9,'bloodSpray',d[0]*n[0]+d[1]*n[1]+d[2]*n[2]<-.95?down:d);
      else this.land(wall,size,seed,.9,.04+wall.distance/9);
      if(Math.abs(n[1])<.5&&far<.45&&r.next()<.55)this.runs(wall,size*(.8+r.next()*.5),seed);
    } else {
      const at=this.landing;
      const far=.5+r.next()*1.5,off=r.signed()*.55;
      at[0]=pos[0]+d[0]*far+d[2]*off;at[1]=pos[1];at[2]=pos[2]+d[2]*far-d[0]*off;
      const floor=this.ctx.world.raycast(at,down,3.1);
      // Several drops of different size, each when it comes down.
      if(floor)this.land(floor,Math.min(.75,(.3+r.next()*.36)*scale),seed,.7+r.next()*.25,.24+far*.1,'bloodSpray',d);
      const more=this.ctx.world.raycast([at[0]+r.signed()*.5,at[1],at[2]+r.signed()*.5],down,3.1);
      if(more)this.land(more,(.1+r.next()*.2)*scale,seed^91,.75,.34+far*.1);
    }
    if(source>=0)this.take(soldierPose(this.ctx,source)?.chest??pos,source,seed,1.16);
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

  /** He bleeds by how he died: shot or cut, a pool that takes its time; thrown, a smear the way he slid and little more; next to a wall, a smear down it. */
  death(e:EventOf<'soldierDeath'>) {
    if(!this.decals||e.cause==='fire'||e.cause==='fall'||this.v.fromArray(e.position).distanceToSquared(this.ctx.camera.position)>1600)return;
    const r=this.fx.random,seed=(e.look^e.soldier)>>>0,hard=Math.hypot(e.impulse[0],e.impulse[2]),thrown=e.cause==='blast'||e.cause==='vehicle';
    r.seed=seed+1;
    // One in five bleeds into his clothes. The others differ by more than half.
    const much=r.next()<.2?.32:.5+.5*r.next()**1.4;
    const few=this.spreads.length>>2,o=this.spreads[few+this.nextSpread];this.nextSpread=(this.nextSpread+1)%(this.spreads.length-few);
    o.slot=-1;o.id=e.soldier;o.seed=seed%1000;o.age=0;o.wait=1.1+r.next()*.7;o.kind=3;o.size=POOL*much*(thrown?.6:e.cause==='crush'?1.05:1);
    this.v.fromArray(e.position).toArray(o.point);
    o.from=.1;o.to=.72+.18*r.next();o.pace=.1+.12*r.next();
    if(hard<.5)return;
    const way:Vec3=[e.impulse[0]/hard,0,e.impulse[2]/hard],chest=soldierPose(this.ctx,e.soldier)?.chest??e.position;
    if(thrown) {
      const floor=this.ctx.world.raycast([e.position[0]+way[0]*.7,e.position[1]+.6,e.position[2]+way[2]*.7],down,1.6);
      if(floor&&floor.surface!=='water')this.land(floor,.9+.5*r.next(),seed,.8,.5,'bloodSmear',way);
    } else {
      const wall=this.ctx.world.raycast(chest,way,.6);
      if(wall&&Math.abs(wall.normal[1])<.4){wall.point[1]-=.25;this.land(wall,.7+.2*r.next(),seed,.85,.55,'bloodSmear',down);}
    }
  }

  /** A few lines that run down from there. */
  private runs(h:Hit,size:number,seed:number) {
    if(!this.decals||h.surface==='water')return;
    const o=this.spreads[this.nextRun];this.nextRun=(this.nextRun+1)%(this.spreads.length>>2);
    o.id=-1;o.seed=(seed>>>0)%1000;o.age=0;o.wait=0;o.kind=8;o.size=size;o.from=.05;o.to=1;o.pace=.45;
    o.slot=this.decals.add({kind:'bloodRun',position:[h.point[0],h.point[1]-size*.45,h.point[2]],normal:h.normal,along:up,size,amount:o.from,seed:o.seed,
      owner:h.building>=0?h.building*65536+h.panel:undefined});
  }

  private land(h:Hit,size:number,seed:number,amount:number,seconds:number,kind:DecalKind='blood',along?:Vec3) {
    const f=this.flying[this.nextFlying];
    this.nextFlying=(this.nextFlying+1)%this.flying.length;
    f.due=this.clock+seconds;f.size=size;f.seed=seed;f.amount=amount;f.kind=kind;
    // The world lends its answer until the next question.
    for(let i=0;i<3;i++){f.hit.point[i]=h.point[i];f.hit.normal[i]=h.normal[i];f.along[i]=along?.[i]??0;}
    f.hit.distance=h.distance;f.hit.surface=h.surface;f.hit.building=h.building;f.hit.panel=h.panel;
  }

  private mark(h:Hit,size:number,seed:number,amount:number,kind:DecalKind='blood',along?:Vec3) {
    if (h.surface==='water')return;
    this.decals?.add({kind,position:h.point,normal:h.normal,size,seed:(seed>>>0)%1000,amount,along,owner:h.building>=0?h.building*65536+h.panel:undefined});
  }

  /** Five times a second, all together: every change sends the whole table of marks to the chip once. */
  private spread(dt:number) {
    const decals=this.decals;
    if(!decals||(this.beat+=dt)<.2)return;
    const step=this.beat;this.beat=0;let changed=false;
    for(const o of this.spreads) {
      if(o.wait>0) {
        if((o.wait-=step)>0)continue;
        o.wait=0;
        const at=soldierPose(this.ctx,o.id)?.chest??o.point;
        this.v.fromArray(at).toArray(this.pos);this.pos[1]+=.45;
        const h=this.ctx.world.raycast(this.pos,down,2.75);
        // Still on his way down, or he hangs over a rail: look again.
        if(h&&at[1]-h.point[1]>.75&&o.age<3){o.age+=.5;o.wait=.5;continue;}
        o.age=0;
        if(!h||h.normal[1]<.65||h.surface==='water')continue;
        const drinks=DRINKS.has(h.surface);
        if(drinks){o.size*=.62;o.pace*=1.6;}
        else o.to+=this.ctx.environment.wetness*.1;
        o.slot=decals.add({kind:'bloodPool',position:h.point,normal:h.normal,size:o.size,amount:o.from,seed:o.seed,owner:h.building>=0?h.building*65536+h.panel:undefined});
      }
      if(o.slot<0)continue;
      // The renderer recycles the oldest mark. Do not touch one that is somebody else's by now, or gone with its wall.
      const i=o.slot*DECAL_PARTS,data=decals.data;
      if(data[i+8]!==DECAL_KINDS.indexOf(o.kind===3?'bloodPool':'bloodRun')||Math.abs(data[i+9]-o.seed)>.01||!data[i+3]){o.slot=-1;continue;}
      o.age+=step;
      const k=1-Math.exp(-o.pace*o.age);
      data[i+10]=o.from+(o.to-o.from)*k;changed=true;
      if(k>.97)o.slot=-1;
    }
    if(changed)decals.version++;
  }

  update(dt:number) {
    this.clock+=dt;
    for(const f of this.flying)if(f.due&&this.clock>=f.due){f.due=0;this.mark(f.hit,f.size,f.seed,f.amount,f.kind,f.kind==='blood'?undefined:f.along);}
    this.spread(dt);
    for(const p of this.slots) {
      if(p.age>=p.life)continue;
      p.age+=dt;
      if(p.age<p.next)continue;
      const m=p.id>=0?soldierPose(this.ctx,p.id):undefined;
      const point=m?.chest??p.point;
      this.fx.random.seed=p.seed+Math.floor(p.next*100);
      const drop=this.fx.emit(9,point,0x510708,.013,.4,.86);
      drop.vel.y=-.57;drop.gravity=9.81;drop.stretch=.015;
      if(m)drop.pos.addScaledVector(this.v.set(Math.sin(m.yaw),0,Math.cos(m.yaw)),p.behind?-.18:.16);
      const floor=this.ctx.world.raycast(drop.pos.toArray(this.pos),down,2.2);
      if(floor)this.mark(floor,.075,p.seed+Math.floor(p.next*10),.8,'bloodPool');
      p.next+=.29;
    }
  }
}

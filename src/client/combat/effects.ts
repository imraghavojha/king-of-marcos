import * as T from 'three/webgpu';
import type { SimEvent, Vec3, WeaponId } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { SIGNATURES, type Moment, type MomentListener, type Signature } from './signatures.ts';
import { Debris, TINT } from './debris.ts';
import { lighting, type Lamp } from './lighting.ts';
import { frame } from '../render/uniforms.ts';
import { soldierPose } from '../characters/index.ts';
import { Wounds } from './wounds.ts';
import { Plumes } from './plumes.ts';
import { Bursts } from './bursts.ts';
import { Haze } from './haze.ts';
import { Drops } from './drops.ts';
import { HEAT, Particles, TILE } from './particles.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { ANIMS } from '../../shared/constants.ts';
import { Seats } from './seat.ts';
import { dimmed, night } from './shade.ts';

export type EventOf<K extends SimEvent['type']> = Extract<SimEvent,{type:K}>;
const up: Vec3=[0,1,0], down:Vec3=[0,-1,0];
const DEATH=ANIMS.indexOf('death');
/** Ticks a man burns on after he has died. The rules leave the mark on him for good. */
const DEAD=75;
/** SoldierView.engine of a siege tower. */
const TOWER=4;
/** From this size on the renderer draws a flame as a body, with an edge, that hides what is behind it. A sprite only adds its light, and by day that is orange glass. */
const BODY=.3;
const festival=[0xff3159,0x59ffbf,0x549eff,0xffbb44,0xf75bff,0xfcf3cf];

class Fire {
  pos: Vec3=[0,0,0];
  lamp?:Lamp; seed=0; life=0; size=1; timer=0; step=0; column=false; trail=false; embers=false; mouth=0;
  /** Seconds before its end at which it begins to sink, and its size at this moment. */
  fade=1; shown=0;
}

class Pulse {
  power=0;
  /** Share of its life the light stays full before it falls off. */
  hold=0;
  shared?:Lamp;
  strength={candela:0};
  factor=1;
  age=0;
  life=0;
  intensity=0;
}

export function eventSeed(x: number) { return (x%1 ? x*4294967296 : x)>>>0; }

/** Metres a second below which somebody stands. */
export const STILL=.6;

export class Effects {
  readonly plumes: Plumes;
  readonly bursts: Bursts;
  readonly haze: Haze;
  readonly drops: Drops;
  readonly particles: Particles;
  private readonly api;
  /** Every sheet is decoded and on the GPU. */
  readonly ready: Promise<unknown>;
  private readonly flash={position:up,color:0,candela:0,radius:0,wide:0};
  readonly debris: Debris;
  readonly wounds: Wounds;
  private readonly ctx: ClientContext;
  private readonly lamps: Pulse[];
  private readonly fires: Fire[];
  private readonly position: Vec3 = [0,0,0];
  private readonly direction: Vec3 = [0,0,0];
  private readonly vector = new T.Vector3();
  private readonly low: boolean;
  private readonly seats=new Seats();
  private readonly dead=new Map<number,number>();
  private fireIndex=0;
  private tick=-1;
  private readonly lastDirection=new T.Vector3();

  constructor(ctx: ClientContext) {
    this.ctx=ctx;
    this.low=ctx.tier==='low';
    this.api=lighting(ctx);
    this.plumes=new Plumes(ctx);
    this.particles=new Particles(ctx);
    this.bursts=new Bursts(ctx);
    this.haze=new Haze(ctx,this.particles);
    this.drops=new Drops(ctx);
    this.drops.landed=(at,speed)=>this.tell('magazine',at,Math.min(1,speed/5));
    this.ready=Promise.all([this.plumes.ready,this.particles.ready,this.bursts.ready]);
    this.debris=new Debris(ctx);
    this.debris.landed=(at,speed,weapon)=>this.tell('case',at,Math.min(1,speed/4),weapon);
    this.wounds=new Wounds(ctx,this.particles);
    this.fires=Array.from({length:this.low?8:22},()=>new Fire());
    this.lamps=Array.from({length:this.low?5:9},()=>new Pulse());
    for (const slot of this.lamps) {
      if (this.api) slot.shared=this.api.render.lights.add({...this.flash,seconds:.01});
    }
    if(this.api)for(const f of this.fires) f.lamp=this.api.render.lights.add({
      position:f.pos,color:0xff872d,candela:0,radius:1,flicker:.34,
    });
  }

  reset(){
    this.tick=-1;this.fireIndex=this.impactTime=0;this.glare=this.hearth=1;
    this.lastDirection.setScalar(0);
    for(const f of this.fires){f.life=f.timer=f.step=0;if(f.lamp)f.lamp.candela=0;}
    this.seats.reset();this.dead.clear();
    for(const s of this.lamps){
      s.life=s.age=s.intensity=s.power=0;
      if(s.shared)s.shared.candela=0;
    }
    this.particles.reset();this.wounds.reset();this.debris.reset();this.plumes.reset();this.bursts.reset();this.haze.reset();this.drops.reset();
  }

  /** How much of its light an explosion gives, 0 to 1. A mission lowers it (`glare` in stage/score.ts) where many go off in one narrow place at night. */
  glare=1;
  /** The same for what burns on the ground: the flames stay, their light on everything round them is less. Pale paving at night burned out to one yellow plate. */
  hearth=1;
  light(pos: Vec3, color: number, power: number, radius: number, life: number, muzzle=false, peak=Infinity) {
    let slot=this.lamps[0];
    for(const s of this.lamps) if(s.power<slot.power)slot=s;
    if(slot.power>power)return;
    slot.power=slot.intensity=power;slot.hold=muzzle?.2:0;
    if (slot.shared&&this.api) {
      // Measured against the exposure, so a shot is as bright to the eye at noon as at night without burning the wall out.
      const exposure=Math.max(.00002,Number(frame.exposure.value));
      slot.factor=muzzle?Math.min(9000,.42/exposure):power>300?Math.min(540,2.4/exposure)*this.glare:23;
      // Bound the exposed intensity of a blast even after the eye has adjusted to a dark room.
      if(power>0)slot.factor=Math.min(slot.factor,peak/(power*exposure));
      const flash=this.flash;
      flash.position=pos;flash.color=color;flash.radius=radius;flash.candela=power*slot.factor;
      // The hands and the shoulder are half a metre away from it, what it is meant to light is three or more.
      flash.wide=muzzle?1.6:1;
      // A lamp with an end does not pull the exposure down. The renderer drops it when it is over, so it is handed in again.
      const lights=this.api.render.lights.all;
      slot.shared.set(flash).set({seconds:60});
      if(!lights.includes(slot.shared))lights.push(slot.shared);
    }
    slot.age=0; slot.life=life;
  }

  readonly reports=new Set<(shot:EventOf<'shot'>, signature:Signature, looted:boolean)=>void>();
  /** For sound: called in the frame the thing is first drawn. The position is borrowed. */
  readonly moments=new Set<MomentListener>();
  tell(moment:Moment,position:Vec3,strength:number,weapon?:WeaponId){for(const listener of this.moments)listener(moment,position,strength,weapon);}
  private impactTime=0;
  private response=1;
  private readonly lateral=new T.Vector3();

  confirm(e:EventOf<'shot'>) {
    this.lastDirection.fromArray(e.direction);
    this.response=SIGNATURES[e.weapon].impact;
    this.impactTime=.075;
  }

  /** The moment of the shot, for sound. `blaze` draws it, in the same frame. */
  report(e: EventOf<'shot'>, looted=false) {
    this.confirm(e);
    for (const listener of this.reports) listener(e,SIGNATURES[e.weapon],looted);
  }

  shot(e: EventOf<'shot'>, pos: Vec3, looted=false) {
    this.report(e,looted);
    this.blaze(e,pos,looted);
  }

  /** Smoke curling out of a hot barrel. `fresh` 1 to 0: the half second after a shot, when it is thicker. It leaves the muzzle where that is now, so it follows the gun as it comes down. */
  wisp(pos: Vec3, heat: number, carry: Vec3, fresh=0) {
    // One every .07 s. Five of them lie over each other at the muzzle: at a third each they were a ball of cotton in front of his hands.
    const {particles:fx}=this,r=fx.random,p=fx.emit(TILE.smoke,pos,0xc9c5bb,.022+fresh*.016,(.7+heat*.6)*(1-fresh*.35),.1+heat*.07+fresh*.3);
    p.along.set(fresh*r.signed()*.5,1,fresh*r.signed()*.5).normalize();p.long=.14-fresh*.05;p.growth=.08+heat*.1;p.vel.set(carry[0]*.5+fresh*r.signed()*.12,.5+heat*.35-fresh*.2,carry[2]*.5+fresh*r.signed()*.12);p.drag=.7;p.wind=.3;p.bare=fresh>0;
  }

  blaze(e: EventOf<'shot'>, pos: Vec3, looted=false, carry?: Vec3) {
    const w=e.weapon, spec=WEAPON_STATS[w], feel=SIGNATURES[w];
    const fx=this.particles, r=fx.random;
    r.seed=eventSeed(e.seed);
    if (!feel.flash) {
      if (w==='dynamite') this.spray(pos,up,0xffb030,9,1.3,4);
      if (w==='crossbow') this.spray(pos,e.direction,0xb49664,3,1.32);
      return;
    }
    const dir=this.ahead.fromArray(e.direction);
    const side=this.lateral.set(-e.direction[2],0,e.direction[0]).normalize();
    const quick=spec.rpm>=450, big=feel.flash>=.9;
    // No two the same: rapid fire alternates small and large, so it flickers instead of standing still.
    const size=feel.flash*(quick?(eventSeed(e.seed)&1?.72:1.08):.94)*(.92+r.next()*.2)*(looted?.7:1);
    // Two pictures and it is gone. The second one is smaller and dimmer.
    const fire=size*.5, life=.033;
    const offset=w==='doubleBarrel'?(e.seed%2?.013:-.013):0;
    const lit=(tile:number,across:number,seconds:number,alpha:number,glow:number)=>{
      const p=fx.emit(tile,pos,feel.tint,across,seconds,alpha,glow);
      p.pos.addScaledVector(side,offset);
      // It hangs on the muzzle of someone who runs.
      if(carry)p.vel.set(carry[0],carry[1],carry[2]);
      return p;
    };
    const star=lit(TILE.star+(r.next()*8|0),fire,life,1,7);
    star.pos.addScaledVector(dir,.02+fire*.06);star.growth=-fire*.55;
    const tongue=lit(TILE.tongue+(r.next()*4|0),fire*.72,life,1,6);
    tongue.along.copy(dir);tongue.long=fire*feel.flame*1.25;
    lit(TILE.glow,fire*2.2,life,.16,2).pos.addScaledVector(dir,fire*.2);
    for(let i=0;i<feel.jets;i++) {
      const jet=lit(TILE.jet+(r.next()*4|0),fire*.26,life,1,6);
      jet.pos.addScaledVector(dir,w==='revolver'?-.153:-.05);
      jet.along.copy(side).multiplyScalar(i%2?-1:1).addScaledVector(dir,w==='revolver'?.15:-.3);
      jet.along.y+=.16+r.next()*.2;jet.along.normalize();
      jet.long=fire*(w==='revolver'?.5:.72);
    }
    // Burning grains of powder, flung out in a cone and dropping.
    for(let i=0,n=Math.round((this.low?2:3)+feel.flash*(quick?3:9));i<n;i++) {
      const grain=fx.emit(TILE.streak,pos,0xffa94a,.004+r.next()*.005,.05+r.next()*r.next()*.26,1,5);
      const speed=6+r.next()*12;
      grain.vel.copy(dir).multiplyScalar(speed).addScaledVector(side,r.signed()*speed*.4);
      grain.vel.y+=r.signed()*speed*.34;grain.stretch=.007;grain.pos.addScaledVector(dir,.15+r.next()*.3);grain.drag=5;grain.gravity=7;
    }
    // A little above the barrel and towards the shooter: hands, sleeves and cheek catch it, not only what is down range.
    const at=this.position;
    for(let i=0;i<3;i++)at[i]=pos[i]+e.direction[i]*.06;
    at[1]+=.16;
    // Pale, and over almost with the picture it came in: a room that stays orange for a tenth of a second looks like a lamp.
    // In the blacked-out reading room the shooter is close enough to
    // light every face round him. Keep the spark, cap the exposed spill.
    const quiet=this.ctx.level?.mission.id==='12-quiet-floor';
    this.light(at,0xffcf9e,60*feel.flash**.7*(looted?.6:1),5.5+feel.flash*5,quick?.05:.058,true,quiet?2.2:Infinity);
    const inside=this.ctx.world.raycast(pos,up,4.2)?.building;
    const confined=inside!==undefined&&inside>=0;
    for (let i=0;i<feel.smoke+(confined?2:0);i++) {
      const puff=fx.emit(TILE.smoke,pos,w==='grenadeLauncher'?0x9c9486:0xa3a19b,.08+size*.12,.35+r.next()*.5+feel.flash*.5,big?.3:.15);
      puff.growth=.2+feel.flash*.8+r.next()*.25;
      puff.vel.copy(dir).multiplyScalar(1.6+i*1.5+feel.flash*2).addScaledVector(side,r.signed()*(big?1.9:.7));
      puff.vel.y+=.3+r.next()*.4;
      puff.drag=4.6;puff.gravity=-.4;
      if(confined){puff.life*=1.5;puff.wind=.027;puff.drag=5;puff.gravity=-.12;puff.growth*=1.2;}
    }
    if (w==='firework') this.spray(pos,up,0xff9a35,12,2,4);
    if (!this.low) fx.emit(HEAT,pos,0xffffff,.2+size*.3,.2+size*.24).vel.y=.27;
    if (big&&!looted) this.blastGround(pos,feel.flash);
    // Heavy rounds draw a line to where they go. The belt shows every third.
    if (w==='fiftyCal'||w==='battleRifle'&&eventSeed(e.seed)%3===0||w==='beltFed'&&eventSeed(e.seed)%3===0||looted) {
      const reach=Math.min(120,this.ctx.world.raycast(e.origin,e.direction,120)?.distance??120);
      const heavy=w==='fiftyCal',tracer=fx.emit(TILE.streak,pos,heavy?0xffe2a8:0xffc060,heavy?.075:.04,Math.max(.03,reach/330),1,7);
      tracer.vel.copy(dir).multiplyScalar(330);
      tracer.pos.addScaledVector(dir,1.5);
      tracer.stretch=heavy?.026:.016;
    }
  }

  private readonly ahead=new T.Vector3();

  /** The blast of a big muzzle beats the ground below it: dust skids away, water jumps, leaves and grass fly up. */
  private blastGround(pos: Vec3, power: number) {
    const ground=this.ctx.world.raycast(pos,down,2.1);
    if(!ground||ground.normal[1]<.5)return;
    const s=ground.surface,fx=this.particles,r=fx.random,inWet=s==='water'||s==='mud'||this.ctx.environment.wetness>.5;
    const loose=s==='dirt'||s==='grass'||s==='foliage';
    const near=1-ground.distance/2.4,tint=inWet?0xb4bcc0:TINT[s];
    const skirt=fx.emit(TILE.skirt+(r.next()*2|0),ground.point,tint,.5,.34,(loose?.5:.34)*(.5+near));
    skirt.flat=true;skirt.pos.y+=.03;skirt.pos.addScaledVector(this.ahead,.5);skirt.growth=2.4*power;
    for(let i=0,n=this.low?2:loose?6:4;i<n;i++) {
      const a=r.next()*6.283,puff=fx.emit(TILE.smoke,ground.point,tint,.2,.35+r.next()*.4,(inWet?.12:loose?.42:.26)*(.5+near));
      puff.pos.y+=.08;puff.vel.set(Math.cos(a)*3.4,.5+r.next()*.5,Math.sin(a)*3.4).addScaledVector(this.ahead,1.6).multiplyScalar(power*.8);
      puff.drag=4;puff.growth=.7+r.next()*.6;
    }
    if(loose)for(let i=0,n=this.low?4:9;i<n;i++) {
      const a=r.next()*6.283,leaf=fx.emit(TILE.flake,ground.point,i%3?0x7a6a3c:0x5d6b34,.1+r.next()*.1,.7+r.next()*.6,1);
      leaf.pos.x+=Math.cos(a)*.5;leaf.pos.z+=Math.sin(a)*.5;
      leaf.vel.set(Math.cos(a)*2,1.3+r.next()*1.6,Math.sin(a)*2);leaf.drag=2.2;leaf.gravity=3.4;leaf.wind=.8;leaf.spin=r.signed()*7;
    } else if(inWet)this.spray(ground.point,up,0xc7d3d8,this.low?5:12,2.2);
  }

  targetScale() { return this.impactTime>0?this.response:1; }

  private spray(pos: Vec3, normal: Vec3, color: number, count: number, speed: number, glow=0, trail=.026) {
    const fx=this.particles, r=fx.random;
    for (let i=0;i<count;i++) {
      const p=fx.emit(9,pos,color,.01+r.next()*.025,.15+r.next()*.47,1,glow);
      p.vel.set(normal[0]+r.signed(),normal[1]+r.signed()*.85+.43,normal[2]+r.signed())
        .multiplyScalar(speed*(.36+r.next()));
      p.stretch=glow?trail:.009;
      p.gravity=9.81;
      p.drag=1.85;
    }
  }

  impact(e: EventOf<'impact'>,contact?:EventOf<'soldierHit'>) {
    // Reproject the quantized contact onto the actual panel without skipping through a thin wall.
    // Armor is animated, and is not part of the static world query.
    const gear=!!contact||e.surface==='plate'||e.surface==='mail'||e.surface==='flesh'||e.surface==='cloth';
    const o=this.position,d=this.direction;
    for(let i=0;i<3;i++){o[i]=e.position[i]+e.normal[i]*.115;d[i]=-e.normal[i];}
    const h=gear?null:this.ctx.world.raycast(o,d,.27);
    const n=h?.normal??e.normal,s=h?.surface??e.surface;
    let pos=h?.point??e.position;
    // Hit tests use the soldier's centre plane. Put the strike on the visible
    // face of the moving equipment, rather than behind the first layer of depth.
    if(gear && s!=='flesh' && s!=='cloth'){
      const pose=contact&&soldierPose(this.ctx,contact.soldier);
      const anchor=contact?.part==='head'?pose?.head:pose?.chest;
      const reach=s==='wood'?.43:contact?.part==='head'?.155:.236;
      for(let i=0;i<3;i++)o[i]=e.position[i]+n[i]*reach;
      if(anchor)o[1]+=(anchor[1]-e.position[1])*(contact?.part==='head'?.62:.21);
      pos=o;
    }
    const fx=this.particles,r=fx.random,seed=eventSeed(e.seed);
    r.seed=seed;
    const color=TINT[s], scale=Math.max(.45,Math.min(1.6,Math.sqrt(e.energy/80)*this.targetScale()));
    if (s==='flesh') {
      // The hit that follows knows the limb and draws it.
      if(contact)return;
      this.vector.fromArray(n).negate().toArray(this.direction);
      this.wounds.spray(pos,this.direction,seed,scale);
      return;
    }
    const hard=s==='metal'||s==='plate'||s==='mail';
    const wet=s==='water'||s==='mud';
    const soft=s==='cloth'||s==='carpet'||s==='foliage'||s==='grass';
    if (hard) {
      // Sparks say that it did not go through. Mist says that it did. The player must never have to guess.
      const armour=s==='plate'||s==='mail',held=armour&&contact?.armor!=='pierce';
      // Ten pellets on one breastplate are one clang. The rest only add their sparks.
      const first=!contact||this.lastClang!==contact.soldier;
      if(contact)this.lastClang=contact.soldier;
      this.clang(pos,n,held?1:armour?.3:.55*scale,s==='mail'?0xffa04a:0xffbe78,first);
      if(s==='mail')for(let i=0;i<(this.low?3:7);i++) {
        // Broken rings.
        const ring=fx.emit(TILE.flake,pos,0x9a9c9c,.05+r.next()*.04,.5+r.next()*.3,1);
        ring.vel.set(n[0]*2+r.signed()*2.4,1+r.next()*2,n[2]*2+r.signed()*2.4);ring.gravity=9.81;ring.spin=r.signed()*20;
      }
      if (held&&first) {
        const streak=fx.emit(TILE.streak,pos,0xffc470,.012,.1,1,6);
        streak.vel.copy(this.lastDirection).reflect(this.vector.fromArray(n).normalize());
        if (streak.vel.lengthSq()<.1) streak.vel.fromArray(n);
        streak.vel.y+=.32;
        streak.vel.multiplyScalar(34);
        streak.stretch=.018;
      }
    } else if (wet) {
      this.spray(pos,up,color,this.low?10:24,3.7);
      if (s==='mud')fx.mark(pos,n,15,0x593a26,.22*scale,.78,h);
      if (s==='water') {
        const wave=fx.emit(10,pos,color,.14,.89,.56);
        wave.flat=true; wave.growth=2; wave.pos.y+=.025;
      }
    } else if (soft || s==='snow') {
      this.spray(pos,n,color,8,1.18);
      if(s==='cloth'||s==='carpet') {
        const fluff=fx.emit(TILE.thread+(seed&1),pos,color,.16,.5,.9);
        fluff.vel.fromArray(n).multiplyScalar(1.3);fluff.growth=.55;fluff.gravity=1.4;fluff.drag=3;fluff.wind=.5;
      }
    } else {
      this.debris.burst(pos,n,s,seed,this.low?4:9,(s==='wood'?.059:s==='glass'?.101:.048)*scale);
    }
    if(h && !wet && !soft && s!=='glass' && s!=='plate' && s!=='mail')
      fx.mark(pos,n,14,hard?0x292422:0x271a11,.047*scale,.92,h);
    if(s==='wood'&&!h) {
      this.tell('shield',pos,scale);
      // A shield: splinters in the grain, a burst of paint, dust out of the leather.
      this.debris.burst(pos,n,'wood',seed^197,this.low?6:12,.143);
      const crack=fx.emit(TILE.splinter+(seed&1),pos,0xc99a63,.35,.24,1);
      crack.growth=1.5;crack.vel.fromArray(n).multiplyScalar(1.4);
      for(let i=0;i<(this.low?4:10);i++) {
        const flake=fx.emit(TILE.flake,pos,i%3?0xb38a5c:0x8e2f26,.07+r.next()*.08,.5+r.next()*.4,1);
        flake.vel.set(n[0]*2.4+r.signed()*2.6,.6+r.next()*2.4,n[2]*2.4+r.signed()*2.6);flake.gravity=8;flake.drag=1.4;flake.spin=r.signed()*14;
      }
      if(contact){
        const fragment=this.vector.fromArray(n).multiplyScalar(1.23);
        fragment.x+=r.signed()*1.55;fragment.y+=.87;
        this.debris.burst(pos,fragment.toArray(this.direction),'wood',seed,3,.28);
      }
      const chips=fx.emit(2,pos,0xb68c58,.21,.86,.64);
      chips.vel.fromArray(n).multiplyScalar(.86); chips.growth=.85;
    }
    // Rain has washed the dust out of everything. What a bullet throws up then is water.
    const damp=this.damp();
    if(damp>.4&&!wet&&!hard)this.spray(pos,n,0xb4c0c6,this.low?3:7,1.9);
    const p=fx.emit(seed%4,pos,color,.105,hard?.2:.42,(hard?.26:.61)*(1-damp*.8));
    p.vel.fromArray(n).multiplyScalar(1.6);
    if(s==='plate'||s==='mail'){p.life=0;return;}
    p.vel.y+=wet?1.7:.52;
    p.drag=2.3;
    p.growth=scale*(s==='wood'?.56:.72);
    if(s==='drywall'||s==='stucco'||s==='wood'){
      p.life=.7;p.wind=.3;p.growth*=1.3;
      const fan=fx.emit((seed+1)%4,pos,color,.15,.55,.45*(1-damp*.8));
      fan.vel.fromArray(n).multiplyScalar(2.7);
      fan.vel.x+=r.signed()*1.5;fan.vel.z+=r.signed()*1.5;
      fan.drag=2.3;fan.growth=1;fan.wind=.3;
    }
  }

  private sparks=0;
  private lastClang=-1;
  /** Steel that holds: a white star, a ring, a half ball of sparks that skip over the ground, and pale dust. `force` 1 is a full stop. */
  private clang(pos:Vec3,n:Vec3,force:number,tint:number,first=true) {
    const fx=this.particles,r=fx.random;
    if(first) {
    this.tell('steel',pos,force);
    const flash=fx.emit(TILE.burst,pos,0xffffff,.5+.6*force,.05,1,7);
    flash.pos.addScaledVector(this.vector.fromArray(n),.05);
    const glint=fx.emit(TILE.glint,pos,0xffffff,.9*force,.066,1,6);glint.angle=r.signed()*.3;
    // One faint ring of air. It is felt more than seen.
    if(force>.9){const ring=fx.emit(TILE.ring,pos,0xffe9c4,.12,.09,.16*force,1.4);ring.growth=.95*force;}
    }
    // A load of shot strikes in one frame. Its pellets share one budget.
    const n1=Math.min(this.sparks,Math.round((this.low?22:62)*force*(first?1:.16)));
    this.sparks-=n1;
    const floor=this.ctx.world.floorBelow?.(pos[0],pos[2],pos[1])??this.ctx.world.groundHeight(pos[0],pos[2]);
    for(let i=0;i<n1;i++) {
      const p=fx.emit(TILE.streak,pos,i%4?tint:0xffffff,.012+r.next()*.014,.16+r.next()*r.next()*.62,1,6.5);
      const speed=3+r.next()*9;
      p.vel.set(n[0]*.75+r.signed(),n[1]+r.signed()*.8+.3,n[2]*.75+r.signed()).normalize().multiplyScalar(speed);
      p.stretch=.016;p.gravity=9.81;p.drag=1.5;p.floor=floor+.012;
    }
    if(!first)return;
    const dust=fx.emit(TILE.smoke,pos,0xc9c2b4,.14,.5,.42*force);
    dust.vel.fromArray(n).multiplyScalar(1.3);dust.vel.y+=.3;dust.growth=.9;dust.drag=3;
    this.light(pos,0xffc987,14*force,3.4,.07,true);
  }

  breakPanel(pos:Vec3,impulse:Vec3,surface:EventOf<'impact'>['surface'],seed:number) {
    const wood=surface==='wood';
    const glass=surface==='glass', plaster=surface==='stucco'||surface==='drywall';
    this.debris.burst(pos,impulse,surface,seed,wood?(this.low?23:46):glass?17:21,wood?.156:glass?.068:.123);
    const fx=this.particles,r=fx.random;
    r.seed=seed;
    if(glass)return;
    const strength=1-this.damp()*.8,force=Math.min(7,Math.hypot(...impulse))||1;
    for(let i=0,count=this.low?4:7;i<count;i++) {
      const tint=i%3===0?TINT[surface]:wood?(i%2?0xb09a78:0xc4b698):plaster?(i%2?0xbcb7ac:0xd8d1c4):surface==='brick'?(i%2?0xb0836a:0xb8a593):(i%2?0x89887f:0xb8b1a3);
      const k=.31*force/(Math.hypot(...impulse)||1);
      this.haze.puff(pos,[impulse[0]*k+r.signed()*2.6,impulse[1]*k+.3+r.next()*1.1,impulse[2]*k+r.signed()*2.6],.3+r.next()*.4,.7+r.next()*.7,tint,.5*strength,1.2+r.next()*1.1,2.1);
    }
  }

  explosion(e: EventOf<'explosion'>) {
    const {kind,position:pos}=e;
    const radius=Math.min(10,Math.max(1,e.radius));
    const fx=this.particles, r=fx.random;
    r.seed=eventSeed(e.seed);
    if(kind==='firework'||kind==='firePot'||kind==='propane')this.seats.burst(pos,this.tick);
    if (kind==='firework') {
      const tint=festival[Math.floor(r.next()*festival.length)];
      // Keep the stars bright in the sky. Only the few metres under a shell catch its colour.
      // The same exposure bound as a blast keeps an eye adapted to the night from whitening the whole bowl.
      this.light(pos,tint,2600,12,.64,false,200);
      const flash=fx.emit(TILE.glow,pos,0xfff1d3,9,.17,1,3.4);
      flash.wide=true;
      const n=this.low?90:202;
      for (let i=0;i<n;i++) {
        const y=1-2*(i+.5)/n, a=i*2.39996, h=Math.sqrt(1-y*y);
        const shell=i%3===0;
        const p=fx.emit(8,pos,shell?0xffce73:tint,.36+r.next()*.24,1.4+r.next()*.98,1,11,shell?.14:0);
        p.vel.set(Math.cos(a)*h,y,Math.sin(a)*h).multiplyScalar(19+r.signed()*1.5);
        p.gravity=6.8; p.drag=.86;
        const tail=fx.emit(9,pos,shell?0xffb358:tint,.078,1.65+r.next()*.71,.94,6,shell?.14:0);
        tail.vel.copy(p.vel); tail.gravity=p.gravity; tail.drag=p.drag; tail.stretch=.255;
        if (i%8===0) {
          // Slow, trailing gold stars fall below the outer peony.
          const star=fx.emit(9,pos,0xffad43,.071,2.72,.89,4,.12);
          star.vel.copy(p.vel).multiplyScalar(1.07);
          star.gravity=9; star.drag=.92; star.stretch=.42;
        }
      }
      for (let i=0;i<6;i++) {
        const p=fx.emit(i%4,pos,0x98899b,2,5,.11);
        p.growth=14; p.vel.set(r.signed()*2,r.signed()*2,r.signed()*2);
      }
      return;
    }
    const stone=kind==='boulder', gas=kind==='propane', petrol=gas||kind==='firePot', stick=kind==='dynamite';
    const base=this.position;
    base[0]=pos[0];base[2]=pos[2];base[1]=pos[1]+.15;
    const floor=this.ctx.world.raycast(base,down,radius+1);
    base[1]=floor?.point[1]??pos[1];
    const surface=floor?.surface??'concrete', wet=surface==='water';
    const soil=surface==='dirt'||surface==='mud'||surface==='grass'||surface==='foliage';
    // Fresh earth is far darker than what lies on top of it. Paving goes up as grey dust.
    const damp=this.damp(),dry=1-damp*.85;
    // At night less than half of it shows: pale paving dust stood before the fires like wet plaster.
    const shows=1-.58*night(this.ctx);
    const earth=dimmed(soil?(damp>.4?0x2a251f:0x37322c):wet?0xa9b6ba:surface==='asphalt'?0x625d56:surface==='brick'?0x7d5342:0x8d8578,shows);
    const pale=dimmed(soil?0x6a6055:wet?0xc3ced1:surface==='asphalt'?0x77726a:surface==='brick'?0x9a705a:0xaaa294,shows);
    const low=this.low, off=this.vector.fromArray(pos).distanceTo(this.ctx.camera.position);
    const seed=eventSeed(e.seed);
    // Half the height of the picture. A stick or a shell throws earth sixteen metres up, a hand grenade eight.
    const size=radius*(petrol?1.45:stick?2:stone?1.25:1.15)*(soil||wet||petrol?1:.7);

    // 1. The lamp lights the street. Cap the additive sprites by their distance so a close blast leaves the street readable.
    const lamp:Vec3=[base[0],base[1]+1.2+radius*.45,base[2]];
    if(!stone) {
      this.light(lamp,petrol?0xffd9a6:0xfff1dc,size*(petrol?420:520),12+radius*4,petrol?.2:.13,false,size*10);
      const flash=fx.emit(TILE.glow,pos,0xfff3df,Math.min(size*(petrol?2.6:2.2),off*.82)*(.35+.65*this.glare),.05,1,4);
      flash.nearer=Math.min(2.5,off*.08);flash.wide=true;flash.pos.y+=Math.min(radius*.3,off*.12);
      const star=fx.emit(TILE.burst,pos,0xffffff,Math.min(size*.8,off*.32),.034,1,7);
      star.nearer=Math.min(1.5,off*.06);
      this.spray(pos,up,0xffb765,low?8:26,petrol?9:15,5,.016);
    }

    // 2. What goes up.
    if(petrol) {
      this.bursts.spawn('fire',base,size,0x4b4138,seed,1);
      this.light(lamp,0xff8a35,size*300,10+radius*3.4,.95);
      // Burning drops, thrown wide, that go out on the way down.
      for(let i=0,n=low?8:26;i<n;i++) {
        const a=r.next()*6.283,drop=fx.emit(TILE.streak,pos,0xff9a3c,.05+r.next()*.07,.7+r.next()*.9,1,5);
        const out=radius*(.7+r.next()*1.5);
        drop.vel.set(Math.cos(a)*out,4+r.next()*radius*1.5,Math.sin(a)*out);
        drop.gravity=9.81;drop.drag=.5;drop.stretch=.05;drop.floor=base[1]+.03;
      }
      if(soil)this.bursts.spawn('earth',base,size*.55,earth,seed>>>3,0);
      this.ignite(base,Math.max(.3,radius*(gas?.2:.24)),gas?26:15,seed,false);
    } else {
      // Twice: a wide faint one, slower, is the soft dark cloud around the jets.
      if(!low&&damp<.4)this.bursts.spawn('earth',base,size*1.4,earth,seed^3,0,.42,.07);
      this.bursts.spawn('earth',base,size,earth,seed,stone?0:1);
    }

    // 3. The pressure runs over the ground ahead of everything: a thin ring, then dust torn off in its wake.
    const ring=fx.emit(TILE.wave,base,pale,.4,.3,stone?.25:.5);
    ring.pos.y+=.05;ring.growth=radius*6.4;ring.flat=true;
    for(let i=0,n=Math.round((low?8:16)*(.35+.65*dry));i<n;i++) {
      const a=(i+r.next())*6.283/n,reach=radius*(5+r.next()*4)*(stone?.6:1);
      const puff=this.haze.puff([base[0]+Math.cos(a)*radius*.35,base[1]+.2,base[2]+Math.sin(a)*radius*.35],[Math.cos(a)*reach,.3+r.next()*.8,Math.sin(a)*reach],.5,.45+r.next()*.55,pale,.42*dry,radius*(.4+r.next()*.35),2.8);
      puff.drag=4;
    }
    // On wet ground the water jumps instead: a crown, drops, and mud.
    if(damp>.3||wet)for(let i=0,n=Math.round((low?8:22)*Math.max(damp,wet?1:0));i<n;i++) {
      const a=r.next()*6.283,jet=fx.emit(i%3?TILE.drops+(i&1):TILE.spray+(i&3),base,i%4?0xaab6bc:earth,.25+r.next()*.35,.35+r.next()*.4,.7);
      jet.vel.set(Math.cos(a)*(2+r.next()*5),3+r.next()*6,Math.sin(a)*(2+r.next()*5));jet.gravity=11;jet.drag=.8;jet.growth=.5+r.next()*.6;
    }
    if(surface==='grass'||surface==='foliage')for(let i=0,n=low?10:34;i<n;i++) {
      const a=r.next()*6.283,out=radius*(.6+r.next()*1.2),blade=fx.emit(TILE.flake,base,i%3?0x4d5528:0x786a3e,.07+r.next()*.09,1.3+r.next()*1.4,1);
      blade.pos.x+=Math.cos(a)*out;blade.pos.z+=Math.sin(a)*out;blade.pos.y+=.1;
      blade.vel.set(Math.cos(a)*(7+r.next()*5),2+r.next()*4,Math.sin(a)*(7+r.next()*5));
      blade.drag=2.6;blade.gravity=3.2;blade.wind=.8;blade.spin=r.signed()*9;
    }
    if(!low&&off<70) { const bent=fx.emit(HEAT,pos,0xffffff,radius*.8,.2);bent.growth=radius*4.5; }

    // 4. Heavy pieces, and the grains that rain down after them, on the lens too if it is close.
    const heave:Vec3=this.direction;heave[0]=heave[2]=0;heave[1]=stick?9:stone?4.5:6;
    this.debris.burst(base,heave,stone&&!soil?'limestone':soil?'mud':surface,seed,low?14:34,stone?.3:stick?.24:.16);
    // Clods and stones that outrun the dust, each one sharp to the eye.
    // From far off they are drawn larger than they are, or a shell at forty metres would be a cloud without earth in it.
    const bold=Math.max(1,Math.min(2.6,off/17));
    if(!petrol)for(let i=0,n=low?10:34;i<n;i++) {
      // Sprays of grains. Half of them are the spike: straight up, ahead of everything.
      const a=r.next()*6.283,spike=i%2===0,out=size*(spike?.22*r.next():.5+.9*r.next()),spray=fx.emit(TILE.grains+(r.next()*4|0),base,earth,size*(.10+.10*r.next())*Math.sqrt(bold),1.4+r.next()*1.1,1,0,r.next()*.03);
      spray.vel.set(Math.cos(a)*out,(spike?28+34*r.next():13+20*r.next())*Math.sqrt(size/8),Math.sin(a)*out);
      spray.growth=size*(spike?.32:.6);spray.gravity=9.81;spray.drag=1.05;spray.spin=r.signed()*.8;spray.nearer=size*.24;
    }
    for(let i=0,n=low?16:petrol?22:70;i<n;i++) {
      const a=r.next()*6.283,lift=r.next()**.7,clod=fx.emit(TILE.lump+(r.next()*4|0),base,i%4?earth:pale,(.05+r.next()**3*.24)*bold,1.5+r.next()*1.1,1);
      const out=radius*(.35+r.next()*1.5)*(1.25-lift*.6);
      clod.pos.y+=.2;clod.vel.set(Math.cos(a)*out,(7+21*lift)*Math.sqrt(size/8),Math.sin(a)*out);
      clod.gravity=9.81;clod.drag=.8;clod.spin=r.signed()*12;clod.floor=base[1]+.03;clod.nearer=size*.24;
    }
    if(!petrol)for(let i=0,n=low?12:44;i<n;i++) {
      const a=r.next()*6.283,out=Math.sqrt(r.next())*size*1.1;
      const grain=fx.emit(TILE.lump+(r.next()*4|0),base,earth,.04+r.next()*.09,.9+r.next()*.5,1,0,.75+r.next()*1.1);
      grain.pos.x+=Math.cos(a)*out;grain.pos.z+=Math.sin(a)*out;grain.pos.y+=size*(.5+r.next()*.7);
      grain.vel.set(Math.cos(a)*1.5,-3-r.next()*4,Math.sin(a)*1.5);
      grain.gravity=9.81;grain.stretch=.014;grain.floor=base[1]+.02;
    }

    // 5. What stays, for a moment: torn, driven off by the wind, and open enough to see through when the next man comes out of it.
    for(let i=0,n=Math.round((low?3:petrol?7:9)*(petrol?1:.3+.7*dry));i<n;i++) {
      const a=r.next()*6.283,out=radius*(.2+r.next()*.5),high=size*(petrol?.35+.8*r.next():.12+.75*r.next());
      const cloud=this.haze.puff([base[0]+Math.cos(a)*out,base[1]+high,base[2]+Math.sin(a)*out],[Math.cos(a)*1.6,petrol?2.2+r.next()*1.4:.7+r.next(),Math.sin(a)*1.6],size*(.3+r.next()*.2),(petrol?1.5:1)+r.next()*(petrol?1.1:.9),petrol?0x2b2520:i%2?pale:earth,(petrol?.6:.46)*(petrol?1:dry),size*(.45+r.next()*.4),1.7);
      cloud.drag=.7;cloud.wind=1;cloud.age=-(petrol?.7:.35)-r.next()*.35;
      // As loose dust, drawn out along the wind, black smoke looked like combed hair.
      if(petrol&&'pot' in cloud){cloud.pot=true;cloud.long=1+r.next()*.2;}
    }
    if(!stone&&floor&&pos[1]-base[1]<radius)fx.mark(floor.point,floor.normal,13,0x160f09,radius*.62,.9,floor);
    // The blow in the chest: the picture jumps up once, before the shaking the camera adds by itself.
    if(!stone&&off<radius*7)this.jolt?.(.03*(1-off/(radius*7)));
  }

  /** Set by the module: moves the picture up by so many radians, in this frame. */
  jolt?:(radians:number)=>void;

  /** 0 dry, 1 in heavy rain. */
  private damp() { return Math.max(Number(this.api?.environment.rain.value??0),this.ctx.environment.wetness>.6?.6:0); }

  /** `column`: sends up a tall black column, as a burning vehicle does. Left out, everything as large as a burning room does. */
  ignite(pos: Vec3, size: number, seconds: number, seed: number, column?: boolean, embers=false, firePower=1, mouth=0) {
    let f: Fire | undefined;
    for (const b of this.fires) {
      if (b.life>0 && (b.pos[0]-pos[0])**2+(b.pos[1]-pos[1])**2+(b.pos[2]-pos[2])**2<.36) { f=b; break; }
    }
    if (!f) {
      f=this.fires[this.fireIndex];
      this.fireIndex=(this.fireIndex+1)%this.fires.length;
      f.seed=seed;
      f.timer=f.step=0;
      f.life=f.shown=0;
    }
    f.pos[0]=pos[0]; f.pos[1]=pos[1]; f.pos[2]=pos[2];
    // In Quiet Hours the one high plume belongs to the overpass. A local
    // blaze may light the street, but only its low smoke follows the wind.
    const low = this.ctx.level?.mission.id === '01-quiet-hours';
    f.size=size;f.column=!low && (column??size>=2.5);f.trail=!low && column===undefined;f.embers=embers;f.mouth=mouth;f.fade=Math.min(1,seconds);
    if (f.lamp) {f.lamp.firePower=firePower;f.lamp.mouth=mouth;}
    f.life=Math.max(f.life,seconds);
  }

  /** The fires of the simulation, each where something is left that burns. See seat.ts. */
  private burning(fires: readonly { position: Vec3; radius: number; ticks: number }[]) {
    const { ctx }=this, army=ctx.snapshot!.soldiers, eye=ctx.camera.position;
    const held=(at: Vec3)=>{
      if (army.engine) for (let i=0;i<army.count;i++)
        if (army.engine[i]===TOWER && army.anim[i]!==DEATH && (army.x[i]-at[0])**2+(army.z[i]-at[2])**2<25) return true;
      return false;
    };
    // More than there is room for would take each other's place in every step. The nearest ones count.
    const room=this.fires.length-(this.low?2:4), far=(p: Vec3)=>(p[0]-eye.x)**2+(p[1]-eye.y)**2+(p[2]-eye.z)**2;
    const list=fires.length>room ? [...fires].sort((a,b)=>far(a.position)-far(b.position)).slice(0,room) : fires;
    for (const f of list) {
      const seat=this.seats.find(ctx.level?.world??null,f.position,f.radius,held);
      // Asked for in every step, so it lasts no longer than the wood under it. Puddles of burning petrol send up no column, however wide.
      if (seat) this.ignite(seat.at,seat.size,.5,this.tick,false,seat.embers,1,seat.mouth);
    }
  }

  /** What lies there and still burns whoever steps on it: coals close to the ground, a lick of flame now and then, bent air over it. */
  private glowing(f: Fire) {
    const fx=this.particles, r=fx.random, a=r.next()*6.283, out=Math.sqrt(r.next())*1.1, at: Vec3=[f.pos[0]+Math.cos(a)*out,f.pos[1]+.06,f.pos[2]+Math.sin(a)*out];
    const coal=fx.emit(TILE.glow,at,0xff5a14,.16+r.next()*.22,.5+r.next()*.5,.8,1.6);
    coal.flat=true;
    if (f.step%2) {
      const lick=fx.emit(TILE.flame+(f.step>>1)%2,[at[0],at[1]+.1,at[2]],0xffb050,.3+r.next()*.22,.4,.85,2);
      lick.vel.y=.5;lick.growth=-.2;lick.wind=.1;
    }
    if (!this.low&&f.step%8===1) { const bent=fx.emit(HEAT,[f.pos[0],f.pos[1]+.6,f.pos[2]],0xffffff,1.5,.6);bent.vel.y=.8; }
  }

  update(dt: number) {
    this.impactTime-=dt;this.sparks=this.low?44:150;this.lastClang=-1;
    const ctx=this.ctx, snap=ctx.snapshot, fx=this.particles,r=fx.random;
    if (snap && snap.tick!==this.tick) {
      this.tick=snap.tick;
      if (snap.fires) this.burning(snap.fires);
      // Sample a bounded set of burning soldiers at 10 Hz. The sim owns ignition and spread.
      if (this.tick%3===0) {
        const army=snap.soldiers;
        let left=this.low?8:20;
        for (let i=0;i<army.count && left>0;i++) {
          if (!(army.flags[i]&4)) continue;
          let gone=0;
          if (army.anim[i]===DEATH) {
            const since=this.dead.get(army.id[i])??this.tick;
            this.dead.set(army.id[i],since);
            gone=(this.tick-since)/DEAD;
            if (gone>=1||gone<0) continue;
          } else this.dead.delete(army.id[i]);
          // Whoever lies burns along the ground, and less and less.
          const down=Math.min(1,gone*5);
          this.position[0]=army.x[i]; this.position[1]=army.y[i]+1-.75*down; this.position[2]=army.z[i];
          if (this.vector.fromArray(this.position).distanceToSquared(ctx.camera.position)>1800) continue;
          left--;
          r.seed=this.tick+army.id[i]*719;
          fx.emit(4+this.tick%2,this.position,0xffc470,1.3*(1-.35*down)*(1-.6*gone),.34,.88,2.5).vel.y=1.3-.6*down;
          const soot=fx.emit(army.id[i]%4,this.position,0x3a342e,.4,.8,.4);
          soot.vel.y=1.61; soot.growth=1.28;
        }
      }
      for (const v of snap.vehicles) if (v.health<=0 && v.kind!=='horse') {
        // A wreck parked cold in the mission setup has already burned out.
        const cold = v.held === 0 && ctx.level?.mission.setup?.some((a) => 'vehicle' in a &&
          a.parked?.health === 0 && a.vehicle === v.kind && typeof a.at !== 'string' &&
          Math.hypot(a.at[0] - v.position[0], a.at[2] - v.position[2]) < 0.2);
        if (!cold) this.ignite(v.position,v.kind==='bus'?3:1.6,.6,v.id,true);
      }
    }
    for (const s of this.lamps) {
      const t=s.age/Math.max(.001,s.life);
      s.power=s.intensity*Math.max(0,1-Math.max(0,t-s.hold)/(1-s.hold))**2;
      if (s.shared) {
        s.strength.candela=s.power*s.factor;
        s.shared.set(s.strength);
      }
      s.age+=dt;
    }
    for (const f of this.fires) {
      if (f.life<=0) {if(f.lamp)f.lamp.candela=0;continue;}
      f.life-=dt; f.timer-=dt;
      // It grows out of what it catches and sinks back into it. Switched on and off it is a lamp.
      const goal=f.size*Math.min(1,Math.max(0,f.life/f.fade*1.5));
      f.shown+=(goal-f.shown)*(1-Math.exp(-dt*(goal<f.shown?9:5)));
      if (f.timer>0) continue;
      const size=f.shown;
      const near=this.vector.fromArray(f.pos).distanceToSquared(ctx.camera.position)<3600;
      f.timer+=near?(this.low?.094:.057):.22;
      r.seed=f.seed+Math.imul(++f.step,133771);
      if (near) {
        // Large ones are drawn by the renderer, with depth and into the windows beside them. See render/flames.ts.
        if(f.embers) this.glowing(f);
        else if(size<BODY||!this.api?.render.flames) {
          const fire=fx.emit(4+f.step%2,f.pos,0xffc765,(f.mouth?.85:1.44)*size,.54,.79,size>=1.2?3.4:1.9);
          const wide=f.mouth?f.mouth*.4:size*.46;
          fire.pos.x+=r.signed()*wide;
          fire.pos.z+=r.signed()*wide;
          fire.pos.y+=size*.38;
          fire.vel.y=size*1.36; fire.wind=.12;
          fire.growth=-.61*size;
        }
        if(!f.embers||f.step%4===0) {
          const ember=fx.emit(9,f.pos,0xff9132,.028,1.14,.94,5);
          ember.vel.set(r.signed()*size,2+r.next()*4,r.signed()*size);
          ember.wind=.56; ember.stretch=.016;
        }
      }
      if(f.lamp){
        f.lamp.position.fromArray(f.pos);f.lamp.position.y+=.72*size;
        // From 1.2 m on the renderer makes one large breathing light with a shadow of it. See render/fires.ts.
        f.lamp.radius=4+size*3.3;f.lamp.fire=f.embers?0:size;
        f.lamp.candela=near||size>=1.2?520*size*size*this.hearth:0;
      }
      if (!near || f.step%3===0) {
        // Only a burning vehicle sends up a column. A puddle of petrol makes a little dark smoke that the wind takes.
        const tall=f.column;
        if (tall && f.step%(near?12:3)===0) {
          const lob=this.plumes.spawn(f.pos,size*(3.2+r.next()),13,0x4c4742,.08,f.step+Math.floor(r.next()*4),.97,7);
          lob.rise=2.5+size*.82;
          lob.pos.y+=size*.1;
          lob.pos.x+=size*r.signed()*.42;
        }
        if(!tall) {
          if(near&&f.step%6===0)this.haze.puff([f.pos[0]+r.signed()*size*.3,f.pos[1]+size*.9,f.pos[2]+r.signed()*size*.3],[r.signed()*.5,2.6+size*.5+r.next(),r.signed()*.5],.2+size*.14,2.1+r.next()*1.3,0x2f2a26,.2,1.3+size*.9,2.6).drag=.16;
          // The trail of a camp fire, seen from far.
          else if(!near&&f.trail) { const p=fx.emit(f.step%4,f.pos,0x4a443e,size,6,.36);p.pos.y+=size;p.vel.set(r.signed()*.3,2+size*.5,r.signed()*.3);p.growth=size*3;p.wind=.8;p.drag=.06; }
          continue;
        }
        const p=fx.emit(f.step%4,f.pos,0x514d48,size*2,14,.49);
        p.pos.y+=size*1.7;
        p.vel.set(r.signed()*.41,2.5+size*.82,r.signed()*.42);
        p.growth=size*(tall?7:4); p.wind=tall?.76:.85; p.drag=.055;
        p.spin*=.42;
      }
    }
    this.wounds.update(dt);
    this.plumes.update(dt);
    this.bursts.update(dt);
    this.haze.update(dt);
    this.drops.update(dt);
    fx.update(dt,ctx);
    this.debris.update(dt);
  }
}

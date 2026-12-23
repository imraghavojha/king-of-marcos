import * as T from 'three/webgpu';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { SIGNATURES, type Signature } from './signatures.ts';
import { Debris, TINT } from './debris.ts';
import { lighting, type Lamp } from './lighting.ts';
import { Plumes } from './plumes.ts';
import { Particles } from './particles.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';

export type EventOf<K extends SimEvent['type']> = Extract<SimEvent,{type:K}>;
const up: Vec3=[0,1,0];
const blackPowder: Vec3=[0,2,0];
const festival=[0xff3159,0x59ffbf,0x549eff,0xffbb44,0xf75bff,0xfcf3cf];

class Fire {
  pos: Vec3=[0,0,0];
  seed=0; life=0; size=1; timer=0; step=0;
}

class Pulse {
  lamp=new T.PointLight(0xffbb68,0,8,2);
  shared?:Lamp;
  strength={candela:0};
  factor=1;
  age=0;
  life=0;
  intensity=0;
}

export function eventSeed(x: number) { return (x%1 ? x*4294967296 : x)>>>0; }

export class Effects {
  readonly plumes: Plumes;
  readonly particles: Particles;
  private readonly api;
  private readonly flash={position:up,color:0,candela:0,radius:0};
  readonly debris: Debris;
  private readonly ctx: ClientContext;
  private readonly lamps: Pulse[];
  private readonly fires: Fire[];
  private readonly position: Vec3 = [0,0,0];
  private readonly direction: Vec3 = [0,0,0];
  private readonly vector = new T.Vector3();
  private readonly low: boolean;
  private fireIndex=0;
  private tick=-1;
  private readonly lastDirection=new T.Vector3();

  constructor(ctx: ClientContext) {
    this.ctx=ctx;
    this.low=ctx.tier==='low';
    this.api=lighting(ctx);
    this.plumes=new Plumes(ctx);
    this.particles=new Particles(ctx);
    this.debris=new Debris(ctx);
    this.fires=Array.from({length:this.low?8:22},()=>new Fire());
    this.lamps=Array.from({length:this.low?2:4},()=>new Pulse());
    for (const slot of this.lamps) {
      if (this.api) slot.shared=this.api.render.lights.add(this.flash);
      else ctx.scene.add(slot.lamp);
    }
  }

  light(pos: Vec3, color: number, power: number, radius: number, life: number) {
    let slot=this.lamps[0];
    for (const s of this.lamps) if (s.lamp.intensity<slot.lamp.intensity) slot=s;
    if (slot.lamp.intensity>power) return;
    slot.lamp.position.fromArray(pos);
    slot.lamp.color.setHex(color);
    slot.lamp.intensity=slot.intensity=power;
    slot.lamp.distance=radius;
    if (slot.shared) {
      slot.factor=life<.1?1050:power>300?540:23;
      const flash=this.flash;
      flash.position=pos;flash.color=color;flash.radius=radius;flash.candela=power*slot.factor;
      slot.shared.set(flash);
    }
    slot.age=0; slot.life=life;
  }

  readonly reports=new Set<(shot:EventOf<'shot'>, signature:Signature, looted:boolean)=>void>();
  private impactTime=0;
  private response=1;
  private readonly lateral=new T.Vector3();

  shot(e: EventOf<'shot'>, pos: Vec3, looted=false) {
    const w=e.weapon, spec=WEAPON_STATS[w], feel=SIGNATURES[w];
    const fx=this.particles, r=fx.random;
    this.lastDirection.fromArray(e.direction);
    this.response=feel.impact;
    this.impactTime=.075;
    for (const listener of this.reports) listener(e,feel,looted);
    r.seed=eventSeed(e.seed);
    if (!feel.flash) {
      if (w==='dynamite') this.spray(pos,up,0xffb030,9,1.3,4);
      if (w==='crossbow') this.spray(pos,e.direction,0xb49664,3,1.32);
      return;
    }
    const size=feel.flash;
    const radius=looted?.74:1;
    const side=this.lateral.set(-e.direction[2],0,e.direction[0]).normalize();
    const offset=w==='doubleBarrel'?(e.seed%2?.013:-.013):0;
    const p=fx.emit(w==='carbine'||w==='pistol'||w==='leverAction'?7:6,pos,feel.tint,size,
      spec.rpm>450?.029:w==='fiftyCal'?.071:.047,1,5.8);
    p.pos.addScaledVector(this.lastDirection,size*.21).addScaledVector(side,offset);
    fx.emit(8,pos,feel.tint,size*2.1,.052,.67,2.8);
    this.light(pos,feel.tint,51*size*radius,3+size*5,.042+size*.055);
    if (w==='fiftyCal'||w==='revolver') {
      for (let sign=-1;sign<=1;sign+=2) {
        const jet=fx.emit(7,pos,feel.tint,size*.66,.057,.94,4);
        jet.pos.addScaledVector(this.lastDirection,w==='revolver'?-.153:-.056);
        jet.vel.copy(side).multiplyScalar(sign*(w==='revolver'?2:9));
        jet.stretch=.091;
      }
    }
    for (let i=0;i<feel.smoke;i++) {
      const puff=fx.emit(i%4,pos,w==='grenadeLauncher'?0xaca292:0xc1bdb3,.077,.48+r.next()*.71+size*.4,.18);
      puff.growth=.3+size*.85+r.next()*.29;
      puff.vel.copy(this.lastDirection).multiplyScalar(.94+i*.94);
      if (w==='fiftyCal'||spec.pellets>1) puff.vel.addScaledVector(side,r.signed()*3.6);
      puff.vel.y+=.41;
      puff.drag=3.6;
      puff.gravity=-.46;
    }
    if (w==='firework') this.spray(pos,up,0xff9a35,12,2,4);
    if (!this.low) fx.emit(16,pos,0xffffff,.17+size*.35,.24+size*.29).vel.y=.27;
    if (w==='fiftyCal' || (spec.rpm>=450 && eventSeed(e.seed)%(w==='beltFed'?4:8)===1) || looted) {
      const tracer=fx.emit(9,pos,0xffda84,w==='fiftyCal'?.038:.021,.088,1,5);
      tracer.vel.copy(this.lastDirection).multiplyScalar(410);
      tracer.pos.addScaledVector(this.lastDirection,2.5);
      tracer.stretch=.009;
    }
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

  blood(pos: Vec3, impulse: Vec3, seed: number) {
    const fx=this.particles;
    fx.random.seed=eventSeed(seed);
    const d=this.vector.fromArray(impulse).normalize().toArray(this.direction);
    const scale=this.targetScale();
    this.spray(pos,d,0x8e0911,Math.round((this.low?8:20)*scale),3*scale);
    const mist=fx.emit(0,pos,0x840910,.21,.42,.82);
    mist.vel.fromArray(d).multiplyScalar(2);
    mist.growth=.69*scale;
    mist.gravity=3;
    const hit=this.ctx.world.raycast(pos,d,4.5);
    if (hit) fx.mark(hit.point,hit.normal,12,0x640908,.46);
    else {
      const end=this.position;
      end[0]=pos[0]+d[0]*1.3; end[2]=pos[2]+d[2]*1.3;
      end[1]=this.ctx.world.groundHeight(end[0],end[2]);
      fx.mark(end,up,12,0x63090b,.46);
    }
  }

  impact(e: EventOf<'impact'>) {
    const {position:pos,surface:s,normal:n}=e;
    const fx=this.particles,r=fx.random,seed=eventSeed(e.seed);
    r.seed=seed;
    const color=TINT[s], scale=Math.max(.45,Math.min(1.6,Math.sqrt(e.energy/80)*this.targetScale()));
    if (s==='flesh') {
      this.vector.fromArray(n).negate().toArray(this.direction);
      this.blood(pos,this.direction,seed);
      return;
    }
    const hard=s==='metal'||s==='plate'||s==='mail';
    const wet=s==='water'||s==='mud';
    const soft=s==='cloth'||s==='carpet'||s==='foliage'||s==='grass';
    if (hard) {
      this.spray(pos,n,0xffc363,Math.ceil((this.low?7:15)*scale),5.4*scale,5);
      fx.emit(8,pos,0xff9c48,.52,.095,1,4);
      if (s==='plate') {
        const streak=fx.emit(9,pos,0xffdb85,.021,.118,1,6);
        streak.vel.copy(this.lastDirection).reflect(this.vector.fromArray(n).normalize());
        if (streak.vel.lengthSq()<.1) streak.vel.fromArray(n);
        streak.vel.y+=.32;
        streak.vel.multiplyScalar(29);
        streak.stretch=.029;
      }
    } else if (wet) {
      this.spray(pos,up,color,this.low?10:24,3.7);
      if (s==='water') {
        const wave=fx.emit(10,pos,color,.14,.89,.56);
        wave.flat=true; wave.growth=2; wave.pos.y+=.025;
      }
    } else if (soft || s==='snow') {
      this.spray(pos,n,color,8,1.18);
    } else {
      this.debris.burst(pos,n,s,seed,this.low?4:9,(s==='wood'?.059:s==='glass'?.101:.048)*scale);
    }
    if (!wet && !soft && s!=='glass' && s!=='plate' && s!=='mail')
      fx.mark(pos,n,14,hard?0x292422:0x271a11,.076*scale);
    const p=fx.emit(seed%4,pos,color,.105,hard?.26:.79,hard?.26:.61);
    p.vel.fromArray(n).multiplyScalar(1.6);
    p.vel.y+=wet?1.7:.52;
    p.drag=2.3;
    p.growth=scale*(s==='wood'?.43:.7);
  }

  breakPanel(pos:Vec3,impulse:Vec3,surface:EventOf<'impact'>['surface'],seed:number) {
    const wood=surface==='wood';
    this.debris.burst(pos,impulse,surface,seed,wood?(this.low?36:72):28,wood?.172:.18);
    const fx=this.particles,r=fx.random;
    r.seed=seed;
    for (let i=0;i<(this.low?5:10);i++) {
      const dust=fx.emit(i%4,pos,wood?0xc7a77a:TINT[surface],.51,1.21+r.next()*.58,.65);
      dust.vel.fromArray(impulse).multiplyScalar(.41);
      dust.vel.x+=r.signed()*3;dust.vel.y+=r.signed()*1.4;dust.vel.z+=r.signed()*2;
      dust.drag=2.1;dust.growth=3.21;
    }
  }

  explosion(e: EventOf<'explosion'>) {
    const {kind,position:pos}=e;
    const radius=Math.min(10,Math.max(1,e.radius));
    const fx=this.particles, r=fx.random;
    r.seed=eventSeed(e.seed);
    if (kind==='firework') {
      const tint=festival[Math.floor(r.next()*festival.length)];
      this.light(pos,tint,2600,45,.64);
      fx.emit(8,pos,0xfff1d3,12,.17,1,3.4);
      const n=this.low?90:202;
      for (let i=0;i<n;i++) {
        const y=1-2*(i+.5)/n, a=i*2.39996, h=Math.sqrt(1-y*y);
        const shell=i%3===0;
        const p=fx.emit(8,pos,shell?0xffce73:tint,.36+r.next()*.24,1.4+r.next()*.98,1,11,shell?.14:0);
        p.vel.set(Math.cos(a)*h,y,Math.sin(a)*h).multiplyScalar((shell?10:19)+r.signed()*1.5);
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
        const p=fx.emit(i%4,pos,0x98899b,2,5,.29);
        p.growth=14; p.vel.set(r.signed()*2,r.signed()*2,r.signed()*2);
      }
      return;
    }
    const stone=kind==='boulder', gas=kind==='propane', pot=kind==='firePot', stick=kind==='dynamite';
    const size=radius*(gas?.91:pot?.88:stick?.66:.46);
    const base=this.position;
    base[0]=pos[0]; base[2]=pos[2]; base[1]=this.ctx.world.groundHeight(base[0],base[2])+.035;
    const ash=stone?0xb39b7d:gas?0x49433f:stick?0x40382f:0x4c463e;
    const width=radius*(gas?1.82:pot?1.05:stick?2.05:1.68);
    this.plumes.spawn(pos,width,gas?3.4:2.48,ash,stone?0:gas?.93:pot?.83:.31,e.seed);
    for (let i=0;i<(this.low?2:4);i++) {
      const lob=this.plumes.spawn(pos,width*(.41+.45*r.next()),1.7+r.next()*1.3,
        i%2===0?ash:0x97795a,stone?0:gas?.49:.13,e.seed+i,.46,2+i);
      lob.pos.x+=r.signed()*radius*.37;
      lob.pos.z+=r.signed()*radius*.33;
    }
    for (let i=0;i<(this.low?26:54);i++) {
      const a=i*2.39996;
      const chip=fx.emit(15,pos,0x1e1914,.039+r.next()*.157,.31+r.next()*.63,.97);
      const speed=3+r.next()*radius*2;
      chip.vel.set(Math.cos(a)*speed,3+13*r.next(),Math.sin(a)*speed);
      chip.stretch=.021; chip.drag=1.7; chip.gravity=21;
    }
    // The first dirt jets travel almost ballistically. Slower silt fills in their wake.
    if(!pot) for(let i=0;i<(this.low?6:11);i++) {
      const a=i*2.39996, tilt=r.next()*7, lift=stick?17:gas?13:10;
      const dx=Math.sin(a)*tilt,dz=Math.cos(a)*tilt,dy=lift*(.49+.63*r.next());
      const trail=fx.emit(i%4,pos,gas?0x28211e:i%2?0x523d30:0x776657,.19+r.next()*.42,.48+r.next()*.38,.91);
      trail.vel.set(dx,dy,dz);
      trail.anchored=true;trail.source.copy(trail.pos);
      trail.drag=2.18;trail.gravity=7;trail.growth=1.26;
      const cap=fx.emit((i+1)%4,pos,gas?0x372d2a:0x827564,.19,.57+r.next()*.32,.43);
      cap.vel.copy(trail.vel).multiplyScalar(.96);
      cap.drag=2.6;cap.gravity=4;cap.growth=1.36;
    }
    if (!stone) {
      this.light(pos,gas?0xff7626:0xffa457,size*344,4+radius*2,.315);
      fx.emit(8,pos,0xff9b51,size*1.48,.067,.87,3.9);
      this.spray(pos,up,0xff9b3d,this.low?7:13,gas?6:7,2.3,.012);
      if (pos[1]-base[1]<radius) {
        fx.mark(base,up,13,0x160f09,size*.96);
        if (gas||pot||r.next()>.72) this.ignite(base,Math.max(.21,size*(gas?.16:.12)),gas?28:pot?14:3,eventSeed(e.seed));
      }
    }
    const wave=fx.emit(11,base,0xd9c6a1,.25,.44,.77,0,.026);
    wave.growth=radius*3; wave.flat=true;
    this.debris.burst(base,blackPowder,stone?'limestone':pot?'tile':'dirt',eventSeed(e.seed),this.low?15:38,stone?.26:stick?.114:.093);
    for (let i=0;i<(this.low?8:14);i++) {
      const a=i*2.39996;
      const dust=i%2===0 || stone;
      const p=fx.emit(i%4,pos,dust?0x998367:gas?0x413b36:0x6e675d,size*.4,dust?1.58:4.7,.58,0,.081+r.next()*.21);
      const speed=radius*(dust?1.41:.59);
      p.vel.set(Math.sin(a)*speed,(stick?13:4)*r.next(),Math.cos(a)*speed);
      p.drag=2.65; p.growth=size*(dust?1.2:2.5); p.gravity=dust?.44:-1.16;
    }
  }

  ignite(pos: Vec3, size: number, seconds: number, seed: number) {
    let f: Fire | undefined;
    for (const b of this.fires) {
      if (b.life>0 && (b.pos[0]-pos[0])**2+(b.pos[1]-pos[1])**2+(b.pos[2]-pos[2])**2<.36) { f=b; break; }
    }
    if (!f) {
      f=this.fires[this.fireIndex];
      this.fireIndex=(this.fireIndex+1)%this.fires.length;
      f.seed=seed;
      f.timer=f.step=0;
      f.life=0;
    }
    f.pos[0]=pos[0]; f.pos[1]=pos[1]; f.pos[2]=pos[2];
    f.size=size;
    f.life=Math.max(f.life,seconds);
  }

  update(dt: number) {
    this.impactTime-=dt;
    const ctx=this.ctx, snap=ctx.snapshot, fx=this.particles,r=fx.random;
    if (snap && snap.tick!==this.tick) {
      this.tick=snap.tick;
      if (snap.fires) for (const f of snap.fires)
        this.ignite(f.position,f.radius,f.ticks/30,this.tick);
      // Sample a bounded set of burning soldiers at 10 Hz. The sim owns ignition and spread.
      if (this.tick%3===0) {
        const army=snap.soldiers;
        let left=this.low?8:20;
        for (let i=0;i<army.count && left>0;i++) {
          if (!(army.flags[i]&4)) continue;
          this.position[0]=army.x[i]; this.position[1]=army.y[i]+1; this.position[2]=army.z[i];
          if (this.vector.fromArray(this.position).distanceToSquared(ctx.camera.position)>1800) continue;
          left--;
          r.seed=this.tick+army.id[i]*719;
          fx.emit(4+this.tick%2,this.position,0xffc470,1.3,.34,.88,2.5).vel.y=1.3;
          const soot=fx.emit(army.id[i]%4,this.position,0x514a43,.6,1.5,.61);
          soot.vel.y=1.61; soot.growth=1.28;
        }
      }
      for (const v of snap.vehicles) if (v.health<=0 && v.kind!=='horse')
        this.ignite(v.position,v.kind==='bus'?3:1.6,.6,v.id);
    }
    for (const s of this.lamps) {
      s.lamp.intensity=s.intensity*Math.max(0,1-s.age/Math.max(.001,s.life))**2;
      if (s.shared) {
        s.strength.candela=s.lamp.intensity*s.factor;
        s.shared.set(s.strength);
      }
      s.age+=dt;
    }
    for (const f of this.fires) {
      if (f.life<=0) continue;
      f.life-=dt; f.timer-=dt;
      if (f.timer>0) continue;
      const size=f.size;
      const near=this.vector.fromArray(f.pos).distanceToSquared(ctx.camera.position)<3600;
      f.timer+=near?(this.low?.094:.057):.22;
      r.seed=f.seed+Math.imul(++f.step,133771);
      if (near) {
        const fire=fx.emit(4+f.step%2,f.pos,0xffa557,1.44*size,.54,.79,1.17);
        fire.pos.x+=r.signed()*size*.46;
        fire.pos.z+=r.signed()*size*.46;
        fire.pos.y+=size*.38;
        fire.vel.y=size*1.36; fire.wind=.12;
        fire.growth=-.61*size;
        const ember=fx.emit(9,f.pos,0xff9132,.028,1.14,.94,5);
        ember.vel.set(r.signed()*size,2+r.next()*4,r.signed()*size);
        ember.wind=.56; ember.stretch=.016;
        if (f.step%3===0) {
          this.position[0]=f.pos[0]; this.position[1]=f.pos[1]+size*.79; this.position[2]=f.pos[2];
          this.light(this.position,0xff872d,(51+r.next()*46)*size,5+size*3,.33);
        }
      }
      if (!near || f.step%3===0) {
        const tall=size>=1.25;
        if (tall && f.step%(near?12:3)===0) {
          const lob=this.plumes.spawn(f.pos,size*(3.2+r.next()),13,0x4c4742,.08,f.step+Math.floor(r.next()*4),.97,7);
          lob.rise=2.5+size*.82;
          lob.pos.y+=size*.47;
          lob.pos.x+=size*r.signed()*.42;
        }
        const p=fx.emit(f.step%4,f.pos,tall?0x514d48:0x827970,size*2,tall?14:5,.49);
        p.pos.y+=size*1.7;
        p.vel.set(r.signed()*.41,2.5+size*.82,r.signed()*.42);
        p.growth=size*(tall?7:4); p.wind=tall?.76:.85; p.drag=.055;
        p.spin*=.42;
      }
    }
    this.plumes.update(dt);
    fx.update(dt,ctx);
    this.debris.update(dt);
  }
}

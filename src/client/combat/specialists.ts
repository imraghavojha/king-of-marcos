import * as T from 'three/webgpu';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { Snapshot, Vec3, UnitId } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import type { Effects, EventOf } from './effects.ts';
import { Ordnance } from './ordnance.ts';
import { Falcons } from './falcon.ts';
import { soldierPose } from '../characters/index.ts';
import { contactSound } from '../characters/army/land.ts';
import { lookOf } from '../../shared/look.ts';
import { Random } from './particles.ts';
import { SIGNATURES } from './signatures.ts';

export const ABILITIES=['siphon','burst','censer','net','hook','grapple','pavise','mirror','snuff','falcon','sap','door','cover','board','looted'] as const;
export type Ability=typeof ABILITIES[number];
const lifetime:Record<Ability,number>={siphon:1.31,burst:.01,censer:4.7,net:3.9,hook:.85,grapple:3,pavise:14,
  mirror:.6,snuff:.43,falcon:2.4,sap:1.35,door:3.8,cover:3.8,board:3.8,looted:.25};
/** Seconds for which a shield lies where it was dropped. */
const STAYS=60;
const up:Vec3=[0,1,0],down:Vec3=[0,-1,0];
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const anim=Object.fromEntries(ANIMS.map((a,i)=>[a,i]));
const spear=UNITS.indexOf('pavise'),sapper=UNITS.indexOf('sapper');

/** How a dropped one is drawn: round, pointed below, or a street sign. */
const SHAPES:readonly string[]=['round','buckler','heater','kite','signOctagon','signDiamond','signRect'];

class Action {
  kind:Ability='net';
  from=new T.Vector3();
  to=new T.Vector3();
  pos=new T.Vector3();
  velocity=new T.Vector3();
  age=0;life=0;seed=0;next=0;step=0;yaw=0;fall=-1;mask=15;id=-1;target=-1;flight=0;tint=0;
}

export class Specialists {
  private readonly ctx:ClientContext;
  private readonly fx:Effects;
  private readonly draw:Ordnance;
  readonly falcons:Falcons;
  readonly ready:Promise<unknown>;
  private readonly slots:Action[];
  private cursor=0;
  private tick=-1;
  private readonly phase=new Uint8Array(65536);
  private readonly triggered=new Uint8Array(65536);
  private readonly shield=new Uint8Array(65536);
  private readonly lastSeen=new Int32Array(65536);
  private readonly start:Vec3=[0,0,0];
  private readonly end:Vec3=[0,0,0];
  private readonly at:Vec3=[0,0,0];
  private readonly random=new Random();
  private readonly tmp=new T.Vector3();
  private readonly axis=new T.Vector3();
  private readonly ropeFrom=new T.Vector3();
  private readonly ropeTo=new T.Vector3();
  private readonly stolen:EventOf<'shot'>={type:'shot',weapon:'pistol',direction:[0,0,0],origin:[0,0,0],shooter:-1,seed:0};
  private readonly glare=document.createElement('div');
  private blind=0;
  private blackedOut=false;
  private readonly low:boolean;
  readonly blackout=new Set<(active:boolean)=>void>();
  constructor(ctx:ClientContext,fx:Effects) {
    this.ctx=ctx;this.fx=fx;
    this.low=ctx.tier==='low';
    this.draw=new Ordnance(ctx);
    this.falcons=new Falcons(ctx);
    this.ready=Promise.all([this.draw.ready,this.falcons.ready]);
    this.slots=Array.from({length:this.low?36:92},()=>new Action());
    this.glare.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 45%,#fffdea 6%,#ffefbe 42%,#b69d71 120%)';
    ctx.ui.append(this.glare);
  }

  private find(kind:Ability,id:number) {
    for(const p of this.slots) if(p.life>p.age && p.kind===kind && p.id===id) return p;
  }

  play(kind:Ability,from:Vec3,to:Vec3,seed:number,id=-1) {
    // Prefer expired slots over displacing a long-lived planted shield.
    let index=this.cursor;
    for(let i=0;i<this.slots.length;i++) {
      const j=(this.cursor+i)%this.slots.length;
      if (this.slots[j].age>=this.slots[j].life) {index=j;break;}
    }
    this.cursor=(index+1)%this.slots.length;
    const p=this.slots[index];
    p.from.fromArray(from);p.to.fromArray(to);p.pos.copy(p.from);
    p.kind=kind;p.seed=seed;p.age=p.next=p.step=0;p.life=lifetime[kind];p.fall=-1;p.mask=15;p.id=id;p.target=-1;
    p.yaw=Math.atan2(p.to.x-p.from.x,p.to.z-p.from.z);
    p.flight=Math.max(.4,p.from.distanceTo(p.to)/15);
    p.velocity.subVectors(p.to,p.from).multiplyScalar(1/p.flight);
    p.velocity.y+=4.905*p.flight;
    if(kind==='burst') {
      this.fx.explosion({type:'explosion',position:from,kind:'propane',radius:4,seed});
      this.rupture(from,seed);
    }
    if(kind==='mirror') {
      // The flash belongs on the mirror. Blindness for anyone caught in
      // it comes from the simulation, even when the mirror faces away here.
      const quiet=this.ctx.level?.mission.id==='12-quiet-floor';
      // A mirror a few steps away indoors: what is next to it burns out, the far wall keeps its stones. Uncapped, the whole room went white.
      this.fx.light(from,0xffefc0,350,quiet?4:8,.27,false,quiet?7:45);
      this.fx.particles.emit(8,from,0xfff6ca,quiet?.34:2,quiet?.19:.43,quiet?.65:1,6);
      if(id<0) this.blind=1.18;
    }
    if(kind==='snuff') {
      this.fx.particles.random.seed=seed;
      for(let i=0;i<4;i++) {
        const smoke=this.fx.particles.emit(i,from,0x999188,.09,1.44,.62);
        smoke.growth=.46;smoke.vel.y=.48+i*.12;
      }
      this.setBlackout(true);
    }
    if(kind==='looted') this.looted(p);
    return p;
  }

  private setBlackout(value:boolean) {
    if (this.blackedOut===value) return;
    this.blackedOut=value;
    for(const callback of this.blackout) callback(value);
  }

  rupture(pos:Vec3,seed:number) {
    this.fx.debris.burst(pos,up,'metal',seed,14,.092);
    const r=this.random;r.seed=seed;
    for(let i=0;i<28;i++) {
      const v=this.fx.particles.emit(4+i%2,pos,0xff913d,.37,.55+r.next()*.54,.87,2);
      v.vel.set(r.signed()*9,2+r.next()*7,r.signed()*9);v.gravity=14;v.drag=1.6;
    }
    for (const p of this.slots) if (p.kind==='siphon' && p.from.distanceToSquared(this.tmp.fromArray(pos))<2) p.life=0;
  }

  private looted(p:Action) {
    const e=this.stolen,r=this.random;r.seed=p.seed;
    e.weapon=p.seed%3===0?'carbine':p.seed%3===1?'pistol':'pumpShotgun';
    e.seed=p.seed;
    p.from.toArray(e.origin);
    const d=this.axis.subVectors(p.to,p.from).normalize();
    d.x+=r.signed()*.18; d.y+=r.signed()*.11;d.normalize();
    d.toArray(e.direction);
    this.fx.shot(e,e.origin,true);
    if(SIGNATURES[e.weapon].eject>=0) this.fx.debris.casing(e.origin,this.tmp.set(-d.z,0,d.x),p.seed,e.weapon);
  }

  private owner(pos:Vec3,unit:UnitId) {
    const army=this.ctx.snapshot?.soldiers;
    if (!army) return -1;
    let match=-1,best=1.25;
    const index=UNITS.indexOf(unit);
    for(let i=0;i<army.count;i++) {
      if(army.unit[i]!==index)continue;
      const d=(pos[0]-army.x[i])**2+(pos[1]-army.y[i]-1.42)**2+(pos[2]-army.z[i])**2;
      if(d<best){best=d;match=i;}
    }
    return match;
  }

  // Porter and looter projectiles reuse existing wire IDs. Match their release point.
  intercept(e:EventOf<'projectile'>) {
    if(e.kind!=='boulder'&&e.kind!=='bolt')return false;
    const i=this.owner(e.origin,e.kind==='boulder'?'porter':'looter');
    if(i<0)return false;
    const army=this.ctx.snapshot!.soldiers;
    if(e.kind==='bolt'){
      const shot=this.stolen;
      shot.weapon=army.look[i]%2?'carbine':'pistol';
      shot.seed=e.id;
      this.axis.fromArray(e.velocity).normalize().toArray(shot.direction);
      this.tmp.fromArray(e.origin).toArray(shot.origin);
      this.fx.shot(shot,shot.origin,true);
      this.fx.debris.casing(shot.origin,this.tmp.set(-shot.direction[2],0,shot.direction[0]),e.id,shot.weapon);
    } else {
      const p=this.play(army.look[i]&1?'door':'cover',e.origin,e.origin,e.id,army.id[i]);
      p.velocity.fromArray(e.velocity);
      p.flight=3;
      p.yaw=Math.atan2(p.velocity.x,p.velocity.z);
    }
    return true;
  }
  /** Shot, kicked or blown off his arm: it falls before his feet, turns once and rings. It used to be gone from one picture to the next. */
  dropped(e:EventOf<'body'>) {
    if(e.player||e.what!=='drop'||e.part!=='armL')return;
    const army=this.ctx.snapshot?.soldiers;
    if(!army)return;
    let i=0;while(i<army.count&&army.id[i]!==e.who)i++;
    if(i===army.count)return;
    const look=lookOf(army.unit[i],army.look[i]),kind=look.shield;
    // A pavise stands by itself and has a fall of its own.
    if(kind==='none'||kind==='pavise')return;
    const yaw=army.yaw[i],at:Vec3=[army.x[i]-Math.sin(yaw)*.42,army.y[i]+1.02,army.z[i]-Math.cos(yaw)*.42];
    const p=this.play(kind==='carDoor'?'door':kind==='manhole'?'cover':'board',at,at,(e.who*7919+army.look[i])>>>0,e.who);
    const [x,,z]=e.push,far=Math.hypot(x,z)||1,fast=Math.min(kind==='carDoor'||kind==='manhole'?.7:1.3,far);
    p.velocity.set(x/far*fast,.5,z/far*fast);
    p.flight=3;p.yaw=yaw;p.life=STAYS;p.target=-2;
    p.mask=SHAPES.indexOf(kind);p.tint=look.cloth;
  }
  explosion(e:EventOf<'explosion'>) {
    for(const p of this.slots) {
      if(p.kind!=='censer'||p.id<0||p.life<=p.age)continue;
      if(p.from.distanceToSquared(this.tmp.fromArray(e.position))>e.radius*e.radius)continue;
      this.fx.particles.disperse(p.id);this.fx.haze.disperse(p.id);
      p.life=0;
    }
    if(e.kind==='propane' && this.owner(e.position,'siphoneer')>=0)this.rupture(e.position,e.seed);
  }
  private shatter(p:Action,mask:number) {
    if(mask===p.mask)return;
    this.tmp.copy(p.from);this.tmp.y+=.86;
    this.fx.debris.burst(this.tmp.toArray(this.at),up,'wood',p.seed^mask,21,.144);
    if(!mask) {p.fall=p.age;p.life=p.age+8;}
    else p.mask=mask;
  }

  reset(){
    this.tick=-1;this.cursor=this.blind=0;
    this.glare.style.opacity='0';this.setBlackout(false);
    this.phase.fill(0);this.triggered.fill(0);this.shield.fill(0);this.lastSeen.fill(0);
    for(const p of this.slots)p.life=0;
    this.draw.start();this.draw.finish();this.falcons.finish();
  }

  private read(s:Snapshot) {
    if (s.tick===this.tick)return;
    if (s.tick<this.tick) {
      this.triggered.fill(0);this.shield.fill(0);this.lastSeen.fill(0);
      for (const p of this.slots)p.life=0;
    }
    this.tick=s.tick;
    const blackout=(s.lightsOut??0)>0;
    if(blackout&&!this.blackedOut) {
      for(const m of this.slots) if(m.kind==='mirror'&&m.age<m.life) {
        this.play('snuff',m.from.toArray(this.start),m.to.toArray(this.end),m.seed,m.id);
        break;
      }
    }
    this.setBlackout(blackout);
    for(const player of s.players) {
      if(player.id===this.ctx.transport.playerId && player.blindTicks) this.blind=player.blindTicks/30;
      const net=this.find('net',player.id);
      if(player.netTicks) {
        const a=net??this.play('net',player.position,player.position,player.id,player.id);
        a.target=player.id;a.life=a.age+player.netTicks/30;
        if(!net){a.age=.64;a.life+=.64;}
        a.to.fromArray(player.position);a.to.y+=.89;
      } else if(net?.target===player.id)net.life=0;
    }
    if(s.smoke) for(const cloud of s.smoke) {
      const v=cloud.position,key=cloud.soldier;
      const p=this.find('censer',key)??this.play('censer',v,v,key,key);
      p.from.fromArray(v);p.life=p.age+Math.min(.23,cloud.ticks/30);p.flight=cloud.radius;
    }
    if(s.birds) for(const bird of s.birds) {
      const p=this.find('falcon',bird.soldier)??this.play('falcon',bird.position,bird.position,bird.soldier,bird.soldier);
      p.life=p.age+.14;p.from.fromArray(bird.position);
      for(const q of s.players) if(q.id===bird.target) {
        p.to.fromArray(q.position);p.to.y+=1.62;
        if (q.markedTicks && p.target<0) {p.target=q.id;p.fall=p.age;}
      }
    }
    const b=s.soldiers;
    for(let i=0;i<b.count;i++) {
      if(b.unit[i]<spear && b.unit[i]!==sapper)continue;
      const unit=UNITS[b.unit[i]],id=b.id[i],a=b.anim[i],yaw=b.yaw[i];
      const x=b.x[i],y=b.y[i],z=b.z[i],origin=this.start,end=this.end;
      if(this.tmp.set(x,y,z).distanceToSquared(this.ctx.camera.position)>96*96)continue;
      const seed=(s.tick*65537+id)>>>0;
      origin[0]=x;origin[1]=y+1.42;origin[2]=z;
      end[0]=x-Math.sin(yaw)*8;end[1]=y+1;end[2]=z-Math.cos(yaw)*8;
      if(unit==='pavise') {
        const mask=a===anim.death?0:b.shield?.[i]??(b.flags[i]&1?15:0);
        let pavise=this.find('pavise',id);
        if(mask && !pavise) {
          origin[0]-=Math.sin(yaw)*.47; origin[1]=y;origin[2]-=Math.cos(yaw)*.47;
          pavise=this.play('pavise',origin,end,seed,id);pavise.mask=mask;
        }
        if(pavise && pavise.fall<0) {
          pavise.life=pavise.age+.55;
          if(mask!==this.shield[id])this.shatter(pavise,mask);
        }
        this.shield[id]=mask;
        continue;
      }
      const phase=b.phase[i];
      if(a!==this.phase[id] || s.tick-this.lastSeen[id]>6) this.triggered[id]=0;
      this.lastSeen[id]=s.tick;this.phase[id]=a;
      if(this.triggered[id])continue;
      let kind:Ability|undefined;
      if(unit==='siphoneer'&&a===anim.operate&&phase>.83)kind='siphon';
      if(unit==='hookman'&&a===anim.thrust&&phase>.57)kind='hook';
      if(unit==='netter'&&a===anim.throw&&phase>.36)kind='net';
      if(unit==='lantern'&&a===anim.operate&&phase>.9)kind='mirror';
      if(unit==='climber'&&a===anim.climb)kind='grapple';
      if(unit==='sapper'&&(a===anim.attackHigh||a===anim.operate))kind='sap';
      if(!kind)continue;
      this.triggered[id]=1;
      let best=Infinity,player=-1;
      for(const q of s.players) {
        const d=(q.position[0]-x)**2+(q.position[2]-z)**2;
        if(d>=best)continue;
        best=d;player=q.id;
        end[0]=q.position[0];end[1]=q.position[1]+1;end[2]=q.position[2];
      }
      if(kind==='sap'||kind==='grapple') {
        end[0]=x-Math.sin(yaw)*1.2;end[2]=z-Math.cos(yaw)*1.2;
        end[1]=y+(kind==='sap'?.09:3.2);
      }
      const action=this.play(kind,origin,end,seed,kind==='net'?player:id);
      if(kind==='net') action.life=.73;
      if(kind==='mirror' && blackout)this.play('snuff',origin,end,seed,id);
    }
  }

  private pulse(p:Action) {
    const fx=this.fx,particles=fx.particles,r=this.random;
    r.seed=particles.random.seed=(p.seed+Math.imul(++p.step,65539))>>>0;
    const pos=this.at;
    switch(p.kind) {
      case 'siphon': {
        const origin=this.tmp.lerpVectors(p.from,p.to,.074);
        origin.toArray(pos);
        const length=this.axis.subVectors(p.to,origin).length();
        const travel=Math.max(.12,length/14);
        this.axis.multiplyScalar(1/travel);this.axis.y+=4.905*travel;
        for(let i=0;i<(this.low?3:6);i++) {
          const drop=particles.emit(i%3===0?8:4+i%2,pos,i%3===0?0xff912a:0xffab58,.106+r.next()*.13,travel+.08,.84,1.91);
          drop.vel.copy(this.axis);drop.vel.x+=r.signed()*.75;drop.vel.y+=r.signed()*.8;drop.vel.z+=r.signed()*.54;
          drop.gravity=9.81;drop.growth=i%3===0?.046:.63;
          if(i%3===0)drop.stretch=.057;
        }
        if (p.step%5===1) fx.light(pos,0xff802b,57,4,.19);
        if(p.age>travel && p.step%5===0) {
          p.to.toArray(pos);pos[1]=this.ctx.world.raycast(pos,down,3)?.point[1]??pos[1];
          fx.ignite(pos,.59,4,p.seed);
        }
        break;
      }
      case 'censer': {
        p.from.toArray(pos);
        const radius=p.id===-1?3.4:p.flight;
        const bursts=p.step===1,n=bursts?8:3;
        // The rules make it hard to hit anybody behind it (`obscured`, sim/players.ts), so nobody may be seen in it either: one body of
        // smoke, higher than a man, as wide as the rules say and no wider. About a tenth of the light gets through its middle.
        // It wells up out of the pot, in large and small pieces that the wind draws out. Eight of one size, spread at once, were balls of cotton wool.
        for(let i=0;i<n;i++) {
          const a=r.next()*6.283,out=radius*Math.sqrt(r.next())*(bursts?.3:.85),large=.5+r.next()*.55,away=bursts?2.4:.3;
          const high=r.next(),veil=fx.haze.puff([pos[0]+Math.cos(a)*out,pos[1]-.7+high*1.5,pos[2]+Math.sin(a)*out],[-Math.sin(a)*.7+Math.cos(a)*away,.15+r.next()*.4,Math.cos(a)*.7+Math.sin(a)*away],radius*large,2.4+r.next()*.9,[0x7f7c75,0x96928a,0xaaa69d,0xbdb9b0][Math.min(3,Math.floor(high*4))],.5+r.next()*.4,radius*(.35+r.next()*.3),1+r.next()*.25);
          // The lowest is the thickest and darkest: the sky does not reach it.
          veil.drag=bursts?1.6:.4;veil.wind=.35;veil.censer=p.id;if('stays' in veil)veil.stays=veil.pot=true;
        }
        break;
      }
      case 'sap': {
        p.to.toArray(pos);
        fx.debris.burst(pos,up,'dirt',r.seed,8,.087);
        const cloud=particles.emit(p.step%4,pos,0x886d50,.27,1.07,.71);
        cloud.growth=1.5;cloud.vel.y=.63;
        particles.mark(pos,up,13,0x403426,.69);
        break;
      }
    }
  }

  update(dt:number,live:boolean) {
    const s=this.ctx.snapshot;
    if(live&&s)this.read(s);
    if(this.blind>0) {
      this.blind=Math.max(0,this.blind-dt);
      this.glare.style.opacity=String(.94*clamp(this.blind*1.47)**1.4);
    }
    const draw=this.draw;
    draw.start();
    for(const p of this.slots) {
      if(p.age>=p.life)continue;
      const age=p.age;
      p.age+=dt;
      if(age>=p.next) {
        this.pulse(p);
        p.next+=p.kind==='siphon'?.019:p.kind==='censer'?.31:p.kind==='sap'?.26:100;
      }
      switch(p.kind) {
        case 'siphon':draw.siphon(p.from,p.to);break;
        case 'pavise':
          if(p.id<0&&age>.85&&p.mask===15)this.shatter(p,11);
          if(p.id<0&&age>1.68&&p.fall<0)this.shatter(p,0);
          draw.shield(p.from,p.yaw,p.fall<0?0:clamp((age-p.fall)*1.58)**2,p.mask);
          break;
        case 'net': {
          const t=clamp(age/.56);
          p.pos.lerpVectors(p.from,p.to,t);p.pos.y+=1.28*4*t*(1-t);
          draw.net(p.pos,p.yaw,t,clamp((age-.46)*3));
          break;
        }
        case 'hook':case 'grapple': {
          const climb=p.kind==='grapple';
          const t=climb?clamp(age*3.6):Math.min(clamp(age/.28),clamp((p.life-age)/.45));
          p.pos.lerpVectors(p.from,p.to,t);p.pos.y+=.42*4*t*(1-t);
          draw.hook(p.from,p.pos,.05+.33*(1-t),climb);
          break;
        }
        case 'door':case 'cover':case 'board': {
          const t=Math.min(age,p.flight);
          p.pos.copy(p.from).addScaledVector(p.velocity,t);p.pos.y-=4.905*t*t;
          const point=p.pos.toArray(this.at);point[1]+=.5;
          const floor=(this.ctx.world.raycast(point,down,5)?.point[1]??(this.ctx.level?-Infinity:0))+.07;
          if(p.pos.y<=floor && p.fall<0) {
            p.flight=age;p.fall=age;
            this.fx.debris.burst(p.pos.toArray(this.at),up,'dirt',p.seed,11,.062);
            if(p.target===-2)contactSound(this.ctx,'shield',p.pos.x,floor,p.pos.z,p.kind==='board'?4.5:7);
          }
          const door=p.kind!=='cover',drops=p.target===-2;
          // A dropped one tips over once on its way down. It does not whirl.
          let turn=drops?Math.min(1,Math.max(0,(p.from.y-p.pos.y)/Math.max(.2,p.from.y-floor)))*(door?Math.PI/2:0):t*(door?6:9);
          if(p.fall>=0) {
            const bounce=age-p.fall;
            p.pos.y=floor+Math.abs(Math.sin(11*bounce))*Math.exp(-5*bounce)*(drops?.16:.43);
            turn=(door?Math.PI/2:0)+Math.sin(12*bounce)*Math.exp(-4*bounce)*(drops?.22:.59);
          }
          if(p.kind==='board')draw.board(p.pos,p.yaw,turn,SHAPES[p.mask]??'round',p.tint);else draw.burden(p.pos,p.yaw,turn,door);
          break;
        }
        case 'falcon': {
          const aim=this.axis.subVectors(p.to,p.from);
          const t=p.id<0?age/1.08:p.fall>=0?.5+(age-p.fall)*1.44:0; // From .5 on it comes down, at 1 it strikes.
          const dive=Math.exp(-13*(t-1)**2);
          if(p.id<0) {
            p.pos.lerpVectors(p.from,p.to,t);
            p.pos.y+=t<1?.47*Math.sin(t*Math.PI):3.7*(t-1);
          } else {
            p.pos.lerpVectors(p.from,p.to,dive);
            p.pos.x+=Math.sin(age*3)*(1-dive)*.83;
          }
          const yaw=Math.atan2(aim.x,aim.z),pitch=t<1?.48:-.36;
          if(!this.falcons.bird(p,p.pos,yaw,pitch,age*23,dive))draw.bird(p.pos,yaw,pitch,age*23,dive);
          break;
        }
      }
    }
    // Somebody hangs on the hook. The rope is there as long as it holds, see src/sim/hook.ts.
    if(s)for(const p of s.players) {
      if(p.hooked===undefined)continue;
      const man=soldierPose(this.ctx,p.hooked)?.position;
      if(!man)continue;
      this.ropeFrom.set(man[0],man[1]+1.15,man[2]);
      this.ropeTo.fromArray(p.position);
      const before=this.ctx.previous?.players.find(q=>q.id===p.id);
      if(before)this.ropeTo.lerp(this.axis.fromArray(before.position),1-this.ctx.alpha);
      this.ropeTo.y+=1.2;
      this.axis.subVectors(this.ropeFrom,this.ropeTo).normalize();
      this.ropeFrom.addScaledVector(this.axis,-.45);this.ropeTo.addScaledVector(this.axis,.22);
      draw.hook(this.ropeFrom,this.ropeTo,.04,false);
    }
    draw.finish();
    this.falcons.finish();
  }
}

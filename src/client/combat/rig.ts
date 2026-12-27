import { seatGrip } from './grip.ts';
import * as T from 'three/webgpu';
import { kickCurve, shoveCurve, SIGNATURES } from './signatures.ts';
import { WEAPONS } from '../../shared/constants.ts';
import { Button } from '../../shared/types.ts';
import { eyeHeight } from '../../shared/movement.ts';
import type { PlayerState, Vec3, WeaponId } from '../../shared/types.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import type { ClientContext } from '../core/context.ts';
import type { Armory } from './models.ts';
import { STILL, eventSeed, type Effects, type EventOf } from './effects.ts';
import { Brace, brought, darkness, Heft, Loader, LOADING, wanted, type Six } from './handling.ts';
import { frame } from '../render/uniforms.ts';

const clamp=T.MathUtils.clamp;
const unit=(x:number)=>clamp(x,0,1);
const SHORT=new Set<WeaponId>(['pistol','revolver']);
/** Seconds until the hand goes to pump, bolt or lever. The animator waits just as long. */
const CYCLE=.11, PUMP=.089, BOLT=.069;
const manual=(w:WeaponId)=>w==='huntingRifle'||w==='fiftyCal'||w==='pumpShotgun'||w==='leverAction';
const duration=(w:WeaponId)=>Math.min(.59,46/WEAPON_STATS[w].rpm);
/** Seconds a muzzle smokes after a single shot. */
const BREATH=.5;
const isThrown=(w:WeaponId)=>w==='propane'||w==='grenade'||w==='dynamite'||w==='firework';

export class Rig {
  readonly root=new T.Group();
  readonly models: Armory;
  readonly mountName: string;
  readonly id: number;
  private mount?: T.Object3D;
  private weapon: WeaponId='pistol';
  private age=10;
  private drawnAge=10;
  private rounds=0;
  private seed=0;
  private eject=-1;
  /** Shots whose fire has not been drawn yet. It waits until the gun is where this frame puts it. */
  private readonly fired:EventOf<'shot'>[]=[];
  /** What is left of earlier kicks when the next one lands. */
  private carried=0;
  /** The hand has begun to work the bolt, pump or lever of the last shot. */
  private cycled=true;
  /** Barrel heat, 0 to 1. A hot barrel smokes after the last shot. */
  private heat=0;
  private wisp=0;
  private breath=0;
  private readonly heft=new Heft();
  private readonly goal:Six=[0,0,0,0,0,0];
  /** One clock for hands, gun and magazine, and what the gun does to the body. The player's animator reads both from `root.userData`. */
  readonly load=new Loader();
  readonly brace=new Brace();
  private readonly out:Vec3=[0,0,0];
  private pulled=false;
  private readonly v=new T.Vector3();
  private readonly right=new T.Vector3();
  private readonly pos: Vec3=[0,0,0];
  private readonly parent=new T.Group();
  private readonly mountSearchPeriod=.5;
  private search=0;

  constructor(id:number, ctx:ClientContext, source:Armory) {
    this.models={} as Armory;
    this.id=id;
    this.mountName='weaponMount:'+id;
    this.root.name='weapon:'+id;
    this.root.userData.stroke=(w:WeaponId,dt:number)=>this.stroke(w,dt);
    this.root.userData.load=this.load;this.root.userData.body=this.brace.out;
    for (const w of WEAPONS) this.models[w]=source[w].clone();
    this.root.add(this.models[this.weapon]);
    this.parent.add(this.root);
    ctx.scene.add(this.parent);
    this.leaving.visible=false;ctx.scene.add(this.leaving);
  }

  equip(w:WeaponId) {
    if (w===this.weapon) return;
    const old=this.models[this.weapon];
    this.root.remove(old);
    // What he held goes to the hip or over the shoulder and is not simply gone.
    this.leaving.clear();this.leave=1;
    if(this.seen&&!isThrown(this.weapon)){this.leaving.add(old);this.leave=0;this.toHip=SHORT.has(this.weapon);}
    this.root.add(this.models[w]);
    this.weapon=w;
    this.age=this.drawnAge=10; this.rounds=0; this.eject=-1;
    // It comes up from the sling or the belt, turned in, and swings into the hands.
    this.heft.equip(w);this.heft.jump([-.22,.34,.62,.01,-.04,.05]);this.fresh=true;
  }
  private fresh=false;
  /** The gun he had before, on its way out of the hands: 0 to 1. Its place is kept from his feet, so it runs along with him. */
  private readonly leaving=new T.Group();
  private leave=1; private toHip=false;
  /** Whether the last picture had the gun in it. `visible` cannot say: everything is hidden before each picture. */
  private seen=false;
  private readonly held=new T.Vector3();
  private readonly turned=new T.Quaternion();
  private readonly tilt=new T.Quaternion();
  private readonly euler=new T.Euler();
  private low=false; private aiming=false; private pace=0;

  shot(e:EventOf<'shot'>, fx:Effects) {
    this.equip(e.weapon);
    const feel=SIGNATURES[e.weapon];
    this.carried=Math.min(1.1,(1+this.carried)*Math.max(0,kickCurve(this.age,feel.recovery)));
    this.age=0;
    this.seed=eventSeed(e.seed);
    ++this.rounds;
    const w=e.weapon;
    this.eject=SIGNATURES[w].eject;
    this.cycled=!manual(w);
    if(feel.flash)this.heat=Math.min(1,this.heat+.045+feel.flash*.13);
    fx.report(e);
    this.fired.push(e);
    this.brace.shot(w,this.low,this.aiming,this.pace);
    // A lined-up flash keeps the transform the hands just solved.
    // Other poses still read the kick before combat's own update.
    if (!this.mount?.userData.line?.weapon) this.recoil(0);
  }

  /** How far the hand is with bolt, pump or lever after a shot, 0 to 1 and back. Self-loading guns: 0. */
  private working(t:number) {
    return manual(this.weapon)?Math.sin(Math.PI*unit((t-CYCLE)/duration(this.weapon))):0;
  }

  private readonly offset:Vec3=[0,0,0];

  // Players draw before combat. Sample the same recoil and moving part at
  // the age combat will draw, without advancing the clock a second time.
  private stroke(w:WeaponId,dt:number) {
    if(w!==this.weapon)return;
    // A snapshot (including a shot) can arrive on a zero-time redraw.
    // Keep the last displayed action while the skeleton is frozen.
    const age=dt>0?this.age:this.drawnAge;
    if(dt>0)this.recoil(age);
    if(!manual(w))return;
    const k=this.working(age),v=this.v.set(0,0,0);
    const end=CYCLE+duration(w);
    if(age<end+CYCLE) {
      const model=this.models[w];
      if(w==='pumpShotgun')v.z=PUMP*k;
      else if(w==='leverAction') {
        const lever=model.getObjectByName('lever');
        if(!lever)return;
        this.lever(lever,k);
        // Follow the finger loop about its authored hinge.
        lever.updateMatrix();
        v.set(0,-.032,0).applyMatrix4(lever.matrix);v.y+=.032;
      } else {
        const bolt=model.getObjectByName('bolt');
        if(!bolt)return;
        bolt.position.z=BOLT*k;bolt.updateMatrix();
        // Centre of the knob, including the hunting rifle's lift before travel.
        if(w==='huntingRifle')v.set(.052,.019,-.043);
        else v.set(.049,.085,-.112);
        v.applyMatrix4(bolt.matrix).multiplyScalar(T.MathUtils.smoothstep(Math.min(age,end+CYCLE-age),0,CYCLE));
      }
    }
    return v.toArray(this.offset);
  }

  private lever(part:T.Object3D,k:number) {
    part.rotation.x=.92*k;part.position.y=-.078*k;
  }

  /** Gun in the hands `t` seconds after the shot. */
  private recoil(t:number) {
    const w=this.weapon,feel=SIGNATURES[w],h=this.heft.at;
    const start=this.mount?.userData.line?.weapon ? unit(t/Math.min(.05,feel.recovery*.22)) : 1;
    const phase=t/feel.recovery,kick=start*kickCurve(t,feel.recovery)*(1+this.carried),shove=start*shoveCurve(t,feel.recovery*.7)*(1+this.carried);
    // A stock turns about the shoulder, a pistol about the wrist: what lifts the muzzle lifts the hands too. Then the hand that works
    // the action rocks the gun against the other.
    const turn=Math.sin(feel.rise*kick)*(SHORT.has(w)?.1:.17),rock=this.working(t);
    const swing=Math.sin(Math.PI*unit(phase));
    const slash=w==='knife'?swing:w==='poleaxe'?1.28*swing:0;
    const side=w==='poleaxe'?-1:1;
    const toss=isThrown(w)?swing:0;
    const roll=feel.roll*kick*(w==='beltFed' && this.rounds%2?-1:1);
    this.root.rotation.set(feel.rise*kick+h[0]+rock*(w==='leverAction'?.17:.1)-.56*slash-.38*toss,h[1]+side*slash+.31*toss,
      h[2]-.47*side*slash+roll-rock*(w==='pumpShotgun'?.1:.2));
    this.root.position.set(roll*.12+h[3],h[4]+turn-.02*rock-.075*toss,feel.push*shove+h[5]+.015*rock-.28*slash-.14*toss);
  }

  /** Fire leaves the muzzle where it is drawn this frame, and moves along with whoever holds the gun. */
  private blaze(p:PlayerState,dt:number,fx:Effects) {
    const {weapon:w,fired}=this, muzzle=this.models[w].getObjectByName('muzzle')!;
    if(this.wisp>0)this.wisp-=dt;
    this.heat=Math.max(0,this.heat-dt*(this.age>.25?.2:.02));
    // A single shot smokes for half a second, a hot barrel for longer.
    const fresh=this.breath=Math.max(0,this.breath-dt/BREATH);
    const smoking=(fresh>0||this.heat>.16&&this.age>.12)&&this.wisp<=0&&Math.hypot(p.velocity[0],p.velocity[2])<STILL;
    if(!fired.length&&!smoking)return;
    muzzle.updateWorldMatrix(true,false);
    this.v.setFromMatrixPosition(muzzle.matrixWorld).toArray(this.pos);
    for(const e of fired)if(e.weapon===w)fx.blaze(e,this.pos,false,p.velocity);
    if(fired.length&&SIGNATURES[w].flash&&WEAPON_STATS[w].rpm<450)this.breath=1;
    fired.length=0;
    if(smoking){this.wisp=fresh?.045:.07;fx.wisp(this.pos,this.heat,p.velocity,fresh);}
  }

  private tell(fx:Effects,moment:'open'|'insert'|'chamber'|'cycle'|'dry'|'draw') {
    this.models[this.weapon].getObjectByName('port')!.getWorldPosition(this.v).toArray(this.pos);
    fx.tell(moment,this.pos,1,this.weapon);
  }

  private case(fx:Effects, offset:number) {
    const w=this.weapon;
    this.models[w].getObjectByName('port')!.getWorldPosition(this.v).toArray(this.pos);
    this.right.set(1,0,0).applyQuaternion(this.parent.quaternion);
    fx.debris.casing(this.pos,this.right,this.seed+offset,w,this.v.set(0,0,-1).applyQuaternion(this.parent.quaternion));
  }

  reset(){
    this.search=this.rounds=this.seed=this.heat=this.wisp=this.breath=this.carried=0;
    this.fired.length=0;
    this.age=this.drawnAge=10;this.eject=-1;this.mount=undefined;
    this.root.rotation.set(0,0,0);this.root.position.set(0,0,0);
    this.heft.reset();this.load.reset();this.brace.reset();this.pulled=this.fresh=false;
    this.leave=1;this.leaving.clear();this.seen=false;
    this.hide();
  }

  hide() { this.parent.visible=this.leaving.visible=false; }

  /** Down and back in a seventh of a second. He can shoot long before that, and then the old gun is gone at once. */
  private putAway(p:PlayerState,feet:Vec3,dt:number) {
    if(this.leave<1){
      this.leave=this.age<1?1:Math.min(1,this.leave+dt/.15);
      const t=this.leave,k=t*t*(3-2*t),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),tall=eyeHeight(p)/1.62;
      // Short ones go to the right hip, muzzle down. Long ones up beside the pack, muzzle to the sky, in a curve outside the elbow.
      const x=this.toHip?.24:.22,y=(this.toHip?.93:1.2)*tall,z=this.toHip?.04:.24,out=Math.sin(Math.PI*k)*(this.toHip?.05:.16);
      this.leaving.position.set(this.held.x+(x*cos+z*sin-this.held.x)*k+out*cos,this.held.y+(y-this.held.y)*k,this.held.z+(z*cos-x*sin-this.held.z)*k-out*sin);
      this.leaving.position.x+=feet[0];this.leaving.position.y+=feet[1];this.leaving.position.z+=feet[2];
      this.tilt.setFromEuler(this.euler.set(this.toHip?-1.35:1.3,p.yaw,0,'YXZ'));
      this.leaving.quaternion.slerpQuaternions(this.turned,this.tilt,k);
      if(this.leave>=1)this.leaving.clear();
    }
    this.leaving.visible=this.leave<1;
    // The new one is under way behind it.
    this.root.visible=this.leave>.45;
  }

  pose(p:PlayerState,dt:number,ctx:ClientContext,fx:Effects) {
    this.equip(p.weapon);
    const w=this.weapon, model=this.models[w], spec=WEAPON_STATS[w], group=this.parent;
    // A body made anew has a new one, and the gun must not wait where the old one was.
    if ((this.search-=dt)<=0 || this.mount?.parent===null) {
      this.mount=ctx.scene.getObjectByName(this.mountName);
      this.search=this.mountSearchPeriod;
    }
    // In a vehicle the characters module says when a passenger has the gun out. Whoever fades takes his gun with him.
    group.visible=p.stance!=='dead' && this.mount?.visible!==false && !this.mount?.userData.hidden && !this.mount?.userData.empty && (p.vehicle===null || !!this.mount?.userData.armed);
    if (!group.visible) { this.fired.length=0; this.leaving.visible=this.seen=false; return; }
    this.seen=true;
    if (this.mount) {
      this.mount.getWorldPosition(group.position);
      this.mount.getWorldQuaternion(group.quaternion);
    } else {
      group.quaternion.setFromEuler(group.rotation.set(p.pitch,p.yaw,0,'YXZ'));
      const local=ctx.local?.state===p?ctx.local:null;
      group.position.fromArray(local?.position??p.position);
      group.position.y+=eyeHeight(p);
      const short=w==='pistol'||w==='revolver';
      group.position.add(this.v.set(.205*(local?.shoulder??1),p.aiming?-.113:-.208,short?-.562:-.323).applyQuaternion(group.quaternion));
      if(local) {
        this.v.fromArray(local.aim).sub(group.position);
        const yaw=Math.atan2(-this.v.x,-this.v.z);
        const pitch=Math.atan2(this.v.y,Math.hypot(this.v.x,this.v.z));
        group.rotation.set(pitch,yaw,0,'YXZ');
      }
    }
    const t=this.age;
    const thrown=isThrown(w);
    model.visible=!thrown || t>.48;
    this.age+=dt;
    if(!this.cycled&&this.age>=CYCLE){this.cycled=true;this.tell(fx,'cycle');}
    if (this.eject>=0 && this.age>=this.eject) { this.case(fx,0); this.eject=-1; }
    if(this.fresh){this.fresh=false;this.tell(fx,'draw');}
    // Nothing left: the finger notices before the head does.
    const pull=!!((p.motion?.buttons??0)&Button.fire),empty=spec.reload.length>0&&p.ammo===0;
    if(pull&&!this.pulled&&empty&&!p.reloading&&this.age>.12){this.tell(fx,'dry');this.heft.knock(-.5,.1,.5,0,-.05,0);}
    this.pulled=pull;
    const load=this.load,loading=LOADING[w],heavy=Math.min(1.7,.7+.09*(SIGNATURES[w].push*100)/3);
    // The animator may have moved the clock on in this picture already, so that hand and magazine are drawn at the same moment.
    load.dark=darkness(Number(frame.exposure.value));
    if(!load.moved)load.step(p,dt);
    load.moved=false;
    const {open,insert,chamber}=load;
    this.low=p.stance==='crouch';this.aiming=p.aiming;this.pace=Math.hypot(p.velocity[0],p.velocity[2]);
    if(load.began){this.tell(fx,'open');this.heft.knock(.6,0,1.2,0,-.1,.1);}
    if(load.dropped&&(w==='doubleBarrel'||w==='revolver'||w==='grenadeLauncher')) {
      for(let i=0;i<Math.min(this.rounds,spec.magazine);i++)this.case(fx,i);
      this.rounds=0;
    }
    // A round or a magazine goes home with the heel of the hand. The whole gun jumps.
    for(let i=0;i<load.fed;i++){this.tell(fx,'insert');this.heft.knock((loading==='shells'?.7:1.9)*heavy,.15,(loading==='shells'?.5:-1.1)*heavy,0,(loading==='shells'?.05:.3)*heavy,-.06);}
    if(load.closing)this.tell(fx,'chamber');
    // The action slams shut half-way through its stroke.
    if(load.shut)this.heft.knock((loading==='break'?2.6:-.9)*heavy,0,(loading==='break'?.4:1.5)*heavy,0,-.05,(loading==='break'?0:-.35)*heavy);
    const lift=open-chamber,gone=load.missing(w);
    this.brace.update(dt,w,load,Math.max(0,1-this.pace/3));
    wanted(loading,open,insert,chamber,this.goal);
    // An empty gun is held to be looked at, until somebody does something about it.
    if(empty&&!p.reloading&&t>.16){this.goal[0]+=.05;this.goal[2]+=.2;this.goal[4]-=.02;}
    this.heft.update(dt,this.goal);
    // The mover sampled the gun before the hands were posed. Keep that
    // transform for this picture, including the first flash. Recoil and
    // the next step of the draw spring belong to the next arm sample.
    const posed=this.mount?.userData.line?.weapon===w;
    if(dt>0||!posed)this.drawnAge=t;
    if(!posed)this.recoil(t);
    seatGrip(this.mount,w,group,this.root,this.v);
    // Slides and bolts are already back on the frame of the shot. Nothing that quick can be seen starting.
    const travel=t<.03?1:Math.max(0,1-(t-.03)/.055);
    const handCycle=this.working(this.drawnAge);
    const rack=Math.sin(Math.PI*chamber);
    const shell=model.getObjectByName('shell');
    if (shell) {
      shell.visible=insert>.34 && insert<1;
      const at=brought(loading,load,this.out);shell.position.set(at[0],.036+at[1],at[2]);
    }
    const slide=model.getObjectByName('slide');
    // Locked open on an empty magazine.
    if (slide) slide.position.z=.04*Math.min(1,Math.max(travel+rack,(p.ammo===0||gone)&&chamber===0?1:0));
    const bolt=model.getObjectByName('bolt');
    if (bolt) {
      bolt.position.z=BOLT*((manual(w)?handCycle:travel)+rack);
      if (w==='crossbow') bolt.visible=p.ammo>0 || insert>.7;
    }
    const pump=model.getObjectByName('pump');
    if (pump) pump.position.z=PUMP*(handCycle+rack);
    const lever=model.getObjectByName('lever');
    if (lever) this.lever(lever,handCycle);
    const cylinder=model.getObjectByName('cylinder');
    if (cylinder) {
      const angle=(this.rounds-1+unit(t/.104))*Math.PI/3;
      cylinder.rotation.z=angle;
      cylinder.position.set(.064*Math.sin(angle)-lift*.059,.064*(1-Math.cos(angle)),0);
    }
    const hinge=model.getObjectByName('break');
    if (hinge) {
      hinge.rotation.x=-.51*lift;
      hinge.position.y=.053*lift;
      hinge.position.z=.013*lift;
    }
    const mag=model.getObjectByName('magazinePart');
    if (mag) {
      const drops=loading==='rifle'||loading==='pistol',at=brought(loading,load,this.out);
      if(drops&&load.dropped) {
        // Out it falls, with a flick of the wrist. What was in it does not matter now.
        mag.position.set(0,-.05,.004);fx.drops.let(mag,p.velocity,this.seed+w.length);
        this.heft.knock(-.8,.3,-1.2,0,.08,0);
      }
      // The full one comes up from the belt, already in the hand.
      mag.visible=!gone&&!(drops&&open>=.42&&insert<.14&&chamber===0);
      mag.position.fromArray(at);
    }
    const belt=model.getObjectByName('belt');
    if (belt) { belt.position.x=.013*travel; belt.position.y=.043*lift; belt.visible=!(open>.5&&insert<.45&&chamber===0); }
    const feet=ctx.local?.state===p?ctx.local.position:p.position;
    this.putAway(p,feet,dt);
    if(this.leave>=1){
      this.root.updateWorldMatrix(true,false);
      this.root.getWorldPosition(this.held);this.held.x-=feet[0];this.held.y-=feet[1];this.held.z-=feet[2];this.root.getWorldQuaternion(this.turned);
    }
    this.blaze(p,dt,fx);
  }
}

import * as T from 'three/webgpu';
import { kickCurve, SIGNATURES } from './signatures.ts';
import { TICK_RATE, WEAPONS } from '../../shared/constants.ts';
import { Button } from '../../shared/types.ts';
import { eyeHeight } from '../../shared/movement.ts';
import type { PlayerState, Vec3, WeaponId } from '../../shared/types.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import type { ClientContext } from '../core/context.ts';
import type { Armory } from './models.ts';
import { eventSeed, type Effects, type EventOf } from './effects.ts';
import { darkness, fumble, Heft, LOADING, wanted, type Six } from './handling.ts';
import { frame } from '../render/uniforms.ts';

const clamp=T.MathUtils.clamp;
const unit=(x:number)=>clamp(x,0,1);
const isThrown=(w:WeaponId)=>w==='propane'||w==='grenade'||w==='dynamite'||w==='firework';

export class Rig {
  readonly root=new T.Group();
  readonly models: Armory;
  readonly mountName: string;
  readonly id: number;
  private mount?: T.Object3D;
  private weapon: WeaponId='pistol';
  private age=10;
  private reload=0;
  private rounds=0;
  private insertions=1;
  private seed=0;
  private eject=-1;
  /** Shots whose fire has not been drawn yet. It waits until the gun is where this frame puts it. */
  private readonly fired:EventOf<'shot'>[]=[];
  /** What is left of earlier kicks when the next one lands. */
  private carried=0;
  private lift=0;
  /** The hand has begun to work the bolt, pump or lever of the last shot. */
  private cycled=true;
  /** Barrel heat, 0 to 1. A hot barrel smokes after the last shot. */
  private heat=0;
  private wisp=0;
  private readonly heft=new Heft();
  private readonly goal:Six=[0,0,0,0,0,0];
  /** The empty magazine has left the gun and the full one is not there yet. */
  private dropped=false;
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
    for (const w of WEAPONS) this.models[w]=source[w].clone();
    this.root.add(this.models[this.weapon]);
    this.parent.add(this.root);
    ctx.scene.add(this.parent);
  }

  equip(w:WeaponId) {
    if (w===this.weapon) return;
    this.root.remove(this.models[this.weapon]);
    this.root.add(this.models[w]);
    this.weapon=w;
    this.age=10; this.reload=this.rounds=0; this.eject=-1;
    // It comes up from the sling or the belt, turned in, and swings into the hands.
    this.heft.equip(w);this.heft.jump([-.22,.34,.62,.01,-.04,.05]);this.dropped=false;this.fresh=true;
  }
  private fresh=false;

  shot(e:EventOf<'shot'>, fx:Effects) {
    this.equip(e.weapon);
    const feel=SIGNATURES[e.weapon];
    this.carried=Math.min(1.1,(1+this.carried)*Math.max(0,kickCurve(this.age,feel.recovery)));
    this.age=0;
    this.seed=eventSeed(e.seed);
    ++this.rounds;
    const w=e.weapon;
    this.eject=SIGNATURES[w].eject;
    this.cycled=w!=='huntingRifle'&&w!=='fiftyCal'&&w!=='pumpShotgun'&&w!=='leverAction';
    if(feel.flash)this.heat=Math.min(1,this.heat+.045+feel.flash*.13);
    fx.report(e);
    this.fired.push(e);
    // The hands read the gun before combat's own update. Moving it now puts the kick of gun, hands and camera in one frame.
    this.recoil(0);
  }

  /** Gun in the hands `t` seconds after the shot. */
  private recoil(t:number) {
    const w=this.weapon,feel=SIGNATURES[w],h=this.heft.at;
    const phase=t/feel.recovery,kick=kickCurve(t,feel.recovery)*(1+this.carried);
    const swing=Math.sin(Math.PI*unit(phase));
    const slash=w==='knife'?swing:w==='poleaxe'?1.28*swing:0;
    const side=w==='poleaxe'?-1:1;
    const toss=isThrown(w)?swing:0;
    const roll=feel.roll*kick*(w==='beltFed' && this.rounds%2?-1:1);
    this.root.rotation.set(feel.rise*kick+h[0]-.56*slash-.38*toss,h[1]+side*slash+.31*toss,
      h[2]-.47*side*slash+roll);
    this.root.position.set(roll*.12+h[3],h[4]-.075*toss,feel.push*kick+h[5]-.28*slash-.14*toss);
  }

  /** Fire leaves the muzzle where it is drawn this frame, and moves along with whoever holds the gun. */
  private blaze(p:PlayerState,dt:number,fx:Effects) {
    const {weapon:w,fired}=this, muzzle=this.models[w].getObjectByName('muzzle')!;
    if(this.wisp>0)this.wisp-=dt;
    this.heat=Math.max(0,this.heat-dt*(this.age>.25?.2:.02));
    const smoking=this.heat>.16&&this.age>.12&&this.wisp<=0;
    if(!fired.length&&!smoking)return;
    muzzle.updateWorldMatrix(true,false);
    this.v.setFromMatrixPosition(muzzle.matrixWorld).toArray(this.pos);
    for(const e of fired)if(e.weapon===w)fx.blaze(e,this.pos,false,p.velocity);
    fired.length=0;
    if(smoking){this.wisp=.07;fx.wisp(this.pos,this.heat,p.velocity);}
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
    this.search=this.reload=this.rounds=this.seed=this.lift=this.heat=this.wisp=this.carried=0;
    this.fired.length=0;
    this.age=10;this.eject=-1;this.mount=undefined;
    this.root.rotation.set(0,0,0);this.root.position.set(0,0,0);
    this.heft.reset();this.dropped=this.pulled=this.fresh=false;
    this.hide();
  }

  hide() { this.parent.visible=false; }

  pose(p:PlayerState,dt:number,ctx:ClientContext,fx:Effects) {
    this.equip(p.weapon);
    const w=this.weapon, model=this.models[w], spec=WEAPON_STATS[w], group=this.parent;
    if ((this.search-=dt)<=0) {
      this.mount=ctx.scene.getObjectByName(this.mountName);
      this.search=this.mountSearchPeriod;
    }
    // In a vehicle the characters module says when a passenger has the gun out.
    group.visible=p.stance!=='dead' && !this.mount?.userData.hidden && !this.mount?.userData.empty && (p.vehicle===null || !!this.mount?.userData.armed);
    if (!group.visible) { this.fired.length=0; return; }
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
    if(!this.cycled&&this.age>=.11){this.cycled=true;this.tell(fx,'cycle');}
    if (this.eject>=0 && this.age>=this.eject) { this.case(fx,0); this.eject=-1; }
    if(this.fresh){this.fresh=false;this.tell(fx,'draw');}
    // Nothing left: the finger notices before the head does.
    const pull=!!((p.motion?.buttons??0)&Button.fire),empty=spec.reload.length>0&&p.ammo===0;
    if(pull&&!this.pulled&&empty&&!p.reloading&&this.age>.12){this.tell(fx,'dry');this.heft.knock(-.5,.1,.5,0,-.05,0);}
    this.pulled=pull;
    let open=0,insert=0,chamber=0;
    const loading=LOADING[w],heavy=Math.min(1.7,.7+.09*(SIGNATURES[w].push*100)/3);
    if (p.reloading && spec.reload.length) {
      const [a,b,c]=spec.reload;
      if (this.reload===0) this.insertions=spec.perShell?Math.max(1,Math.min(p.reserve,spec.magazine-p.ammo)):1;
      const end=a.ticks+b.ticks*this.insertions;
      const old=this.reload;
      this.reload+=dt*TICK_RATE;
      if(old===0){this.tell(fx,'open');this.dropped=false;this.heft.knock(.6,0,1.2,0,-.1,.1);}
      const before=Math.floor((old-a.ticks)/b.ticks),after=Math.floor((this.reload-a.ticks)/b.ticks);
      // A round or a magazine is home when its stroke ends.
      // It goes home with the heel of the hand. The whole gun jumps.
      if(after>before&&after>=1&&after<=this.insertions){this.tell(fx,'insert');this.heft.knock((loading==='shells'?.7:1.9)*heavy,.15,(loading==='shells'?.5:-1.1)*heavy,0,(loading==='shells'?.05:.3)*heavy,-.06);}
      if(old<end&&this.reload>=end)this.tell(fx,'chamber');
      // The action slams shut half-way through its stroke.
      const shut=end+c.ticks*.5;
      if(old<shut&&this.reload>=shut)this.heft.knock((loading==='break'?2.6:-.9)*heavy,0,(loading==='break'?.4:1.5)*heavy,0,-.05,(loading==='break'?0:-.35)*heavy);
      open=unit(this.reload/a.ticks);
      insert=this.reload>=end?1:unit(((this.reload-a.ticks)%b.ticks)/b.ticks);
      chamber=unit((this.reload-end)/c.ticks);
      if (old<a.ticks && open===1 && (w==='doubleBarrel'||w==='revolver'||w==='grenadeLauncher')) {
        for (let i=0;i<Math.min(this.rounds,spec.magazine);i++) this.case(fx,i);
        this.rounds=0;
      }
    } else this.reload=0;
    const lift=open-chamber, removal=open-insert;
    this.lift=lift;
    wanted(loading,open,insert,chamber,this.goal);
    // An empty gun is held to be looked at, until somebody does something about it.
    if(empty&&!p.reloading&&t>.16){this.goal[0]+=.05;this.goal[2]+=.2;this.goal[4]-=.02;}
    this.heft.update(dt,this.goal);
    this.recoil(t);
    // Slides and bolts are already back on the frame of the shot. Nothing that quick can be seen starting.
    const travel=t<.03?1:Math.max(0,1-(t-.03)/.055);
    const handCycle=Math.sin(Math.PI*unit((t-.11)/Math.min(.59,46/spec.rpm)));
    const rack=Math.sin(Math.PI*chamber);
    const shell=model.getObjectByName('shell');
    if (shell) {
      shell.visible=insert>0 && insert<1;
      shell.position.set(-.044*(1-insert),.036-.16*(1-insert),.08*(1-insert));
    }
    const slide=model.getObjectByName('slide');
    // Locked open on an empty magazine.
    if (slide) slide.position.z=.04*Math.min(1,Math.max(travel+rack,p.ammo===0&&insert<1?1:0));
    const bolt=model.getObjectByName('bolt');
    if (bolt) {
      const hand=w==='huntingRifle'||w==='fiftyCal'||w==='pumpShotgun'||w==='leverAction';
      bolt.position.z=.069*((hand?handCycle:travel)+rack);
      if (w==='crossbow') bolt.visible=p.ammo>0 || insert>.7;
    }
    const pump=model.getObjectByName('pump');
    if (pump) pump.position.z=.089*(handCycle+rack);
    const lever=model.getObjectByName('lever');
    if (lever) { lever.rotation.x=.92*handCycle; lever.position.y=-.078*handCycle; }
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
      const drops=loading==='rifle'||loading==='pistol';
      if(drops&&p.reloading&&open>.42&&!this.dropped&&insert===0) {
        // Out it falls, with a flick of the wrist. What was in it does not matter now.
        this.dropped=true;mag.position.set(0,-.05,.004);fx.drops.let(mag,p.velocity,this.seed+this.reload);
        this.heft.knock(-.8,.3,-1.2,0,.08,0);
      }
      // The full one comes up from the belt, already in the hand.
      const gone=this.dropped&&insert<.14,[fx0,fy,fz]=drops&&p.reloading?fumble(insert,darkness(Number(frame.exposure.value))):[0,0,0];
      mag.visible=!gone&&!(this.dropped&&insert===0&&open>.42);
      mag.position.set(-.037*removal+fx0,-.31*(this.dropped?removal:insert>0?removal:0)+fy,.036*removal+fz);
      if(!p.reloading){mag.visible=true;this.dropped=false;}
    }
    const belt=model.getObjectByName('belt');
    if (belt) { belt.position.x=.013*travel; belt.position.y=.043*lift; belt.visible=removal<.64; }
    this.blaze(p,dt,fx);
  }
}

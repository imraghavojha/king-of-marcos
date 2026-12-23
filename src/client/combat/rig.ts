import * as T from 'three/webgpu';
import { SIGNATURES } from './signatures.ts';
import { TICK_RATE, WEAPONS } from '../../shared/constants.ts';
import { eyeHeight } from '../../shared/movement.ts';
import type { PlayerState, Vec3, WeaponId } from '../../shared/types.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import type { ClientContext } from '../core/context.ts';
import type { Armory } from './models.ts';
import { eventSeed, type Effects, type EventOf } from './effects.ts';

const clamp=T.MathUtils.clamp;
const unit=(x:number)=>clamp(x,0,1);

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
  }

  shot(e:EventOf<'shot'>, fx:Effects) {
    this.equip(e.weapon);
    this.age=0;
    this.seed=eventSeed(e.seed);
    ++this.rounds;
    const w=e.weapon;
    this.eject=SIGNATURES[w].eject;
    this.models[w].getObjectByName('muzzle')!.getWorldPosition(this.v).toArray(this.pos);
    fx.shot(e,this.pos);
  }

  private case(fx:Effects, offset:number) {
    const w=this.weapon;
    this.models[w].getObjectByName('port')!.getWorldPosition(this.v).toArray(this.pos);
    this.right.set(1,0,0).applyQuaternion(this.parent.quaternion);
    fx.debris.casing(this.pos,this.right,this.seed+offset,w);
  }

  reset(){
    this.search=this.reload=this.rounds=this.seed=0;
    this.age=10;this.eject=-1;this.mount=undefined;
    this.root.rotation.set(0,0,0);this.root.position.set(0,0,0);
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
    group.visible=p.stance!=='dead' && (p.vehicle===null || !!this.mount?.userData.armed);
    if (!group.visible) return;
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
    const thrown=w==='propane'||w==='grenade'||w==='dynamite'||w==='firework';
    model.visible=!thrown || t>.48;
    this.age+=dt;
    if (this.eject>=0 && this.age>=this.eject) { this.case(fx,0); this.eject=-1; }
    let open=0,insert=0,chamber=0;
    if (p.reloading && spec.reload.length) {
      const [a,b,c]=spec.reload;
      if (this.reload===0) this.insertions=spec.perShell?Math.max(1,Math.min(p.reserve,spec.magazine-p.ammo)):1;
      const end=a.ticks+b.ticks*this.insertions;
      const old=this.reload;
      this.reload+=dt*TICK_RATE;
      open=unit(this.reload/a.ticks);
      insert=this.reload>=end?1:unit(((this.reload-a.ticks)%b.ticks)/b.ticks);
      chamber=unit((this.reload-end)/c.ticks);
      if (old<a.ticks && open===1 && (w==='doubleBarrel'||w==='revolver'||w==='grenadeLauncher')) {
        for (let i=0;i<Math.min(this.rounds,spec.magazine);i++) this.case(fx,i);
        this.rounds=0;
      }
    } else this.reload=0;
    const lift=open-chamber, removal=open-insert;
    const feel=SIGNATURES[w];
    const phase=t/feel.recovery;
    const kick=(1-Math.exp(-20*(phase+.04)))*Math.exp(-3.4*phase)*Math.max(0,Math.cos(Math.min(Math.PI/2,phase*2.4)));
    const travel=Math.sin(Math.PI*unit(t/.107));
    const handCycle=Math.sin(Math.PI*unit((t-.11)/Math.min(.59,46/spec.rpm)));
    const rack=Math.sin(Math.PI*chamber);
    const punch=spec.recoil[0][1]*kick;
    const swing=Math.sin(Math.PI*unit(phase));
    const slash=w==='knife'?swing:w==='poleaxe'?1.28*swing:0;
    const side=w==='poleaxe'?-1:1;
    const toss=thrown?swing:0;
    const roll=feel.roll*punch*(w==='beltFed' && this.rounds%2?-1:1);
    this.root.rotation.set(punch*feel.rise+.37*lift-.56*slash-.38*toss,-.18*lift+side*slash+.31*toss,
      .58*lift-.47*side*slash+roll);
    this.root.position.set(roll*.12,-.089*lift-.075*toss,punch*feel.push-.28*slash-.14*toss);
    const shell=model.getObjectByName('shell');
    if (shell) {
      shell.visible=insert>0 && insert<1;
      shell.position.set(-.044*(1-insert),.036-.16*(1-insert),.08*(1-insert));
    }
    const slide=model.getObjectByName('slide');
    if (slide) slide.position.z=.031*(travel+rack);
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
    if (mag) mag.position.set(-.037*removal,-.31*removal,.036*removal);
    const belt=model.getObjectByName('belt');
    if (belt) { belt.position.x=.013*travel; belt.position.y=.043*lift; belt.visible=removal<.64; }
  }
}

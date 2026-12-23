import * as T from 'three/webgpu';
import type { ClientContext, ClientModule } from '../core/context.ts';
import type { SimEvent, SurfaceId, Vec3, WeaponId } from '../../shared/types.ts';
import { loadModels, type Armory } from './models.ts';
import { Effects, type EventOf } from './effects.ts';
import { Flights } from './projectiles.ts';
import { initLighting } from './lighting.ts';
import { LooseProps } from './props.ts';
import { Specialists } from './specialists.ts';
import { SIGNATURES } from './signatures.ts';
import { Rig } from './rig.ts';
import type { Range } from './range.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';

export { SOCKETS } from './sockets.ts';
export type HitCue = (hit:EventOf<'soldierHit'>)=>void;
const services=new WeakMap<ClientContext,Combat>();
export function combatFor(ctx:ClientContext) { return services.get(ctx); }

export class Combat implements ClientModule {
  readonly name='combat';
  private propsPending?:Promise<LooseProps>;
  private loose?:LooseProps;
  props() {
    return this.propsPending??=LooseProps.create(this.ctx).then(pool=>this.loose=pool);
  }
  private ctx!:ClientContext;
  private models!:Armory;
  fx!:Effects;
  flights!:Flights;
  specialists!:Specialists;
  readonly rigs=new Map<number,Rig>();
  range?:Range;
  readonly cues=new Set<HitCue>();
  private readonly edge=document.createElement('div');
  private hurt=0;
  private kick=0;
  private applied=0;
  private readonly orientation=new T.Quaternion();
  private readonly inverse=new T.Quaternion();
  private readonly trajectory:EventOf<'projectile'>={type:'projectile',id:0,kind:'bolt',origin:[0,0,0],velocity:[0,0,0]};
  panel?: (building:number,id:number)=>{center:Vec3,surface:SurfaceId}|undefined;
  private readonly collapseImpulse:Vec3=[0,-1.2,0];
  private readonly toward=new T.Vector3();
  private shooter=-1;
  private shotAge=1;
  private shotSeed=0;
  private released?:WeaponId;

  async init(ctx:ClientContext) {
    this.ctx=ctx;
    const boxes=ctx.level?.world.boxes;
    if(boxes) {
      const bases=new Map<number,number>();
      for(const box of boxes)bases.set(box.b,box.base);
      this.panel=(building,id)=>{
        const base=bases.get(building);
        if (base===undefined) return;
        const box=boxes[base+id];
        return box?.b===building?box.panel:undefined;
      };
    }
    await initLighting(ctx);
    this.fx=new Effects(ctx);

    this.specialists=new Specialists(ctx,this.fx);
    this.models=await loadModels();
    this.flights=new Flights(ctx,this.models);
    services.set(ctx,this);
    this.edge.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0';
    ctx.ui.append(this.edge);
    if (ctx.params.has('range') || (ctx.params.get('only')==='combat' && !ctx.level)) {
      const {Range}=await import('./range.ts');
      this.range=new Range(ctx,this);
      this.rig(0).pose(this.range.player,0,ctx,this.fx);
    }
  }

  private rig(id:number) {
    let rig=this.rigs.get(id);
    if (!rig) {
      rig=new Rig(id,this.ctx,this.models);
      this.rigs.set(id,rig);
    }
    return rig;
  }

  events(batch:SimEvent[]) {
    if (!this.range) for (let i=0;i<batch.length;i++) this.handle(batch[i]);
  }

  handle(e:SimEvent) {
    const ctx=this.ctx;
    switch(e.type) {
      case 'shot': {
        this.released=e.weapon;
        this.shooter=e.shooter; this.shotAge=0; this.shotSeed=e.seed;
        const rig=this.rigs.get(e.shooter);
        if (rig) rig.shot(e,this.fx);
        else this.fx.shot(e,e.origin);
        if (e.weapon==='crossbow') {
          // A captured crossbow is resolved by the sim as a ray hit.
          const f=this.trajectory;
          f.id=e.seed; f.origin=e.origin;
          for (let i=0;i<3;i++) f.velocity[i]=e.direction[i]*53;
          this.flights.launch(f);
        }
        if (!ctx.local && e.shooter===ctx.transport.playerId) this.kick+=WEAPON_STATS[e.weapon].recoil[0][1]*.24*SIGNATURES[e.weapon].push;
        break;
      }
      case 'impact':
        this.flights.land(e.position,false);
        this.fx.impact(e);
        break;
      case 'explosion':
        this.flights.land(e.position,true);
        this.specialists.explosion(e);
        this.fx.explosion(e);
        break;
      case 'projectile':
        if(!this.specialists.intercept(e))this.flights.launch(e,this.shotAge<.075?this.released:undefined);
        if(e.kind==='grenade')this.released=undefined;
        break;
      case 'soldierHit':
        if (e.armor!=='deflect') this.fx.blood(e.position,e.impulse,this.shotSeed+e.soldier);
        this.range?.react(e.soldier,this.fx.targetScale());
        if (this.shooter===ctx.transport.playerId && this.shotAge<.075) {
          if(ctx.local)ctx.local.shake(.023);else this.kick+=.0014;
          for (const listener of this.cues) listener(e);
        }
        break;
      case 'panelBreak':
        this.fx.breakPanel(e.point,e.impulse,this.panel?.(e.building,e.panel)?.surface??(this.range?'wood':'concrete'),e.seed);
        break;
      case 'collapse':
        if (this.panel) for (let i=0;i<Math.min(12,e.panels.length);i++) {
          const part=this.panel(e.building,e.panels[i]);
          if (part) this.fx.debris.burst(part.center,this.collapseImpulse,part.surface,e.seed+i,11,.34);
        }
        break;
      case 'playerHurt':
        if (e.player===ctx.transport.playerId) this.damage(e.from,e.amount);
        break;
    }
  }

  private damage(from:Vec3,amount:number) {
    const cam=this.ctx.camera;
    const p=this.toward.fromArray(from).sub(cam.position).applyQuaternion(this.inverse.copy(cam.quaternion).invert());
    const theta=Math.atan2(p.x,-p.z);
    const x=50+50*Math.sin(theta),y=50-50*Math.cos(theta);
    this.edge.style.background='radial-gradient(ellipse 42% 31% at '+x+'% '+y+'%, rgba(126,10,7,.64), transparent 87%)';
    this.hurt=Math.min(.9,.28+amount*.009);
    if(!this.ctx.local)this.kick+=.006;
  }

  update(dt:number,ctx:ClientContext) {
    this.shotAge+=dt;
    if (this.range) {
      this.range.update(dt);
      this.rig(0).pose(this.range.player,dt,ctx,this.fx);
    } else if (ctx.snapshot) {
      for (const rig of this.rigs.values()) rig.hide();
      for (const player of ctx.snapshot.players) {
        const state=player.id===ctx.transport.playerId && ctx.local?ctx.local.state:player;
        this.rig(player.id).pose(state,dt,ctx,this.fx);
      }
    }
    if (this.hurt>0) {
      this.hurt=Math.max(0,this.hurt-dt*1.46);
      this.edge.style.opacity=String(this.hurt);
    }
    const cam=ctx.camera;
    if (this.applied && cam.quaternion.equals(this.orientation)) cam.rotateX(-this.applied);
    this.applied=Math.min(.034,this.kick);
    if (this.applied>.00001) {
      cam.rotateX(this.applied);
      this.orientation.copy(cam.quaternion);
    } else this.applied=0;
    this.kick*=Math.exp(-16*dt);
    this.specialists.update(dt,!this.range);
    this.flights.update(dt,this.fx.particles);
    this.fx.update(dt);
    this.loose?.update(dt);
  }
}

export function create() { return new Combat(); }

import { part } from '../core/held.ts';
import * as T from 'three/webgpu';
import { strikes, type Strike } from '../world/buildings/strike.ts';
import { drawnAt } from '../world/buildings/carry.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import type { SimEvent, SurfaceId, Vec3, WeaponId } from '../../shared/types.ts';
import { loadModels, type Armory } from './models.ts';
import { Effects, type EventOf } from './effects.ts';
import { Flights } from './projectiles.ts';
import { Hazards } from './hazards.ts';
import { Strain } from './strain.ts';
import { prediction } from './prediction.ts';
import { lighting,initLighting } from './lighting.ts';
import { LooseProps } from './props.ts';
import { Specialists } from './specialists.ts';
import { SIGNATURES } from './signatures.ts';
import { Rig } from './rig.ts';
import type { Range } from './range.ts';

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
  private benchmark?:(()=>void);
  private ctx!:ClientContext;
  private models!:Armory;
  fx!:Effects;
  flights!:Flights;
  hazards!:Hazards;
  private strain!:Strain;
  private readonly input={seq:0,buttons:0,moveX:0,moveY:0,yaw:0,pitch:0,weaponSlot:0};
  private readonly fire=(shot:EventOf<'shot'>)=>this.handle(shot);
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
    this.fx.jolt=(radians)=>{this.kick+=radians;};
    this.hazards=new Hazards(ctx,this.fx);
    this.strain=new Strain(ctx,this.fx);
    prediction(ctx).echo=e=>this.confirm(e);

    this.specialists=new Specialists(ctx,this.fx);
    this.models=await loadModels(ctx);
    await this.fx.ready;
    this.flights=new Flights(ctx,this.models);
    // Behind the title card. On a first visit play does not wait for them.
    if(!ctx.assets.afterStart)await Promise.all([this.flights.ready,this.specialists.ready]);
    // The pools are in the scene already. Weapons only enter it in somebody's hands, so the renderer is told about them.
    lighting(ctx)?.render.prepare(...Object.values(this.models));
    services.set(ctx,this);
    if(ctx.params.has('only') && ctx.params.has('combatLoad')) {
      this.benchmark=(await import('./bake/load.ts')).load(this,ctx);
    }
    this.edge.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0';
    ctx.ui.append(this.edge);
    if (ctx.params.has('range') || (ctx.params.get('only')==='combat' && !ctx.level)) {
      const {Range}=await import('./range.ts');
      this.range=new Range(ctx,this);
      this.rig(0).pose(this.range.player,0,ctx,this.fx);
    }
  }

  private cough=0;private call=1;
  /** Whoever stands in the dust coughs, and now and then one calls into it. Only for the ear: that nobody strikes there is the simulation's (sim/gust.ts). */
  private breathe(dt:number) {
    this.cough-=dt;this.call-=dt;
    if(this.cough>0)return;
    this.cough=.15;
    const men=this.ctx.snapshot?.soldiers,haze=this.fx.haze,eye=this.ctx.camera.position;
    if(!men?.count)return;
    // Any forty of them, from a different place each time. A host of three thousand is not gone through for a cough.
    const from=Math.floor(Math.random()*men.count);
    for(let k=0,n=Math.min(men.count,40);k<n;k++) {
      const i=(from+k)%men.count,x=men.x[i],y=men.y[i],z=men.z[i];
      if(Math.hypot(x-eye.x,z-eye.z)>32||men.pose?.[i]||!haze.chokes(x,y+1,z))continue;
      const calls=this.call<=0;
      this.fx.tell(calls?'lost':'cough',[x,y+1.6,z],men.look[i]);
      if(calls)this.call=1.5+Math.random()*1.4;
      this.cough=.3+Math.random()*.6;
      return;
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

  reset(_broken:Record<number,number[]>,ctx:ClientContext){
    this.delayed.length=0;
    this.fx.reset();this.flights.reset();this.specialists.reset();this.hazards.reset();this.strain.reset();
    this.loose?.reset();prediction(ctx).reset();
    for(const rig of this.rigs.values())rig.reset();
    this.edge.style.opacity='0';
    if(this.applied&&ctx.camera.quaternion.equals(this.orientation))ctx.camera.rotateX(-this.applied);
    this.hurt=this.applied=this.kick=this.shotSeed=0;
    this.shooter=-1;this.shotAge=1;this.released=undefined;
  }

  private confirm(e:EventOf<'shot'>) {
    this.released=e.weapon;this.shooter=e.shooter;this.shotAge=0;this.shotSeed=e.seed;
    this.fx.confirm(e);
  }

  private readonly delayed:{event:SimEvent;hit:Strike}[]=[];
  fired(shots:EventOf<'shot'>[]) {
    for (const shot of shots) part('shot',()=>this.handle(shot));
  }
  events(batch:SimEvent[],_ctx?:ClientContext,shown=batch) {
    if(this.range)return;
    const state=prediction(this.ctx), hits=strikes(batch,this.ctx);
    for(let i=0;i<batch.length;i++){
      const e=batch[i],next=batch[i+1], hit=hits.get(e);
      if(hit) {
        // Keep the chips and boulder dust on the renderer's contact tick. The
        // simulation and the network still consume the original events.
        this.delayed.push({event:e,hit});
        continue;
      }
      if(!state.driven&&e.type==='shot'&&state.consume(this.ctx,e))continue;
      // The impact still needs its shooter's identity, seed and direction
      // on the host tick. Only the gun and its report wait for the hands.
      if(e.type==='shot' && shown!==batch && !shown.includes(e)) {
        this.confirm(e);
        continue;
      }
      const contact=e.type==='impact' && next?.type==='soldierHit' && next.position[0]===e.position[0]
        && next.position[1]===e.position[1] && next.position[2]===e.position[2] ? next : undefined;
      part('combat '+e.type,()=>this.handle(e,contact));
    }
  }

  handle(e:SimEvent,contact?:EventOf<'soldierHit'>) {
    const ctx=this.ctx;
    switch(e.type) {
      case 'rangedWarning':this.hazards.warn(e);break;
      case 'mission':this.hazards.cue(e.phase);break;
      case 'pickup':
        if(e.player===ctx.transport.playerId)prediction(ctx).pickup(ctx,e.weapon);
        break;
      case 'soldierDeath':this.fx.wounds.death(e);break;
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
        if (!ctx.local && e.shooter===ctx.transport.playerId) this.kick+=SIGNATURES[e.weapon].view[1];
        // The background tears for four or five pictures, as in The Last of Us: a picture that stays sharp has no weight in it. The gun and the man stay.
        if(e.shooter===ctx.transport.playerId&&e.weapon!=='crossbow'){const r=lighting(ctx)?.render;if(r)r.shock=Math.max(r.shock,Math.min(1,.4+SIGNATURES[e.weapon].view[1]*12));}
        break;
      }
      case 'impact':
        this.flights.land(e.position,false);
        this.fx.impact(e,contact);
        if(!contact)this.strain.impact(e);
        break;
      case 'explosion':
        this.flights.land(e.position,true,e.kind);
        this.specialists.explosion(e);
        this.fx.explosion(e);
        this.strain.explosion(e);
        break;
      case 'clatter': {
        // Off the street, and seen to arrive: splinters of the bottle, a chip and dust off the brick.
        const bottle=e.kind==='bottle',r=e.position;
        this.flights.shatters(r,e.kind,e.soldier!==undefined);
        this.fx.debris.burst(r,[0,1.2,0],bottle?'glass':'brick',Math.round((r[0]+r[2])*97),bottle?16:6,bottle?.05:.03);
        this.fx.haze.puff(r,[0,.5,0],.12,bottle?.35:.5,bottle?0xc9d6cf:0xa88470,.35,.6,1.2);
        break;
      }
      case 'body':
        this.specialists.dropped(e);
        break;
      case 'projectile':
        if(!this.specialists.intercept(e))this.flights.launch(e,this.shotAge<.075?this.released:undefined);
        if(e.kind==='grenade')this.released=undefined;
        break;
      case 'soldierHit':
        if (e.armor!=='deflect') this.fx.tell('flesh',e.position,this.fx.targetScale());
        if (e.armor!=='deflect') this.fx.wounds.hit(e,this.shotSeed+e.soldier,this.fx.targetScale());
        this.range?.react(e.soldier,this.fx.targetScale());
        if (this.shooter===ctx.transport.playerId && this.shotAge<.075) {
          if(ctx.local)ctx.local.shake(.023);else this.kick+=.0014;
          for (const listener of this.cues) listener(e);
        }
        break;
      case 'panelBreak':
        lighting(ctx)?.render.decals.removeOwner(e.building*65536+e.panel);
        this.fx.breakPanel(e.point,e.impulse,this.panel?.(e.building,e.panel)?.surface??(this.range?'wood':'concrete'),e.seed);
        break;
      case 'collapseWarning': this.strain.gives(e); break;
      case 'collapse':
        if(this.panel) {
          const decals=lighting(ctx)?.render.decals;
          let remaining=ctx.tier==='low'?10:20,x=0,z=0,low=Infinity,wide=0,known=0;
          for(let i=0;i<e.panels.length;i++){
            const part=this.panel(e.building,e.panels[i]);
            decals?.removeOwner(e.building*65536+e.panels[i]);
            if(part){const [a,b,c]=part.center;x+=a;z+=c;low=Math.min(low,b);known++;wide=Math.max(wide,Math.hypot(a-x/known,c-z/known));}
            if(!part || remaining<=0 || this.toward.fromArray(part.center).distanceToSquared(ctx.camera.position)>6400)continue;
            remaining--;
            this.fx.debris.burst(part.center,this.collapseImpulse,part.surface,e.seed+i,9,.11);
            this.fx.haze.puff(part.center,[0,-1.7,0],.5,1+(i%5)*.12,i%2?0x968d81:0xbdb29f,.4,2.6,1.3).age=-(i%5)*.046;
          }
          // Half a house and more: its dust fills the street.
          if(known>=14&&this.toward.set(x/known,low,z/known).distanceTo(ctx.camera.position)<140) {
            const floor=ctx.world.floorBelow?.(x/known,z/known,low)??ctx.world.groundHeight(x/known,z/known);
            this.fx.haze.collapse([x/known,floor+.3,z/known],Math.min(9,wide),0x9d9fa4,0xc9ccd1);
          }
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
    if(this.delayed.length && ctx.level?.world.course) {
      const clock=drawnAt(ctx,ctx.level.world.course);
      for(let i=0;i<this.delayed.length;) {
        const {event,hit}=this.delayed[i];
        if(clock<hit.tick){i++;continue;}
        // Fitted surfaces throw their own stone and pale mortar. A ground
        // explosion here would throw a second, dark column through the rider.
        if(event.type==='panelBreak') lighting(ctx)?.render.decals.removeOwner(event.building*65536+event.panel);
        else if(event.type==='explosion') {
          this.flights.land(event.position,true,event.kind);
          this.specialists.explosion(event);
          this.strain.explosion(event);
        }
        this.delayed.splice(i,1);
      }
    }
    if(this.benchmark){dt=1/60;this.benchmark();}
    this.shotAge+=dt;
    const local=ctx.local, state=prediction(ctx);
    // Clients with input dispatch installed predict before all consumers. Isolated
    // transports can still drive local visuals directly from predicted movement.
    if(local&&!state.driven&&'self' in ctx.transport) {
      const f=this.input,p=local.state;
      f.seq=p.ackSeq;f.buttons=p.motion?.buttons??0;f.yaw=p.yaw;f.pitch=p.pitch;
      f.weaponSlot=-1;
      state.predict(ctx,f,this.fire);
    }
    this.hazards.update(dt);
    this.strain.update(dt);
    this.breathe(dt);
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

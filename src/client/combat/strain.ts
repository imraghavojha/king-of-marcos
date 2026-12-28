import { isFlat, type Panel } from '../../shared/city.ts';
import { toWorld } from '../../shared/city-load.ts';
import type { SurfaceId, Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import type { Effects, EventOf } from './effects.ts';
import { TINT } from './debris.ts';
import { lighting } from './lighting.ts';
import { TILE } from './particles.ts';
import { dimmed, indoors } from './shade.ts';
import { stageOf } from './wear.ts';

/** What each kind of explosion does at its centre, as in the simulation. */
const BLAST:Record<EventOf<'explosion'>['kind'],number>={grenade:165,dynamite:200,propane:200,firework:40,firePot:90,boulder:200};
/** These crack and crumble. Glass goes at once and metal bends. */
const BRITTLE=new Set<SurfaceId>(['brick','concrete','limestone','stucco','drywall','tile','wood']);

interface Tired { point:Vec3; normal:Vec3; surface:SurfaceId; until:number; next:number; wide:number }

/** What will let go at `until`. `cracks`: so many it has shown. */
interface Doomed { i:number; panel:Panel; owner:number; from:number; until:number; next:number; cracks:number }

/**
 * A wall shows that it is going before it goes. The simulation takes the energy of every impact off a panel and sends both, so the same
 * sum can be kept here: cracks first, then its skin falls off, then dust runs out of it until it breaks.
 */
export class Strain {
  private readonly lost=new Map<number,number>();
  private readonly tired=new Map<number,Tired>();
  private readonly ctx:ClientContext;
  private readonly fx:Effects;
  private doomed:Doomed[]=[];
  private time=0;
  constructor(ctx:ClientContext,fx:Effects) { this.ctx=ctx;this.fx=fx; }
  reset() { this.lost.clear();this.tired.clear();this.doomed.length=0; }

  impact(e:EventOf<'impact'>) {
    if(!BRITTLE.has(e.surface))return;
    const n=e.normal,p=e.position,hit=this.ctx.world.raycast([p[0]+n[0]*.12,p[1]+n[1]*.12,p[2]+n[2]*.12],[-n[0],-n[1],-n[2]],.3);
    if(!hit||hit.building<0||hit.panel<0)return;
    const base=this.ctx.level?.world.panelBase(hit.building);
    if(base!==undefined)this.wear(base+hit.panel,e.energy,hit.point,hit.normal,e.seed);
  }
  /** Everything around a blast that is still standing after it. */
  explosion(e:EventOf<'explosion'>) {
    const world=this.ctx.level?.world;
    if(!world)return;
    const [x,y,z]=e.position;
    for(const i of [...world.around(x,z,e.radius)]) {
      const box=world.boxes[i];
      if(box.owner!==i||world.hp[i]<=0||!BRITTLE.has(box.panel.surface))continue;
      const c=box.panel.center,d=Math.hypot(c[0]-x,c[1]-y,c[2]-z);
      if(d>=e.radius)continue;
      // The spot on the wall that faces the blast.
      const l=d||1,hit=this.ctx.world.raycast([x,y,z],[(c[0]-x)/l,(c[1]-y)/l,(c[2]-z)/l],e.radius+2);
      if(hit&&hit.building===box.b&&hit.panel===box.id)this.wear(i,BLAST[e.kind]*2*(1-d/e.radius),hit.point,hit.normal,e.seed+i);
    }
  }

  private wear(i:number,amount:number,point:Vec3,normal:Vec3,seed:number) {
    const world=this.ctx.level!.world,{panel,b,id}=world.boxes[i];
    if(world.hp[i]<=0||!panel.health)return;
    const before=this.lost.get(i)??0,now=before+amount/panel.health;
    this.lost.set(i,now);
    const stage=stageOf(now);
    if(stage<=stageOf(before))return;
    const {fx}=this,r=fx.particles.random,surface=panel.surface,flat=Math.abs(normal[1])>.6,owner=b*65536+id;
    r.seed=(seed*4294967296)>>>0||i+1;
    // Along the wall, and up it.
    const ax=flat?1:-normal[2],az=flat?0:normal[0],spot=(u:number,v:number):Vec3=>[point[0]+ax*u,point[1]+(flat?0:v),point[2]+az*u+(flat?v:0)];
    const decals=lighting(this.ctx)?.render.decals;
    // One more crack with every step, away from the last. Heaped up they would look like hair.
    decals?.add({kind:'crack',position:spot(r.signed()*.55*(stage-1),r.signed()*.5*(stage-1)),normal,size:.8+.45*stage,seed:r.next()*1000,amount:.6+.1*stage,owner});
    if(this.far(point)>45)return;
    const wood=surface==='wood',tint=TINT[surface],skin=surface==='drywall'||surface==='stucco';
    // Skin and corners come off and lie at its foot.
    if(stage>1||!wood)fx.debris.burst(spot(0,.1),[normal[0]*1.8,.4,normal[2]*1.8],surface,r.seed,(this.ctx.tier==='low'?3:5)*stage,wood?.1:.035+.014*stage);
    const shade=indoors(this.ctx,[point[0]+normal[0]*.2,point[1],point[2]+normal[2]*.2]);
    for(let k=0,n=(this.ctx.tier==='low'?5:12)*stage;k<n;k++) {
      const chip=fx.particles.emit(wood?TILE.splinter+(k&1):TILE.lump+(k&3),spot(r.signed()*.3*stage,r.signed()*.3*stage),dimmed(k%3?tint:0xb9b1a3,shade),wood?.12+r.next()*.16:.01+r.next()**4*.05,.7+r.next()*.7,1);
      chip.vel.set(normal[0]*(1+r.next()*2)+r.signed(),r.next()*1.8,normal[2]*(1+r.next()*2)+r.signed());chip.gravity=9.81;chip.spin=r.signed()*12;
    }
    fx.haze.puff(spot(0,0),[normal[0]*1.6,-.2,normal[2]*1.6],.35,.6+.15*stage,skin?0xcfc8ba:wood?0xa8977c:surface==='brick'?0xa88470:0xaca595,.4,.8+.4*stage,2);
    fx.tell('wall',point,stage/3);
    if(stage===3)this.tired.set(i,{point,normal,surface,until:this.time+7,next:0,wide:Math.min(1.4,panel.half[0])});
  }
  /** Its support is gone and it creaks. Whoever stands under it sees the cracks open over his head, and dust and plaster run out all over it, more and more, until it comes. */
  gives(e:EventOf<'collapseWarning'>) {
    const world=this.ctx.level?.world,base=world?.panelBase(e.building);
    if(!world||base===undefined)return;
    const most=this.ctx.tier==='low'?5:12,near=e.panels.map(p=>base+p).filter(i=>world.boxes[i]&&world.hp[i]>0&&world.boxes[i].panel.mass>=60&&this.far(world.boxes[i].panel.center)<45);
    // The lowest first: they hide the others from whoever is under them.
    near.sort((a,b)=>world.boxes[a].panel.center[1]-world.boxes[b].panel.center[1]||this.far(world.boxes[a].panel.center)-this.far(world.boxes[b].panel.center));
    for(const i of near.slice(0,most)) {
      const {panel,b,id}=world.boxes[i];
      this.doomed.push({i,panel,owner:b*65536+id,from:this.time,until:this.time+e.ticks/30,next:0,cracks:0});
    }
  }
  /** Somewhere on the side of it that people see: under a ceiling, or on the face of a wall towards the lens. */
  private face(p:Panel,u:number,v:number):{at:Vec3;normal:Vec3} {
    const flat=isFlat(p.kind),c=this.ctx.camera.position,out=toWorld(p,0,0,1).map((n,k)=>n-p.center[k]) as Vec3,side=(c.x-p.center[0])*out[0]+(c.z-p.center[2])*out[2]<0?-1:1;
    const at=(flat?toWorld(p,u*p.half[0],-p.half[1]-.02,v*p.half[2]):toWorld(p,u*p.half[0],v*p.half[1],side*(p.half[2]+.02))) as Vec3;
    return {at,normal:flat?[0,-1,0]:[out[0]*side,out[1]*side,out[2]*side]};
  }
  private crumble(dt:number) {
    const {fx}=this,r=fx.particles.random,low=this.ctx.tier==='low';
    this.doomed=this.doomed.filter(d=>this.time<d.until&&(this.ctx.level?.world.hp[d.i]??0)>0);
    for(const d of this.doomed) {
      const k=(this.time-d.from)/(d.until-d.from),{panel:p}=d,tint=TINT[p.surface],pale=p.surface==='wood'?0xcfc8ba:tint;
      if(d.cracks<=k*3) {
        const {at,normal}=this.face(p,r.signed()*.6,r.signed()*.6);
        d.cracks++;
        lighting(this.ctx)?.render.decals.add({kind:'crack',position:at,normal,size:1.1+.5*d.cracks,seed:r.next()*1000,amount:.6+.1*d.cracks,owner:d.owner});
        fx.debris.burst(at,[normal[0]*1.2,-.4,normal[2]*1.2],p.surface==='wood'?'drywall':p.surface,(r.next()*4294967296)>>>0,(low?2:4)*d.cracks,.05);
        fx.haze.puff(at,[normal[0]*.8,-1.1,normal[2]*.8],.5,1+.2*d.cracks,pale,.34+.06*d.cracks,1.3,1.8);
      }
      if((d.next-=dt)>0)continue;
      d.next=(low?.12:.05)*(1.25-k);
      const {at,normal}=this.face(p,r.signed(),r.signed()),thread=fx.particles.emit(TILE.smoke,at,pale,.09+.08*k,.9,.45);
      thread.vel.set(normal[0]*.4,-.9,normal[2]*.4);thread.gravity=3;thread.growth=.35;
      const crumb=fx.particles.emit(TILE.lump+(r.next()*4|0),at,pale,.02+r.next()**2*.07*(1+k),1.1,1);
      crumb.gravity=9.81;crumb.spin=r.signed()*9;
    }
  }
  private far([x,y,z]:Vec3) { const c=this.ctx.camera.position;return Math.hypot(x-c.x,y-c.y,z-c.z); }

  /** Dust and crumbs run out of a wall that hardly stands. */
  update(dt:number) {
    this.time+=dt;
    if(this.doomed.length)this.crumble(dt);
    const world=this.ctx.level?.world;
    for(const [i,t] of this.tired) {
      if(this.time>t.until||!world||world.hp[i]<=0){this.tired.delete(i);continue;}
      if((t.next-=dt)>0)continue;
      const r=this.fx.particles.random,{point,normal}=t,u=r.signed()*t.wide;
      t.next=.05+r.next()*.22;
      const from:Vec3=[point[0]-normal[2]*u+normal[0]*.06,point[1]+r.signed()*.8,point[2]+normal[0]*u+normal[2]*.06];
      const thread=this.fx.particles.emit(TILE.smoke,from,TINT[t.surface],.07,.8,.4);thread.vel.y=-.7;thread.gravity=3;thread.growth=.3;
      const crumb=this.fx.particles.emit(TILE.lump+(r.next()*4|0),from,TINT[t.surface],.015+r.next()*.03,.9,1);crumb.gravity=9.81;
    }
  }
}

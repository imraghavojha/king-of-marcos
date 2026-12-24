import type { SimEvent, SurfaceId, Vec3 } from '../../shared/types.ts';
import { toWorld } from '../../shared/course.ts';
import type { ClientContext } from '../core/context.ts';
import { combatFor } from './index.ts';
import { TINT } from './debris.ts';
import { TILE } from './particles.ts';

export type Heave = Extract<SimEvent,{type:'heave'}>;

/** The piece's nearest solid block: what it is made of and how far it reaches, in world metres. */
function near(e:Heave,ctx:ClientContext) {
  const course=ctx.level?.world.course, i=course?.piece(e.piece)??-1;
  let surface:SurfaceId='concrete',best=Infinity,reach=1+e.energy*4;
  const low:Vec3=[...e.position];
  if(course&&i>=0) {
    const pose=course.pose(i);
    for(const b of course.def.pieces![i].blocks) {
      if(b.look==='none')continue;
      const c=toWorld(pose,b.at),d=Math.hypot(c[0]-e.position[0],c[1]-e.position[1],c[2]-e.position[2]);
      if(d>=best)continue;
      best=d;surface=b.surface??'concrete';reach=Math.min(9,Math.max(b.half[0],b.half[2]));
      low[1]=Math.min(e.position[1],c[1]-b.half[1]);
    }
  }
  return {surface,reach,low};
}

/**
 * What a big moving piece sheds. `creak`: dust trickles from its lower edge. `crack`: a short burst and chips. `hit`: a sheet of dust,
 * chunks and a ring along the ground. `break`: all of that, larger. The rubble of a broken piece belongs to buildings/debris.ts.
 */
export function heave(e:Heave,ctx:ClientContext) {
  const fx=combatFor(ctx)?.fx;
  if(!fx)return;
  const {surface,reach,low}=near(e,ctx),p=fx.particles,r=p.random,few=ctx.tier==='low'?.45:1,power=e.energy;
  r.seed=e.seed>>>0||1;
  const tint=TINT[surface],pale=surface==='wood'?0xc9b48f:surface==='brick'?0xb08a74:0xc2b9a8;
  const across=(at:Vec3,share=1):Vec3=>[at[0]+r.signed()*reach*share,at[1],at[2]+r.signed()*reach*share];
  if(e.what==='creak') {
    // Thin threads that fall straight and are blown out at the bottom.
    for(let i=0,n=(8+22*power)*few;i<n;i++) {
      const d=p.emit(TILE.smoke,across(low),i%3?pale:tint,.12+r.next()*.2,1.1+r.next()*1.3,.5,0,r.next()*.8);
      d.vel.y=-.8;d.gravity=2.6;d.drag=.5;d.growth=.4+power;d.wind=.25;
      if(i%2===0){const g=p.emit(TILE.lump+(i&3),across(low),tint,.02+r.next()*.04,1.2+r.next()*.6,1,0,r.next()*.7);g.gravity=9.81;g.stretch=.01;}
    }
    return;
  }
  const big=e.what==='crack'?.45:e.what==='hit'?1:1.5,force=(.35+power)*big;
  const at=e.what==='crack'?e.position:low;
  for(let i=0,n=(10+34*force)*few;i<n;i++) {
    const a=r.next()*6.283,out=(2+7*force)*(.4+r.next()),d=p.emit(TILE.smoke,across(at,e.what==='crack'?.12:.7),i%3?pale:tint,.4+force*r.next()*1.6,1.6+r.next()*(1.5+3*force),.55,0,r.next()*.12);
    d.vel.set(Math.cos(a)*out,.5+r.next()*2.6*force,Math.sin(a)*out);d.drag=2.6;d.growth=1+force*3.2;d.gravity=.15;d.wind=.5;
  }
  for(let i=0,n=Math.ceil(1+4*force);i<n;i++)
    fx.debris.burst(across(at,.6),[r.signed()*3*force,1.5+r.next()*3.5*force,r.signed()*3*force],surface,(e.seed+i*977)>>>0,Math.round(10*few+4),.07+.13*force);
  if(e.what==='crack')return;
  const floor=ctx.world.floorBelow?.(low[0],low[2],low[1]+.5)??ctx.world.groundHeight(low[0],low[2]);
  if(low[1]-floor<2.5) {
    const ring=p.emit(TILE.wave,[low[0],floor+.05,low[2]],pale,reach,.55,.5);ring.flat=true;ring.growth=reach*2+14*force;
  }
  // What hangs in the air afterwards.
  for(let i=0,n=ctx.tier==='low'?1:Math.ceil(1+2*force);i<n;i++) {
    const cloud=fx.plumes.spawn(across(low,.5),2.5+6*force,7+r.next()*6,i%2?tint:pale,0,(e.seed+i)>>>0,.7,9+i*2);
    cloud.rise=.25+r.next()*.4;cloud.age=-.15*i;
  }
}

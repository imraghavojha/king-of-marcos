import { dimmed, indoors } from './shade.ts';
import { drench } from './drench.ts';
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
  let surface:SurfaceId='concrete',best=Infinity,reach=1+e.energy*4,house=false;
  const low:Vec3=[...e.position];
  if(course&&i>=0) {
    const pose=course.pose(i),def=course.def.pieces![i];
    // A part of a real building: gypsum, brick dust and splinters, whatever its rough blocks are called.
    house=!!def.from;
    for(const b of def.blocks) {
      if(b.look==='none'&&!house)continue;
      const c=toWorld(pose,b.at),d=Math.hypot(c[0]-e.position[0],c[1]-e.position[1],c[2]-e.position[2]);
      if(d>=best)continue;
      best=d;surface=b.surface??'concrete';reach=Math.min(9,Math.max(b.half[0],b.half[2]));
      low[1]=Math.min(e.position[1],c[1]-b.half[1]);
    }
  }
  return {surface,reach,low,house};
}

/**
 * What a big moving piece sheds. `creak`: dust trickles from its lower edge. `crack`: a short burst and chips. `hit`: dust is pressed out
 * along the ground on all sides. `break`: the same, larger. The rubble of a broken piece belongs to buildings/debris.ts.
 *
 * The dust is there to show how hard it struck and then to get out of the way: thick for a second, down at the ground, and open enough
 * after three that one sees what still stands.
 */
export function heave(e:Heave,ctx:ClientContext) {
  const fx=combatFor(ctx)?.fx;
  if(!fx)return;
  const {surface,reach,low,house}=near(e,ctx),p=fx.particles,r=p.random,few=ctx.tier==='low'?.45:1,power=e.energy;
  r.seed=e.seed>>>0||1;
  const tint=house?0x9d9fa4:TINT[surface],pale=house?0xc9ccd1:surface==='wood'?0xb9ab92:surface==='brick'?0xa98a78:0xbab3a6,chip=surface==='wood'||house;
  const across=(at:Vec3,share=1):Vec3=>[at[0]+r.signed()*reach*share,at[1],at[2]+r.signed()*reach*share];
  if(e.what==='creak') {
    // Thin threads that fall straight and are blown out at the bottom.
    const dark=indoors(ctx,[low[0],low[1]-.6,low[2]]);
    for(let i=0,n=(8+22*power)*few;i<n;i++) {
      const d=p.emit(TILE.smoke,across(low),i%3?pale:tint,.12+r.next()*.2,1.1+r.next()*1.3,.5,0,r.next()*.8);
      d.vel.y=-.8;d.gravity=2.6;d.drag=.5;d.growth=.4+power;d.wind=.25;
      if(i%2===0){const g=p.emit(TILE.lump+(i&3),across(low),dimmed(tint,dark),.008+r.next()**3*.03,1.2+r.next()*.6,1,0,r.next()*.7);g.gravity=9.81;g.stretch=.022;}
    }
    return;
  }
  const crack=e.what==='crack',force=(.35+power)*(crack?.45:e.what==='hit'?1:1.4);
  const floor=ctx.world.floorBelow?.(low[0],low[2],low[1]+.5)??ctx.world.groundHeight(low[0],low[2]);
  const water=ctx.level?.world.ground?.waterLevel(low[0],low[2])??-Infinity;
  if(!crack&&water>floor+.3&&low[1]<water+1.2){drench([low[0],water,low[2]],reach,power,ctx,fx);return;}
  const down=!crack&&low[1]-floor<4,at:Vec3=crack?e.position:down?[low[0],floor+.25,low[2]]:low;
  // Chips and splinters in the air, each one sharp. A crumb is no larger than a thumb: what is larger is rubble and has a shape of its own.
  // One as large as a fist, pale and lit as if under the open sky, was a white die in a dark stairwell.
  const shade=indoors(ctx,[at[0],at[1]+.3,at[2]]);
  for(let i=0,n=(14+40*force)*few;i<n;i++) {
    const a=r.next()*6.283,out=(1.5+5*force)*(.3+r.next()),g=p.emit(chip&&i%2?TILE.splinter+(i>>1&1):TILE.lump+(i&3),across(at,crack?.1:.7),dimmed(chip&&i%2?(ctx.environment.wetness>.4?0x3d2c1d:0x8a6c49):i%3?tint:pale,shade),chip&&i%2?.1+r.next()*.22:.01+r.next()**4*.05,1+r.next()*1.1,1);
    if(!(chip&&i%2)&&g.size<.03)g.stretch=.022;
    g.vel.set(Math.cos(a)*out,1.5+r.next()*4.5*force,Math.sin(a)*out);g.gravity=9.81;g.drag=.5;g.spin=r.signed()*12;if(down)g.floor=floor+.03;
  }
  // A sheet pressed out along the ground. In the open air it is a puff on every side.
  const dry=1-Math.max(ctx.environment.wetness>.6?.6:0,ctx.environment.weather==='rain'||ctx.environment.weather==='storm'?.85:0);
  for(let i=0,n=(crack?7:12+14*force)*few*(.4+.6*dry);i<n;i++) {
    const a=(i+r.next())*6.283/n,out=crack?1.6+r.next()*1.8:(5+8*force)*(.55+r.next()*.6),edge=reach*(crack?.1:.55);
    fx.haze.puff([at[0]+Math.cos(a)*edge,at[1]+.2+r.next()*.5,at[2]+Math.sin(a)*edge],[Math.cos(a)*out,.4+r.next()*(crack?1.2:1.7*force),Math.sin(a)*out],
      .5+force*.9,.8+r.next()*(crack?.6:1.2),i%3?pale:tint,(crack?.45:.52)*dry,crack?1.1:1.8+force*2.4,2.5).drag=2.7;
  }
  if(crack)return;
  if(down) { const ring=p.emit(TILE.wave,[low[0],floor+.05,low[2]],pale,reach,.42,.4);ring.flat=true;ring.growth=reach*2+16*force; }
  // A part of a house on the ground: that is no puff, that is weather. Steel cut out of a house is not: a scoreboard has no plaster in it, and
  // in a hall that cloud hid the whole fall.
  if(down&&power>=.7&&(e.what==='break'||(house&&surface!=='metal'))){fx.haze.collapse(at,reach,tint,pale);return;}
  // What hangs in the air afterwards: low, torn, and gone with the wind.
  for(let i=0,n=(4+5*force)*few*(.4+.6*dry);i<n;i++) {
    const cloud=fx.haze.puff([at[0]+r.signed()*reach*.8,at[1]+.5+r.next()*1.6,at[2]+r.signed()*reach*.8],[r.signed()*1.6,.4+r.next()*.7,r.signed()*1.6],1.8+force*1.6,2+r.next()*1.6,i%2?tint:pale,.4*dry,2.2+force*2.2,1.7);
    cloud.drag=.5;cloud.wind=1;cloud.age=-.1-r.next()*.5;
  }
}

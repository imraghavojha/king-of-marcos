import type { ClientContext } from '../../core/context.ts';
import type { Combat } from '../index.ts';
import type { EventOf } from '../effects.ts';

// Local benchmark only. The same 60 Hz presentation clock is used at both tiers.
export function load(combat:Combat,ctx:ClientContext) {
  const shot:EventOf<'shot'>={type:'shot',shooter:-1,weapon:'beltFed',origin:[0,0,0],direction:[0,0,-1],seed:0};
  const impact:EventOf<'impact'>={type:'impact',surface:'wood',energy:88,position:[0,0,0],normal:[0,0,1],seed:0};
  const blast:EventOf<'explosion'>={type:'explosion',kind:'grenade',radius:4.6,position:[0,0,0],seed:0};
  const arrow:EventOf<'projectile'>={type:'projectile',kind:'arrow',id:0,origin:[0,0,0],velocity:[0,-2,24]};
  let frame=0;
  return ()=>{
    if(!ctx.local)return;
    const [x,y,z]=ctx.local.position;
    if(frame%4===0) {
      shot.origin[0]=x+.18;shot.origin[1]=y+1.38;shot.origin[2]=z-.89;
      shot.seed=frame*193;
      combat.handle(shot);
      impact.surface=frame%8?'plate':'wood';
      impact.seed=frame*779;impact.position[0]=x+Math.sin(frame)*2;impact.position[1]=y+1;impact.position[2]=z-9;
      combat.handle(impact);
    }
    if(frame%96===0) {
      blast.seed=frame;
      blast.position[0]=x+(frame%192?2:-2);blast.position[1]=y+.21;blast.position[2]=z-12;
      combat.handle(blast);
      for(let i=0;i<56;i++){
        arrow.id++;arrow.origin[0]=x+i*.23-6;arrow.origin[1]=y+6+Math.cos(i);arrow.origin[2]=z-28-i%5;
        combat.handle(arrow);
      }
    }
    frame++;
  };
}

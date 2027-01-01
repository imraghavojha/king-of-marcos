import { hollow } from '../inside.ts';
import { Scars, type GroundScar, type DecalSink } from './scars.ts';
import { Springs } from './water.ts';
import { GROUND_PATH, loadHeight, type HeightField, type Flood } from '../../../shared/height.ts';
import { groundRay } from './raycast.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { Land,span } from './land.ts';
import { Mask } from './mask.ts';
import { configure,shared,loadScans,previewWet,previewSnow,decal } from './finish.ts';
import { streetBlades,type Junction } from './blades.ts';
import { Streets } from './geometry.ts';

let active:HeightField|undefined;
let scars:Scars|undefined;
let sink:DecalSink|undefined;
export function markGround(scar:GroundScar){scars?.add(scar);}
export function useGroundDecals(next:DecalSink){sink=next;scars?.use(next);}
export function ground(){return active;}
/** Vegetation can suppress sprouts on paved surfaces, including raised walks. */
export function surfaceAt(x:number,z:number){return active?.surfaceAt(x,z,'ground')??'grass';}
export function setRiver(change:Partial<Flood>){ if(active) Object.assign(active.flood,change); }

export function create():ClientModule {
  let land:Land,streets:Streets,springs:Springs;
  return {
    name:'terrain',
    async init(ctx:ClientContext){
      configure(ctx);
      hollow.prepare(ctx.level?.mission.id);
      const [h,[paint,props,tone,edges,polish,lows],scans,blades]=await Promise.all([
        ctx.level?.world.ground??ctx.assets.buffer(GROUND_PATH).then(loadHeight),
        Promise.all(['paint','props','tone','edges','polish','lows'].map(p=>ctx.assets.buffer('city/ground/'+p+'.bin'))),
        loadScans(ctx),ctx.assets.json<Junction[]>('city/ground/blades.json')
      ]);
      active=h;
      const detail=scans.macro;
      if(!ctx.level){
        ctx.world.groundHeight=(x,z)=>h.heightAt(x,z);
        ctx.world.raycast=groundRay(h);
      }
      Object.assign(ctx.world,{surfaceAt});
      const mask=new Mask(h,new Float32Array(edges),new Float32Array(paint),new Float32Array(polish),span(ctx));
      land=new Land(ctx,h,mask,tone,scans,new Uint8Array(lows));
      scars=new Scars(ctx,h);
      if(sink||shared)scars.use(sink??decal);
      springs=new Springs(ctx,h,detail);
      const furniture=new Float32Array(props);
      streets=new Streets(ctx,h,furniture,scans);
      ctx.scene.add(streetBlades(blades,furniture));
    },
    events(events){scars?.events(events);},
    update(_dt,ctx){
      previewWet.value=ctx.environment.wetness;previewSnow.value=ctx.environment.snow;
      // Absolute stages survive reconnects and rewinds. Use the current
      // simulation stage for both prediction and the GPU, with no local clock.
      if(active&&ctx.snapshot?.flood)Object.assign(active.flood,ctx.snapshot.flood);
      scars?.update(ctx);
      land.update(ctx);
      streets.update(ctx,_dt); springs.update(ctx,_dt);
    },
  };
}

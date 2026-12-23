import * as T from 'three/webgpu';
import type { ClientModule, ClientContext } from '../core/context.ts';
import type { SimEvent } from '../../shared/types.ts';
import { render, type LocalLight } from '../render/api.ts';
import {piece} from './kit.ts';
import {ladder,models} from './props.ts';
import {supplies} from './supplies.ts';
import {performer,wardrobe} from './people.ts';
import {Timeline,type Note,type Score} from './score.ts';
import {common} from './common.ts';
import {locate,publish} from './lines.ts';
import {Venues} from './venues.ts';
import {quietHours} from './missions/01.ts';
import {tollRoad} from './missions/02.ts';
import {dineIn} from './missions/03.ts';
import {newYear} from './missions/04.ts';
import {stillWater} from './missions/05.ts';
export {onStageLine,type Speech} from './lines.ts';

const scores:Record<string,Score>={
  '01-quiet-hours':quietHours,'02-toll-road':tollRoad,'03-dine-in':dineIn,'04-new-year':newYear,'05-still-water':stillWater,
};
const catalogue={...models,...supplies};
interface Item{
  signature:string; seen:number; object?:T.Object3D; light?:LocalLight; actor?:ReturnType<typeof performer>;
}
function drop(item:Item){
  item.object?.removeFromParent();item.light?.remove();item.actor?.mesh.skeleton.dispose();
}
function make(n:Note,signature:string):Item{
  if(n.model==='light')return {signature,seen:0,light:render.lights.add({position:n.position,candela:n.cd!,radius:n.radius!,color:n.color})};
  if(n.model==='actor'){
    const actor=performer(n.role!);
    return {signature,seen:0,actor,object:actor.mesh};
  }
  const object=n.model==='ladder'?piece(signature,p=>ladder(p,n.height!)):piece(n.model,catalogue[n.model]);
  return {signature,seen:0,object};
}

export function create():ClientModule {
  const group=new T.Group(), items=new Map<string,Item>(), timeline=new Timeline(),venues=new Venues();
  const speech=new Map<string,number>();
  let pending:SimEvent[]=[], serial=0, ready=false;
  function reset(){
    timeline.reset();venues.reset();pending=[];speech.clear();publish(null);
    for(const i of items.values())drop(i);items.clear();
  }
  function present(n:Note,ctx:ClientContext,time:number){
    const eye=ctx.camera.position,[x,y,z]=n.position;
    const range=n.model==='light'?68+(n.radius??0):n.model==='actor'&&ctx.tier==='low'?38:76;
    if((eye.x-x)**2+(eye.z-z)**2+(eye.y-y)**2>range*range||(n.model==='actor'&&!ready))return;
    const signature=n.model+(n.role??'')+(n.height??'');
    let item=items.get(n.key);
    if(!item||item.signature!==signature){
      if(item)drop(item);
      item=make(n,signature);items.set(n.key,item);
      if(item.object){item.object.name='stage/'+n.key;group.add(item.object);}
    }
    item.seen=serial;
    if(item.light)item.light.set({position:n.position,candela:n.cd,color:n.color,radius:n.radius});
    const obj=item.object;
    if(!obj)return;
    obj.position.fromArray(n.position);obj.rotation.set(n.pitch??0,n.yaw,n.roll??0,'YXZ');
    if(!item.actor)obj.scale.setScalar(n.size??1);
    item.actor?.animate(n.pose??'wait',time+(obj.id%19)*.23,(speech.get(n.key)??0)>time);
  }
  return {
    name:'stage',
    async init(ctx){
      if(!ctx.level)return;
      group.name='Stage';ctx.scene.add(group);
      await Promise.all([wardrobe().then(()=>{ready=true;}).catch(e=>console.warn('Stage wardrobe',e)),
        venues.init(ctx).catch(e=>console.warn('Stage venue',e))]);
    },
    reset,
    events(events,ctx){
      for(const e of events){
        if(e.type==='mission'&&e.id===ctx.level?.mission.id){
          if(e.phase==='restore')reset();
          pending.push(e);
        }else if(e.type==='line')pending.push(e);
      }
    },
    update(dt,ctx){
      if(!ctx.level||!ctx.snapshot)return;
      const f=timeline.read(ctx.level.mission,ctx.snapshot,pending);
      common(f,ctx.previous,ctx.alpha);
      scores[f.m.id]?.(f);
      for(const e of pending)if(e.type==='line'){
        const line=locate(e,f);publish(line);
        if(line.source==='actor')speech.set(String(line.entity),f.t+line.duration);
      }
      venues.receive(pending);venues.update(f,dt);pending.length=0;
      serial++;
      for(const n of f.notes)present(n,ctx,f.t);
      for(const [key,item] of items)if(item.seen!==serial){drop(item);items.delete(key);}
    }
  };
}

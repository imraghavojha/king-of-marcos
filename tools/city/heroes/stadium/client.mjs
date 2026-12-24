import * as THREE from 'three/webgpu';
import {city} from '../../../../src/client/world/buildings/api.ts';
import {INDEX_PATH,heroId} from '../../../../src/shared/city-load.ts';
import {render} from '../../../../src/client/render/api.ts';
import {ride} from '../../../../src/client/stage/heave.ts';
import {installVenue} from './runtime.mjs';
import stadium from './venue.json';
import strahan from '../strahan/venue.json';
import jowers from '../jowers/venue.json';

// Entry for the buildings module. Call on hero load and dispose on unload.
// Probe URLs are Vite assets, so the loader also works in the local build.
const volumes=import.meta.glob(['./*.bin','../strahan/*.bin','../jowers/*.bin'],{query:'?url',import:'default',eager:true});
const venues={stadium,strahan,jowers};
export async function mountVenue(ctx,slug,buildingId,set=true){
  const data=venues[slug];
  if(!data)return null;
  const prefix=slug==='stadium'?'./':'../'+slug+'/';
  const probes=await Promise.all(data.volumes.map(async v=>{
    const url=volumes[prefix+v.file];
    if(!url)throw Error('Missing probe volume '+prefix+v.file);
    const result=await fetch(url);
    if(!result.ok)throw Error('Cannot load '+v.file);
    return [slug+'/'+v.name,await result.arrayBuffer()];
  }));
  const world=ctx.level?.world;
  const first=world?.boxes.find(b=>b.b===buildingId)?.base;
  const standing=i=>first===undefined||world.hp[first+i]>0;
  const newYear=ctx.level?.mission.id==='04-new-year';
  const afterSwitch=ctx.environment.hour>=23.9||ctx.environment.hour<1;
  const controller=installVenue(ctx,THREE,render,data,{standing,set,probes,
    powered:!newYear||afterSwitch,field:slug==='stadium'&&afterSwitch,shadows:newYear,bare:newYear&&slug==='stadium',
    // The army burns wood. What is left of the house light is two or three tubes that nobody has found the switch for.
    dim:newYear&&slug==='stadium'?p=>{
      const dx=p.position[0]-data.origin[0],dz=p.position[2]-data.origin[2],x=dx*Math.cos(data.yaw)-dz*Math.sin(data.yaw),z=dx*Math.sin(data.yaw)+dz*Math.cos(data.yaw);
      return x>38&&z<76?0:z>84?.1:.07;
    }:undefined});
  if(slug!=='strahan')return controller;
  // The screens hang on the scoreboard, and mission 6 lets that fall.
  data.screens.forEach((s,i)=>ride(buildingId,s.panel,controller.screens[i]));
  // Stage requests one venue per mission. Use the same switch for the
  // connecting corridor so the walk into Jowers never crosses a power seam.
  const adjacent=heroId(await ctx.assets.json(INDEX_PATH),'jowers');
  if(adjacent<0)return controller;
  const passage=await mountVenue(ctx,'jowers',adjacent,false);
  return {
    ...controller,
    power(on){controller.power(on);passage.power(on);city.light(adjacent,on?1:0)},
    update(dt){controller.update(dt);passage.update(dt)},
    events(events){controller.events(events);passage.events(events)},
    dispose(){controller.dispose();passage.dispose()},
  };
}

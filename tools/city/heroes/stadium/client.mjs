import * as THREE from 'three/webgpu';
import {render} from '../../../../src/client/render/api.ts';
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
  return installVenue(ctx,THREE,render,data,{standing,set,probes,
    powered:!newYear||afterSwitch,field:slug==='stadium'&&afterSwitch});
}

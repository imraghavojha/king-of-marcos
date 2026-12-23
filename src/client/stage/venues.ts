import type {ClientContext} from '../core/context.ts';
import type {CityIndex} from '../../shared/city.ts';
import {INDEX_PATH} from '../../shared/city-load.ts';
import type {SimEvent} from '../../shared/types.ts';
import type {Venue} from '../../../tools/city/heroes/stadium/client.mjs';
import type {Frame} from './score.ts';
import {banks} from './missions/04.ts';

/** The stadium kit owns its screens, damage masks, lights and probe volumes. */
export class Venues{
  private venue:Venue|null=null;
  private last='';
  private events:SimEvent[]=[];
  async init(ctx:ClientContext){
    const m=ctx.level?.mission.id;
    const slug=m==='04-new-year'?'stadium':m==='06-home-court'?'strahan':'';
    if(!slug)return;
    const [city,{mountVenue}]=await Promise.all([ctx.assets.json<CityIndex>(INDEX_PATH),import('../../../tools/city/heroes/stadium/client.mjs')]);
    const id=city.buildings.findIndex(b=>city.heroes?.[b.source]===slug);
    if(id>=0)this.venue=await mountVenue(ctx,slug,id,true);
  }
  reset(){this.last='';this.events=[];}
  receive(events:SimEvent[]){if(this.venue)for(const e of events)if(e.type==='mission')this.events.push(e);}
  update(f:Frame,dt:number){
    const v=this.venue;
    if(!v)return;
    const stadium=f.m.id==='04-new-year';
    const power=!f.s.lightsOut&&(!stadium||f.from('Keep the relay closed')||f.has('stadium/relay'));
    const field=power&&stadium&&(f.from('Enter the ring')||f.has('stadium/floodlights'));
    const state=[power,field,f.is('complete')].join();
    if(state!==this.last){
      v.power(power);v.floodlights(field);
      if(!this.last&&field){
        v.score(0,0,f.is('complete')||f.s.bossPhase==='midnight'?'00:00':'23:59',f.is('complete')?'HAPPY NEW YEAR':undefined);
        v.update(8);
      }
      this.last=state;
    }
    if(this.events.length){
      v.events(this.events); this.events=[];
      if(!power)v.power(false);
    }
    v.update(dt);
    if(stadium&&f.is('Watch the west stand')){
      for(const name of banks)if(f.has('bank/'+name))return;
    }
  }
}

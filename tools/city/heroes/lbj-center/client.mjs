// Lazy entry for the stage host. Load only while playing the bus loop.
import {heroId} from '../../../../src/shared/city-load.ts';
import {installFixtures} from '../alkek/fixtures.mjs';
import {runoff} from '../lbj-garage/runoff.mjs';
import center from './hero.json';
import centerFixtures from './fixtures.json';
import garage from '../lbj-garage/hero.json';
import garageFixtures from '../lbj-garage/fixtures.json';

export async function mountBusLoop(ctx,index){
  const specs=[
    [center,centerFixtures,new URL('./indirect.bin',import.meta.url)],
    [garage,garageFixtures,new URL('../lbj-garage/indirect.bin',import.meta.url)],
  ];
  const bytes=await Promise.all(specs.map(async ([,,url])=>{
    const res=await fetch(url);if(!res.ok)throw Error('Bus loop probe file unavailable');
    return res.arrayBuffer();
  }));
  const active=[],weather=[];
  for(const [i,[info,fixtures]] of specs.entries()){
    const building=heroId(index,info.slug);
    if(building<0)continue;
    active.push(installFixtures(ctx,{info,fixtures,building,probes:bytes[i]}));
    weather.push(runoff(ctx,info));
  }
  return {
    update(dt){for(const unit of active)unit.update(dt);for(const rain of weather)rain.update();},
    events(events){for(const unit of active)unit.events(events);},
    change(on){for(const unit of active)unit.change(on,false);},
    mend(){for(const unit of active)unit.mend();},
    dispose(){for(const unit of active)unit.dispose();for(const rain of weather)rain.dispose();},
  };
}

// Attach after the city renderer starts. Supply the same AssetStore interface
// as ClientContext, with the generated files mounted under the chosen prefix.
import { runoff } from '../lbj-garage/runoff.mjs';
import { installFixtures } from './fixtures.mjs';
export async function campus(ctx, assets, ids, prefix='city/buildings/heroes/'){
  const owners=[],rain=[];
  for(const [slug,id] of Object.entries(ids)){
    const folder=prefix+slug+'/';
    const [info,fixtures,probes]=await Promise.all([
      assets.json(folder+'hero.json'),assets.json(folder+'fixtures.json'),assets.buffer(folder+'indirect.bin'),
    ]);
    const occupied=slug==='alkek'&&ctx.level?.mission.id==='12-quiet-floor';
    if(slug!=='alkek')rain.push(runoff(ctx,info));
    owners.push(installFixtures(ctx,{info,fixtures,building:id,probes,power:!occupied,occupied}));
  }
  return {
    owners,
    update(dt){for(const o of owners)o.update(dt);for(const r of rain)r.update();},
    events(events){for(const o of owners)o.events(events);},
    dispose(){for(const o of owners)o.dispose();for(const r of rain)r.dispose();},
  };
}

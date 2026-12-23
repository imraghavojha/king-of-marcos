// Report headroom, missing floors or intersection with props at mission points.
import {readFileSync} from 'node:fs';
import {World} from '../../../../src/sim/world.ts';
import {loadCityTile} from '../../../../src/shared/city-load.ts';
import {HeightField} from '../../../../src/shared/height.ts';
import {excavate} from './grade.mjs';
const h=new HeightField(readFileSync('assets/built/city/ground/height.bin').buffer);
const models=['alkek','lbj-center','lbj-garage'].map((slug,id)=>{
  const info=JSON.parse(readFileSync('tools/city/heroes/'+slug+'/hero.json'));
  excavate(h,info);
  const model=loadCityTile(readFileSync('assets/built/city/buildings/heroes/'+slug+'.panels').buffer).buildings[0];
  return {...model,id};
});
const world=new World(models,h);
for(const key of ['12-quiet-floor','13-bus-loop']){
  const {start,areas}=await import('../../../../content/missions/'+key+'/places.ts');
  for(const [name,{center:[x,y,z]}] of Object.entries({start:{center:start},...areas})){
    const top=world.groundHeight(x,z,y+.39);
    if(!world.blocked(x,top,z,.33,1.74)&&Math.abs(y-top)<.4)continue;
    let hits=[];
    for(const id of world.nearby(x,z)){
      if(world.hp[id]<=0)continue;
      const hp=world.hp[id];world.hp[id]=0;
      if(!world.blocked(x,top,z,.33,1.74))hits.push(world.boxes[id].b+'/'+world.boxes[id].id);
      world.hp[id]=hp;
    }
    console.log(key,name,x,y,z,top.toFixed(2),hits.slice(0,4));
  }
}

// Private three-building city for shot.mjs and run.mjs, without changing the
// shared building index or any other agent's terrain. Refresh after each build.
import {cpSync, mkdirSync, readFileSync, writeFileSync, symlinkSync, existsSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {loadCityTile} from '../../../../src/shared/city-load.ts';
import {HeightField} from '../../../../src/shared/height.ts';
import {packTile} from '../../buildings/pack.ts';
import {excavate} from './grade.mjs';
import {writeLooks} from '../../../../src/client/world/buildings/look.ts';
const native=process.argv.includes('--native');
const out='refs/shots/alkek/'+(process.argv.includes('--final')?'final-game/':process.argv.includes('--review')?'review/':native?'native/':'game/'), city='assets/built/city/',hero='tools/city/heroes/';
const path=a=>out+a;
const link=(f)=>{if(!existsSync(path(f)))symlinkSync(resolve(f),path(f));};
for(const dir of [city+'ground',city+'buildings/tiles',city+'buildings/heroes',hero])mkdirSync(path(dir),{recursive:true});
for(const f of ['index.html','package.json','src','content'])cpSync(f,path(f),{recursive:true});
for(const f of ['node_modules',city+'buildings/textures'])link(f);
for(const f of readdirSync(city+'ground'))if(f!=='height.bin')link(city+'ground/'+f);
const bytes=readFileSync(city+'ground/height.bin'),h=new HeightField(bytes.buffer);
const infos=[];
const buildings=['alkek','lbj-center','lbj-garage'].map((slug,id)=>{
  const dir=hero+slug+'/';
  mkdirSync(path(dir),{recursive:true});
  for(const f of ['hero.json','fixtures.json','indirect.bin','fixtures.mjs','interior.mjs','books.mjs','decor.mjs','grade.mjs','venue.mjs','runoff.mjs'])if(existsSync(dir+f))cpSync(dir+f,path(dir+f));
  const info=JSON.parse(readFileSync(dir+'hero.json'));
  infos.push(info);
  excavate(h,info);
  for(const ext of ['.mesh','.panels']){
    const file=city+'buildings/heroes/'+slug+ext;
    cpSync(file,path(file));
  }
  const model=loadCityTile(readFileSync(city+'buildings/heroes/'+slug+'.panels').buffer).buildings[0];
  return {...model,id};
});
writeFileSync(path(city+'ground/height.bin'),bytes);
const looks=infos.map(({slug,origin},seed)=>({family:'hero',seed,origin,skins:[],parts:[],texts:[],hero:slug}));
const panels=new Uint8Array(buildings.reduce((n,b)=>n+b.panels.length*4,0));
writeFileSync(path(city+'buildings/tiles/-5_0.bin'),new Uint8Array(packTile(buildings,writeLooks({looks,panels}))));
const heroes=Object.fromEntries(infos.map(({replaces,slug})=>[replaces[0],slug]));
writeFileSync(path(city+'buildings/index.json'),JSON.stringify({version:1,tileSize:128,heroes,buildings:buildings.map(({min,max,panels,id})=>({source:infos[id].replaces[0],tile:'-5_0',min,max,panels:panels.length,hero:true}))}));
if(native){
  const file=path('src/client/world/buildings/index.ts');
  cpSync(file,path('src/client/world/buildings/city.ts'));
  writeFileSync(file,`
import {create as city} from './city.ts';
import {campus} from '/tools/city/heroes/alkek/venue.mjs';
export function create(){
 const buildings=city();
 let venue;
 return {
   name:'buildings',async init(ctx){
     await buildings.init(ctx);
     const assets={json:path=>fetch(path).then(r=>r.json()),buffer:path=>fetch(path).then(r=>r.arrayBuffer())};
     venue=await campus(ctx,assets,{'alkek':0,'lbj-center':1,'lbj-garage':2},'/tools/city/heroes/');
     ctx.campus=venue.owners;
     if(ctx.params.has('candles'))venue.owners.forEach((m,i)=>m.change(false,i===0));
   },
   update(dt,ctx){buildings.update(dt,ctx);venue.update(dt);},
   events(events,ctx){buildings.events(events,ctx);venue.events(events);},
 };
}
`);
}else cpSync(hero+'alkek/test-module.mjs',path('src/client/world/buildings/index.ts'));
writeFileSync(path('vite.config.ts'),readFileSync('vite.config.ts','utf8').replace('export default defineConfig({',`export default defineConfig({
  optimizeDeps:{include:['three/webgpu','three/tsl','three/addons/utils/BufferGeometryUtils.js','three/addons/geometries/RoundedBoxGeometry.js']},
`));

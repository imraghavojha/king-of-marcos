// Generate a single GPU turn with the original park cameras and the yard regression.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const eye=readFileSync('tools/city/ground/eye.js','utf8');
const dir='refs/shots/terrain/v3';
mkdirSync(dir,{recursive:true});
const shots=['slope','field','stream','bank','sewell','drained','wave','filled'].map(name=>({
  out:dir+'/'+name+'.png',wait:1100,
  eval:`
  if(!game)return;
  game.ctx.params.set('place','${['drained','wave','filled'].includes(name)?'sewell':name}');
  game.ctx.params.${name==='bank'?'set':'delete'}('down','1');
  Object.assign(game.ctx.environment,{hour:${name==='slope'?8.2:12.5},weather:'clear',wetness:0});
  window.__render?.render.snapWeather();
  ${eye}
  const {sewellStage}=await import('/src/shared/height.ts');
  if(${['drained','wave','filled'].includes(name)})sewellStage(h.flood,${name==='wave'?140:620},${name==='drained'?'null':0});
  `
}));
writeFileSync(dir+'/views.json',JSON.stringify(shots));

// Write the camera script for a single shared GPU turn. Pass the resulting
// JSON to tools/bench/shot.mjs --shots with only=render,terrain,vegetation.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const eye=readFileSync('tools/city/ground/eye.js','utf8');
const folder='refs/shots/terrain/v2';
mkdirSync(folder,{recursive:true});
const views=[
  ['asphalt',14,'clear',true],['concrete',14,'clear',true],['bobcat',14,'clear'],
  ['deck',13,'rain'],['i35',13,'rain'],['stream',12,'clear'],['sewell',13,'rain'],
  ['wave',13,'storm'],['quad',17,'clear'],['scars',13,'clear']
];
const shots=views.map(([name,hour,weather,down])=>({
  out:folder+'/'+name+'-lit.png',wait:900,
  eval:`
    if(!game)return;
    game.ctx.params.set('place','${name==='wave'?'sewell':name==='scars'?'quad':name}');
    for(const option of ['rain','down','drain','scars'])game.ctx.params.delete(option);
    ${name==='wave'?"game.ctx.params.set('drain','88');":''}
    ${name==='scars'?"game.ctx.params.set('scars','');":''}
    ${down?"game.ctx.params.set('down','');":''}
    Object.assign(game.ctx.environment,{hour:${hour},weather:'${weather}',wetness:${weather==='clear'?0:1}});
    window.__render?.render.snapWeather();
    ${eye}
  `
}));
writeFileSync(folder+'/views.json',JSON.stringify(shots));

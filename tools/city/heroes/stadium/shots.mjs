import {spawn} from 'node:child_process';
import {mkdtempSync,symlinkSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {offset} from './kit.mjs';
const [name,run='a',tier='low']=process.argv.slice(2);
const dir='refs/shots/'+name+'/',info=JSON.parse(readFileSync('tools/city/heroes/'+name+'/hero.json'));
const stadium=name==='stadium';
const views=stadium?[
  ['west',[3,1.85,26],[-70,12,26]],['east',[-4,1.8,25],[66,7,25]],['north',[9,1.78,29],[0,7,-46]],['south',[-7,1.8,29],[0,8,92]],
  ['aerial',[107,69,-143],[0,3,25]],['suite',[-70,14.85,31],[-74,14.68,21]],['weights',[16.8,1.86,90],[16.8,2.4,109]],['entry',[4,7.85,116],[0,8,129]],
  ['terrace',[15,7.83,89],[0,10,119]],['breaker',[63,2,-1.4],[65,1.63,-9]]
]:[
  ['front',[24,2,2],[-3,4,-5]],['south',[74,3,49],[1,6,28]],['west',[-95,2,25],[-62,5,-3]],['north',[26,3,-72],[16,5,-38]],
  ['court',[-33,1.9,-5],[-8,4,-5]],['basket',[-30,1.92,-4],[-33,4,-21]],['bowl',[-61,10,-5],[-28,3,-5]],
  ['lobby',[-8.5,3.3,-12],[-3,2,-5]],['locker',[-44.4,1.95,34.2],[-49,2.45,41]],['passage',[-39,2,52],[-39,2,80]],
];
const night=['dark','lit'].includes(run);
const start=offset(info.origin,info.yaw,...(stadium?[3,.2,34]:[-36,.39,7]));
const subset=run==='night'?[['dark',[10,3,-14],[0,7,84]],['lit',[10,3,-14],[0,7,84]],['midfield',[7,2,27],[-50,7,31]],['entry',[4,7.85,116],[0,8,129]]]:night?[['night',[10,3,-14],[0,7,84]]]:views;
if(run==='prison')subset.push(['dark',[-61,10,-5],[-28,3,-5]],['return',[-61,10,-5],[-28,3,-5]]);
if(stadium&&run==='final')subset.push(
  ['arcade',[27,2,-108],[0,8,-70]],['visitors',[111,3,6],[72,12,27]],
  ['aquarena',[-91,5,-100],[-31,10,-64]],['complex',[39,3,172],[0,6,126]],
  ['press',[-74,26,40],[-68,26,29]]
);
if(stadium&&run==='set')subset.push(['dark',[10,3,-14],[0,7,84]],['lit',[10,3,-14],[0,7,84]]);
const file=dir+run+'-shots.json';
writeFileSync(file,JSON.stringify([{out:dir+run+'-walk.png',wait:250},...subset.map(([label,from,to])=>{
  const dark=run==='night'||night||label==='dark'||label==='lit'||(stadium&&['entry','breaker','weights','suite','press'].includes(label));
  return {out:dir+run+'-'+label+'.png',eval:'window.setView('+JSON.stringify(from)+','+JSON.stringify(to)+','+(dark&&run!=='prison'?23:stadium&& !['east','north','terrace'].includes(label)?10:14)+','+(run==='lit'||label==='lit'||label==='midfield')+','+(run!=='prison'||label!=='dark')+')',wait:dark?2350:900};
})]));
const query='only=render,terrain,buildings&play&mission=walk:'+start+'&tier='+tier+'&palette&venue='+name+'&hour='+(run==='night'||night?23:14)+(run==='lit'?'&lit':'')+(night||run==='set'||run==='night'||run==='prison'?'&set':'')+(stadium?'':'&weather=overcast');
const root=mkdtempSync(resolve(dir,'review-'));
for(const folder of ['src','node_modules','assets','tools','content','data','index.html'])symlinkSync(resolve(folder),root+'/'+folder);
writeFileSync(root+'/vite.config.ts',`import config from '../../../../vite.config.ts';
export default {...config,server:{...config.server,watch:null}};`);
const proc=spawn('node',['tools/bench/shot.mjs','--query',query,'--size','1152x648','--eval','tools/city/heroes/stadium/walk.js','--shots',file],{stdio:['ignore','pipe','inherit'],env:{...process.env,GAME_ROOT:root,GAME_CACHE:root+'/.cache'}});
let out='';proc.stdout.on('data',d=>{out+=d});
proc.on('close',code=>{
  rmSync(root,{recursive:true,force:true});
  writeFileSync(dir+run+'.log',out); console.log(out.slice(0,1100));process.exitCode=code;
});

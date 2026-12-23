import {spawn} from 'node:child_process';
import {mkdtempSync,symlinkSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {offset} from './kit.mjs';
const [name,run='a',tier='low']=process.argv.slice(2);
const poster=run.startsWith('poster');
const dir='refs/shots/'+name+'/',info=JSON.parse(readFileSync('tools/city/heroes/'+name+'/hero.json'));
const stadium=name==='stadium';
const views=stadium?[
  ['west',[3,1.85,26],[-70,12,26]],['east',[-4,1.8,25],[66,7,25]],['north',[9,1.78,29],[0,7,-46]],['south',[-7,1.8,29],[0,8,92]],
  ['aerial',[107,69,-143],[0,3,25]],['suite',[-73,14.9,28],[-71,14.8,16]],['weights',[16.8,1.86,90],[16.8,2.4,109]],['entry',[5.7,7.76,117],[1.2,7.74,127]],
  ['terrace',[15,7.83,89],[0,10,119]],['breaker',[63,2,-1.4],[65,1.63,-9]]
]:[
  ['front',[24,2,2],[-3,4,-5]],['south',[74,3,49],[1,6,28]],['west',[-95,2,25],[-62,5,-3]],['north',[26,3,-72],[16,5,-38]],
  ['court',[-33,1.9,-5],[-8,4,-5]],['basket',[-30,1.92,-4],[-33,4,-21]],['bowl',[-61,10,-5],[-28,3,-5]],
  ['lobby',[-8.5,3.3,-12],[-3,2,-5]],['locker',[-44.4,1.95,34.2],[-49,2.45,41]],['passage',[-39,2,52],[-39,2,80]],
];
if(run.startsWith('round')){
  const labels=stadium?['suite','weights','entry','south','east','west','terrace']:['lobby','locker','court','bowl','front','passage'];
  for(let i=views.length-1;i>=0;i--)if(!labels.includes(views[i][0]))views.splice(i,1);
  if(['round4','round5'].includes(run)&&stadium)views.push(['arcade',[24,2,-113],[0,8,-70]],['visitors',[110,3,16],[72,13,27]],['complex',[39,3,172],[0,6,126]],['overview',[92,61,-102],[0,3,23]]);
  if(['round4','round5'].includes(run)&&!stadium)views.push(['north',[26,3,-72],[16,5,-38]],['south',[74,3,49],[1,6,28]],['west',[-95,2,25],[-62,5,-3]]);
  if(!stadium&&run!=='round1')views.push(['jowers',[32,2.25,140],[-1,5.3,127]],['folded',[-46,2,-6],[-18,4,-5]]);
  if(stadium)views.push(['mark',[0,19,29],[0,0,27]],['deck',[45,4,22],[43,2,27]]);
}
if(poster)views.splice(0,views.length,
  ['lists',[6,1.64,-8],[-48,19,38]],
  ['south',[12,2.2,11],[-2,22,87]],
  ['stands',[7,2.1,42],[-57,21,18]],
  ['fire',[-22.3,1.55,-4],[-54,18,32]],['lane',[-3.7,1.03,-9],[-15,21,94]],['royal',[-24.6,1.64,41],[-61,17,25]],['crowd',[-31,2.46,16],[-51,9,30]]);
if(run==='finish')views.splice(0,views.length,...(stadium?
  [['fibre',[18,.48,22],[15,.23,27]],['mark',[0,18,29],[0,0,27]],['press',[-74,26,40],[-68,26,29]],['west',[23,1.86,26],[-70,12,26]],['suite',[-73,14.94,28],[-72,14.71,21]],['entry',[5.7,7.7,117],[0,7.75,127]],['weights',[16.9,1.81,90],[16.87,2.18,108]]]:
  [['bowl',[-61,10,-5],[-28,3,-5]],['cells',[-36,2,9],[-36,2,-12]],['table',[-32.2,1.72,-2],[-39,.95,-4]],['folded',[-47,2,-5],[-17,4,-5]],['dark',[-61,10,-5],[-28,3,-5]]]));
const night=['dark','lit'].includes(run);
const start=offset(info.origin,info.yaw,...(stadium?[3,.2,34]:[-36,.39,7]));
const subset=run==='night'?[['dark',[10,3,-14],[0,7,84]],['lit',[10,3,-14],[0,7,84]],['midfield',[7,2,27],[-50,7,31]],['entry',[5.7,7.76,117],[1.2,7.74,127]]]:night?[['night',[10,3,-14],[0,7,84]]]:views;
if(run==='round5'&&stadium)subset.push(['press',[-74,26,40],[-68,26,29]],['close',[18,.48,22],[15,.23,27]]);
if(run==='prison')subset.push(['dark',[-61,10,-5],[-28,3,-5]],['return',[-61,10,-5],[-28,3,-5]]);
if(stadium&&run==='final')subset.push(
  ['arcade',[27,2,-108],[0,8,-70]],['visitors',[111,3,6],[72,12,27]],
  ['aquarena',[-91,5,-100],[-31,10,-64]],['complex',[39,3,172],[0,6,126]],
  ['press',[-74,26,40],[-68,26,29]]
);
if(stadium&&run==='set')subset.push(['dark',[10,3,-14],[0,7,84]],['lit',[10,3,-14],[0,7,84]]);
const file=dir+run+'-shots.json';
writeFileSync(file,JSON.stringify([{out:dir+run+'-walk.png',wait:250},...subset.map(([label,from,to])=>{
  const dark=poster||(run==='round3'&&['front','locker','lobby','passage','bowl','court','folded'].includes(label))||run==='night'||night||label==='dark'||label==='lit'||(stadium&&['entry','breaker','weights','suite','press'].includes(label));
  return {out:dir+run+'-'+label+'.png',eval:(label==='folded'?'window.foldSeats();':'')+'window.setView('+JSON.stringify(from)+','+JSON.stringify(to)+','+(run==='finish'&&!stadium?17:run==='round5'&&!stadium?(['front','north','west','south','jowers'].includes(label)?16.4:label==='locker'?17.035:16.99):run==='round4'&&!stadium?17:dark&&run!=='prison'?23:stadium&& !['east','north','terrace'].includes(label)?10:14)+','+(poster||run==='lit'||label==='lit'||label==='midfield')+','+(!['prison','finish'].includes(run)||label!=='dark')+','+(poster?1.33:0)+')',wait:dark?2350:900};
})]));
const query='only=render,terrain,buildings&play&mission=walk:'+start+'&tier='+tier+'&palette&venue='+name+'&hour='+(['round4','round5'].includes(run)&&!stadium?17:run==='night'||night||poster?23:14)+(run==='lit'?'&lit':'')+((run==='finish'&&!stadium)||night||run==='set'||run==='night'||run==='prison'?'&set':'')+(stadium?'':'&weather=overcast')+(poster?'&poster&set&lit&wetness=.78':'');
const root=mkdtempSync(resolve(dir,'review-'));
for(const folder of ['src','node_modules','assets','tools','content','data','index.html'])symlinkSync(resolve(folder),root+'/'+folder);
writeFileSync(root+'/vite.config.ts',`import config from '../../../../vite.config.ts';
export default {...config,server:{...config.server,watch:null}};`);
const proc=spawn('node',['tools/bench/shot.mjs','--query',query,'--size',poster?'1600x900':'1152x648','--eval','tools/city/heroes/stadium/walk.js','--shots',file],{stdio:['ignore','pipe','inherit'],env:{...process.env,GAME_ROOT:root,GAME_CACHE:root+'/.cache'}});
let out='';proc.stdout.on('data',d=>{out+=d});
proc.on('close',code=>{
  rmSync(root,{recursive:true,force:true});
  writeFileSync(dir+run+'.log',out); console.log(out.slice(0,1100));process.exitCode=code;
});

import {resolve} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const scene=process.argv[2]??'alkek',library=scene==='alkek',native=process.argv.includes('--native');
const path=library?[
  [0,-11.5,-19,19,-14,-25,18.5],
  [0,-12.4,-25,19,-14,-31,18.7],
  [0,-12,-32,19,-7,-33,18.7],
]:[
  [1,59,-25,9.6,28,-21,13],
  [1,33,-25,11.21,6,-26,11.4],
  [1,-3,-25,11.21,-5,-30,11.4],
  [2,32,-42,16,16,-24,17],
  [2,24,-18,15.4,10,-4,17.8],
  [2,12,-11,26.5,39,-32,14],
];
const file='refs/shots/'+scene+'/flight.json';
writeFileSync(file,JSON.stringify(path.map(([id,...v])=>{
  const slug=['alkek','lbj-center','lbj-garage'][id];
  const {origin:[X,,Z],yaw}=JSON.parse(readFileSync('tools/city/heroes/'+slug+'/hero.json'));
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(x,y,z)=>[X+c*x-s*y,z,Z-s*x-c*y];
  return {at:point(...v),to:point(...v.slice(3)),fov:64};
})));
const final=process.argv.includes('--final');
const start=library?'-424.5,17.4,64&hour=22&candles':'-520,8.25,34.2&hour=16&weather=storm&wetness=1';
const result=spawnSync('npm',['run','bench','--','--query','only=render,terrain,buildings&play&mission=walk:'+start,'--tiers','low,high','--path',file,'--frames','100','--out','refs/shots/'+scene+(final?'/bench-final':'/bench')],{
  env:{...process.env,GAME_ROOT:resolve('refs/shots/alkek',final?'final-game':native?'native':'game'),GAME_CACHE:resolve('refs/shots/alkek',final?'bench-final-vite-'+scene:native?'bench-native-vite':'bench-vite')},stdio:'inherit',
});
process.exitCode=result.status??1;

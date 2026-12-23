// Isolated Vite entry while the world owner is developing the shared tile loader.
// The game, WebGPU renderer, benchmark and all of their files remain untouched.
import {mkdtempSync,readFileSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {offset} from './kit.mjs';
const venue=process.argv[2],out=resolve('refs/shots',venue),root=mkdtempSync(out+'/bench-');
const info=JSON.parse(readFileSync('tools/city/heroes/'+venue+'/hero.json'));
const point=(...p)=>offset(info.origin,info.yaw,...p);
const stadium=venue==='stadium';
try{
  for(const dir of ['src','node_modules','assets','tools','content','data'])symlinkSync(resolve(dir),root+'/'+dir);
  const entry=readFileSync('index.html','utf8');
  const script=readFileSync(new URL('walk.js',import.meta.url),'utf8');
  writeFileSync(root+'/index.html',entry.replace('src="/src/client/core/main.ts">','>import {run} from "/src/client/core/game.ts";await run(new URLSearchParams(location.search));\nconst game=window.__game; game.ready=false;\n'+'await (async()=>{'+script+'})();\ngame.ready=true;'));
  writeFileSync(root+'/vite.config.ts',`import config from '../../../../vite.config.ts';
export default {...config,server:{...config.server,watch:null}};`);
  const path=stadium?[[8,2,-15,0,7,85],[12,3,15,-68,12,27],[3,2,37,0,6,90]]:
    [[-29,2,-10,-57,6,0],[-29,2.7,-3,-36,6,12],[-28,3,5,-47,6,0]];
  writeFileSync(root+'/path.json',JSON.stringify(path.map(p=>({at:point(...p.slice(0,3)),to:point(...p.slice(3))}))));
  const start=stadium?point(3,.18,34):point(-36,.39,7);
  const query='only=render,terrain,buildings&play&mission=walk:'+start+'&venue='+venue+'&profile&set&lit&hour='+(stadium?23:'14&weather=overcast');
  const result=spawnSync('npm',['run','bench','--','--query',query,'--path',root+'/path.json','--tiers',process.argv[3]??'low,high','--out',out+'/venue-bench'+(process.argv[3]??''),'--frames','72'],{
    stdio:'inherit',env:{...process.env,GAME_ROOT:root,GAME_CACHE:root+'/.cache'}
  });
  process.exitCode=result.status??1;
}finally{rmSync(root,{recursive:true,force:true})}

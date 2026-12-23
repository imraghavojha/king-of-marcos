// Measure the on-disk production build, including worker and shell traffic, through
// one shared bandwidth limiter. No third-party requests or audible playback.
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { arguments_, takeTurn } from '../bench/page.mjs';
import { CAMPAIGN } from '../../content/missions/index.ts';
const args=arguments_(), dist=args.dist ?? 'refs/perf/dist', out=args.out ?? 'refs/perf/visits';
const tier=args.tier ?? 'low', limit=Number(args.rate ?? 0)*125, seconds=Number(args.seconds ?? 60);
const manifest=JSON.parse(readFileSync(join(dist,'packs/manifest.json')));
const files=new Map(manifest.shards.map((s,i)=>['/packs/'+s.id+'.pack',manifest.packs.filter(p=>p.shards.includes(i)).map(p=>p.name)[0]]));
for(const key of ['/sw.js','/packs/manifest.json',...manifest.shell.map(f=>f.path)])files.set(key,'shell');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
let next=0, traffic={}, bytes=0;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html');
  if(!files.has(path)){res.writeHead(404).end();return;}
  const file=join(dist,path), size=statSync(file).size;
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range??''), start=m?Number(m[1]):0, end=m&&m[2]?Number(m[2]):size-1;
  res.writeHead(m?206:200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Content-Length':end-start+1,
    'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp',...(m?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})});
  const stream=createReadStream(file,{start,end,highWaterMark:65536});
  res.once('close',()=>stream.destroy());
  try{
    for await (const chunk of stream) {
      if(limit){next=Math.max(performance.now(),next)+chunk.length/limit; await new Promise(d=>setTimeout(d,next-performance.now()));}
      if(res.destroyed)break;
      traffic[path]=(traffic[path]??0)+chunk.length; bytes+=chunk.length;
      if(!res.write(chunk))await once(res,'drain',{signal:AbortSignal.timeout(20000)});
    }
    res.end();
  }catch{res.destroy();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port;
mkdirSync(out,{recursive:true});
let browser, leave, ctx;
try{
  for(const id of CAMPAIGN) {
    if(args.missions&&!args.missions.split(',').map(Number).includes(+id.slice(0,2)))continue;
    const file=out+'/'+id+'.json';
    if(args.resume&&existsSync(file)){
      const previous=JSON.parse(readFileSync(file));
      if(previous.build===manifest.build && previous.rate===limit/125 && previous.tier===tier && !previous.errors.length && previous.seconds===seconds && previous.ticks.length)continue;
    }
    leave=await takeTurn('timing',Number(args.waitSeconds ?? 3600)*1000);
    try{
      browser??=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-webgpu','--ignore-gpu-blocklist','--enable-webgpu-developer-features',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
      // A new storage partition keeps long waits between turns from
      // carrying evicted OPFS handles into the next mission.
      if(ctx){await ctx.close();ctx=null;}
      ctx??=await browser.newContext({viewport:{width:1280,height:800}});
      if(!limit){
        const pre=await ctx.newPage();
        await pre.goto(root+'/?only=&tier='+tier);
        await pre.waitForFunction(()=>window.__game?.ready);
        await pre.evaluate(async()=>{const {assets,renderer}=window.__game.ctx; await renderer.setAnimationLoop(null);await Promise.race([assets.ensureAll(),new Promise((_,reject)=>setTimeout(()=>reject(Error('install timeout')),40000))]);});
        await pre.close();
      }
      const page=await ctx.newPage(), errors=new Set();
      page.on('pageerror',e=>errors.add(e.message));
      page.on('console',m=>{if(m.type()==='error'||/not in this tier|Missing asset|Keeping the smaller texture|Playing without|install incomplete/.test(m.text()))errors.add(m.text().slice(0,220));});
      await page.addInitScript(()=>{
        const log=window.visit={progress:[],compiles:[],loads:[],ticks:[],events:[],ready:0,started:0};
        const now=()=>Math.round(performance.now()*100)/100;
        for(const k of ['createRenderPipeline','createComputePipeline','createShaderModule']){
          const p=window.GPUDevice?.prototype, f=p?.[k];
          if(f)p[k]=function(d){const t=now(),v=f.call(this,d);log.compiles.push([t,k,d.label,now()-t]);return v;};
        }
        const observer=new MutationObserver(()=>{
          const b=document.querySelector('.card .bar'),v=b?.style.width;
          if(v&&v!==log.progress.at(-1)?.[1])log.progress.push([now(),v]);
          if(document.querySelector('.card button')&&!log.ready)log.ready=now();
        });
        observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});
      });
      next=0;bytes=0;traffic={};
      console.log(new Date().toISOString(),id);
      await page.goto(root+'/?mission='+id+'&tier='+tier);
      const start=page.getByRole('button',{name:'Start',exact:true});
      await start.waitFor({state:'visible',timeout:120000});
      const startBytes=bytes, requests={...traffic}, packs={};
      for(const [path,n] of Object.entries(requests)){const key=files.get(path);packs[key]=(packs[key]??0)+n;}
      await page.evaluate(()=>{
        const game=window.__game,log=window.visit,{ctx}=game,{renderer}=ctx;
        for(const m of game.modules)if(m.events){
          const f=m.events;
          m.events=function(events,...rest){
            const t=performance.now();const v=f.call(this,events,...rest);
            if(m.name==='combat'||performance.now()-t>1)log.events.push([t,m.name,performance.now()-t,[...new Set(events.map(e=>e.type==='mission'?e.phase:e.type))]]);
            return v;
          };
        }
        const loop=renderer.getAnimationLoop(),draw=ctx.draw;
        let last=0,drawn=false;
        ctx.draw=()=>{drawn=true;return draw();};
        log.skipped=0;
        renderer.setAnimationLoop((...a)=>{
          const t=performance.now();drawn=false;loop(...a);
          if(!drawn){if(log.started)log.skipped++;return;}
          if(log.started)log.ticks.push([t,last?t-last:0,performance.now()-t,ctx.snapshot?.tick,window.__render.scale,window.__render.gpu.total]);
          last=t;
        });
        document.querySelector('.card button').addEventListener('click',()=>{log.started=performance.now();last=log.started;},{once:true});
      });
      await start.click();
      await page.waitForTimeout(seconds*1000);
      const visit=await page.evaluate(()=>({...window.visit,isolated:crossOriginIsolated,mode:window.__game.ctx.assets.mode}));
      if(!visit.isolated || visit.mode!=='installed') errors.add('Expected isolated, installed storage');
      if(!visit.ticks.length || !visit.started || !visit.ready) errors.add('Missing rendered frames or title timing');
      const stalls=visit.ticks.filter(([t,gap])=>gap>50&&t<=visit.started+seconds*1000);
      console.log(id,'ready ms',visit.ready,'MB',startBytes/1e6,'stalls',stalls.length,'worst',Math.max(0,...stalls.map(v=>v[1])).toFixed(1),'errors',errors.size);
      writeFileSync(file,JSON.stringify({id,tier,rate:limit/125,seconds,build:manifest.build,startBytes,requests,packs,bytes,stalls,errors:[...errors],...visit}));
      if(errors.size)process.exitCode=1;
      await page.screenshot({path:out+'/'+id+'.png'});
      await page.close();
      await ctx.close();ctx=null;
    }catch(e){console.error(id,e.message);process.exitCode=1;await ctx?.close();ctx=null;}
    finally {await leave();leave=null;}
  }
}finally{await browser?.close();await leave?.();server.closeAllConnections();server.close();}

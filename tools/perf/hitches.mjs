// node tools/perf/hitches.mjs --out refs/hitches/before --reports report-id[:from:to],... [--url http://localhost:8081] [--film] [--trace]
// Each recording gets its own exclusive, cold lab turn. No video capture. --film reproduces the recorder's entry path.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { arguments_ } from '../bench/page.mjs';
import { stage, loaded } from '../lab/stage.ts';
const args = arguments_(), out = args.out;
mkdirSync(out, { recursive: true });
function observe(trace) {
  const now = () => performance.now(), s = window.hitches = { load: [], frames: [], marks: [], click: 0, programs: 0 };
  let prev = now(), item = {}, passes = {}, last = 0;
  function beat() {
    if (s.click) return;
    const at = now();
    if (at - prev > 33) s.load.push([prev, at - prev, s.programs, window.__render?.forge.pending]);
    prev = at;
    requestAnimationFrame(beat);
  }
  requestAnimationFrame(beat);
  document.addEventListener('click', e => { if (e.target.textContent === 'Start') s.click = now(); }, true);
  const mark = (what, start = now(), ms = 0) => s.marks.push([start, what, ms]);
  const D = window.GPUDevice?.prototype, Q = window.GPUQueue?.prototype;
  for (const n of ['createRenderPipeline','createRenderPipelineAsync','createComputePipeline','createComputePipelineAsync','createShaderModule']) {
    const f = D?.[n]; if (!f) continue;
    D[n] = function (d) {
      s.programs++;
      const at = now(), label = n + ' ' + (d.label || d.vertex?.module.label || ''), r = f.call(this,d);
      if (s.click) {
        mark(label, at, now()-at);
        if (r?.then) r.then(() => mark('ready ' + label, at, now()-at), () => mark('failed '+label));
      }
      return r;
    };
  }
  if (trace) {
    const count = (what, n) => { if (s.click) item[what] = (item[what] || 0) + n; };
    const buf = Q.writeBuffer, tex = Q.writeTexture, make = D.createBuffer, pic = Q.copyExternalImageToTexture;
    Q.writeBuffer = function (b, off, data, start, size) {
      count('bufferBytes', size === undefined ? data.byteLength - (start ?? 0)*(data.BYTES_PER_ELEMENT ?? 1) : size*(data.BYTES_PER_ELEMENT ?? 1));
      return buf.apply(this,arguments);
    };
    Q.writeTexture = function (dest, data, layout, size) {
      const bytes = layout.bytesPerRow ? layout.bytesPerRow * (size.height ?? size[1] ?? 1) * (size.depthOrArrayLayers ?? size[2] ?? 1) : data.byteLength;
      count('texRowBytes',bytes);
      if (s.click && bytes > 1e6) mark('texture '+dest.texture.label+' '+bytes);
      return tex.apply(this,arguments);
    };
    D.createBuffer = function (d) { count('newBuffers',d.size); return make.apply(this,arguments); };
    Q.copyExternalImageToTexture = function (a,b,c) { count('imagePixels',(c.width ?? c[0])*(c.height ?? c[1] ?? 1)); return pic.apply(this,arguments); };
    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (data) {
      const at = now(), bytes = data.byteLength, r = decode.apply(this,arguments);
      if (s.click) { mark('sound decode '+bytes,at); r?.then(() => mark('sound ready '+bytes), () => {}); }
      return r;
    };
    // Solo replays have no network transport. Count any sockets the page does open.
    const NativeSocket = window.WebSocket;
    window.WebSocket = class extends NativeSocket {
      constructor(...args) { super(...args); this.addEventListener('message',()=>count('socketMessages',1)); }
    };
    new PerformanceObserver(batch => { if (s.click) for(const e of batch.getEntries()) mark('received '+e.name.split('/').pop().slice(0,64),e.responseEnd); }).observe({type:'resource'});
    const on = Object.getOwnPropertyDescriptor(Worker.prototype,'onmessage');
    Object.defineProperty(Worker.prototype,'onmessage',{...on,set(fn) {
      on.set.call(this,fn && function (e) {
        const at = now(); fn.call(this,e); const ms = now()-at;
        if (s.click) {
          count('workerReplies',1);
          if (ms>1) mark('worker '+(e.data?.type ?? e.data?.kind ?? 'reply'),at,ms);
        }
      });
    }});
  }
  s.install = () => {
    const { gpu, render, parade, forge } = window.__render, { modules, ctx } = window.__game, lab = window.__lab;
    if (!gpu.webgpu || ctx.tier !== 'high') throw Error('Expected High WebGPU');
    const drawn = lab.drawn;
    // The lab's film clock remains paused on the capture path. On the title path hide only the lab controls.
    const controls = document.querySelector('.lab-watch');
    if (controls) controls.hidden = true;
    lab.drawn = function (every,cpu) {
      const at = now();
      if (s.click) {
        const f = { at, tick: lab.tick, shown: lab.shownTick, every, cpu, scale: window.__render.scale, backlog:gpu.backlog,
          lag:gpu.lag, parade:parade.active, pending:forge.pending, act:ctx.snapshot?.objective?.id, ...item, passes };
        s.frames.push(f);
        if (last && at-last>33) f.eye = ctx.camera.position.toArray();
        last = at;
      }
      item={}; passes={};
      return drawn.apply(this,arguments);
    };
    const end = gpu.timer.end;
    gpu.timer.end = function () {
      const r = end.apply(this,arguments);
      // The reply is asynchronous. Attach it to the submission it measured.
      if (s.click) { const index = s.frames.length; r.then(t => { if (s.frames[index]) s.frames[index].gpu = t?.delta; }); }
      return r;
    };
    if (!trace) return;
    const begin = gpu.begin;
    gpu.begin = function (name) { if (/shadow|probe|cover/i.test(name)) passes[name] = (passes[name] || 0) + 1; return begin.call(this,name); };
    function time(obj,k,name) {
      const f = obj[k]; if (!f) return;
      obj[k] = function () {
        const at = now(), r = f.apply(this,arguments), ms = now()-at;
        if (s.click && ms>1) mark(name,at,ms);
        return r;
      };
    }
    for(const m of modules) for(const k of ['update','events','reset']) time(m,k,m.name+'.'+k);
    time(ctx,'draw','draw'); time(render.probes,'update','probes'); time(parade,'scan','warm scan');
    time(lab.anatomy,'look','lab bodies'); time(lab,'witness','lab sight');
    const events = modules.find(m=>m.name==='stage'), send = events?.events;
    if (send) events.events = function (list, c) {
      if (s.click) for (const e of list) if (['mission','heave','collapse','explosion','moved','brought'].includes(e.type)) mark(e.type+' '+(e.phase ?? e.piece ?? ''));
      return send.call(this,list,c);
    };
  };
}
for (const entry of args.reports.split(',')) {
  const [id,a,b] = entry.split(':'), meta = JSON.parse(readFileSync('reports/'+id+'/meta.json')), from = +(a ?? meta.film.from), to = +(b ?? meta.film.to);
  const run = await stage(args.url || '', process.cwd(), true), {page} = run;
  try {
    const film = !!args.film, trace = !!args.trace, query = new URLSearchParams({mission:meta.mission,report:id,tier:'high',from:String(Math.max(0,from-390)/30)});
    console.log(new Date().toISOString(),id,from,to);
    await page.addInitScript(observe,trace);
    await page.goto(run.url+'/?lab&'+(film?'play&film&'+(args.preroll?'preroll&':''):'timing&')+query,{timeout:120000});
    await loaded(page);
    const button = page.getByRole('button',{name:'Start',exact:true});
    if (!film) await button.waitFor({timeout:240000});
    else if (args.preroll) await page.waitForFunction(()=>window.__render.render.playing,null,{timeout:210000});
    else await page.waitForTimeout(2500);
    const cdp = await page.context().newCDPSession(page), events = [];
    if (trace) {
      cdp.on('Tracing.dataCollected', ({value})=>{ for(const e of value) if (e.name==='hitches-start' || (/^(MajorGC|MinorGC|V8.GCScavenger|V8.GCFinalizeMC)$/.test(e.name) && e.dur>500)) events.push(e); });
      await cdp.send('Tracing.start',{categories:'-*,v8,blink.user_timing,disabled-by-default-v8.gc',transferMode:'ReportEvents'});
    }
    const zero = await page.evaluate(to=>{
      hitches.install(); __lab.until=to;
      hitches.before = {tick:__lab.tick,programs:hitches.programs,prepared:__render.parade.shown,pending:__render.forge.pending,backlog:__render.gpu.backlog};
      return performance.mark('hitches-start').startTime;
    },to);
    if (film) await page.evaluate(()=>{ hitches.click=performance.now(); __lab.speed=1; });
    else await button.click();
    await page.waitForFunction(t=>__lab.tick >= t,to,{timeout:240000,polling:500});
    if (trace) {
      const complete = new Promise(r=>cdp.once('Tracing.tracingComplete',r));
      await cdp.send('Tracing.end'); await complete;
    }
    const got = await page.evaluate(()=>({ ...hitches,install:undefined, build:__lab.build,apart:__lab.apart,late:__render.forge.late }));
    const mark = events.find(e=>e.name==='hitches-start');
    if (mark) for (const e of events) if(e.pid===mark.pid && e.tid===mark.tid && e.dur) got.marks.push([zero+(e.ts-mark.ts)/1000,e.name,e.dur/1000]);
    got.marks.sort((a,b)=>a[0]-b[0]);
    got.gcClock = !!mark;
    got.game = run.url;
    const lo = got.frames.findIndex(f=>f.tick>=from), hi = got.frames.findIndex(f=>f.tick>=to);
    if(lo<0 || hi<=lo) throw Error('No complete play window');
    const frames = got.frames.slice(lo,hi+1), begin = frames[0].at;
    const gaps = frames.slice(1).map((f,i)=>f.at-frames[i].at), sorted = [...gaps].sort((a,b)=>a-b);
    const after = gaps.filter((_,i)=>frames[i].at-begin>=2000);
    const summary = {id,from,to,film,trace,gcClock:got.gcClock,build:got.build,apart:got.apart,click:got.click,first:got.frames.find(f=>f.tick>got.before.tick)?.at-got.click,
      firstReply:got.frames.find(f=>f.shown>got.before.tick)?.at-got.click,originalBuild:meta.build,wallSeconds:(frames.at(-1).at-begin)/1000,
      loadWorst:Math.max(0,...got.load.map(l=>l[1])),fps:1000*gaps.length/(frames.at(-1).at-begin),p99:sorted[Math.ceil(.99*gaps.length)-1],
      under25:gaps.filter(t=>t<25).length/gaps.length, over33:gaps.filter(t=>t>33).length, over50:gaps.filter(t=>t>50).length,
      over100after2:after.filter(t=>t>100).length,max:sorted.at(-1),worstAfter2:Math.max(...after),errors:[...run.errors]};
    console.log(summary);
    const detail = gaps.flatMap((gap,i)=>{
      if (gap<=33) return [];
      const f=frames[i+1], prev=frames[i];
      const marks=got.marks.filter(([at,,ms])=>at<=f.at && at+ms>=prev.at);
      return [{gap,...f,seconds:(prev.at-begin)/1000,marks,previousGPU:prev.gpu}];
    });
    writeFileSync(out+'/'+id+'.json', JSON.stringify({summary,...got}));
    writeFileSync(out+'/'+id+'.long.jsonl',detail.map(x=>JSON.stringify(x)).join('\n')+'\n');
    if (args.still) {
      await page.evaluate(()=>{ for (const n of document.querySelectorAll('.lab-say,.lab-watch')) n.style.display='none'; });
      await page.screenshot({path:out+'/'+id+'.png',timeout:20000});
    }
  } catch(e) { console.error('FAILED',id,String(e),[...run.errors].slice(0,8)); process.exitCode=1; }
  finally { await run.close(); }
}

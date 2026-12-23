// Reject incomplete measurements separately from failed budgets. A full run
// which misses a target is still a usable comparison for the next release.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { arguments_ } from '../bench/page.mjs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { TIERS } from '../../src/shared/constants.ts';
const out=arguments_().out;
const read=name=>existsSync(join(out,name)) ? JSON.parse(readFileSync(join(out,name))) : null;
const sizes=read('sizes.json'), build=sizes.build;
const issues=[], budget=[], head=['# Release performance','', 'Build `'+build+'`. [All timings, comparisons, costs and downloads](report.md) · [Function samples](profiles/profile.md) · [First-minute gaps](visits/minute.md)',''];
const stat=(values,p=.5)=>values.toSorted((a,b)=>a-b)[Math.floor((values.length-1)*p)];
const fmt=x=>Number.isFinite(x)?x.toFixed(2):'—';
const heap=r=>r.usedSize + (r.backingStorageSize??0);
const table=(keys,rows)=>head.push('| '+keys.join(' | ')+' |','|'+keys.map(()=>'---').join('|')+'|',...rows.map(r=>'| '+r.join(' | ')+' |'),'');
const check=(label,n,max)=>budget.push([label,fmt(n),max,Number.isFinite(n)&&n<=max?'Pass':'Miss']);
const ranked=[],pictures=read('pictures.json')??[];
for(const [i,tier] of TIERS.entries()){
  const rows=[];
  for(const id of CAMPAIGN) {
    const name=id+'-'+tier,run=read(name+'.json');
    if(!run || run.rows.length!==3 || run.errors.length){issues.push(name+' failed or incomplete');continue;}
    for(const r of run.rows) {
      const stem=name+'-'+r.name;
      if (r.build!==build || r.backend!=='webgpu' || r.mode!=='installed' || !r.gpu.frame?.length || r.main.all.length!==r.frames || !r.gc)issues.push(stem+' missing valid installed GPU, CPU or GC samples');
      if (!existsSync(join(out,stem+'.png')))issues.push(stem+' missing picture');
      if (tier==='low')ranked.push([stem,stat(r.main.all)]);
      rows.push(r);
    }
  }
  if(tier==='medium')continue;
  const low=tier==='low';
  for(const key of ['GPU','Main']) {
    const xs=rows.flatMap(r=>key==='GPU'?r.gpu.frame??[]:r.main.all);
    check(tier+' '+key+' median ms',stat(xs),key==='GPU'?(low?5:14):(low?6:8));
    if(low)check(tier+' '+key+' p95 ms',stat(xs,.95),8);
  }
  if(low)check('Low maximum estimated memory MB',Math.max(...rows.map(r=>(heap(r.memory.main)+r.memory.workers.reduce((n,w)=>n+heap(w),0)+r.gpuMemory.total)/1e6)),2500);
  check(tier+' complete download MB',sizes.total[i],low?400:1500);
}
const profiles=read('profiles/summary.json')??[];
for(const [stem] of ranked.sort((a,b)=>b[1]-a[1]).slice(0,10)) if(!profiles.some(p=>p.stem===stem&&p.samples))issues.push('Missing profile for '+stem);
const cold=read('cold/'+CAMPAIGN[0]+'.json');
const valid=(r,rate)=>r&&r.build===build&&r.tier==='low'&&r.rate===rate&&r.seconds>=60&&!r.errors.length&&r.ticks.length&&r.ticks.at(-1)[0]-r.started>=59000;
if(!valid(cold,50))issues.push('Missing complete 50 Mbit/s visit');
if(cold){
  check('Cold transfer to Start MB',cold.startBytes/1e6,120);
  check('Cold seconds to Start',cold.ready/1000,25);
  const bar=cold.progress.find(r=>parseFloat(r[1])>=100);
  if(!bar || Math.abs(bar[0]-cold.ready)>100 || cold.progress.some((r,i)=>i&&parseFloat(r[1])<parseFloat(cold.progress[i-1][1])))issues.push('Opening progress regressed or finished early');
  head.push('The cold visit reached Start in '+fmt(cold.ready/1000)+' s at a shared 50 Mbit/s. The first draw followed the click by '+fmt(cold.ticks[0]?.[0]-cold.started)+' ms. The first minute had '+cold.stalls.length+' gaps above 50 ms.','');
  table(['Cold transfers','MB'],Object.entries(cold.packs).map(([name,n])=>[name,fmt(n/1e6)]));
}
const gaps=[];
for(const id of CAMPAIGN) {
  const v=read('visits/'+id+'.json');
  if(!valid(v,0))issues.push(id+' missing complete installed visit');
  else gaps.push(...v.ticks.filter(t=>t[0]-v.started>1000).map(t=>t[1]));
}
if(gaps.length)check('Longest installed play gap after 1 s, ms',Math.max(...gaps),33);
head.push('## Budgets','','Timing includes the production render loop. The memory estimate excludes native overhead. The short replays and stationary first minute do not certify a complete live battle.','');
table(['Measurement','Observed','Limit','Result'],budget);
head.push('## Coverage','',ranked.length+' of 45 Low moments. '+pictures.length+' screenshots paired with the previous run. '+issues.length+' incomplete checks.','',...issues.map(s=>'- '+s));
writeFileSync(join(out,'release.md'),head.join('\n')+'\n');
console.log(build, budget.filter(r=>r[3]==='Miss').length,'missed targets,',issues.length,'incomplete checks');
if(issues.length)process.exitCode=1;

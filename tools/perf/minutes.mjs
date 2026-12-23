// List every over-budget gap, with the events and shader submissions observed
// in that interval. Adjacency is evidence for investigation, not attribution.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { arguments_ } from '../bench/page.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const args = arguments_(), base = args.base, out = args.out ?? 'refs/perf/visits';
const lines=['# First minute in Chrome','','Fresh solo start from installed packs, title dismissed by a real click. The camera remains with the player at spawn. Each gap is the time between callbacks that drew a frame. Events and pipeline creation in the surrounding interval can coincide with a stall without causing it. Times in milliseconds.','',
  '| Mission | Earlier gaps >50 | Latest gaps >50 | Worst gap | p95 | FPS | Last tick | Min scale | Compiles | Errors |','|---|---|---|---|---|---|---|---|---|---|'];
const records=[];
const read=(dir,id)=>dir && existsSync(join(dir,id+'.json')) ? JSON.parse(readFileSync(join(dir,id+'.json'))) : null;
for(const id of CAMPAIGN) {
  const a=read(base,id), b=read(out,id);
  if(!b) continue;
  const sorted=b.ticks.slice(1).map(r=>r[1]).sort((x,y)=>x-y);
  if(!sorted.length) throw Error(id+' recorded no frames');
  const pipelines = b.compiles.filter(c=>c[0]>=b.started && c[1]!=='createShaderModule');
  lines.push('| '+[id,a?.stalls.length??'—',b.stalls.length,sorted.at(-1).toFixed(1),sorted[Math.floor(sorted.length*.95)].toFixed(1),
    (b.ticks.length/b.seconds).toFixed(2),b.ticks.at(-1)[3],Math.min(...b.ticks.map(r=>r[4])).toFixed(2),pipelines.length,b.errors.length].join(' | ')+' |');
  for(const [t,gap,,tick] of b.stalls){
    const i=b.ticks.findIndex(row=>row[0]===t);
    const programs=pipelines.filter(([at])=>at>=t-gap-60&&at<t).map(row=>row[2]);
    const events=b.events.filter(([at])=>at>=t-gap-60&&at<t).flatMap(r=>r[3]);
    records.push([id,(t-b.started).toFixed(1),tick,gap.toFixed(1),b.ticks[i-1]?.[2].toFixed(1),[...new Set(events)].join(', '),programs.join(', ')]);
  }
}
lines.push('','## Gaps over 50 ms','','| Mission | Elapsed | Tick | Gap | Prior callback | Recent events | Recent pipelines |','|---|---|---|---|---|---|---|',...records.map(r=>'| '+r.join(' | ')+' |'));
writeFileSync(join(out,'minute.md'),lines.join('\n')+'\n');
console.log(records.length,'gaps over 50 ms');

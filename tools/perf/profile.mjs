// Pair CDP samples with the exact first/last frame markers. Chrome's CPU
// profiler clock and tracing timestamps are both monotonic microseconds.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SourceMap } from 'node:module';
import { arguments_ } from '../bench/page.mjs';
const args = arguments_(), source = args.base ?? 'refs/perf/current', out=args.out ?? 'refs/perf/profiles';
const load = file => JSON.parse(readFileSync(file));
const q = (xs,p) => xs.toSorted((a,b)=>a-b)[Math.floor((xs.length-1)*p)];
const files = readdirSync(source).filter(s=>s.endsWith('-low.json'));
if (args.pick) {
  const ranked = files.flatMap(file=>load(join(source,file)).rows.map(row=>({id:file.slice(0,2), median:q(row.main.all,.5)}))).sort((a,b)=>b.median-a.median);
  console.log([...new Set(ranked.slice(0,10).map(r=>r.id))].join(','));
  process.exit(0);
}
const maps = new Map();
function label({ functionName, lineNumber, columnNumber, url }) {
  const file = url.split('/').at(-1);
  if (args.dist && file.endsWith('.js')) {
    const path = join(args.dist,'assets',file+'.map');
    if (!maps.has(file)) maps.set(file, existsSync(path) ? new SourceMap(load(path)) : null);
    const pos = maps.get(file)?.findEntry(lineNumber,columnNumber);
    if (pos?.originalSource) return (pos.name || functionName || '<anonymous>')+' '+pos.originalSource.split('/').slice(-4).join('/')+':'+(pos.originalLine+1);
  }
  return (functionName || '<anonymous>')+' '+file+':'+(lineNumber+1);
}
const cases = [];
for(const file of files) {
  const { id, rows } = load(join(source,file));
  for(const row of rows) {
    const stem=id+'-low-'+row.name, path=join(out,stem+'.cpuprofile');
    if(!existsSync(path)||!existsSync(join(out,file)))continue;
    const profile=load(path), extra=load(join(out,file)).rows.find(r=>r.name===row.name);
    const [start,end]=extra.sampleWindow, nodes=new Map(profile.nodes.map(n=>[n.id,n]));
    const hits=new Map();
    let t=profile.startTime, samples=0;
    for(let i=0;i<profile.samples.length;i++){
      t+=profile.timeDeltas[i];
      if(t<start||t>end)continue;
      const node=nodes.get(profile.samples[i]);
      if(['(idle)','(program)'].includes(node.callFrame.functionName))continue;
      const key=node.sourceLocation ??= label(node.callFrame);
      hits.set(key,(hits.get(key)??0)+1);
      samples++;
    }
    if (!samples) throw Error('No samples for '+stem);
    const top=([...hits].sort((a,b)=>b[1]-a[1]).slice(0,15)).map(([name,n])=>[name,+(n*100/samples).toFixed(1)]);
    const draws=Object.entries(extra.materials).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([key,n])=>[key,+(n/extra.frames).toFixed(1)]);
    cases.push({stem,median:q(row.main.all,.5),p95:q(row.main.all,.95),max:Math.max(...row.main.all),top,draws,samples});
  }
}
cases.sort((a,b)=>b.median-a.median);
const lines=['# Slowest Low samples by main-thread median','','Cases ranked by unprofiled median in ms. Percentages are self samples in the traced interval of the diagnostic build, excluding idle and program samples. Material counts include all passes.',''];
for(const c of cases.slice(0,10)) {
  lines.push('## '+c.stem,'',c.median.toFixed(2)+' ms median, '+c.p95.toFixed(2)+' ms p95, '+c.max.toFixed(2)+' ms maximum. '+c.samples+' non-idle samples.','','| Function and source or bundle line | Self % |','|---|---:|',...c.top.map(([name,p])=>'| '+name+' | '+p+' |'),'','| Material and object | Draws per frame |','|---|---:|',...c.draws.map(([name,n])=>'| '+name+' | '+n+' |'),'');
}
writeFileSync(join(out,'profile.md'),lines.join('\n'));
writeFileSync(join(out,'summary.json'),JSON.stringify(cases,null,2));
console.log(cases.length,'profiled cases');

import { existsSync, readFileSync } from 'node:fs';
const root = 'reports/reuse-c/king-of-marcos-play';
const gap = (a,b) => a.map((v,i)=>v-b[i]);
const round = n => +n.toFixed(3);
function rows(mode, course) {
  const path = root+'/rc-'+mode+'-'+course+'/trace.jsonl';
  if (!existsSync(path)) return [];
  return readFileSync(path,'utf8').trim().split('\n').map(l=>JSON.parse(l));
}
for (const course of ['flat','stair','crowd','truck']) {
  const ours = rows('ours',course);
  for (const mode of ['ours','controls','player','arm','hybrid']) {
    const data=rows(mode,course);
    if (!data.length) continue;
    let last, mark, peak=0, blocked=0, over=0, jumps=0, shifts=0, hidden=0, angle=0, delta=0, maxAt=0;
    const costs=[];
    data.forEach(({film,lens:l,at},i)=>{
      if (film || !l) { last=undefined; return; }
      if (ours[i]) delta=Math.max(delta,Math.hypot(...gap(at,ours[i].at)));
      costs.push(l.cost);
      if (l.hidden) hidden++;
      blocked=Math.max(blocked,l.blocked);
      if (l.blocked>10) over++;
      if (last) {
        const distance=Math.hypot(...gap(l.eye,last.eye));
        if (distance>peak) { peak=distance; maxAt=i; }
        if (distance>0.20) shifts++;
        if (Math.max(l.size/last.size,last.size/l.size)>1.05) jumps++;
        if (l.aim && !last.aim) mark=last.target;
        if (l.aim && mark) {
          const d=gap(mark,l.eye);
          const dot=d.reduce((s,x,j)=>s+x*l.forward[j],0)/Math.hypot(...d);
          angle=Math.max(angle,Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI);
        }
      }
      last=l;
    });
    costs.sort((a,b)=>a-b);
    console.log({course,mode,n:costs.length,median:costs[Math.floor(costs.length/2)],hidden,blocked,over,peak:round(peak),maxAt,shifts,jumps,angle:round(angle),delta:round(delta)});
  }
}
for(const mode of ['ours','ray-state']) {
  const data=rows(mode,'use');
  if (!data.length) continue;
  const anchored=data.filter(r=>r.error!=null);
  console.log({mode,labels:[...new Set(data.map(r=>r.label))],anchored:anchored.length,worst:anchored.length?Math.max(...anchored.map(r=>r.error)):null,done:Math.max(...data.map(r=>r.done||0))});
}

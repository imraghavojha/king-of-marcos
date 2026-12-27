import { read, pct } from '../rig/read.mjs';

for(const file of process.argv.slice(2)) {
  const {meta,frames}=read(file), times=[], seen=new Map(), faults=[], ids=new Set();
  let before, samples=0, returns=0, veil=0;
  for(const {ids:rows,t,tick} of frames) {
    if(before!=null) times.push(t-before);
    before=t;
    for(const [id,drawn,fade,pixels,x,z] of rows) {
      ids.add(id); samples++;
      const last=seen.get(id);
      if(last && t-last.t>300) returns++;
      if(fade) veil++;
      const fault=!drawn?'missing draw':fade===100?'fully hidden':
        last && tick>=last.tick && Math.hypot(x-last.x,z-last.z)>12+(id.startsWith('m')?8:24)*(tick-last.tick+1)?'jump':null;
      if(fault) faults.push({id,s:t/1000,fault,fade,pixels});
      seen.set(id,{x,z,t,tick});
    }
  }
  console.log(file,meta.tier,{frames:frames.length,ms:[pct(times,.5),pct(times,.95)].map(t=>+t.toFixed(1)),
    ids:ids.size,men:[...ids].filter(id=>id.startsWith('m')).length,samples,returns,veil,faults:faults.length});
  if(faults.length) console.log(faults.slice(0,3));
  if(!samples||!returns||faults.length) process.exitCode=1;
}

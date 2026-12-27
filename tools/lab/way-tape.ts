import { writeFileSync } from 'node:fs';
import { levelFor, simBuild } from './level.ts';
import { plan } from './plan.ts';
import { actOf } from '../../src/lab/adapter.ts';
const dir=process.env.OUT_DIR, mission='01-quiet-hours', trace: unknown[]=[], lines: unknown[]=[];
const p=plan(mission,await levelFor(mission),simBuild(),{minutes:16,seed:Number(process.argv[2]??1),until(g,s,events,look){
 const a=s.players[0];
 if(!(s.tick%3)) trace.push([s.tick,actOf(s), ...a.position,...look,a.vehicle]);
 for (const e of events) if (['line','mission','playerDowned','brought'].includes(e.type)) lines.push([s.tick,e]);
 return false;
}});
console.log(p.ended,p.acts,p.recording.ticks);
for (const [k,value] of Object.entries({trace,lines,recording:p.recording})) writeFileSync(dir+'/'+k+'.json',JSON.stringify(value));

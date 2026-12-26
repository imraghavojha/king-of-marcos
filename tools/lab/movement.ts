// npm run -s lab -- movement 06 --seed 1 --crew 1 [--act board] [--minutes 25] [--out path.json.gz]
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { watch } from './motion-writers.ts';
export async function movement(args:string[]) {
  const value = (name:string, or:string) => { const i=args.indexOf('--'+name); return i<0?or:args[i+1]; };
  const hook=watch();
  try {
    const { CAMPAIGN }=await import('../../content/missions/index.ts');
    const { play }=await import('./contact.ts'), { levelFor }=await import('./level.ts'), { ReadMovement }=await import('./motion-read.ts');
    const mission=CAMPAIGN.find(id=>id===args[0] || id.startsWith(args[0]?.padStart(2,'0')+'-'));
    if(!mission) throw new Error('Expected mission 01 to 16');
    const seed=Number(value('seed','1')), crew=Number(value('crew','1')), minutes=Number(value('minutes','25')), act=value('act','');
    const reader=new ReadMovement(); reader.inspect=args.includes('--inspect');
    const {ticks,finished,stopped,acts,seconds,stage}=await play({mission,seed,crew,minutes,...(act&&{act})},await levelFor(mission),2400,reader);
    const {measured,frames,drawing,film,gravity,impacts,rows}=reader;
    const report={mission,seed,crew,act,probes:reader.probes,ticks,finished,stopped,acts,seconds,stage,measured,frames,drawing,film,gravity,impacts,
      cases:rows.map(r=>({...r,second:+(r.tick/30).toFixed(3)}))};
    const out=value('out',join(process.env.OUT_DIR||'.','movement-'+mission.slice(0,2)+'-'+crew+'-'+seed+'.json.gz'));
    const raw=JSON.stringify(report);
    writeFileSync(out,out.endsWith('.gz')?gzipSync(raw):raw);
    console.log(mission,crew,seed,ticks,finished,stopped??'',seconds+'s',stage,frames,drawing,impacts,'blows',rows.length,'cases');
    for(const kind of ['tow','lift','float','jerk','through','snap','statue','slide']) {
      const hits=rows.filter(r=>r.kind===kind), x=hits.sort((a,b)=>(b.to-b.from)-(a.to-a.from))[0];
      console.log(kind,hits.length,x?[x.act,x.step,x.key,x.from,x.to,x.size,x.by,x.detail].join(' '):'');
    }
    return stopped?1:0;
  } finally { hook.deregister(); }
}

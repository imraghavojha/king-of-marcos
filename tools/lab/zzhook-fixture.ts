import { Session } from '../../src/lab/session.ts';
import { levelFor, simBuild } from './level.ts';
import { writeFileSync, mkdirSync } from 'node:fs';
const mission = '02-toll-road', level = await levelFor(mission);
const file = process.env.OUT_DIR || 'reports/d3-hook';
mkdirSync(file,{recursive:true});
for (const seed of [14212]) {
  const session = new Session({ mission, seed, act:'out', players:[{id:0,character:'raghav',name:''},{id:1,character:'aadin',name:''}] },level());
  const {s}=session.game, p=s.players[0], v=s.vehicles[p.vehicle!], hp=p.health;
  const yaw=-2.66, pitch=-0.32;
  let hit=-1, stood=-1, initial=0, max=0, speed=0;
  const rows:string[]=[];
  for(let t=0;t<210;t++){
    const was=[...p.position], f={seq:t+1,moveX:0,moveY:0,yaw,pitch,buttons:0,weaponSlot:0};
    session.step([f,f],[yaw,pitch],[yaw,pitch]);
    const d=Math.hypot(...was.map((x,i)=>x-p.position[i]));
    if(hit<0 && p.vehicle===null){hit=t;initial=d;speed=v.speed;}
    else if(hit>=0)max=Math.max(max,d);
    if(hit>=0 && !p.floored && stood<0)stood=t;
    rows.push([t,v.speed,...p.position,...p.velocity,p.floored??0,p.health,d].map(x=>x.toFixed(3)).join(' '));
    if(t===50 && hit<0)break;
  }
  console.log({seed, hit, stood, initial, max, speed, damage:hp-p.health},rows[31]);
  if(hit>=0 && speed>3 && hp>p.health && stood>hit+15 && max<0.55){
    writeFileSync(file+'/recording.json',JSON.stringify(session.recording(simBuild())));
    writeFileSync(file+'/trace.txt',rows.join('\n'));
    break;
  }
}

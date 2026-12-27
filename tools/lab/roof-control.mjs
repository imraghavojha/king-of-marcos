import {readFileSync} from 'node:fs';
import {Player} from '../../src/lab/session.ts';
import {levelFor} from './level.ts';
for(const n of [1,4]){
 const rec=JSON.parse(readFileSync('tools/lab/roof'+n+'.json','utf8'));
 const p=new Player(rec,(await levelFor('06-home-court'))());
 let last='';
 while(!p.done){
  const {snapshot:s}=p.next();
  if(!['dark','zero','roof'].includes(s.objective.id))continue;
  const key=[s.objective.id,...(s.told??[]).filter(x=>/^(strahan\/|clock\/run|ladder\/open)/.test(x.id)).map(x=>x.id+'@'+x.at)].join(' ');
  if(last!==key||p.done||p.session.tick===rec.ticks-90)console.log(n,p.session.tick,s.tick,s.weather,s.hour,s.players[0].position.map(v=>v.toFixed(2)).join('/'),key)
  last=key;
 }
 console.log(n,'apart',p.apart,'markers',rec.marks.length)
}

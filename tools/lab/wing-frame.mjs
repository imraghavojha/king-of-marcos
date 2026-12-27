import {levelFor} from './level.ts';
import {plan} from './plan.ts';
import {guideOf} from '../../src/lab/adapter.ts';
import {Lens,project} from './view.ts';
import {Stage} from './witness.ts';
import {loadScore} from '../../src/client/stage/missions.ts';
const id='01-quiet-hours', options=await levelFor(id), score=new Stage(await loadScore(id));
const cameras=[[-10,0.4],[0,.4],[4,.4],[8,.4],[10,.4],[6,.8],[4,1.2],[8,1.2],[10,1.5],[12,1.8]].map(([wider,back])=>({wider,back,count:0,low:0,out:0,lens:null,seen:0}));
let wing=-1,quiet=-1,poses={};
const r=plan(id, options, 'private', {act:'run',seconds:13,at:65,seed:1,waits:true,until(game,s,events,look){
 const t=s.tick,stage=score.read(game,s,events),p=s.players[0],guide=guideOf(game);
 if(game.runtime.big==='wing'&&wing<0)wing=t;
 if(game.runtime.big==='quiet'&&quiet<0)quiet=t;
 if(quiet!==-1){
   const helper=stage.notes.find(q=>q.key==='person:pullsUp');
   if(helper){const k=helper.pose??helper.kind;poses[k]=(poses[k]??0)+1}
 }
 if(t>1650)for(const c of cameras){
  c.lens??=new Lens(game.world); c.lens.tick=t;
  const g=game.runtime.big==='wing'?{...guide,wider:c.wider,back:c.back}:guide;
  const eye=c.lens.step(s,p,look,events,g);
  if(wing<0||quiet>0)continue;
  c.count++;
  const at=p.position, axis=[Math.sin(p.yaw),Math.cos(p.yaw)];
  const feet=[-.32,.32].map(d=>project(eye,[at[0]+axis[0]*d,at[1]+.06,at[2]+axis[1]*d]));
  const low=Math.min(...feet.map(x=>x[1]));
  if(low< -1)c.out++;
  if(low<c.low){c.low=low;c.worst=t}
  if(guide){const [x,y,z]=project(eye,guide.at);if(Math.max(Math.abs(x),Math.abs(y))<=1&&z>0)c.seen++}
 }
 return (quiet>0&&t-quiet>120)||t>3000;
}});
console.log({wing,quiet,poses}); console.table(cameras.map(({lens,...c})=>c));

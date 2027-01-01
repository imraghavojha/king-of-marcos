// Short, independent state probes, one loaded stage per invocation.
import { levelFor } from '../../../tools/lab/level.ts';
import { king as kingBeat } from '../../../content/missions/16-first-day/king.ts';
import { Game } from '../../../src/sim/index.ts';
import { startAt, resumeWhole } from '../../../src/sim/start-at.ts';
import { enterAct } from '../../../src/sim/acts.ts';
import { offer, propInReach } from '../../../src/sim/offers.ts';
import { Button } from '../../../src/shared/types.ts';
import { slots } from '../../../content/missions/16-first-day/night.ts';
import { STAIRS } from '../../../content/missions/15-open-gym/blanco.ts';
import { horse } from '../../../content/missions/15-open-gym/herd.ts';
import { CLASS, ROUND, corridorStarts } from '../../../content/missions/16-first-day/places.ts';
import { hurt, shoot } from '../../../src/sim/combat.ts';

const part = process.argv[3] ?? 'all';
const gym = process.argv[2] === '15', id = gym ? '15-open-gym' : '16-first-day';
const member = i => ({ id: i, name: '', character: ['raghav','aadin','dhruv','mohit'][i] });
const g = new Game({seed:1, mission:id, players:[0,1,2,3].map(member)}, (await levelFor(id))());
const c = g.runtime, initial = g.save(), log = console.log;
const round = a => a.map(n => +n.toFixed(3));
const at = x => [...g.point(x)];
const use = key => g.runtime.activate(g.s.props.findIndex(p => p.id === key));
const events = () => g.events.filter(e => e.type === 'line' || e.type==='mission').map(e => e.phase ?? e.id);
const begin = name => {g.restore(initial); startAt(g,name)};
// Raw first-tick candidate list includes posed bodies, their seats and moving actors.
// Print the report's collision cases by default. Set ALL=1 for every candidate.
const check = (label,[x,y,z]) => {
  const floor = g.world.groundHeight(x,z,y+0.65);
  const hit = g.world.blocked(x,y+0.06,z,0.24,1.56);
  if((hit || Math.abs(y-floor)>0.25) && (process.env.ALL || /^(west5|east6|class player3|hill713|hill568)$/.test(label))) {
    const b = g.world.boxes[g.world.stopped];
    log(label,round([x,y,z]),'ground',+floor.toFixed(3),'blocked',hit,hit && [b?.b,b?.id,b?.panel.kind,b?.panel.center]);
  }
};
for(const a of g.mission.acts){
  if(part!=='all' && part!=='acts' && part!==a.id)continue;
  begin(a.id);
  const start = round(c.players[0].position);
  g.tick();
  const point = g.save();
  resumeWhole(g,point);
  log(a.id,start,'=>',c.id,round(c.players[0].position),'goal',g.s.objective?.goal,g.s.objective?.target);
  for(const p of c.players) if(p.vehicle===null) check(a.id+' player'+p.id,p.position);
  for(const h of g.s.people) check(h.id,h.position);
  const A = g.s.army, v = A.view;
  for(let i=0;i<v.count;i++) if(A.hp[i]>0 && !v.engine[i] && v.pose[i]!==1 && A.groups[A.group[i]]!=='life/beds') check(A.groups[A.group[i]]+v.id[i],[v.x[i],v.y[i],v.z[i]]);
  if(a.id==='officers') for(const [side,h] of Object.entries(STAIRS)) h.stand.forEach((p,j)=>check(side+j,p));
  if(a.id==='king') ROUND.forEach(p=>check('king route',p));
  if(a.id==='class') [...corridorStarts,CLASS.teacher,CLASS.own,...CLASS.crew].forEach(p=>check('class',p));
}
if(!['all','cases'].includes(part))process.exit(0);
const input = (i,buttons,yaw=0) => g.input(i,{seq:c.tick+1,moveX:0,moveY:0,yaw,pitch:0,weaponSlot:0,buttons});
const here = (i,pos) => { c.players[i].position=[...pos]; c.players[i].velocity=[0,0,0] };
const look = (i=0) => offer(g,c.players[i],g.s.kit[i]);
const idx = key=>g.s.props.findIndex(p=>p.id===key);
if(gym){
  // No steering during the camera's 4.5 seconds.
  begin('stampede'); g.tick();
  const lane = [];
  for(let j=0;j<44;j++){
    const h = horse(j,'court',1.85);
    if(h?.speed>4 && !g.world.blocked(h.at[0],h.at[1]+0.05,h.at[2],0.31,1.7)) lane.push(h.at);
  }
  const pos=lane[0]; log('lane',pos);
  if(pos){
    here(0,pos); use('alarm'); g.tick(); const start=c.tick;
    for(let i=0;i<134;i++){
      g.tick();
      if(c.counters['herd/hit0']===c.tick) {log('stampede hit',c.tick-start,round(c.players[0].position),c.players[0].health);break}
    }
  }
  begin('ride'); g.tick();
  for(const key of ['saddles','life/broom','life/tread']){
    const [x,y,z]=c.prop(key).position; here(0,[x+1,g.world.groundHeight(x+1,z,y+0.1),z]);
    log('late',key,idx(key),c.prop(key).active,propInReach(g,c.players[0],idx(key)),look());
  }
}
if(!gym){
  // Skip directly to the first retirement check in breach.
  begin('wall'); g.tick(); g.s.time=9;enterAct(g,1);g.tick();
  for(const k of ['lesson','chess','english','relief'])log('breach',k,c.alive('life/'+k));
  enterAct(g,2);g.tick();
  for(const k of ['lesson','chess','english','relief'])log('quad',k,c.alive('life/'+k),c.prop('life/'+k).active,c.counters['life/'+k+'/spoiled']);
  use('life/lesson');use('life/relief');g.tick();
  log('ghosts',events(),g.s.pickups.filter(p=>p.reward==='dynamite'));
  begin('quad');g.tick();
  const [gun]=slots(c,'gun');
  g.s.army.hp[gun]=0; here(0,at('engine'));g.s.time=300;g.tick();log('gun destroyed',events());
  g.s.time=450;g.tick();log('turn?',events());
  begin('king');g.tick();const king = slots(c,'king')[0], a=g.s.army;
  a.hp[king]=0;g.tick();log('dead king',events(),c.prop('bench'));
  here(0,[-8.8,23.22,-10.1]);input(0,Button.use);g.tick();
  log('sit',events(),c.counters.sits,c.counters.pull,c.players[0].position);
  begin('king');here(0,[-9.3,23.22,-9.65]);g.tick();
  c.counters.met=c.tick-27*30;g.tick();
  log('roof',events(),c.prop('bench'),c.prop('rope'),c.players[0].position);
  // Branch before the choice. Each use below goes through player input.
  const point=g.save();
  here(0,[-15.89,23.22,-9.65]);input(0,Button.use,Math.PI/2);g.tick();
  log('no offer',look(),events(),c.players[0].position,c.used('rope'),c.counters.pull,c.prop('bench').active);
  g.restore(point);
  c.counters['rope/out']=c.tick-451;c.counters.pull=1;
  here(0,[-8.8,23.22,-10.1]);input(0,Button.use);g.tick();
  log('late sit',events(),c.counters.sits,c.counters.pull,c.players[0].position);
  g.restore(point);
  here(0,[-13.6,23.22,-9.65]); here(1,[-11.6,23.22,-9.65]);
  input(0,Button.use,-Math.PI/2);input(1,Button.use,Math.PI/2);
  for(let j=0;j<100;j++){g.tick(); if(g.events.some(e=>e.type==='line'))log('two hands',c.tick,c.counters.pull,events(),g.s.objective.goal)}
  g.restore(point);
  here(0,[-11.7,23.22,-9.65]);here(1,[-10.6,23.22,-9.65]);
  c.players[1].health=0;c.players[1].stance='downed';g.s.kit[1].bleed=400;
  input(0,Button.use,-Math.PI/2);g.tick();
  log('help',look(),g.s.kit[0].grip,c.used('rope'),events(),c.counters.pull);
  // Just past the fluorescent lights cue.
  begin('class');g.tick();g.s.time=222;g.tick();
  here(0,at('seat'));here(1,[at('seat')[0]-1.15,...at('seat').slice(1)]);
  input(1,Button.use,-Math.PI/2);g.tick();log('who sat?',events(),c.players.map(p=>round(p.position)),round(CLASS.own));
  g.leave(0);g.tick();log('left first',c.counters.seated,c.players.map(p=>round(p.position)),round(CLASS.others[0]));
  g.join(member(0));g.tick();log('late guest',c.players.map(p=>round(p.position)));
}
if(gym){
  begin('ride'); g.tick(); log('line pre horn',c.alive('line'));
  use('horn'); g.tick();log('line post horn',c.alive('line'));
  enterAct(g,4);here(0,at('centre'));g.s.time+=60;g.tick();log('field riders',c.counters['pass/count']);
}
if(!gym){
  begin('wall');g.tick();here(3,at('behind'));g.tick();
  log('bypass',c.id,events(),c.counters.last,c.counters.stockade,c.players.map(p=>round(p.position)));
  g.tick();log('bypass +1',c.id,events(),c.counters['breach/ruins'],c.alive('tower0'),c.alive('tower1'));
  begin('hill');g.tick();here(3,at('westDoor'));g.tick();g.tick();
  log('one ahead',c.id,c.players.map(p=>round(p.position)),events());
  begin('king');g.tick();
  // Last step to the ladder. Then run only the procession hook with two hands.
  const path=[...ROUND,at("ladder")], dist=path.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-path[i][0],p[2]-path[i][2]),0);
  const a=g.s.army, k=slots(c,"king")[0]; [a.view.x[k],a.view.y[k],a.view.z[k]]=path.at(-1);
  g.s.time=1200; c.counters.round=dist-0.01; c.counters.met=1; for(let j=0;j<3;j++) c.counters["king/lays/"+j]=1;
  g.tick();log('ladder',events());
  here(0,[-13.6,23.22,-9.65]);here(1,[-11.6,23.22,-9.65]);
  for(const p of c.players.slice(0,2))p.motion.buttons=Button.use;
  for(let j=0;j<400 && c.counters.leaves===undefined;j++){g.s.time++;kingBeat(c,{})}
  log('fast crossing, hook only',c.counters.pull,c.counters.leaves,c.counters.above,[a.view.x[k],a.view.y[k],a.view.z[k]]);
  // Just past the fluorescent lights cue.
  begin('class');g.tick();g.s.time=222;g.tick();
  here(0,at('seat'));hurt(g,c.players[0],100,c.players[0].position);
  here(1,[at('seat')[0]-1.15,...at('seat').slice(1)]);
  use('seat');g.tick();g.tick();log('downed seat',c.counters.seated,c.players.map(p=>[round(p.position),p.health,p.stance]),g.s.kit[0].bleed);
}
function access(){
  const w=g.world;
  for (const [i,q] of g.s.props.entries()){
    if(!q.active || g.mission.props[i].via!=='use')continue;
    const [x,y,z]=q.position;
    let count=0;
    for(let r=0.4;r<3.3;r+=0.2)for(let j=0;j<48;j++){
      const X=x+r*Math.sin(j*Math.PI/24),Z=z+r*Math.cos(j*Math.PI/24),Y=w.groundHeight(X,Z,y+0.3);
      if(!w.blocked(X,Y+0.04,Z,0.31,1.7) && propInReach(g,{...c.players[0],position:[X,Y,Z]},i))count++;
    }
    if(!count || ['rope','seat','bar','bench','saddles','alarm'].includes(q.id))log('reachable samples',c.id,q.id,count);
  }
}
for(const act of gym ? ['stable','officers']:['wall','quad','king','class']){
  begin(act);g.tick();
  if(act==='king'){c.counters.asked=-810;g.tick()}
  if(act==='class'){g.s.time=222;g.tick()}
  access();
}
if(!gym){
  begin('quad');g.tick();
  // Sample a 3 m crossing through the sixth straight stockade bay.
  const w=g.world, base=w.panelBase(160003), at=base+6;
  const [x,y,z]=w.boxes[at].panel.center;
  const through=()=>Array.from({length:13},(_,k)=>{
    const X=x-1.5+0.25*k,Y=w.groundHeight(X,z,y);
    return [+(Y).toFixed(2),w.blocked(X,Y+0.05,z,0.31,1.7)];
  });
  log('stockade',x,y,z,w.hp[at],through());
  for(let n=0;n<12 && w.hp[at];n++)shoot(g,'battleRifle',[x-3,y,z],[1,0,0],0);
  g.tick();log('one bay',Array.from(w.hp.slice(base,base+9)),c.counters.stockade,c.prop('bar').active,through());
  begin('king');here(0,[-9.3,23.22,-9.65]);g.tick();c.counters.met=-810;g.tick();
  here(0,[-12.6,23.22,-9.65]);input(0,Button.use);g.tick();
  c.counters.pull=26;c.counters.leaves=c.tick-425;g.tick();
  log('gone',c.counters.gone,g.s.objective);g.tick();log('hold after gone',c.counters.pull,g.s.objective);
}

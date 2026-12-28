// node tools/stay/watch.mjs 01 120 [act]  — deterministic play, optional --straight.
// Uses the real chase camera, stage and solid rays. A flag is a place to look:
// actors can change identity, particularly when a rider and horse separate.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bossIndex } from '../../src/sim/roles.ts';
import { Session } from '../../src/lab/session.ts';
import { actOf, guideOf, isRestore, isComplete, led } from '../../src/lab/adapter.ts';
import { CHARACTERS, UNITS, ANIMS } from '../../src/shared/constants.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { person } from '../lab/person.ts';
import { levelFor } from '../lab/level.ts';
import { Lens } from '../lab/view.ts';
import { Stage } from '../lab/witness.ts';
import { insight } from '../lab/contact.ts';
import { LooseHorses } from '../../src/client/stage/missions/11-horses.ts';
import { Continuity } from './continuity.mjs';

const started=Date.now(), maxSeconds=Number(process.env.STAY_BUDGET || Infinity);
const [number, seconds='120', startAct]=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const mission = readdirSync('content/missions').find(m=>m.startsWith(number.padStart(2,'0')+'-'));
if (!mission) throw Error('Expected a mission number');
const dir = process.env.OUT_DIR || 'reports/stay-watch';
mkdirSync(dir,{recursive:true});
const seed = Number(process.env.STAY_SEED || 1), straight=process.argv.includes('--straight');
const whole=process.argv.includes('--game'), crew=Number(process.env.STAY_CREW || 1);
if (!Number.isInteger(crew)||crew<1||crew>4) throw Error('Expected 1–4 players');
const players=CHARACTERS.slice(0,crew).map((character,id)=>({id,name:'ABCD'[id],character}));
const session=new Session({mission,seed,players,act:startAct},(await levelFor(mission))());
const game=session.game, score=await loadScore(mission), acts=[];
const views=players.map(({id})=>({
  id, bot:person(game,seed+31*id,id), watch:new Continuity(),
  lens:new Lens(game.world), stage:score&&new Stage(score), turns:0, cycle:whole?-id*24:0, yaw:0, cut:0,
}));
const dead=ANIMS.indexOf('death'), spans=[10,17,31,13,42,19,25,62,16,91], queue=[];
let state=game.s, finished=false, restores=0;
let snapshot={...state,soldiers:state.army.view,tick:0};
const loose=mission==='11-last-mile'?new LooseHorses():null;
const retired=new Set(), retire=game.runtime.retire.bind(game.runtime);
game.runtime.retire=(id,now)=>{
  const ok=retire(id,now);
  if(ok&&!game.s.army.hp[game.s.army.view.id.indexOf(id)]) retired.add(id);
  return ok;
};
const result=()=>({
  mission,startAct,seed,crew,ticks:session.tick,finished,restores,acts,
  turns:views.reduce((n,v)=>n+v.turns,0),
  ...Object.fromEntries(['samples','returns'].map(field=>{
    const sum={};
    for(const {watch} of views)for(const [key,n] of Object.entries(watch[field]))sum[key]=(sum[key]??0)+n;
    return [field,sum];
  })),
  transfers:views.flatMap(({watch,id})=>watch.transfers.map(t=>({...t,player:id}))),
  faults:views.flatMap(({watch,id})=>watch.faults.map(f=>({...f,player:id}))),
});
const file=join(dir,mission+(startAct?'-'+startAct:'')+(whole||crew>1?'-'+crew:'')+'.json');
const save=()=>writeFileSync(file,JSON.stringify(result()));
while(!finished && session.tick<30*Number(seconds)) {
  const input=led(game,snapshot), frames=views.map(v=>v.bot.play(input));
  const looks=views.map((v,i)=>{
    const frame=frames[i], look=whole?[...v.bot.look]:[frame.yaw,frame.pitch];
    // In whole games we turn the observing lens independently of the bot's
    // hands so the lab's ordinary input stream still reaches the later acts.
    if (!straight&&(whole||v.turns<40)) {
      const hold=spans[v.turns%spans.length];
      if(!v.cycle)v.yaw=look[0];
      const angle=Math.PI*Math.max(0,Math.min(1,v.cycle/6,(hold+12-v.cycle)/6));
      if(whole)look[0]+=angle;
      else frame.yaw=look[0]=v.yaw+angle;
      if(++v.cycle===hold+(whole?102:27)){v.cycle=0;v.turns++;}
    }
    return look;
  });
  const step=session.step(frames,...looks), tick=session.tick;
  snapshot=step.snapshot;
  finished=isComplete(step.events);
  const act=actOf(snapshot);
  if(act && act!==acts.at(-1)?.id)acts.push({id:act,tick});
  if(state!==game.s||isRestore(step.events)) {
    loose?.reset(); state=game.s; restores++; retired.clear(); queue.length=0;
    for(const v of views) {
      v.watch.reset(); v.lens=new Lens(game.world); v.stage=score&&new Stage(score);
    }
  }
  loose?.read(snapshot,game.world);
  for(const e of step.events) {
    if(e.type==='brought') {
      const v=views.find(v=>v.id===e.player);
      if(v){v.bot.brought(e.yaw); v.cut=tick+3;}
    }
    if(e.type==='mission'&&e.phase.startsWith('film/'))for(const v of views)v.cut=tick+3;
  }
  queue.push(...step.events);
  for(const view of views) {
    const {id,lens}=view, player=snapshot.players[id];
    const eye=lens.step(snapshot,player,looks[id],step.events,guideOf(game));
    if(tick%3===0)sample(view,player,eye,tick);
  }
  if(tick%3===0)queue.length=0;
  if(tick%150===0)save();
  if((Date.now()-started)/1000 >= maxSeconds)break;
}
save();
const {faults,...summary}=result();
console.log(JSON.stringify({...summary,faults:faults.length}));
if(process.env.STAY_LOG)for(const f of faults)console.log(JSON.stringify(f));

function sample({watch,stage,cut},player,eye,tick) {
  const world=game.world, now=new Map(), [px,py,pz]=player.position;
  const nearby=(x,y,z)=>Math.abs(x-px)<85 && Math.abs(z-pz)<85 && Math.abs(y-py)<85;
  const add=(key,type,who,x,y,z,yaw,high,shape='man',box)=>{
    if(nearby(x,y,z))now.set(key,{key,type,who,at:[x,y,z],yaw,high,shape,box});
  };
  const {army}=state, v=snapshot.soldiers;
  for(let i=0;i<v.count;i++){
    if(!nearby(v.x[i],v.y[i],v.z[i]) || retired.has(v.id[i]))continue;
    const died=v.anim[i]===dead, horse=(v.flags[i]&8)!==0, who=army.groups[army.group[i]]+'/'+UNITS[v.unit[i]];
    add('s'+v.id[i],died?'dead':'man',who,v.x[i],v.y[i],v.z[i],v.yaw[i],died?.35:horse?2.6:1.7);
    // The same soldier can lose a mount without losing his own ID.
    if(horse) add('h'+v.id[i],died?'dead':'horse',who,v.x[i],v.y[i],v.z[i],v.yaw[i],died?.55:1.8,died?'man':'rider');
  }
  for(const b of snapshot.vehicles){
    const horse=b.kind==='horse';
    add('v'+b.id,horse?'horse':'car',b.kind,...b.position,2*Math.atan2(b.rotation[1],b.rotation[3]),horse?1.8:1.55,horse?'rider':'car',horse?undefined:[1,2]);
  }
  if(loose)for(const [id,h] of loose.horses)add('h'+id,'horse','loose',...h.position,h.yaw,1.8,'rider');
  if (mission==='15-open-gym') {
    const rider=bossIndex(game,'orsolaCaptain'), horse=game.runtime.vehicle('orsola/horse');
    if(rider>=0 && horse)watch.mount(now,'h'+v.id[rider],'v'+horse.id);
    for(let n=1;n<=state.counters['pass/thrown'];n++){
      const tag='line/horse/'+n, mount=game.runtime.vehicle(tag), id=state.counters[tag+'/rider'];
      if(id!==undefined && mount)watch.mount(now,'h'+id,'v'+mount.id);
    }
  }
  for(const {state:b} of world.lot?.bodies.values()??[]) if(nearby(b.x,b.y,b.z))add('p'+b.id,'car','parked',b.x,b.y,b.z,b.yaw,1.45,'car',[1,2]);
  const visible=b=>insight(world,eye,b);
  const f=stage?.read(game,snapshot,queue,tick<=cut,{eyes:[eye.at],sees:at=>visible({at,yaw:0,high:1.7,shape:'man'})});
  for(const n of f?.notes??[])if(n.model==='actor'&&n.role&&n.carrier===undefined){
    const [x,y,z]=n.position;
    add('a'+n.key,'person',n.role,x,n.ground?world.groundHeight(x,z,y+.65):y,z,n.yaw,n.pose==='sit'?1.2:1.7);
  }
  if(tick<=cut)watch.reset();
  else watch.sample(tick,actOf(snapshot),player.position,now,visible);
}

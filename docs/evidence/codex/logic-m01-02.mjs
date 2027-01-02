// Isolated states, not playthroughs. Run one mode per quick lane, see companion page.
import { Game } from '../../../src/sim/index.ts';
import { actTick } from '../../../src/sim/acts.ts';
import { startAt, place } from '../../../src/sim/start-at.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import { SPOT } from '../../../content/missions/02-toll-road/fare.ts';
import { on } from '../../../content/missions/01-quiet-hours/places.ts';

const mode = process.argv[2], first = mode.startsWith('01');
const mission = first ? '01-quiet-hours' : '02-toll-road';
const crew = CHARACTERS.slice(0,4).map((character,id)=>({id,character,name:''}));
const g = new Game({mission,seed:1,players:crew}, (await levelFor(mission))());
const c = g.runtime, initial = g.save(), log = console.log;
const reset = id => { g.restore(initial); startAt(g,id); };
const use = id => { if (!c.activate(g.s.props.findIndex(p=>p.id===id))) throw Error(id); };
const step = (n=1) => { for(let i=0;i<n;i++){g.s.time++; actTick(g)} };
const at = (i,xyz) => place(g,i,[...xyz]);
const pos = p => p.map(x=>+x.toFixed(2));
const lines = () => g.events.filter(e=>e.type==='line').map(e=>e.id);
if (mode.endsWith('map')) {
  const seen = new Set(), counts = new Map();
  function probe(id,[x,y,z],person=false){
    const d=y-g.world.groundHeight(x,z,y+0.4), blocked=g.world.blocked(x,y+0.08,z,person?0.25:0.06,person?1.55:0.13);
    const k=id+x+z;
    if (!seen.has(k) && (Math.abs(d)>0.32 || blocked)) {
      const n=counts.get(id) ?? 0;
      counts.set(id,n+1);
      if(n<2) log(c.id,id,pos([x,y,z]),'gap',+d.toFixed(2),'blocked',blocked,g.world.stopped);
    }
    seen.add(k);
  }
  for(const act of g.mission.acts){
    reset(act.id);
    for(const h of g.s.people) probe(h.id,h.position,true);
    for(const p of g.s.pickups) probe(p.reward,p.position);
    for(const p of g.s.props) probe(p.id,p.position);
    for(const p of c.players) probe('player',p.position,true);
    const a=g.s.army,v=a.view;
    for(let i=0;i<v.count;i++) if(a.hp[i]>0)probe(a.groups[a.group[i]],[v.x[i],v.y[i],v.z[i]],true);
    const save=g.save();
    g.restore(save); g.tick();
    log('reload',act.id,'->',c.id,pos(c.players[0].position),g.s.kit[0].guns,'rifle',g.s.pickups.some(p=>p.reward==='huntingRifle'));
  }
}
if(mode==='02') {
  reset('fare');
  for(let i=0;i<3;i++) at(i,[SPOT[0]+i-1,SPOT[1],SPOT[2]]);
  at(3,[2554.6,-31.3,-411]);
  g.s.time=451; step(2);
  const status=()=>log(c.tick,c.id,g.s.weaponsLowered,['one','two'].map(id=>c.vehicle(id)?.held),c.counters['fare/over'],c.counters['fare/broken'],lines());
  status(); use('windlass'); step(94); status();
  g.restore(g.save()); step(); status();
  reset('line');
  const a=g.s.army;
  for(let i=0;i<a.view.count;i++) if(a.groups[a.group[i]]==='wallMiddle')a.hp[i]=0;
  at(0,g.point('rails')); step(200);
  log('answer',c.tick,c.id,c.counters.hurtAt,g.s.acts.beats['line/left'],g.s.acts.beats['line/answer'],!!c.near('wall',160));
}
if(mode==='02map'){
  reset('fare'); at(0,SPOT);
  g.leave(3); g.s.time=451; step(2);
  log('before join',c.tick,c.alive('fare'),c.counters['fare/broken'],g.s.weaponsLowered);
  g.join(crew[3]); step();
  log('after join',c.tick,c.alive('fare'),c.counters['fare/broken'],lines());
  reset('strip');
  at(0,[2579,-31.93,-429]); step(); use('life/wedding'); step();
  log('cans',c.tick,c.counters['life/wedding/rattle']);
  for(const t of [271,272,542]) {g.s.time=t-1; step(); log('cans',t,c.counters['life/wedding/rattle']);}
  reset('ines'); c.vehicle('ines').health=0; step();
  log('wreck',c.counters['ines/open'],c.prop('ines/window'),c.prop('horn/stuck'),lines());
  g.s.time+=97; step(); log('wreck later',lines());
}
if(mode==='02extra'){
  reset('out'); at(0,c.vehicle('spare').position); c.vehicle('spare').health=0;
  step(); g.s.time=301; step();g.s.time+=155;step();log('spare',c.id,c.vehicle('spare').position,lines());
}
if(mode==='01map'){
  reset('armed');
  at(0,g.point('lounge')); step();use('leads');step(2);
  log('after pickup',c.id,g.s.objective,lines());
  at(1,g.point('hood'));step();
  log('split',c.id,pos(c.players[0].position),pos(c.players[1].position),pos(c.person('mechanic').position));
  g.s.time+=1080;step();log('no connection',c.id,c.used('cables'),lines());
  reset('drive');
  at(3,on(1050).at);step();const a=g.s.army,v=a.view;
  const j=Array.from({length:v.count},(_,i)=>i).find(i=>a.groups[a.group[i]]==='marching');
  if(j!==undefined){
    const pt=[v.x[j],v.y[j],v.z[j]];
    at(3,pt);step();log('marching',pos(pt),g.s.acts.beats['drive/part']);
    Object.assign(c.players[0],{position:pt,health:0,stance:'dead'});at(3,on(1050).at);
    step();log('dead host',g.s.acts.beats['drive/part']);
  }
  reset('armed');at(0,g.point('hurt'));c.act({person:'ana',mode:'carry',player:0});g.tick();
  log('lift',c.person('ana'));g.leave(0);
  for(let i=0;i<8;i++)g.tick();
  const h=c.person('ana'),[x,y,z]=h.position;
  log('left',h,y-g.world.groundHeight(x,z,y+0.1));
  g.join(crew[0]); reset('home'); for(let i=1;i<4;i++)g.leave(i);
  at(0,g.point('tv'));g.s.time=480;step(240);
  log('tv',c.id,c.counters.tv,g.s.acts.beats['home/us'],lines());
  reset('home');at(0,g.point('dryer'));g.s.time=480;step(180);
  log('dryer',c.id,c.counters['met/dryer'],g.s.acts.beats['home/warning'],lines());
}
if(mode==='02extra'){
  reset('ines'); step();
  at(3,g.point('court'));step(2);
  log('bypass',c.id,c.counters['ines/home'],c.prop('ines/window').active,c.prop('horn/stuck').active);
  reset('stall');step();g.s.time=1799;step(2);
  log('fallback stall',c.tick,c.id,c.counters['gate/down'],c.counters['stall/at'],c.counters['stall/over'],c.vehicle('one').position);
  reset('gate'); step();
  g.s.time=800; step(); const one=c.vehicle('one'); at(0,[2414,-29,-385]);
  step();const before=[...one.position]; g.s.time+=2251; step();
  log('lead timeout',c.tick,c.id,before,one.position,c.counters['lead/one']);
  reset('out');
  const truck=c.vehicle('truck'), spare=c.vehicle('spare');
  truck.position=[2617,-18.6,-428];
  for(let i=0;i<3;i++)c.players[i].position=[2617+i,-18.6,-426];
  Object.assign(c.players[3],{position:[...spare.position],vehicle:spare.id});spare.occupants.push(c.players[3].id);
  g.s.time=5;step();log('span',c.id,c.inside('span'),c.players[0].position,g.s.acts.big?.since);g.s.time=370;step();log('groan',c.big);
  for(const dt of [79,103,133]) {g.s.time+=dt;step();log('step',c.big);}
  log('before hold',c.big,c.vehicle('deck')?.id,c.players[3].position);
  g.s.time+=12;g.tick();
  log('remote exit',c.big,c.players[3].vehicle,c.players[3].stunt,pos(c.players[3].position));
  const was=[...c.players[3].position];g.tick();
  log('one tick',pos(c.players[3].position),Math.hypot(...was.map((n,i)=>n-c.players[3].position[i])));
  reset('ines');step();log('ines entry',pos(c.players[0].position),pos(g.s.objective.target),c.prop('bar').active,c.counters.freed);
  reset('stall'); step();log('stall ammo',g.s.pickups.filter(p=>p.position[0]===2563.4));
  reset('out');step();log('out ammo',g.s.pickups.filter(p=>p.position[0]===2658));
}
if(mode==='02map'){
  reset('line');
  g.tick();
  const {exit}=await import('../../../src/sim/vehicles.ts');
  exit(g,c.players[0]); at(0,g.point('toll'));step();
  const truck=c.vehicle('truck');
  log('walk under',c.players[0].vehicle,pos(c.players[0].position),truck.occupants,pos(truck.position),
    c.counters['truck/holed'],g.events.some(e=>e.phase==='toll/broken'));
  reset('batteries');g.s.time=300;step();
  c.vehicle('one').health=c.vehicle('two').health=0;
  c.prop('cart/pull').position=[2409,-28.9,-382.8];step(2);
  use('fit/one'); step(); use('fit/two'); step();
  log('last hood',c.id,c.counters.ready,lines());
  g.s.time+=451;step();log('dead engines',c.id,lines());
  reset('motel');
  const car=c.vehicle('truck');
  Object.assign(c.players[3],{position:[...car.position],vehicle:car.id});car.occupants.push(c.players[3].id);
  at(0,g.point('court'));step();
  g.s.time=603;step();g.s.time=845;step();
  log('film request',c.id,c.counters.scene,c.players[3].vehicle,g.events.some(e=>e.phase==='film/tray'));
  g.s.time+=511;step();log('ending',c.id,lines());
  reset('strip');at(0,g.point('bar'));use('bar');step();
  g.s.time+=470;step();g.s.time+=284;step();
  log('before leaving',c.id,c.prop('harold/knock').active);
  at(2,g.point('court')); step(2);
  log('after leaving',c.id,c.prop('harold/knock').active,c.counters['harold/out']);
}
if(mode==='02map'){
  const {fare}=await import('../../../content/missions/02-toll-road/fare.ts');
  reset('fare'); at(0,SPOT);g.s.time=450;
  while(!c.prop('fare/paper').active && c.tick<4100 && !c.counters['fare/broken']){
    g.s.time++; fare(c);
  }
  if(c.prop('fare/paper').active){
    use('fare/paper');g.s.time++;fare(c);
    c.act({weaponsLowered:false});g.s.time++;fare(c);
  }
  log('receipt then aim',c.counters['fare/paid'],c.counters['fare/broken'],lines().slice(-2));
}
if(mode==='02extra'){
  // Repeat the split with a held input and full ticks, with a clock jump to the count.
  const {Button}=await import('../../../src/shared/types.ts');
  reset('fare');
  for(let i=0;i<3;i++) at(i,[SPOT[0]+i-1,SPOT[1],SPOT[2]]);
  at(3,[2555.6,-31.3,-411]);g.s.time=450;
  for(let i=0;i<190;i++){
    const p=c.players[3];
    g.input(p.id,{seq:i+1,buttons:i>=2?Button.use:0,yaw:Math.PI/2,pitch:-0.6,weaponSlot:0,moveX:0,moveY:0});
    g.tick();
    if([1,45,91,189].includes(i))log('held use',c.tick,c.id,pos(p.position),c.work('windlass'),
      c.counters['gate/down'],c.counters['fare/broken'],c.vehicle('one').held,c.vehicle('two').held);
  }
}

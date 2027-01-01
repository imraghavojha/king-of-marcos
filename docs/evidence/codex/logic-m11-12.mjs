// Run one mission per short job. See logic-m11-12.md for scope and expected failures.
import { blind } from '../../../content/missions/12-quiet-floor/blind.ts';
import { slot } from '../../../content/missions/12-quiet-floor/ears.ts';
import { record } from '../../../content/missions/campaign.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { Game } from '../../../src/sim/index.ts';
import { startAt, place, resumeWhole } from '../../../src/sim/start-at.ts';
import { offer, propInReach } from '../../../src/sim/offers.ts';
import { STANDS } from '../../../content/missions/12-quiet-floor/well.ts';
import { BROTHERS, COPYISTS, NOVICES, READERS, BLIND_WAY } from '../../../content/missions/12-quiet-floor/places.ts';
import { plays } from '../../../content/missions/12-quiet-floor/life.ts';
import { CREW } from '../../../content/missions/11-last-mile/places.ts';
import { Button } from '../../../src/shared/types.ts';
import { wound, hurt, shoot } from '../../../src/sim/combat.ts';
import { bigTick } from '../../../src/sim/big.ts';
import { fire } from '../../../content/missions/12-quiet-floor/fire.ts';
import { SHOES } from '../../../content/missions/12-quiet-floor/life.ts';
import { DOOR } from '../../../content/missions/12-quiet-floor/places.ts';
import { PIN } from '../../../content/missions/11-last-mile/wagons.ts';
import { her } from '../../../content/missions/11-last-mile/guest.ts';
import { SPECS } from '../../../src/client/vehicles/specs.ts';

const roster = ['raghav','aadin','dhruv','mohit'].map((character,id)=>({id,character,name:''}));
const id = process.argv[2] === '12' ? '12-quiet-floor' : '11-last-mile';
const level = (await levelFor(id))(), g = new Game({mission:id,seed:1, players:roster},level);
const fresh = g.save(), w = g.world, log = console.log;
const fmt = p => p?.map(x=>+x.toFixed(2)).join(',');
const tick = n => {for(let i=0;i<n;i++)g.tick()};
function reset(act){
  g.restore(fresh); g.restored = false; // Reuse the loaded town without injecting a retry into a fresh act.
  startAt(g,act);
}
function check(label,[x,y,z],mount){
  const h = w.groundHeight(x,z,y+.48);
  const blocked = w.blocked(x,y+.15,z,.28,1.5,false,false,mount);
  if (Math.abs(y-h)>.25 || blocked) log(label,fmt([x,y,z]),'ground',h.toFixed(2),'blocked',blocked, blocked ? w.boxes[w.stopped]?.panel.center : '');
}
{
  // Load from just an act name, then round-trip that state as a full checkpoint.
  for(const a of level.mission.acts){
    reset(a.id);
    tick(2);
    resumeWhole(g,g.save());
    tick(1);
    log(a.id,'->',g.runtime.id,fmt(g.s.players[0].position),'target',fmt(g.s.objective?.target),'her',g.s.counters.her,'stolen',g.s.counters.stolen,'truck',fmt(g.s.vehicles[0]?.position));
    g.s.players.forEach((p,i)=>p.vehicle===null && check(a.id+i,p.position));
    if (a.id==='names' || a.id==='door'||a.id==='run') log('active',g.s.props.filter(p=>p.active).map(p=>p.id));
    if (a.id==='wagons' || a===level.mission.acts[0]){
      const army=g.s.army, v=army.view;
      for(let i=0;i<v.count;i++)if(army.hp[i]>0)check(army.groups[army.group[i]]+'/'+v.id[i],[v.x[i],v.y[i],v.z[i]]);
      for(const h of g.s.people)check(h.id,h.position);
    }
    if (a!==level.mission.acts[0])continue;
    for(const [key,list] of Object.entries(id.startsWith('11') ? {crew:CREW.map(m=>m.at)} :
      {...STANDS,brother:BROTHERS.map(m=>m.at),copyist:COPYISTS,novice:NOVICES.map(m=>m.at),reader:READERS,blind:BLIND_WAY,life:plays.flatMap(p=>p.men.map(m=>m.at))}))
      list.forEach((p,i)=>check(key+i,p));
    for(const p of g.s.props) if(p.id!=='her' && w.blocked(...p.position,.05,.08)) log('solid',p.id,fmt(p.position));
    // Diagnostic only. A reachable point can still have no path leading to it.
    for(const [i,q] of g.s.props.entries()){
      const def=level.mission.props[i];
      if(def.via!=='use')continue;
      const active=q.active, [x,y,z]=q.position;
      q.active=true;
      let room=0;
      for(let dx=-def.radius;dx<=def.radius;dx+=.2) for(let dz=-def.radius;dz<=def.radius;dz+=.2){
        const u=x+dx,v=z+dz,h=w.groundHeight(u,v,y+.1);
        if(Math.abs(y-h)>def.radius || w.blocked(u,h+.08,v,.31,1.66))continue;
        if(propInReach(g,{...g.s.players[0],position:[u,h,v]},i))room++;
      }
      if(!room) log('no standing samples',q.id,fmt(q.position));
      q.active=active;
    }
    for(const v of g.s.vehicles)check(v.tag??v.id,v.position,v);
  }
}
const press = (i,pos) => {
  const p = g.s.players[i], [x,,z] = p.position;
  g.input(p.id,{seq:g.s.time+1,buttons:Button.use,moveX:0,moveY:0,yaw:Math.atan2(x-pos[0],z-pos[2]),pitch:0,weaponSlot:0});
};
const ray=(o,to)=>{const d=to.map((x,i)=>x-o[i]);shoot(g,'pistol',o,d.map(x=>x/Math.hypot(...d)),0);};
const signals = () => g.events.map(e=>e.type === 'mission'?e.phase:e.type === 'line'?e.speaker+' '+e.id:null).filter(Boolean);
const activate = id => g.runtime.activate(g.s.props.findIndex(p=>p.id===id));
function kill(group){
  const a = g.s.army;
  for(let i=0;i<a.view.count;i++)if(a.groups[a.group[i]]===group && a.hp[i]>0)wound(g,i,100000,[0,0,0],'vehicle');
}
if (id.startsWith('12')){
  reset('quiet'); tick(2);
  place(g,0,[SHOES[0]-.38,SHOES[1],SHOES[2]]);
  const user=g.s.players[1], index=g.s.props.findIndex(p=>p.id==='shoes');
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    place(g,1,[SHOES[0]+1.1*Math.sin(a),SHOES[1],SHOES[2]+1.1*Math.cos(a)],a);
    if(offer(g,user,g.s.kit[1])?.on?.[1]===index && !w.blocked(...user.position,.29,1.6))break;
  }
  log('shoes offer',offer(g,user,g.s.kit[1]),index);
  press(1,SHOES);tick(1);
  log('shoes',g.s.players.slice(0,2).map(p=>[p.id,fmt(p.position),p.on]),signals());
  const o=[-398,4.73,20];
  log('rope sight',w.covered(...o,-396.6,4.1,16),w.covered(...o,-396.6,6.4,16.1));
  ray(o,[-396.6,4.1,16]);log('rope at 4.1',g.runtime.used('silence'));
  ray(o,[-396.6,6.4,16.1]);log('rope at 6.4',g.runtime.used('silence'));
  reset('quiet');tick(2);
  place(g,0,level.mission.areas.breakIn.center);
  activate('breakIn');tick(1);place(g,0,level.mission.areas.cable.center);
  log('cut after push',activate('cable'),signals());
  tick(1);log('door after cutting',w.hp[w.panelBase(DOOR)],g.s.counters.alarm,g.s.counters['door/open']);
  reset('door');tick(2);
  place(g,3,level.mission.start);
  tick(1); log('split',g.runtime.id,g.s.players.map(p=>fmt(p.position)),w.hp[w.panelBase(DOOR)],signals());
  tick(5);
  g.s.since=g.s.time-1140;tick(1);log('wait',g.runtime.id,signals(),g.s.used);
  reset('fire'); tick(2);
  place(g,3,level.mission.areas.breakIn.center);
  log('push during fire',activate('breakIn'),signals());
  tick(10); log('delay',g.runtime.id,g.s.counters.pushed,g.runtime.prop('lock').active,g.s.used);
  // Advance only scene deadlines. No attempt to simulate movement in the omitted ticks.
  for (const group of ['blind','novice/0','novice/1','copyists','life/sleeper/0','life/chest/0','life/chest/1','life/exam/0','life/chess/0','monk/reader','monk/rounds','monk/ink','monk/ringer','life/priest/0','monk/atlas','monk/tongues']) kill(group);
  for(let k=0;k<15;k++){
    g.events.length=0;
    g.s.time+=450;bigTick(g);fire(g.runtime);
    log(g.runtime.big,signals().filter(s=>s.includes(' ')||s==='fire/spread'));
    if(g.runtime.big==='over')break;
  }
  log('no travel',g.s.players.map(p=>fmt(p.position)));
  log('holds',g.s.counters['fire/holds'],'chain',g.s.counters['fire/seat'],'spread',g.s.counters['fire/spread']);
  tick(2);log('after fire',g.runtime.id,g.s.counters.pushed,signals());
}
if(id.startsWith('11')){
  reset('run');tick(1);
  place(g,0,level.mission.areas.bonnet.center);tick(133);
  log('run after wait',g.runtime.id,g.s.counters.stolen,g.s.counters.lid,fmt(g.s.players[0].position));
  place(g,0,level.mission.areas.before.center); tick(1);
  log('run at destination',g.runtime.id,g.s.counters.lid,fmt(g.s.players[0].position),fmt(g.s.objective.target));
  reset('ride');tick(3);
  const car=g.s.vehicles[g.s.counters['hers/car']];
  log('ride',fmt(car.position),car.occupants,'seats',SPECS.pickup.seats.map(s=>s.name),g.s.players.map(p=>[p.vehicle,fmt(p.position)]));
  reset('load');tick(2);activate('cooler');activate('bonnet');tick(20);kill('crew');tick(80);
  log('crew',g.runtime.id,g.runtime.alive('crew'),g.s.counters.stolen,g.s.vehicles[0].route,fmt(g.s.vehicles[0].position));
}
if(id.startsWith('11')){
  reset('ride'); tick(3);
  const passenger=g.s.players[3];
  hurt(g,passenger,105,passenger.position,true);
  log('before fetch', passenger.stance,passenger.health,passenger.vehicle);
  tick(120);
  tick(1);log('after fetch',passenger.stance,passenger.health,passenger.vehicle,g.s.kit[3].bleed,signals());
  // Isolate the state after the reveal with an intact truck still at the Square.
  reset('run');g.s.counters.stolen=0;tick(2);
  const t=g.s.vehicles[0];
  g.s.counters.her=1;g.s.counters['her/car']=t.id;g.s.counters.lid=1;
  place(g,0,level.mission.areas.before.center); tick(2);
  log('left',g.runtime.id,fmt(her(g.runtime)),fmt(g.s.players[0].position));
  place(g,0,PIN);activate('pin');tick(15);
  log('breach',g.runtime.id,fmt(her(g.runtime)),fmt(g.s.players[0].position));
  // Isolate the state after the reveal with an intact truck still at the Square.
  reset('run');g.s.counters.stolen=0;tick(2);
  const pickup=g.s.vehicles[0];
  g.s.counters.her=1;g.s.counters['her/car']=pickup.id;g.s.counters.lid=1;
  place(g,0,level.mission.areas.hillside.center);
  log('before reload',g.s.players.map(p=>[p.vehicle,fmt(p.position)]),fmt(her(g.runtime)));
  resumeWhole(g,g.save()); tick(1);
  log('after reload',g.s.players.map(p=>[p.vehicle,fmt(p.position)]),fmt(her(g.runtime)));
  reset('load');tick(2);kill('life/dog');tick(2);
  log('dog',g.runtime.alive('life/dog'),g.runtime.prop('life/dog').active);
  reset('porch');tick(76);log('porch',g.s.objective,fmt(g.s.players[0].position),g.s.counters.her);
}
if(id.startsWith('12')){
  reset('door'); tick(2);
  place(g,0,level.mission.areas.exit.center);
  activate('exit'); tick(1);
  log('alarm',signals(),g.s.counters.pushed,g.runtime.prop('lock').active);
  ray([-411,4.73,60],g.runtime.prop('lock').position);tick(2);
  log('open',fmt(g.s.objective.target),g.s.objective.goal,'door hp',w.hp[w.panelBase(DOOR)]);
  reset('fire');tick(3);
  const v=g.s.army.view;
  log('scribes',Array.from({length:v.count},(_,i)=>i).filter(i=>g.s.army.groups[g.s.army.group[i]]==='copyists').map(i=>fmt([v.x[i],v.y[i],v.z[i]])));
  for(const at of BLIND_WAY.slice(4,6)){const dest=g.land.near(at,4);log('patrol',fmt(at),'nav',fmt(g.land.point(dest)));}

  for(let i=1;i<4;i++)place(g,i,level.mission.starts[i]);
  // The last indoor player drops from the session at the last step.
  g.s.acts.big.step=12;g.s.acts.big.since=g.s.time-270;
  g.leave(0);tick(4);
  log('outside only',g.runtime.id,g.s.players.map(p=>fmt(p.position)),g.s.counters.within,fmt(g.s.objective.target));
  g.s.since=g.s.time-3000; tick(1);
  log('still outside',g.runtime.id,g.s.counters.within,fmt(g.s.objective.target));
  g.join(roster[0]);tick(1);
  log('rejoin',g.runtime.id,g.s.players.map(p=>fmt(p.position)));
}
if(id.startsWith('11')){
  reset('load');tick(2);
  const car=g.s.vehicles[0];
  car.health=0; activate('cooler');activate('bonnet'); tick(67);
  log('wreck theft',g.runtime.id,car.health,g.s.counters.stolen,signals(),g.s.vehicles[0].speed);
  g.s.counters.stolen=g.s.time-211;tick(3);
  log('wreck into garage',g.runtime.id,car.health,fmt(car.position),g.s.players.map(p=>fmt(p.position)));
  reset('ride');tick(3);
  const old=g.s.vehicles[g.s.counters['hers/car']];
  old.health=0;tick(1);
  const next=g.s.vehicles[g.s.counters['hers/car']];
  log('wreck ride',old.id,fmt(old.position),old.occupants,next.id,fmt(next.position),next.occupants);
  g.restore(fresh); g.restored=false;
  for(const p of roster.slice(1))g.leave(p.id);
  startAt(g,'run');tick(1);
  place(g,0,level.mission.areas.bonnet.center);tick(130);
  place(g,0,level.mission.areas.before.center);tick(1);
  log('solo',g.runtime.id,g.s.counters.stolen,g.s.counters.lid,fmt(g.s.players[0].position));
}
if(id.startsWith('12')){
  reset('door'); tick(2);kill('copyists');
  place(g,0,level.mission.start);tick(5);
  const choice = signals().find(s=>s.startsWith('stacks/'));
  log('no copyists',choice,g.runtime.id);
  reset('fire');tick(3);
  // Keep every spare carrier alive. Kill only the two already assigned.
  g.s.acts.big.step=1;fire(g.runtime);
  kill('life/chest/0');kill('life/chest/1');
  g.events.length=0;g.s.acts.big.step=7;fire(g.runtime);
  log('porters',g.s.counters['fire/holds'],'alive',g.runtime.alive('life/chest/0'),g.runtime.alive('life/chest/1'),'spare',g.runtime.alive('life/exam/0'),signals());
  reset('names');tick(4);
  const repeated = signals().find(s=>s.startsWith('stacks/'));
  log('act fallback',choice,repeated,choice && repeated && [choice,repeated].reduce(record,{}));
}
if(id.startsWith('12')){
  reset('dark');tick(2);
  const v=g.s.army.view,i=slot(g.runtime,'blind'),p=g.s.players[0], y=17.4;
  // Find two clear standing points on opposite sides of solid shelving.
  search: for(let x=-410;x<-396;x+=.25)for(let z=32;z<48;z+=.25){
    const clear=Z=>!w.blocked(x,y+.1,Z,.32,1.6) && Math.abs(w.groundHeight(x,Z,y+.45)-y)<.12;
    if(!clear(z)||!clear(z+2)||!w.covered(x,y+1.3,z,x,y+1.3,z+2))continue;
    [v.x[i],v.y[i],v.z[i]]=[x,y,z];
    p.position=[x,y,z+2];p.velocity=[.8,0,0];
    g.events.length=0;blind(g.runtime);
    const lifted=signals();
    p.velocity=[0,0,0];
    for(let k=0;k<50;k++){g.s.time++;blind(g.runtime);if(p.health<100)break;}
    log('shelf',fmt([x,y,z]),fmt(p.position),lifted,signals(),p.health,w.covered(x,y+1.3,z,x,y+1.3,z+2));break search;
  }
}

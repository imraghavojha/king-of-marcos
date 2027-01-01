// Isolated scenarios on the built city. No player automation or rendering.
// next() skips uneventful time in a fixture. g.tick() takes a full step.
// A call to a mission function alone checks that rule, not travel or combat AI.
import { levelFor } from '../../../tools/lab/level.ts';
import { Game } from '../../../src/sim/index.ts';
import { enterAct } from '../../../src/sim/acts.ts';
import { startAt, place } from '../../../src/sim/start-at.ts';
import { shoot } from '../../../src/sim/combat.ts';
import { Button } from '../../../src/shared/types.ts';
import { room, trays, bay, wagon, GAP } from '../../../content/missions/03-dine-in/places.ts';
import { rise, staysBehind } from '../../../content/missions/03-dine-in/boss.ts';
import { askRound } from '../../../content/missions/03-dine-in/table.ts';
import { keys } from '../../../content/missions/03-dine-in/keys.ts';
import { ride, hide } from '../../../content/missions/03-dine-in/ride.ts';
import { bowl, local } from '../../../content/missions/04-new-year/places.ts';
import { trips } from '../../../content/missions/04-new-year/riders.ts';
import { pieces, things, CAMP_ID } from '../../../content/missions/04-new-year/camp.ts';
import { runners } from '../../../content/missions/04-new-year/runners.ts';
import { breakOut, evening, field, away, together } from '../../../content/missions/04-new-year/evening.ts';
import { crowd } from '../../../content/missions/04-new-year/crowd.ts';
import { audience } from '../../../content/missions/04-new-year/king.ts';
import { members, TOWN, road, brought } from '../../../content/missions/04-new-year/road.ts';

const m = Number(process.argv[2]), mission = m === 3 ? '03-dine-in' : '04-new-year';
const member = id => ({ id, character: ['raghav','aadin','mohit','dhruv'][id], name: '' });
const g = new Game({ mission, seed: 3, players: [0,1,2,3].map(member) }, (await levelFor(mission))());
const log = console.log, w = g.world, c = g.runtime, initial = g.save();
const fmt = p => p.map(x => +x.toFixed(2));
const next = (n=1) => { g.events.length = 0; g.s.time += n; };
const events = () => g.events.filter(q => q.type === 'line' || q.type === 'mission').map(q => q.phase ?? q.id);
const input = (id, buttons) => g.input(id, {moveX:0,moveY:0,yaw:0,pitch:0,weaponSlot:0,seq:g.s.time+1,buttons});
function reset(id) {
  g.restore(initial);
  if (id) enterAct(g, g.mission.acts.findIndex(q => q.id === id));
}
function scan() {
  const a=g.s.army, v=a.view, hits=[];
  function check(name,[x,y,z]) {
    const floor=w.groundHeight(x,z,y+.45), blocked=w.blocked(x,y+.1,z,.18,1.5), b=w.boxes[w.stopped];
    if (blocked || Math.abs(y-floor)>.38) hits.push([name,fmt([x,y,z]),+(y-floor).toFixed(2),blocked?[b?.b,b?.id,b?.panel.kind]:null]);
  }
  for (const p of [...g.s.players,...g.s.people,...g.s.pickups]) check(p.id ?? p.reward,p.position);
  for (let i=0;i<v.count;i++) if (a.hp[i]>0 && !v.engine[i]) check(a.groups[a.group[i]]+'/'+v.id[i],[v.x[i],v.y[i],v.z[i]]);
  log('collision candidates',hits.length,JSON.stringify(hits.slice(0,24)));
}
g.tick();
scan();
for (const {id} of g.mission.acts) {
  reset(); startAt(g,id); g.s.players[0].health=36;
  const save=g.save(); g.resumeFrom(save); g.tick();
  log('resume',id,c.id,g.s.players[0].health,fmt(g.s.players[0].position),g.s.objective?.goal,g.s.weaponsLowered);
}
if (m===3) {
  reset(); g.tick();
  for (let i=0;i<3;i++) {
    input(0,Button.aim); g.tick();
    log('aim',g.s.time,c.id,g.s.objective.goal,fmt(g.s.objective.target),c.counters.rude);
  }
  reset('kitchen');
  const p=g.s.players[0];
  p.position=room(4.2,3.8,3.6);
  g.s.since=-300;
  for (let i=0;i<16;i++) { input(0,Button.use); g.tick(); }
  log('roof',fmt(p.position),c.counters['tray/window'],c.counters['tray/window/by'],fmt(trays[0]),p.use,
    w.covered(p.position[0],p.position[1]+1,p.position[2],...trays[0]));
  p.position=room(-3.4,-4.3,3.6);
  input(0,Button.use); g.tick();
  log('serve',fmt(p.position),c.counters['tray/window']);
  reset();
  place(g,0,[2690,-32,-369]); input(0,Button.use); g.tick();
  log('van before kitchen',c.id,events(),fmt(c.person('cook').position));
  reset('lane');
  c.vehicle('van').health=0; g.tick(); g.tick();
  log('wreck',c.vehicle('van').health,c.person('cook')?.position,events());
  next(272); g.tick();
  log('departed?',c.id,c.vehicle('van').route,c.vehicle('van').health);
  reset('lane');
  place(g,0,[2690,-32,-369]); g.tick(); c.vehicle('van').health=0; g.tick();
  log('push repairs wreck',c.vehicle('van').health,c.counters['push/at']);
  reset('house'); next(); rise(c);
  const b=c.boss('quartermaster'), a=g.s.army, k=a.view.id.indexOf(b.id);
  const at=[a.view.x[k],a.view.y[k],a.view.z[k]];
  // Four simultaneous rifle hits from the side, before the next mission beat.
  for (let j=0;j<4;j++) shoot(g,'huntingRifle',[at[0]+1,at[1]+1.77,at[2]],[-1,0,0],j);
  log('quartermaster',fmt(at),b.health,a.hp[k],g.events.filter(e=>e.type==='soldierDeath').map(e=>e.soldier));
  next(); enterAct(g,g.mission.acts.findIndex(a=>a.id==='keys')); next(44); staysBehind(c);
  log('after death',a.hp[k],events());
  reset(); next(10);
  place(g,0,wagon.pot); place(g,1,wagon.door);
  c.activate(g.s.props.indexOf(c.prop('secondBowl')));
  g.tick();
  log('instant bowl',fmt(c.players[0].position),fmt(c.players[1].position),c.counters['bowl/by'],c.counters['bowl/given'],events());
  reset('home'); next(1050);
  Object.assign(g.s.players[0],{health:0,stance:'downed'});
  g.tick(); log('capture',c.counters.caught,g.s.players.map(p=>[p.id,p.netTicks,p.health]),events());
  reset('keys'); next(900);
  Object.assign(c.counters,{'keys/at':1,'party/at':220,'party/in':300,'round/at':8,'round/8':800,risen:1,beaten:1});
  c.act({spawn:{unit:'sergeant',at:room(2.85,-4.1),group:'party',pose:'patrol',fixed:true}});
  place(g,0,room(1.8,-3.05,3.6));
  keys(c);
  log('three on roof',fmt(c.players[0].position),fmt(GAP),c.counters['party/sat'],events());
  reset('wash'); next(180);
  Object.assign(c.counters,{'wash/near':1,'wash/in':2,'ride/on':1,'wash/foam':90});
  c.vehicle('delivery').position=bay(-4);
  g.s.players[0].position=bay(-2,1.5);
  for (let i=1;i<4;i++) place(g,i,bay(-38,i));
  g.s.kit[1].meleeTick=g.s.time; ride(c);
  log('remote noise',fmt(c.players[1].position),c.counters['wash/found'],events());
  reset('hide'); next(1800);
  Object.assign(c.counters,{'wash/in':1,'hide/at':1050,'hide/down':1150,'hide/mounts':1750,'hide/foot':1760});
  c.act({spawn:{unit:'sergeant',at:bay(9.4,-.6),group:'search',pose:'guard',fixed:true}});
  c.act({vehicle:'horse',at:bay(9.4,-.6),yaw:0,tag:'mare'});
  const mare=c.vehicle('mare'); mare.health=0;
  hide(c);
  const rider=g.s.army.group.indexOf(g.s.army.groups.indexOf('search'));
  log('mount dead mare',c.counters['hide/up'],mare.health,fmt(mare.position),g.s.army.view.flags[rider]&8);
  reset('ride'); next();
  const car=c.vehicle('delivery');
  car.occupants=[0]; g.s.players[0].vehicle=car.id;
  car.position=bay(-10); g.s.players[0].position=[...car.position];
  ride(c);
  log('detour at wash',fmt(car.position),c.counters['ride/leg'],c.counters['light/out'],c.counters['wash/near']);
  reset('ride'); next(310);
  const wreck=c.vehicle('delivery');
  wreck.position=[2475,-30.8,-411]; wreck.speed=0; wreck.health=0;
  Object.assign(c.counters,{'ride/at':1,'ride/on':2,'ride/off':300,'ride/leg':6,'light/out':299});
  ride(c);
  const plug=c.prop('plug');
  log('dead plug active',plug.active,fmt(plug.position));
  next(50); c.activate(g.s.props.indexOf(plug));
  g.mission.acts[g.s.step].beats.find(b=>b.id==='lit').when(c);
  log('fixed wreck?',events(),wreck.health);
  reset('ride'); next(2600);
  c.counters['ride/at']=1;
  ride(c); next(17); g.tick();
  log('delivery timeout',c.id);
  reset('supper'); next(600);
  g.s.players.forEach((p,i)=>place(g,i,room(.3,-4-i)));
  // Use the order question, which belongs to guest four.
  Object.assign(c.counters,{'tb/since':1,sat:1,'tb/q0':3,'tb/round':0,'said/eat':1});
  askRound(c,0);
  log('question',events(),c.counters['tb/to']);
  g.s.players[3].health=0; g.s.players[3].stance='downed';
  next(270); askRound(c,0);
  log('down during question',events(),c.counters.unease);
  reset();
  place(g,0,[2520,-31.4,-415.5]); g.tick();
  log('stray',c.counters['stray/0'],fmt(g.s.players[1].position));
  next(75); g.tick(); g.leave(0); g.tick();
  log('innocent net',g.s.players[0].id,g.s.players[0].netTicks);
  next(76); g.tick();
  log('innocent return',events(),g.s.players.map(p=>[p.id,fmt(p.position)]));
  g.join(member(0));
  reset();
  for (const id of [1,2,3]) g.leave(id);
  g.tick(); input(0,Button.aim); g.tick(); g.tick();
  log('solo aim',c.id,fmt(g.s.players[0].position));
  reset('wash'); next();
  const beltCar=c.vehicle('delivery'), driver=g.s.players[0];
  beltCar.position=bay(-7.5); beltCar.occupants=[driver.id];
  Object.assign(driver,{position:[...beltCar.position],vehicle:beltCar.id,stance:'driving'});
  Object.assign(c.counters,{'wash/near':1,'ride/on':1});
  for (let i=0;i<22;i++) g.tick();
  g.join(member(1));
  log('join on belt',beltCar.held,c.players.map(p=>[p.id,fmt(p.position),p.vehicle,p.stunt?.kind]));
  input(1,Button.melee); g.tick();
  log('late melee',events(),c.counters['wash/found']);
}
if (m===4) {
  reset('The bowl'); next();
  const stake=things.findIndex(t=>t.kind==='stakes' && t.x===25), [x,y,z]=bowl(25,36);
  const hit=()=>[w.blocked(x,y+.1,z,.28,1.5),trips(c,x,z)];
  log('stakes',fmt([x,y,z]),hit());
  c.act({collapse:CAMP_ID,panels:pieces[stake].panels});
  log('broken',hit());
  const list=[];
  let low,wall;
  for (let i=330;i<630;i++) {
    const size=runners(i/30,[],g.s.props,list,false);
    for (const r of list.slice(0,size)) {
      const pos=[r.x,r.y,r.z], [X,,Z]=local(pos);
      if (X<44 || X>57) continue;
      const Y=w.groundHeight(r.x,r.z,r.y+1);
      if (Math.abs(Z-46)<.6 && (!low || Y-r.y>low.dy)) low={id:r.id,i,pos:fmt(pos),dy:Y-r.y};
      if (!wall && w.blocked(r.x,Y+.1,r.z,.01,1.5) && w.boxes[w.stopped]?.b===30049)
        wall={id:r.id,i,pos:fmt(pos),local:fmt(local(pos))};
    }
  }
  log('runners',low,wall);
  reset('The bowl'); next();
  g.s.players.forEach((p,i)=>place(g,i,bowl(-43,25+i,5.22)));
  audience(c); next(22); audience(c);
  log('audience',fmt(g.s.players[0].position),w.course.state.gaze);
  g.s.missiles.push({position:bowl(-46,27,6.4),enemy:false}); evening(c);
  g.s.missiles.length=0; place(g,0,bowl(24,35)); next(601); evening(c);
  log('king gone',c.counters['king/gone'],w.course.state.gaze);
  reset('The bowl'); next(900); place(g,0,bowl(25,40));
  Object.assign(c.counters,{field:1,round:1,r1:180,'fav/6':12});
  crowd(c,true); log('throw',events(),c.prop('gift0').position);
  breakOut(c,'show'); next(50); crowd(c,true);
  log('after',c.prop('gift0').active,c.counters['gift/0'],g.s.pickups.map(p=>p.reward));
  reset('The bowl'); next(); place(g,0,bowl(39,46)); field(c); next(780); field(c);
  log('hounds',c.counters.hid,events());
  reset(); startAt(g,'Out'); g.tick();
  log('fallback',c.id,c.counters.early,c.counters.midnight,c.counters.broken);
  next(50); g.tick();
  log('grilles',g.s.props.filter(p=>p.id.startsWith('grille')).map(p=>p.active));
  next(910); g.tick(); log('after midnight',events());
  reset('Out'); next(); place(g,0,bowl(86,14));
  Object.assign(c.counters,{leaving:1,midnight:1,broken:1}); away(c); next(301);
  log('exit alone',fmt(c.players[0].position),away(c),together(c));
  reset(); startAt(g,'The road'); g.tick();
  const top=bowl(...TOWN), high=w.groundHeight(top[0],top[2],-26), under=w.groundHeight(top[0],top[2],-34);
  log('town',fmt(top),high,under,members(c));
  g.s.players[0].position=[top[0],high,top[2]];
  const h=c.person('ours/1'); h.position=[top[0],under,top[2]];
  next(); road(c); log('under bridge',fmt(h.position),brought(c));
  reset('The bowl'); next(2700); place(g,0,bowl(24,38));
  Object.assign(c.counters,{field:1,round:2,r2:1});
  c.act({spawn:{unit:'cavalry',at:bowl(8,34),pose:'guard',group:'r2',fixed:true}});
  const a=g.s.army, i=a.group.indexOf(a.groups.indexOf('r2'));
  c.counters['way/'+a.view.id[i]]=-1;
  place(g,1,bowl(24,38));
  field(c); log('charge',events(),c.prop('laneA0').active);
  next(2); field(c); next(275); field(c);
  log('next round',c.counters.round,c.prop('laneA0').active,c.prop('laneB0').active);
  reset('The bowl'); next(120);
  place(g,0,bowl(86,14)); Object.assign(g.s.players[0],{health:0,stance:'downed'});
  c.counters.strayed=44; evening(c);
  log('downed outside',events(),g.s.acts.sends.map(s=>s.group));
  reset('The bowl'); next(120);
  place(g,0,bowl(24,38)); Object.assign(c.counters,{field:1,round:4,r4:1});
  c.act({signal:'life/bet'}); g.mission.acts[1].beats[0].when(c);
  log('wager',c.counters['odds/bet'],events());
  reset('The bowl'); next(120);
  place(g,0,bowl(25,38));
  const engine=a=>a.group.indexOf(a.groups.indexOf('tower'));
  const k=engine(g.s.army);
  Object.assign(c.counters,{field:1,round:2,r2:1});
  g.s.army.hp[k]=0; evening(c); next(300);
  c.counters['over/2']=121; field(c);
  log('tower already down',c.counters['tower/down'],events(),g.s.objective.goal);
  reset('The tower'); next(120); place(g,0,bowl(42.4,46));
  Object.assign(c.counters,{broken:1,round:1,early:1});
  g.tick(); log('under grille',c.prop('grilleB').active,fmt(g.s.players[0].position));
  place(g,0,bowl(48,46)); g.tick();
  log('grille after ring burns',c.prop('grilleB').active,events());
  reset('The bowl'); next(1000); place(g,0,bowl(24,38));
  Object.assign(c.counters,{field:1,round:2,r2:1,'over/2':700});
  field(c); next(5);
  const t=engine(g.s.army);
  g.s.army.delay[t]=0;
  const v=g.s.army.view;
  place(g,0,[v.x[t]+3,v.y[t],v.z[t]]);
  Object.assign(g.s.players[0],{health:0,stance:'downed'});
  evening(c);
  log('downed blocks siege',fmt(c.players[0].position),g.s.army.delay[t]);
}

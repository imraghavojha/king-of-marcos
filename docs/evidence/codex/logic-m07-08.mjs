// Local, short snapshots only. Pass 7 or 8 and optionally act names.
// Coordinates, elapsed timers and specified combat outcomes are fixtures.
import { levelFor } from '../../../tools/lab/level.ts';
import { Session } from '../../../src/lab/session.ts';
import { goOn } from '../../../src/sim/start-at.ts';
import { wound, hurt } from '../../../src/sim/combat.ts';
import { Button } from '../../../src/shared/types.ts';
import { strikes } from '../../../src/sim/bosses/basis.ts';
import { enterAct } from '../../../src/sim/acts.ts';
import { propInReach } from '../../../src/sim/offers.ts';
import { LONG } from '../../../content/missions/07-high-water/pontoon.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { spots } from '../../../content/missions/07-high-water/lakeside.ts';
import { stagePoint } from '../../../content/missions/08-command-performance/machines.ts';

const [number, ...only] = process.argv.slice(2);
const mission = number === '7' ? '07-high-water' : '08-command-performance';
const level = await levelFor(mission);
const crew = ['raghav','mohit','dhruv','aadin'].map((character,id)=>({id,character,name:''}));
const g = new Session({mission, seed:3, players:crew}, level()).game, fresh=g.save(), c=g.runtime;
const pos = at => at?.map(v=>+v.toFixed(2));
const log = console.log;
const tick = (n=1) => {for (let i=0;i<n;i++) g.tick()};
const lines = () => g.events.filter(e=>e.type==='line').map(e=>e.id);
const state = () => [c.id,pos(c.players[0].position),g.s.objective?.goal,pos(g.s.objective?.target),c.big];
const failed = ()=>{throw Error('failed to load')};
tick(3);
collision();
for(const id of (only[0]==='load' || !only.length ? g.mission.acts.map(a=>a.id) : only)) {
  g.gone.clear();
  g.restore(fresh);
  await goOn(g,failed,{act:id});
  tick(2);
  const save=g.save();
  tick();
  const expected=state();
  await goOn(g,failed,{point:save});
  tick();
  log(id,...state(),JSON.stringify(expected)===JSON.stringify(state())?'same':'DIFF');
  if(number==='8') theatre(id);
  else park(id);
}

function collision() {
  const w=g.world, a=g.s.army, v=a.view;
  const check=(id,[x,y,z])=>{
    const h=w.groundHeight(x,z,y+0.4), gap=y-h;
    const block=w.blocked(x,y+0.08,z,0.22,1.45);
    const panel=w.boxes[w.stopped]?.panel;
    if (block || Math.abs(gap)>0.45) log('site',id,pos([x,y,z]),+gap.toFixed(2),block, panel?.kind,pos(panel?.center),pos(panel?.half));
  };
  for(const p of [...g.s.people,...g.s.players]) check(p.id,p.position);
  for(let i=0;i<v.count;i++) if(a.hp[i]>0) check(a.groups[a.group[i]]+'/'+i,[v.x[i],v.y[i],v.z[i]]);
  for(const p of g.s.pickups) check(p.reward,p.position);
  // Aim points often lie in the operated object. Sample places to stand beside it.
  const missed=[];
  for(const [i,q] of g.s.props.entries()){
    const def=g.mission.props[i];
    if(!q.active || def.via!=='use') continue;
    const [x,y,z]=q.position;
    let found=false;
    for(let r=0.3;r<def.radius&&!found;r+=0.3) for(let j=0;j<20;j++){
      const X=x+r*Math.sin(j*Math.PI/10), Z=z+r*Math.cos(j*Math.PI/10), Y=w.groundHeight(X,Z,y+0.45);
      if(!w.blocked(X,Y+0.04,Z,0.3,1.65)&&propInReach(g,{...c.players[0], position:[X,Y,Z]},i)){found=true;break}
    }
    if(!found) missed.push([q.id,pos(q.position)]);
  }
  log('no nearby standing sample',missed);
}
function press(id,who,n){
  for(let t=0;t<n;t++) {
    const p=c.players[who], at=c.prop(id).position;
    g.input(p.id,{seq:g.s.time+1,moveX:0,moveY:0,yaw:Math.atan2(p.position[0]-at[0],p.position[2]-at[2]),pitch:0,buttons:Button.use,weaponSlot:0});
    tick();
    if(lines().length)log(c.tick,lines());
    if(c.used(id)) break;
  }
  log(id,c.tick,c.used(id),c.work(id),c.players[who].use);
}
function theatre(id){
  const m=c.counters, p=c.players;
  if(id==='queue'){
    p[0].position=[138.5,-29.39,259.1];
    c.activate(g.s.props.findIndex(p=>p.id==='sever'));
    tick(3);
    log('knife',c.id,g.s.told.filter(x=>x.id==='rig/swung'),m['rig/swing'],c.prop('rig/swing').active);
  }
  if(id==='herald'){
    const opening=g.save();
    for(let i=0;i<3;i++){
      strikes(c,'herald');
      tick(42);
      log(c.tick,c.id,m['boss/herald/wounds'],m['boss/herald/end'],c.big,c.prop('mark').active);
    }
    if(c.id==='fall'){
      // A real duel lasts beyond the Herald's nine-second demonstration light.
      m.fight=c.tick-300;
      g.s.since=c.tick-1360; tick();
      g.s.acts.big.since=c.tick-460;
      tick(2);
      log('light',c.big,c.prop('mark'),g.s.objective);
      const a=g.s.army, i=a.view.id.indexOf(c.boss('herald').id);
      wound(g,i,9999,[0,0,0],'bullet');
      for(const n of [0,1,2]) c.activate(g.s.props.findIndex(p=>p.id==='tie/'+n));
      try { tick(); } catch (err) { log('curtain',a.hp[i],err.message,err.stack.split('\n')[1].split('/').at(-1)); }
    }
    // Carry the state of an earlier opening of trapEast into the duel.
    g.restore(opening);
    c.act({collapse:106,panels:[507]});
    c.counters['trap/1']=c.tick;
    c.counters.fight=c.tick-300;
    c.players[0].position=[150.65,-33.67,253.4];
    tick(2);
    log('broken rig',g.world.hp[g.world.panelBase(106)+507],c.counters.lit,c.prop('mark'),g.s.objective);
    // One cast member boarded, then the bus was wrecked.
    enterAct(g,g.mission.acts.findIndex(x=>x.id==='bridge'));
    c.person('cast0').position=[142,-36,320];
    c.players[0].position=[142,-36,315];
    tick();
    const bus=c.vehicle('bus');
    log('first bus',pos(bus.position),c.counters['aboard/0']);
    bus.health=0;g.s.since=c.tick-60;tick(2);
    log('spare',pos(c.vehicle('second')?.position),c.counters['aboard/0'],pos(c.person('cast0').position));
  }
  if(id==='wardrobe'){
    p[0].position=[140,-35.29,272.3]; p[1].position=[141.9,-35.29,271.5];
    p[2].position=[134,-35.29,270.6]; p[3].position=[135.3,-35.29,270.5];
    press('coat/king',1,35); tick(2);
    log('coat',p.map(q=>[q.id,pos(q.position),m['wears/'+q.id]]));
    g.away(0);tick(2);g.comeBack(0);tick();
    log('reconnected',p.map(q=>[q.id,q.character,m['wears/'+q.id]]));
  }
  if(id==='storm'){
    const a=g.s.army,i=a.group.indexOf(a.groups.indexOf('life/understudy/0'));
    if(i>=0){
      wound(g,i,9999,[0,0,0],'bullet');
      c.activate(g.s.props.findIndex(q=>q.id==='applaud'));tick();
      log('applause',a.hp[i],g.s.told.filter(x=>x.id==='life/understudy/proud'),m.house);
    }
    m['storm/next']=c.tick; tick();
    p[0].position=stagePoint(0,-2.4);
    tick(32);
    log('cue',m['storm/p'],m['storm/event'],pos(p[0].position));
    p[0].position=stagePoint(-3,2);
    g.s.time=m['storm/at']+781; tick();
    log('credit',m.obeyed,m['storm/p'],g.events.filter(x=>x.phase==='house/claps'));
  }
  if(id==='wood'){
    m['wood/next']=c.tick;tick();
    p[0].position=stagePoint(-2.6,2.2);
    p[1].position=stagePoint(-1.7,2.2);
    p[0].velocity=[2,0,0]; tick();
    log('still cue',m['wood/p'],p.slice(0,2).map(q=>[pos(q.position),pos(q.velocity)]));
  }
  if(id==='death'){
    for(const [i,q] of p.entries()) q.position=[84.88+i,-34.7,269.23];
    g.s.since=c.tick-1350; tick();
    log('remote',c.big,p.map(q=>pos(q.position)),lines());
    g.s.acts.big.since=c.tick-481;tick();
    log('remote blade',c.big,lines(),p.map(q=>pos(q.position)));
    for(let n=0;n<3;n++){g.s.acts.big.since=c.tick-481;tick()}
    m['blade/cut']=c.tick-94;tick();
    log('remote cut',c.big,p.map(q=>[pos(q.position),q.floored]),g.events.some(e=>e.phase==='death/down'));
  }
  if(id==='fall'){
    g.s.since=c.tick-1360;tick(2); log('direct fall',c.big,c.prop('mark'));
  }
  if(id==='bridge'){
    const bus=c.vehicle('bus');
    hurt(g,p[1],999,[140,-34,258]);
    p[3].position=[143,-36,315]; tick();
    m['bus/wait']=c.tick-36*30; tick();
    log('boarding',c.id,p.map(q=>pos(q.position)),m.counted);
    tick();
    log(c.id,p.map(q=>[q.vehicle,pos(q.position)]),bus.occupants,pos(c.person('cast1').position));
    g.s.since=c.tick-225; tick();
    log(lines(),pos(c.person('cast1').position),pos(bus.position),p.map(q=>[q.health,q.stance,pos(q.position)]));
  }
  if(id==='page'){
    g.s.since=c.tick-225;tick();
    log('direct page',lines(),pos(c.person('cast1').position),pos(c.vehicle('bus').position));
  }
}

function park(id){
  const m=c.counters,p=c.players, a=g.s.army, v=a.view;
  const indices=group=>Array.from({length:v.count},(_,i)=>i).filter(i=>a.groups[a.group[i]]===group);
  const at=i=>pos([v.x[i],v.y[i],v.z[i]]);
  const die=i=>wound(g,i,9999,[0,0,0],'bullet');
  if(id==='horse'||id==='drift') log('already ashore but active',spots.filter(s=>m['lake/is/'+s.id]===2 && c.prop('save/'+s.id).active).map(s=>s.id));
  if(id==='dam'){
    const bus=c.vehicle('gate');
    p[0].vehicle=bus.id;bus.occupants.push(p[0].id);p[0].stance='driving';
    c.activate(g.s.props.findIndex(q=>q.id==='wedge1')); tick(2);
    log('tow first',p[0].vehicle,...state(),c.prop('wedge0').active,c.prop('wedge2').active);
    p.forEach((q,i)=>{q.vehicle=null;q.stance='stand';q.position=[503+i,-38.4,189]});
    bus.occupants=[];tick();
    c.act({spawn:{unit:'manAtArms',group:'crew',at:[503,-40,19],fixed:true,pose:'guard'}});
    m['dam/again']=2;
    c.activate(g.s.props.findIndex(q=>q.id==='wedge0'));
    m.mend=c.tick-1201; tick();
    log('repair',m['dam/again'],c.alive('crew'),m['mended/0'],c.prop('wedge0').active,lines());
  }
  if(id==='after'){
    g.s.since=c.tick-600; tick();
    log('after',c.elapsed,m['wave/over'],m['dam/breaks'],p.map(q=>q.health),...state());
  }
  if(id==='water'){
    p.forEach((q,i)=>{q.position=[462.4+i,-43.8,48.5]}); tick(4);
    const k=indices('lake')[0];
    log('lake actors before the break',k,at(k));
    if(k!==undefined) die(k);
    g.s.acts.big.since=c.tick-370;tick();
    log('pin',c.big,c.used('pin'),pos(p[0].position));
    g.s.acts.big.since=c.tick-720;tick();
    log('timeout',c.big,c.used('pin'),c.prop('pin').active,m['dam/goes']);
    m['wave/over']=m['dam/breaks']=c.tick;
    enterAct(g,g.mission.acts.findIndex(x=>x.id==='tide'));tick(2);
    log('first role',k,a.hp[k],m['lake/men'],UNITS[v.unit[m['lake/men']]],at(m['lake/men']));
    const i=indices('holdouts').at(-1);
    log('holdouts',indices('holdouts').length,at(i));
    g.away(3);g.away(2);g.away(1);tick();
    log('one left',at(i));
    g.comeBack(1);g.comeBack(2);g.comeBack(3);
  }
  if(id==='tide'){
    const i=m['lake/men']+3;
    log('roof',UNITS[v.unit[i]],at(i));die(i);
    m['lake/ride']=c.tick-18*30;
    p[0].position=[436.4,-41.87,215.2];tick();
    log('bolt',a.hp[i],m['lake/bolt'],g.events.filter(x=>x.type==='projectile'||x.phase==='lake/bolt'));
    if(m['lake/bolt']!==undefined){m['lake/bolt']=c.tick-50;tick();log('sorry',lines())}
  }
  if(id==='lake'){
    const b=c.vehicle('glass'), bus=c.vehicle('gate'), i=m['lake/men'];
    log('knight',i,at(i),a.hp[i],UNITS[v.unit[i]]);
    die(i);
    const [x,,z]=spots[0].at;
    b.position=[x+2.6,-39.6,z+1.4];b.velocity=[0,0,0];b.speed=0;
    Object.assign(p[0],{position:[x+2.6,-39.1,z+0.8],stance:'stand',deck:b.id,velocity:[0,0,0]});
    tick(3);press('save/table',0,128);
    log('rescued',a.hp[i],m['lake/is/table'],a.deck[i],pos(p[0].position));
    bus.health=b.health=0;
    m['lake/boat']=c.tick-301*30;
    const was=pos(bus.position);tick(2);
    log('wrecks',b.health,bus.health,was,pos(bus.position),c.id);
  }
  if(id==='drift'){
    const bus=c.vehicle('gate');
    m['lake/way']=LONG-0.1;tick(4);
    log('missed bus',c.used('save/bus'),m['lake/is/bus'],m['lake/jam'],pos(bus.position));
  }
}

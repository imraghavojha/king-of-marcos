// Run one case at a time as in logic-m05-06.md. Advance the clock between isolated decisions.
// tick() uses the full simulation. step() runs only the mission and its real action handlers.
import { levelFor } from '../../../tools/lab/level.ts';
import { Game } from '../../../src/sim/index.ts';
import { startAt } from '../../../src/sim/start-at.ts';
import { actTick, enterAct } from '../../../src/sim/acts.ts';
import { Button } from '../../../src/shared/types.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import { offer, propInReach } from '../../../src/sim/offers.ts';
import { shoot } from '../../../src/sim/combat.ts';
import { SEAT } from '../../../content/missions/05-still-water/house.ts';
import { NOOK } from '../../../content/missions/06-home-court/missing.ts';
import { CLOCK } from '../../../content/missions/06-home-court/board.ts';
import { hall, FLOOR, STAND, walk, LAKE } from '../../../content/missions/05-still-water/places.ts';
import { Turns } from '../../../src/client/core/turns.ts';
import { RACK } from '../../../content/missions/05-still-water/life.ts';
import { drift } from '../../../content/missions/05-still-water/quiet.ts';
import { court, gates } from '../../../content/missions/06-home-court/places.ts';
import { HORNS } from '../../../content/missions/06-home-court/ladder.ts';

const mode = process.argv[2];
if(!['5','6','6load'].includes(mode))throw Error('Choose 5, 6 or 6load');
const mission = mode.startsWith('5') ? '05-still-water' : '06-home-court';
const members = CHARACTERS.slice(0,4).map((character,id)=>({id,character,name:''}));
const g = new Game({mission, players:members, seed:27}, (await levelFor(mission))());
const w=g.world, c=g.runtime, log=console.log, pos=p=>p.map(x=>+x.toFixed(2));
const start=id=>startAt(g,id), enter=id=>enterAct(g,g.mission.acts.findIndex(a=>a.id===id));
const put=(i,at)=>Object.assign(g.s.players[i],{position:[...at],velocity:[0,0,0]});
const use=id=>c.activate(g.s.props.findIndex(p=>p.id===id));
const lines=()=>g.events.filter(e=>e.type==='line').map(e=>e.id);
const step=(n=1)=>{g.events.length=0;g.s.time+=n;actTick(g)};
const press=(i,buttons,to)=>{
  const [x,y,z]=g.s.players[i].position, dx=x-to[0], dz=z-to[2];
  g.input(g.s.players[i].id,{...g.s.kit[i].frame,seq:g.s.time+1,buttons,yaw:Math.atan2(dx,dz),pitch:Math.atan2(to[1]-y-1.6,Math.hypot(dx,dz))});
};
const base=g.save();
function shootAt(i,point){
  const o=[...c.players[i].position];o[1]+=1.6;
  const d=point.map((q,k)=>q-o[k]);
  shoot(g,'pistol',o,d.map(x=>x/Math.hypot(...d)),c.players[i].id);
}
function scan(){
  const a=g.s.army, v=a.view, seen=new Set();
  function check(id,[x,y,z],r,h) {
    const floor=w.groundHeight(x,z,y+0.44), gap=y-floor;
    const blocked=w.blocked(x,y+0.06,z,r,h);
    if((blocked||gap>0.35||gap< -0.22)&& !seen.has(id)){
      seen.add(id);
      log(c.id,id,pos([x,y,z]),'gap',+gap.toFixed(2),'block',blocked,w.stopped>=0?w.boxes[w.stopped].panel.kind:'');
    }
  }
  for(const p of [...c.players,...g.s.people])check(p.id,p.position,.27,1.55);
  for(const p of g.s.pickups)check(p.reward,p.position,.07,.1);
  for(let i=0;i<v.count;i++)if(a.hp[i]>0&&!a.deck[i])check(a.groups[a.group[i]],[v.x[i],v.y[i],v.z[i]],.26,1.55);
  for(const [i,p] of g.s.props.entries())if(g.mission.props[i].via==='use'&&w.blocked(...p.position,.025,.03)) log('solid at',p.id,pos(p.position),w.stopped);
}
if(mode==='6'){
  put(1,g.mission.areas.star.center);g.tick();
  log('cables before board',c.prop('cable/near').active,c.prop('cable/far').active);
  log('yard visit',c.counters.there);scan();
  put(1,court(0,0,4));g.tick();g.tick();
  log('passed post',c.id,c.prop('horn2').active);
  use('horn2');step();log('second horn',c.used('horn2'),c.prop('horn2').active,c.counters['horn/have2']);
  put(0,court(-2.3,11.05,3.9));shootAt(0,c.prop('cable/near').position);
  log('early cable hit',c.used('cable/near'));put(0,g.mission.start);
  enter('pens');step();
  for(const side of Object.keys(gates))use('cell/'+side);
  step(); log('simultaneous pens',c.id,lines(),g.s.acts.sends.map(x=>x.group));
  const turns=new Turns(), acts=new Set(g.mission.acts.map(a=>a.id));
  const spoken=Array.from({length:220},(_,i)=>turns.pass(i?[]:g.events,i/30,mission,acts)).flat().filter(e=>e.type==='line');
  log('passed to client',spoken.map(e=>e.id));
  const out=g.save();
  enter('missing');put(0,NOOK);step();c.person('student').position=[...NOOK];step(61);
  const locker=c.prop('locker');put(1,[locker.position[0]-1,-36.1,133]);
  log('found',c.counters['one/found'],lines(),pos(locker.position));
  log('locker within reach',propInReach(g,c.players[1],g.s.props.indexOf(locker)));
  use('locker');step();log('breath remote',lines(),c.counters['one/runs'],pos(c.players[1].position),pos(c.person('student').position));
  g.restore(out);
  enter('ready');step();
  const save=g.save();
  step(120*30);log('no work',c.id);
  for(const count of [0,1,2,3]){
    g.restore(save);
    if(!count)g.s.counters['work/rack']=1;
    for(const id of ['rack','wax','chain'].slice(0,count))use(id);
    step();step(120*30);log('after 120s',count,c.work('rack'),c.id,lines());
  }
  put(0,court(0,11.05,3.9));step();log('bridge',c.id);
  log('board early cable persists',c.used('cable/near'));
  enter('dark');step();use('buzzer');step(180);
  log('manual zero',c.id,lines(),'clock left',CLOCK-(g.s.time-c.counters.night)/30,'zero signal?',c.counters.zero);
  step(31);log('zero line',lines());
  enter('roof');put(0,HORNS);put(1,g.mission.areas.star.center);step();
  use('splice');step();step();step(121);
  log('after splice',c.id,g.s.objective,'time since zero',g.s.time-c.counters.zero,'student sent?',c.counters['leave/student'],'father?',c.counters['father/meets']);
}
if(mode==='6load'){
  for(const id of ['out','dark','roof','star']){
    g.restore(base);start(id);g.tick();
    const gate=()=>Object.values(gates).map(i=>w.hp[w.panelBase(5)+i]);
    log(id,'1',pos(c.players[0].position),lines(),gate(),c.person('coach').mode);
    if(id==='roof'||id==='star'){
      const hatch=id==='roof', prop=c.prop(hatch?'hatch':'rope');
      for(let i=0;i<2;i++)put(i,court(hatch?-25+i:25.5,hatch?11.05:15.54,hatch?3.9:-1.6+i*1.5));
      const who=hatch?0:1;press(who,Button.use,prop.position);g.tick();
      log(id,'pressed by',who,'posts',c.players.slice(0,2).map(p=>pos(p.position)),w.course.state.sweeps);
      press(who,0,prop.position);
    }else g.tick();
    for(let i=2;i<=18;i++)g.tick();
    log('on line',c.players.map(p=>p.stunt?.kind));if(id==='star')scan();
    log(id,'19',gate(),'host',c.alive('host'),'board age',c.piece('board'),'flood0',c.alive('flood0'),'flags',c.counters['board/lies']);
  }
}
if(mode==='6load'){
  g.restore(base);start('out');put(0,[598.4,-36.11,146.8]);step(15);step(1200);
  log('waiting by gate',pos(c.players[0].position),g.events.filter(e=>e.type==='brought'));
  enter('missing');step();const saint=c.prop('saint'),phones=c.prop('phones');
  log('left active',saint.active,phones.active,c.prop('belt').active);
  use('phones');step();log('after taking phones',phones.active,c.counters['phones/have'],g.s.pickups.filter(p=>p.reward==='phone').length);
  g.restore(base);start('board');
  for(const p of c.players)put(p.id,court(p.id-2,11.05,3.9));
  step();step(361);
  log('brake',c.big);g.leave(3);
  put(1,[610.793,-36.06,137.874]);Object.assign(c.players[1],{health:0,stance:'downed'});
  g.join(members[3]);log('guest',pos(c.players[3].position),w.blocked(...c.players[3].position,.29,1.68));
  step(185);
  log('down at transition',c.big,c.players[1].health,c.players[1].stance,pos(c.players[1].position));
}
if(mode==='5'){
  start('coats');put(0,hall(14.8,.23,0));for(let i=1;i<4;i++)put(i,hall(6+i,.23,-2));g.tick();scan();
  const rack=c.prop('cowl').position;
  for(const b of [Button.use,0,Button.use]){
    press(0,b,rack);g.tick();
    log('rack',b,pos(RACK),c.prop('cowl').active,c.players.map(p=>[pos(p.position),c.counters['cowl/'+p.id]]),lines());
  }
  for(const m of members.slice(1))g.leave(m.id);
  put(0,hall(STAND.x,FLOOR+.84,STAND.z+1));
  const look=hall(0,FLOOR+1,-6);
  for(let i=0;i<14;i++){press(0,0,look);g.tick()}
  log('no use',c.id,c.big,c.used('key'),pos(c.players[0].position));
  if(c.big==='listen'){
    for(const age of [7,6,8,15,17,14,3]){step(age*30);log(c.id,c.big,lines(),c.used('key'),c.vehicle('glass').throttleLocked)}
  }
  g.restore(base);start('reeds');put(0,walk(1).at);
  step();put(0,[587,-36.7,-155.4]);step();
  log('far',c.id,g.s.weaponsLowered,g.s.allowRaise);
  const save=g.save();g.resumeFrom(save);
  for(const id of ['far','ride','call','lamp']){
    if(c.id!==id)enter(id);
    press(0,Button.fire|Button.aim,[585.4,-35.7,-152.6]);g.tick();
    log(c.id,g.s.weaponsLowered,g.s.allowRaise,c.players[0].stance,c.players[0].ammo,c.posture(0));
  }
}
if(mode==='5'){
  g.restore(base);start('lake');step();
  const solo=g.s.players[0];for(const m of members.slice(1))g.leave(m.id);
  put(0,[610,LAKE-1.2,-320]);solo.swimming=true;
  log('swim depth',w.waterHeight(610,-320)-w.ground.terrainHeight(610,-320));
  delete c.counters.adrift;
  for(const t of [60,300,600]){g.s.time=t;drift(c);log('drift',t,c.counters.adrift,c.counters['boat/drifts']);}
  solo.swimming=false; drift(c);solo.swimming=true;
  for(const t of [900,960,1020,1080]){
    g.s.time=t;drift(c);const spares=g.s.vehicles.filter(v=>v.tag==='spare');
    log('spares',t,spares.map(v=>[v.health,pos(v.position),v.route?.length]));
    if(t===900&&spares.length)spares[0].health=0;
  }
  enter('house');put(0,SEAT);solo.swimming=true;step();
  c.counters.trident=g.s.time;step();use('grate');step();
  log('free goal',c.used('grate'),g.s.objective.goal,lines());
  step(181);log('current goal',g.s.objective.goal,g.s.objective.target);
  g.restore(base);start('lake');step();
  put(0,g.mission.areas.landing.center);step();step();step();
  log('landing',c.id,'rescued?',c.counters['house/free'],'student',pos(c.prop('swimmer').position),'lock',g.s.weaponsLowered);
}
if(mode==='5'){
  g.restore(base);start('hall');put(0,hall(STAND.x,FLOOR+.84,STAND.z+1));g.tick();
  const [x,y,z]=c.prop('bandstand').position;
  const floor=()=>w.groundHeight(x,z,y+.6);
  log('before shot',floor(),pos(c.players[0].position));shootAt(0,[x,y,z]);g.tick();
  log('after shot',floor(),c.used('bandstand'),c.prop('bandstand').active);
  g.restore(base);start('coats');put(0,[587,-36.7,-155.4]);step();step(900);
  log('round lake',c.id,c.alive('keeper'),g.s.objective);
  g.restore(base);start('ride');put(0,[596.5,-31.12,-178.35]);g.tick();
  log('in cabin',pos(c.players[0].position),c.prop('lever').active);
  g.join(members[1]);log('late arrival',pos(c.players[1].position),w.blocked(...c.players[1].position,.29,1.68));
}
if(mode==='5'){
  g.restore(base);start('lake');step();
  const a=g.s.army;
  for(let i=0;i<a.view.count;i++)if(a.groups[a.group[i]]==='bell0')c.retire(a.view.id[i],true);
  step(40);step(70);
  const q=c.prop('bell0'), r=c.prop('pull0');
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    const p=put(0,[794+2*Math.cos(angle),LAKE-1.2,-477+2*Math.sin(angle)]);p.swimming=true;
    p.yaw=Math.atan2(p.position[0]-794,p.position[2]+477);
    const pick=offer(g,p,g.s.kit[0]);
    if(pick?.on?.[0]==='prop'){
      log('after killing ringers',c.counters['still/0'],q.active,r.active,pos(p.position),g.s.props[pick.on[1]].id);
      break;
    }
  }
}
g.world.rest();

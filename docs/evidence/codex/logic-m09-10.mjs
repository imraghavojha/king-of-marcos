// From repository root, pass 09 or 10, then saves or cases. See logic-m09-10.md.
import assert from 'node:assert/strict';
import { Game } from '../../../src/sim/index.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { startAt } from '../../../src/sim/start-at.ts';
import { actTick } from '../../../src/sim/acts.ts';
import { peopleTick } from '../../../src/sim/roles.ts';
import { spot, areas, WINDOWS } from '../../../content/missions/09-top-down/places.ts';
import { DOCK, VIEW, HERS } from '../../../content/missions/10-epiphany/places.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { next as nextTo } from '../../../content/missions/10-epiphany/door.ts';
import { SEAT } from '../../../content/missions/10-epiphany/stalls.ts';
import { TALKS, placed } from '../../../content/missions/10-epiphany/market.ts';
import { HOUSES, count, houses, drag, TRACK } from '../../../content/missions/10-epiphany/list.ts';
import { trial } from '../../../content/missions/10-epiphany/trial.ts';
import { hers, lit, stairs, withHer } from '../../../content/missions/10-epiphany/houses.ts';
import { wound } from '../../../src/sim/combat.ts';
import { surgeon, archive, ROPES } from '../../../content/missions/09-top-down/below.ts';
import { drive } from '../../../content/missions/09-top-down/drive.ts';
import { propInReach } from '../../../src/sim/offers.ts';
import { arrived, lift, liftGoal } from '../../../content/missions/09-top-down/shaft.ts';
import { cloth } from '../../../content/missions/09-top-down/cloth.ts';
import { reading } from '../../../content/missions/10-epiphany/court.ts';
import { captain, key, who } from '../../../content/missions/10-epiphany/captain.ts';
const [id, task] = process.argv.slice(2), nine = id === '09', mission = nine ? '09-top-down' : '10-epiphany';
const players = ['raghav','aadin','mohit','dhruv'].map((character,id) => ({ character, id, name: '' }));
const g = new Game({ mission, seed: 3, players }, (await levelFor(mission))());
const init = g.save(), c = g.runtime, w = g.world, log = console.log;
const use = id => g.runtime.activate(g.mission.props.findIndex(p=>p.id===id));
function reset(act) {
  if (g.s.time || g.ran || g.s.step) g.restore(init);
  startAt(g, act);
  return g.s;
}
function step(ticks = 1) {
  for (let i = 0; i < ticks; i++) {
    g.events.length = 0;
    g.s.time++;
    actTick(g);
  }
  return g.events.filter(e => e.type === 'line' || e.type === 'mission').map(e => e.phase ?? e.id);
}
const xyz = a => a.map(x => +x.toFixed(2));
const put = (p, at) => { p.position = [...at]; p.velocity = [0,0,0]; };
// Use an unblocked point on the same floor, retaining the proximity tests.
function clear([x,y,z]) {
  for (let r=0;r<1.1;r+=.15) for (let i=0;i<12;i++) {
    const X=x+r*Math.sin(i*Math.PI/6), Z=z+r*Math.cos(i*Math.PI/6);
    const Y=w.groundHeight(X,Z,y+.36);
    if (Math.abs(Y-y)<.25 && !w.blocked(X,Y+.02,Z,.31,1.75)) return [X,Y,Z];
  }
  return [x,y,z];
}
function check(label, [x,y,z]) {
  const floor = w.groundHeight(x,z,y+0.35), blocked = w.blocked(x,y+0.08,z,0.26,1.55);
  if (blocked || Math.abs(floor-y) > 0.25) log(label,xyz([x,y,z]),'floor',+floor.toFixed(2),'blocked',!!blocked);
}
if (task === 'saves') {
  for (const {id} of g.mission.acts.slice(+process.argv[4] || 0,+process.argv[5] || undefined)) {
    reset(id); const point = g.save(), s = point.state;
    g.tick(); g.restore(point);
    assert.equal(c.id,id);
    assert.deepEqual(g.s.players.map(p=>p.position),s.players.map(p=>p.position));
    const {events} = g.tick();
    log(id, xyz(s.players[0].position), 'tick', c.id, events.filter(e => e.type==='line').map(e=>e.id));
    for (const p of g.s.players) check('P'+p.id,p.position);
    if(!nine && id==='drag') {
      // A player can pull sideways from the centre aisle. Where will the helper push from there?
      const it=c.prop('generator'), y=-25.39, blocked=(x,z,r)=>w.blocked(x,y,z,r,.8);
      outer: for(let z=650;z<660;z+=.2) for(const side of [-1,1]) for(let d=0;d<=4;d+=.05) {
        const x=-168.05+side*d, at=[x,y,z];
        if(blocked(x,z,.3) || Math.abs(w.groundHeight(x,z,y+.45)-y)>.05) break;
        const [X,,Z]=nextTo(c,at,TRACK), length=Math.hypot(X-x,Z-z);
        if(!Array.from({length:30},(_,i)=>(i+1)*.06/length).some(t=>t<1 && blocked(x+t*(X-x),z+t*(Z-z),.12))) continue;
        it.position=at; put(g.s.players[0],clear([x,y,z-1]));
        Object.assign(c.counters,{'gen/taken':1,'gen/there':1});
        for(let k=0;k<100;k++){
          g.s.time++; drag(c);
          const [a,b,h]=it.position;
          if(w.blocked(a,b,h,.15,.8)){log('helper pushes into solid',xyz(at),xyz(it.position),k+1);break outer;}
        }
        log('no collision on candidate',xyz(at));break outer;
      }
    }
    if (!nine && id==='houses') {
      put(g.s.players[0],HERS);
      g.s.time=2400;
      log('fallback waiting',step(),c.id,lit(c));
      use('awning');
      for(let n=0;n<1300 && !lit(c);n++){
        g.events.length=0; g.s.time++; trial(c); hers(c);
      }
      log('fallback after awning',c.tick,lit(c),step(),c.id);
    }
    if (nine && id==='saws') {
      // Probe the crash grace period with no surgeon left to speak.
      const ward=reset('ward'), v=ward.army.view, doctors=[];
      for (let i=surgeon(c);i>=0 && doctors.length<8;i=surgeon(c)) {
        doctors.push(xyz([v.x[i],v.y[i],v.z[i]]));
        wound(g,i,9999,[0,0,0],'bullet');
      }
      put(ward.players[0],clear(areas.surgeon.center));
      log('all surgeons gone',doctors,step(),surgeon(c),c.prop('lamp').active);
      ward.time+=151; log('later',step(),ward.counters['ward/shot']);
      // Begin the ward honestly, then let a scout go down the stairs before anybody touches the lamp.
      const split=reset('ward'); step();
      const scout=split.players[3]; put(scout,clear(spot(2,-5,3))); step();
      log('early archive',xyz(scout.position),split.counters['ward/asked'],split.counters['two/seen'],split.weaponsLowered);
      for (const [k,at] of ROPES.entries()) {
        split.time+=120; put(scout,clear(spot(2,at[0],at[1]-Math.sign(at[1]))));
        log('early cut',k,use('rope'+k));
      }
      step(); split.time+=50; step(); split.time+=1351;
      log('skipped hospital',step(),step(),step(),c.id,c.used('lamp'),split.counters['ward/pact'],!!c.person('last'));
    }
    if (id===g.mission.acts[0].id) {
      for (const h of g.s.people) check(h.id,h.position);
      for (const v of g.s.vehicles) check(v.tag ?? v.id,v.position);
      for (const q of g.s.props) if (w.blocked(...q.position,0.05,0.08)) log('prop',q.id,xyz(q.position));
      const a=g.s.army,v=a.view;
      for(let i=0;i<v.count;i++) if(a.hp[i]>0) check(a.groups[a.group[i]]+'/'+v.id[i],[v.x[i],v.y[i],v.z[i]]);
      if(!nine){
        // Can a ground observer satisfy the separate look test for a roof player?
        const [high,low]=g.s.players;
        put(high,VIEW); high.yaw=0;
        const [x,y,z]=DOCK;
        outer: for(let r=11;r<32;r+=1) for(let j=0;j<64;j++){
          const t=j*Math.PI/32, X=x+r*Math.sin(t), Z=z+r*Math.cos(t), Y=w.groundHeight(X,Z,y+1);
          if(Math.abs(Y-y)>1 || w.blocked(X,Y+.03,Z,.3,1.75)) continue;
          put(low,[X,Y,Z]); low.yaw=t; low.pitch=Math.atan2(y-Y-.6,r);
          if(c.looks(DOCK,120)===low && placed(c)===1) {
            check('roof',high.position);check('low',low.position);
            log('separate eyes',xyz(high.position),xyz(low.position),c.looks(DOCK,120).id,placed(c));
            g.s.time=30; log('skip',step(),c.id);break outer;
          }
        }
      }
    }
  }
} else if (nine) {
  let s=reset('knocking');
  const p=s.players[0];
  put(p,areas.door.center);
  check('door',p.position);
  log('door',xyz(p.position),step(),c.id);
  s.time+=590;
  p.health=0; p.stance='downed'; s.kit[0].bleed=600;
  log('20s',step(11),c.id,s.counters['guard/found'],s.players.map(q=>xyz(q.position)));
  g.tick();
  s=reset('saws'); s.time=333;
  s.players.forEach((p,k)=>put(p,spot(2,-5+k,3)));
  Object.assign(s.counters,{'two/seen':1,'two/alarm':1});
  archive(c);
  const gone=ROPES.findIndex((r,k)=>s.counters['rope/gone/'+k]!==undefined);
  if(gone>=0){
    const id='rope'+gone;
    log('pulled',gone,xyz(c.prop(id).position),c.prop(id).active,c.alive('windlass'));
    s.time+=120; archive(c);
    const [x,z]=ROPES[gone], player=s.players[0];
    put(player,clear(spot(2,x,z-Math.sign(z))));
    log('cut missing rope',xyz(player.position),propInReach(g,player,s.props.indexOf(c.prop(id))),use(id)); archive(c);
    log('gone after 4s',ROPES.map((_,k)=>s.counters['rope/gone/'+k]));
  }
  s=reset('lift'); s.time=100; s.counters['stairs/gone']=1; s.counters['lean/skip']=1;
  const down=s.players[0]; put(down,areas.lift.center); down.health=0; down.stance='downed';
  lift(c); use('load0'); lift(c);
  log('down at brake',xyz(down.position),c.prop('brake').active,liftGoal(c),s.objective.goal);
  // Everyone steps off after the brake was used.
  down.health=78; down.stance='stand'; log('brake',use('brake')); lift(c); put(down,areas.loom.center); s.time+=271; lift(c);
  log('empty lift',s.counters['lift/go'],s.players.map(p=>xyz(p.position)),s.weaponsLowered);
  s.time+=3000; lift(c); log('ride ended',s.counters['lift/down'],arrived(c));
  s=reset('cloth');
  s.time=100; s.counters['lean/skip']=10;
  const a=s.players[0],b=s.players[1];
  put(a,clear(spot(5,-7.4,3))); put(b,clear(spot(5,-8.6,3)));
  cloth(c); log('pickup',xyz(a.position),xyz(b.position),use('roll0'));
  cloth(c); log('whose',s.counters['cloth/0'],s.counters['cloth/1']);
  const windows=WINDOWS.filter(w=>w.level===5 && w.side==='front');
  for(const [i,q] of [a,b].entries()) {
    s.counters['cloth/'+i]=100;
    put(q,clear(spot(5,windows[2+4*i].x,10.4))); check('window',q.position);
  }
  cloth(c); log('two windows',xyz(a.position),xyz(b.position),xyz(c.prop('hang').position));
  s.counters['work/hang']=23;
  put(a,spot(5,-7.4,3)); cloth(c); log('new window',xyz(c.prop('hang').position),c.work('hang'));
  g.leave(1); cloth(c); g.join(players[1]); log('new carrier',s.counters['cloth/1'],xyz(s.players.at(-1).position));
  // From now on reloading the original four should preserve the slot order.
  init.departures[1]=1;
  s=reset('drive'); step();
  const v=c.vehicle('van'); v.health=0;
  log('wreck',step(),c.person('sister').mode,xyz(c.person('sister').position),xyz(v.position));
  for(let k=0;k<151;k++){s.time++;drive(c);}
  log('wreck exit',step(),c.id,c.person('sister').mode,xyz(c.person('sister').position));
  s=reset('last'); step();
  const patient=c.person('last'), q=s.players[0];
  put(q,patient.position); c.act({person:'last',mode:'carry',player:0});
  put(q,clear(spot(3,24,-2))); peopleTick(g);
  put(s.players[1],areas.steps.center); step(); s.time+=121;
  log('split',step(),c.id,q.carrying,xyz(q.position),xyz(s.players[1].position));
  put(q,areas.litter.center); peopleTick(g); log('late delivery',step(),c.id,s.counters['last/home']);
  s=reset('last'); step();
  const h=c.person('last');
  if (h) {
    put(s.players.find(p=>p.id===3),h.position);
    c.act({person:'last',mode:'carry',player:3});
    put(s.players.find(p=>p.id===3),clear(spot(3,24,-2))); peopleTick(g);
    log('carried',h.mode,xyz(h.position));
    g.leave(3); peopleTick(g); log('left',h.mode); check(h.id,h.position);
    g.tick(); check('after tick',h.position);
  }
} else {
  let s=reset('market');
  put(s.players[0],TALKS[1].near); step();
  c.act({weaponsLowered:false}); s.players[0].aiming=true;
  step(60); log('alarm',s.counters['coat/seen'],c.id,s.counters['talk/rope']);
  step(300); log('listen',c.id,s.objective,c.prop('rope'),s.counters['talk/rope']);
  log('listen held to completion',use('rope'),step(),c.id,s.counters['heard/rope']);
  const sipper=s.players[0];
  put(sipper,clear([SEAT[0]+.9,SEAT[1],SEAT[2]])); sipper.health=50;
  step();
  log('sip',xyz(sipper.position),s.counters['seat/over'],propInReach(g,sipper,s.props.indexOf(c.prop('flask'))),use('flask'),step(),s.counters['seat/taken'],sipper.health);
  g.tick(); s=reset('list');
  const at=[[-154.4,-25.9,662],[-182,-24.6,648],[-167,-25.4,647],[-145,-26.2,638]];
  at.forEach((a,i)=>{put(s.players[i],clear(a));check('bar'+i,s.players[i].position)});
  log('positions',s.players.map(p=>xyz(p.position)));
  step(30); log('houses',s.objective,HOUSES.map(h=>!!c.person(h.who)),count(c));
  s.players.forEach((p,i)=>{put(p,[-210-i,-25,704]);p.yaw=Math.PI;});
  for(let n=0;n<15;n++){s.time++;houses(c);}
  log('left rooms',HOUSES.map(h=>!!c.person(h.who)));
  for(const h of HOUSES) if(c.person(h.who)) check(h.who,c.person(h.who).position);
  s=reset('wire'); s.players.forEach((p,i)=>put(p,i ? [-180-i,-25,683] : [-154.4,-25.9,662]));
  step(); for(let k=0;k<359;k++){s.time++;withHer(c,5);}
  step(2);log('wire',stairs(c),s.counters['hers/under'],s.counters.wire,s.counters.wires);

  s=reset('star'); step();
  put(s.players[0],[-179.4,-25.34,724]); step(); s.time+=751;
  s.players[3].health=0; s.players[3].stance='downed';
  log('hall before',s.players.map(p=>xyz(p.position)));
  log('hall',step(),s.counters['mo/way'],s.players.map(p=>[p.health,xyz(p.position)]));
  s=reset('court'); const i=who(c);
  if(i>=0){
    Object.assign(s.counters,{'mo/done':1,captain:4,'captain/at':1,'captain/knee':1});
    s.time=4; captain(c);
    log('belt before',c.prop('belt').active);
    wound(g,i,99999,[0,0,0],'bullet'); captain(c); log('dead',who(c),key(c),c.prop('belt').active);
    s=reset('court');
  }
  Object.assign(s.counters,{'mo/done':1,'captain':4,'captain/at':1,'captain/knee':1,'captain/knees':2});
  s.time=36; captain(c); log('yield',i,key(c),c.used('belt'),c.prop('belt').active,g.events.map(e=>e.phase??e.id));
  // On the fallback into names, the trial itself should have ended.
  s=reset('names'); log('fresh names',step(),s.counters.nameAt,s.counters.opened,who(c));
  s.time=(s.counters.nameAt??76)-1;log('new trial during names',step());
  s.time=1350; reading(c); s.time+=72; reading(c);
  log('read without page',s.counters.reading,c.used('page'),c.prop('page').active,xyz(c.person('okafor').position));
  log('reset names',step(),s.counters.nameAt,s.counters.how,s.counters.opened,who(c));
  s.time+=511; log('ignored page',step(),c.id,c.used('page'));
  // Four simultaneous conversations, starting after the kneel and before the next name.
  const {Turns}=await import('../../../src/client/core/turns.ts');
  const turns=new Turns(), acts=new Set(g.mission.acts.map(a=>a.id)), said=[], given=[];
  const talks=TALKS.flatMap(t=>t.says.map(([,line])=>line.line));
  s=reset('market'); s.time=200; s.counters.nameAt=0; s.counters.name=2;
  s.players.forEach((p,i)=>put(p,TALKS[i].near));
  for(let n=0;n<287;n++){
    step();
    const lines=events=>events.filter(e=>e.type==='line' && talks.includes(e.id)).map(e=>e.id);
    given.push(...lines(g.events));
    said.push(...lines(turns.pass(g.events,c.tick/30,mission,acts)));
  }
  log('talks',s.time,c.id,TALKS.map(t=>s.counters['heard/'+t.id]),given.length,said.length,said);
  // Check whether any props remain active after the change of act.
  step();log('still active',TALKS.map(t=>c.prop(t.id).active));
  // Repeat the fallback into names after three friends leave.
  s=reset('names'); for(const id of [1,2,3])g.leave(id);
  const solo=s.players[0]; put(solo,[-180.4,-25.34,718.6]); step();
  s.time=1350; step(); s.time+=72;log('solo film',step(),xyz(solo.position),c.used('page'),c.alive('judge'),s.counters.opened);
  s.time+=511;log('solo end',step(),c.id);
  s=reset('star'); s.time=500;
  const bridge=w.course.piece('bridge'), pose=w.course.poseAt(bridge,s.time);
  const on=toWorld(pose,[1.4,.05,-.62]);
  put(s.players[0],on);
  Object.assign(s.counters,{'mo/go':1,'mo/in':499,'mo/way':1});
  log('bridge host',xyz(on),w.course.under(on,s.time),bridge);
  check('host',on);
  g.join(players[1]);
  const guest=s.players[1].position;
  log('joined',xyz(guest),w.course.under(guest,s.time));
  check('late join',guest);
}

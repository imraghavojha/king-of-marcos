// Run from the worktree root. See logic-m13-14.md for the scope of each probe.
import { levelFor } from '../../../tools/lab/level.ts'
import { Game } from '../../../src/sim/index.ts'
import { actTick, enterAct } from '../../../src/sim/acts.ts'
import { resumeWhole, startAt } from '../../../src/sim/start-at.ts'
import { CHARACTERS } from '../../../src/shared/constants.ts'
import { WALL, SAFE } from '../../../content/missions/13-bus-loop/bridge.ts'
import { groups, queueSlot } from '../../../content/missions/13-bus-loop/places.ts'
import { stands } from '../../../content/missions/14-office-hours/bench.ts'
import { areas, targets } from '../../../content/missions/14-office-hours/places.ts'
import { reachable } from '../../../src/sim/offers.ts'
import { wound } from '../../../src/sim/combat.ts'

const member = id => ({id, character:CHARACTERS[id], name:''})
const pos = a => a.map(v=>+v.toFixed(2))
const say = console.log
const mode = process.argv[2]
for (const mission of ['13-bus-loop','14-office-hours']) {
  if (mode && mode !== 'city' && !mission.startsWith(mode)) continue
  const loop = mission.startsWith('13')
  const level = (await levelFor(mission))()
  const g = new Game({seed:1, mission, players:CHARACTERS.map((_,i)=>member(i))},level)
  const c = g.runtime, w = g.world, fresh = g.save()
  const reset = (id, count=4) => {
    for(let i=0;i<count;i++) if(g.playerIndex(i)<0) g.addPlayer(member(i))
    g.restore(fresh)
    while(g.s.players.length>count) g.removePlayer(g.s.players.at(-1).id)
    if(id) startAt(g,id)
  }
  const at = (xyz,i=0) => { g.s.players[i].position = [...xyz] }
  const use = id => c.activate(g.s.props.findIndex(p=>p.id===id))
  const tick = (dt=1) => { g.events.length=0; g.s.time+=dt; w.course.now=c.tick; actTick(g); return g.events.filter(e=>e.type==='line'||e.type==='mission').map(e=>e.phase??e.id) }
  if(mode==='city') {
    for(const {id} of g.mission.acts) {
      reset(id)
      resumeWhole(g,g.save())
      const start = pos(c.players[0].position)
      g.tick()
      say(id,start,'=>',c.id,c.big,g.s.objective?.goal)
      const scan = (name,xyz,body=false) => {
        const [x,y,z]=xyz, floor=w.groundHeight(x,z,y+.6)
        const blocked=w.blocked(x,y+.05,z,body ? .25 : .04,body ? 1.5 : .12)
        const b=w.boxes[w.stopped]
        if(blocked || Math.abs(y-floor)>.35)
          say(id,name,pos(xyz),'floor',+floor.toFixed(2),'hit',blocked&&[w.stopped,b?.panel.kind,b?.panel.furnishing,b&&pos(b.panel.center)])
      }
      c.players.forEach(p=>scan('P'+p.id,p.position,true))
      if(id==='rain'||id==='site'||id==='gun'||id==='tower'){
        g.s.pickups.forEach(p=>scan(p.reward,p.position))
        g.s.people.forEach(p=>scan(p.id,p.position,true))
        if(id==='rain') for(const [key,{way,people}] of Object.entries(groups)){
          way.forEach((p,i)=>scan(key+i,p,true))
          for(let i=1;i<people;i++) scan(key+' line '+i,queueSlot(key,i),true)
        }
        if(id==='site'||id==='rain'){
          const a=g.s.army,v=a.view
          for(let i=0;i<v.count;i++) if(a.hp[i]&&g.mission.setup.some(s=>s.spawn?.group===a.groups[a.group[i]]))
            scan(a.groups[a.group[i]],[v.x[i],v.y[i],v.z[i]],true)
          for(const a of g.mission.acts) for(const step of a.big?.steps??[])
            for(const p of step.stand??[]) if(Array.isArray(p)) scan(step.id,p,true)
        }
      }
    }
    continue
  }
  const {remember} = await import('../../../src/sim/told.ts')
  const {Frame} = await import('../../../src/client/stage/score.ts')
  const {talk,recoil} = await import('../../../src/client/stage/film/scenes/office-hours.ts')
  const frame = (s,seconds) => new Frame(g.mission,s,new Map(g.s.told.map(t=>[t.id,t.at])),c.id||'complete',seconds)
  const step = (dt=1) => { const events=tick(dt); remember(g); return events }
  const jump = (id) => enterAct(g,g.mission.acts.findIndex(a=>a.id===id))
  const status = () => [c.id,c.big,g.s.objective?.goal]
  if(loop) {
    reset('tower',1)
    at(WALL)
    for (const dt of [1,361,300,3000,70,69,370,2029,1,271,781,148,181]) {
      const events=step(dt)
      say('bridge',c.tick,status(),c.used('eye'),events.filter(e=>/hook|Got it|bridge|tower|winch|big\//.test(e)))
    }
    // Let a wounded man's carrier put him down part way back.
    reset('tower',1)
    at(WALL);step();step(361);step(300)
    const casualty=c.person('wallHurt')
    at(casualty.position)
    c.act({person:'wallHurt',mode:'carry',player:0})
    step()
    at([-615.8,24.91,-36.9]);c.act({person:'wallHurt',mode:'drop'})
    step()
    say('dropped',pos(casualty.position),pos(g.s.objective.target))
    reset('queue')
    const n=c.counters
    for (const id of Object.keys(groups)) n['go/'+id]=n['leaving/'+id]=1
    say('unarrived',step(1352),c.id,Object.keys(n).filter(k=>k.startsWith('line/')||k.startsWith('in/')))
    say('count',step(16),c.players.map(p=>pos(p.position)))
    reset('out')
    const lobby=g.point('lobby')
    at(lobby)
    Object.assign(c.players[0],{health:0,stance:'downed'})
    step(40);step(361)
    say('downed alone at lobby',status(),c.counters['hall/arrived'])
    reset('out')
    at(lobby)
    step(40)
    say('foot',step(361),status(),pos(c.vehicle('coach').position))
    step(32)
    const {busLoop}=await import('../../../src/client/stage/missions/13.ts')
    const s=g.tick().snapshot
    const down = seconds=>{const f=frame(s,seconds);busLoop(f);return f.notes.find(n=>n.model==='actor'&&n.key==='down0')?.position}
    say('end',status(),down(3.5)?.map(Math.round),down(7.5)?.map(Math.round))
    reset('out')
    c.vehicle('coach').health=0
    say('spare',step(35),pos(c.vehicle('second').position))
    c.vehicle('second').health=0
    at(lobby);step(100)
    say('both lost',status())
    step(32)
    const ruined=g.tick().snapshot, unwatched=frame(ruined,5)
    busLoop(unwatched)
    say('end with no bus',unwatched.notes.filter(n=>n.key==='down0').map(n=>[n.model,pos(n.position)]))
    reset('queue',1)
    const start=frame(g.tick().snapshot,1)
    busLoop(start)
    for (const note of start.notes.filter(n=>n.model==='actor'&&/^(ballroom|deck|jackson)/.test(n.key))){
      const [x,y,z]=note.position, floor=w.groundHeight(x,z,y+.6)
      if(w.blocked(x,y+.1,z,.25,1.5)||Math.abs(y-floor)>.35)
        say('student',note.key,pos(note.position),floor,w.stopped,w.boxes[w.stopped]?.panel.kind)
    }
    // A standing location without a sightline to a student, on the same floor.
    for(const id of Object.keys(groups)){
      const [x,y,z]=c.person(id).position
      for(let i=0;i<72;i++) {
        const X=x+4.4*Math.cos(i*Math.PI/36), Z=z+4.4*Math.sin(i*Math.PI/36)
        const Y=w.groundHeight(X,Z,y+.5)
        if(Math.abs(Y-y)>.3||w.blocked(X,Y+.05,Z,.34,1.75)) continue
        if(![.45,1,1.65].every(h=>w.covered(X,Y+h,Z,x,y+h,z))) continue
        const j=w.ray(X,Y+1.4,Z,(x-X)/4.4,0,(z-Z)/4.4,4.4)
        const panel=w.boxes[j]?.panel
        if(!panel||panel.surface==='glass'||!['wall','door','partition'].includes(panel.kind)) continue
        at([X,Y,Z]);say('blind',id,pos(c.players[0].position),panel.kind,panel.surface,pos(panel.center),step());break
      }
    }
    reset('tower')
    at(WALL)
    step();step(361);step(301)
    const hurt=c.person('wallHurt')
    hurt.position=[SAFE[0],w.groundHeight(SAFE[0],SAFE[2],15),SAFE[2]]
    c.players[0].carrying='wallHurt'
    at(hurt.position)
    say('under',step(1),hurt.position,SAFE)
    continue
  }
  reset('site',1)
  at(areas.top.center)
  for (const dt of [1,361,2699,1,138,132,180,138,169,181]) {
    const ev=step(dt)
    say('empty',c.tick,status(),c.players[0].position,ev.filter(e=>/crane|big\//.test(e)))
  }
  reset('site',1)
  at(areas.top.center)
  step(); step(361); step(2700);step(135)
  at((await import('../../../content/missions/14-office-hours/crane.ts')).loadAt(c.piece('load'),[-65.4,0.02,-.65]))
  g.addPlayer(member(1))
  say('join',c.players.map(p=>[pos(p.position),w.course.under(p.position,c.tick),w.groundHeight(p.position[0],p.position[2],p.position[1]+.4)]))
  for(let i=0;i<12;i++)g.tick()
  say('join+12',c.players.map(p=>[pos(p.position),p.stance]))
  reset()
  jump('forge')
  at(stands[0])
  step();step(361);step(241)
  say('talk',status(),c.prop('chain').active,c.prop('proof').active)
  const ask=g.save()
  at(areas.slope.center,3)
  say('split',step(),status())
  step(200)
  g.resumeFrom(g.save())
  say('stage after resume',talk.on(frame(g.tick().snapshot,7)),c.prop('chain').active,c.prop('proof').active,c.counters['bn/end'])
  g.restore(ask)
  g.s.acts.big.step=2
  c.counters['bn/near']=c.tick-100
  c.counters['bn/quiet']=c.tick-1
  step()
  c.players[3].pitch=.5;step(65)
  c.players[3].pitch=-.5;step(3)
  say('remote nod',pos(c.players[3].position),c.counters['head/3'],step(50))
  g.restore(ask)
  const proof=c.prop('proof').position
  at([proof[0]+.9,-5.07,proof[2]],2)
  say('taken',use('proof'),step(),c.players.map(p=>p.id))
  g.removePlayer(2)
  say('left',c.players.map(p=>p.id),c.prop('lay').active,use('lay'),step())
  reset('site',1)
  const siege=g.s.army
  for(let i=0;i<siege.view.count;i++) if(siege.groups[siege.group[i]]==='siege') wound(g,i,1e5,[1,0,0],'blast')
  at([-791.8,7.4,267.35]); c.players[0].yaw=-1.57
  say('trebuchets',c.alive('siege'),step(120),step(30),step(72))
  reset('site',1)
  const h=areas.supple.center,[x,y,z]=h
  const floor=w.groundHeight(x,z,y+.6)
  at([x,floor,z]); c.players[0].health=45
  say('heal',floor,w.thingFloor(x,y+.028,z),reachable(g,c.players[0],h),g.tick().snapshot.players[0].health)
  reset('site',1)
  const a=g.s.army
  const smith=a.group.indexOf(a.groups.indexOf('master'))
  wound(g,smith,1000,[0,0,1],'bullet')
  at(stands[0]);step();step(500)
  say('walk in',status(),c.prop('chain').active)
  use('chain')
  say('freed',step(),status(),c.alive('master'))
  step()
  say('dead smith',step(361),status(),c.used('chain'),c.alive('master'))
  reset('forge',1)
  const army=g.s.army
  wound(g,army.group.indexOf(army.groups.indexOf('master')),1000,[0,0,1],'bullet')
  at(stands[0]);step()
  say('no smith',step(361),c.alive('master'),status(),step(241))
  reset('forge',1)
  at(areas.top.center);step();step(3001)
  say('forge fallback',status(),c.piece('load'),pos(g.s.objective.target))
  reset('gun')
  at(areas.fuse.center)
  use('hoist')
  step();c.counters['gun/turn']=19*30-1;step()
  say('in motion',status(),c.prop('fuse').active,g.s.objective.target)
  use('fuse')
  step();step(66)
  const target=recoil.shots[1].place({snapshot:{props:g.s.props}}).origin
  say('film',target,'simulation',targets[c.counters['gun/at']].at,'impact',step(10))
  reset('gun')
  at(areas.hoist.center)
  use('hoist');step()
  step(91)
  const waves=()=>Object.keys(g.s.acts.beats).filter(k=>g.s.acts.beats[k]&&k.startsWith('gun/'))
  say('before',waves())
  c.counters['boiler/opened']=c.tick-215
  g.s.used.push('chain')
  step()
  say('after',waves())
  reset('gun')
  at(areas.nook.center)
  at(areas.inside.center,3)
  c.counters['gun/at']=2
  c.counters['gun/fired']=1
  step(12);step(166);step()
  say('door',status(),c.players.map(p=>pos(p.position)),pos(c.person('classmate').position))
  for(let i=0;i<25;i++) g.tick()
  say('finished',status(),pos(c.person('classmate').position))
}

// Shared clock checks use a flat fixture. Only the order of the beats matters.
if(mode!=='city'){
  const {default:mission}=await import('../../../content/missions/14-office-hours/index.ts')
  const {Button}=await import('../../../src/shared/types.ts')
  const g=new Game({seed:1,mission:mission.id,players:[member(0)]},{mission,capacity:400})
  const c=g.runtime
  const use=id=>c.activate(g.s.props.findIndex(p=>p.id===id))
  const beat=dt=>{g.events.length=0; g.s.time+=dt; actTick(g); return g.events.filter(e=>e.phase).map(e=>e.phase)}
  enterAct(g,1)
  c.players[0].position=[...stands[0]]
  const fresh=g.save()
  use('bell')
  beat(1);beat(361)
  g.s.kit[0].frame.buttons=Button.fire
  for(let i=0;i<16;i++){
    const events=beat(1)
    if(events.includes('bell/rung'))say('cut bell',c.used('bell'),events)
  }
  g.restore(fresh)
  const {Turns}=await import('../../../src/client/core/turns.ts')
  const {bench}=await import('../../../content/missions/14-office-hours/bench.ts')
  const turns=new Turns()
  const acts=new Set(mission.acts.map(a=>a.id))
  // Last question after an honest 'no' to 'Did anybody notice?' and laying down the gun.
  g.s.time=300
  beat(1)
  g.s.acts.big.step=2
  Object.assign(c.counters,{'bn/near':1,'bn/ask':3,'bn/said/notches':1,'bn/quiet':1})
  g.s.used.push('lay')
  for(let i=0;i<600&&!c.counters['bn/end'];i++){
    g.s.time++
    g.events.length=0
    bench(c)
    const out=turns.pass(g.events,c.tick/30,mission.id,acts)
    for(const e of g.events) if(e.type==='line')say('question',i,e.id,out.includes(e))
  }
  say('answer',c.counters['bn/end'])
  g.restore(fresh)
  // Reproduce from the recorded decision rather than moving the camera.
  c.counters['bn/end']=2
  c.counters['bn/ended']=1
  beat(51);beat(1)
  const call=g.world.course.state.calls?.find(o=>o.kind==='wave')
  say('caught',beat(91),'damage',c.counters['boiler/burst'],'wave',call?.hit)
  g.restore(fresh)
  enterAct(g,3)
  c.players[0].position=[...areas.nook.center]
  use('hoist')
  beat(1);c.counters['gun/turn']=1049;beat(1)
  const d=()=>Math.hypot(...c.person('classmate').position.map((x,i)=>x-areas.fuse.center[i]))
  beat(391);say('untouched fuse',d(),beat(49),beat(66),c.used('fuse'))
}

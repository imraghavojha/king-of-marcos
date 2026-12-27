import {Session} from '../src/lab/session.ts'
import {led,isRestore} from '../src/lab/adapter.ts'
import {levelFor} from './lab/level.ts'
import {person} from './lab/person.ts'
import {inWell} from '../content/missions/12-quiet-floor/well.ts'
const mission='12-quiet-floor',level=await levelFor(mission)
const players=['raghav','aadin','mohit','dhruv'].map((character,id)=>({character,id,name:''}))
for(const mode of process.argv.slice(2)){
 const seed=mode==='full'?3:mode==='two'?2:1
 const game=new Session({mission,seed,players,act:['full','one','two'].includes(mode)?undefined:'fire'},level()),g=game.game
 const who=players.map((_,i)=>person(g,seed+31*i,i))
 let s={tick:0,players:g.s.players,soldiers:g.s.army.view,vehicles:g.s.vehicles,objective:g.s.objective,props:g.s.props,people:g.s.people,pickups:g.s.pickups}
 const hold = ({hold:520,long:901,minute:1801})[mode]??0
 let forced=false, start,smoke,prior,priorBig,seen=false
 for(let t=0;t<11000;t++){
   const moves=who.map(w=>w.play(led(g,s)))
   if(hold&&t-start>=0&&t-start<hold)Object.assign(moves[1],{buttons:0,moveX:0,moveY:0})
   if((mode==='down'&&t-start===30)||(mode==='fallen'&&t-start===90))game.do({do:'down',player:1})
   if(!forced && mode==='retry' && t-start===120){g.restore();forced=true;console.log('retry',t)}
   if(!forced && mode==='drop' && g.s.players[3].stunt?.kind==='belay' && g.s.players[3].stunt.u>6){
     game.do({do:'down',player:3});forced=true;console.log('dropped',t)
   }
   const {snapshot,events}=game.step(moves,...who.map(w=>w.look))
   s=snapshot
   for(const e of events) {
     if(e.type==='brought')who[g.s.players.findIndex(p=>p.id===e.player)]?.brought(e.yaw)
     if(e.type==='mission'&&e.phase==='big/banner')start=t
     if(e.type==='mission'&&e.phase==='big/smoke')smoke=t
   }
   const stage=g.runtime.big
   if(stage==='far')seen=true
   if(!seen)continue
   if(isRestore(events))console.log('restore',t)
   if(stage!==priorBig){console.log('stage',t,stage);priorBig=stage}
   for(const p of g.s.players){
     const [x,z]=inWell(p.position)
     console.log('p',t,stage,p.id,p.health,p.stance,p.stunt?.kind??'-',...([x,z,p.position[1],...p.velocity,p.stunt?.u??0,p.stunt?.n??0].map(v=>v.toFixed(4))))
   }
   if(stage==='rows'||t-start>hold+920||t-smoke>450)break
 }
}

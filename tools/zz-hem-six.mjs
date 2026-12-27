import {writeFileSync} from 'node:fs'
import {Session} from '../src/lab/session.ts'
import {led,isComplete,isRestore} from '../src/lab/adapter.ts'
import {levelFor} from './lab/level.ts'
import {person} from './lab/person.ts'
const mission='12-quiet-floor',level=await levelFor(mission)
const crew=+process.argv[2]
for(const seed of [1,2,3]) {
 const players=['raghav','aadin','mohit','dhruv'].slice(0,crew).map((character,id)=>({character,id,name:''}))
 const game=new Session({mission,seed,players},level()),g=game.game
 const who=players.map((_,i)=>person(g,seed+31*i,i))
 let s={tick:0,players:g.s.players,soldiers:g.s.army.view,vehicles:g.s.vehicles,objective:g.s.objective,props:g.s.props,people:g.s.people,pickups:g.s.pickups}
 let done=false,retries=0,nearest=Infinity,worst=0
 const frames=players.map(()=>[])
 const caught=new Set(),left=new Set(),prev=[]
 for(let t=0; t<30*60*16&&!done;t++){
   const {snapshot,events}=game.step(who.map(w=>w.play(led(g,s))),...who.map(w=>w.look))
   s=snapshot
   for(const e of events) {
     if(e.type==='brought')who[g.s.players.findIndex(p=>p.id===e.player)]?.brought(e.yaw)
     if(e.type==='mission'&&e.phase==='big/banner')console.log('banner',crew,seed,t)
   }
   if(isRestore(events))retries++
   done=isComplete(events)
   for(const p of g.s.players){
     const old=prev[p.id],pos=p.position
     prev[p.id]=pos.slice()
     if(!['far','banner','slide','smoke'].includes(g.runtime.big))continue
     frames[p.id].push({...p,tick:t,position:pos.slice(),velocity:p.velocity.slice(),stunt:p.stunt&&{...p.stunt},motion:{...p.motion}})
     if(old)worst=Math.max(worst,Math.hypot(...pos.map((x,i)=>x-old[i])))
     if(p.stunt?.kind==='belay'){
       caught.add(p.id)
       for(const q of g.s.players) if(q!==p&&q.stunt?.kind==='belay')nearest=Math.min(nearest,Math.hypot(...pos.map((x,i)=>x-q.position[i])))
     }else if(caught.has(p.id)&&Math.abs(pos[1]-17.4)<.2&&p.stance!=='air')left.add(p.id)
   }
 }
 writeFileSync(process.env.OUT_DIR+'/sample-'+crew+'-'+seed, JSON.stringify(frames.map(seq=>{
    const i=seq.findIndex(p=>p.stunt?.kind==='belay')
    return i<0?[]:seq.slice(i-25,i+360)
 })))
 console.log('summary',crew,seed,done,retries,game.tick,s.objective?.id,caught.size,left.size,nearest,worst)
 if(!done||caught.size!==crew||left.size!==crew||nearest<1.3||worst>.35)process.exitCode=1
}

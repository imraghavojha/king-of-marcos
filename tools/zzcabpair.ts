import './lab/gait.ts'
import {plan} from './lab/plan.ts'
import {levelFor} from './lab/level.ts'
import {guideOf} from '../src/lab/adapter.ts'
import {Player} from '../src/lab/session.ts'
import {ChaseCamera as Before} from '../src/client/core/zzbefore.ts'
import {ChaseCamera} from '../src/client/core/camera.ts'
import {PerspectiveCamera} from 'three/webgpu'
import fs from 'node:fs'
const code=process.argv[2],mission=fs.readdirSync('content/missions').find(m=>m.startsWith(code+'-')),level=await levelFor(mission)
const file='tools/zzgame'+code+'.json'
const rec=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):plan(mission,level,'cab',{minutes:2,waits:true}).recording
const play=new Player(rec,level()),game=play.session.game,world=game.world
const cams=[new Before(),new ChaseCamera()],eyes=cams.map(()=>new PerspectiveCamera(56,16/9,.08,800))
let changes=0,vehicle=0,held=0,total=0,first=-1,last=-1,old=0,current=0,was,prior
while(!play.done&&play.session.tick<6500){
 const look=play.look(),{snapshot:s,events}=play.next(),p=s.players[0],tick=s.tick
 const gaze=world.course?.state.gaze,guide=gaze?{...guideOf(game),low:gaze.low??0}:null
 const car=s.vehicles.find(v=>v.id===p.vehicle)
 was??=[...p.position];prior??=look
 for(const k of [.5,1]){
  const at=p.position.map((x,i)=>was[i]+k*(x-was[i]))
  for(const [i,c] of cams.entries()){
   c.yaw=prior[0]+Math.atan2(Math.sin(look[0]-prior[0]),Math.cos(look[0]-prior[0]))*k;c.pitch=prior[1]+(look[1]-prior[1])*k
   c.down={hips:[0,.95,0],head:[0,1.62,0],falls:!!p.floored,outer:[]}
   c.guide=guide;c.army=s.soldiers;c.others=s;c.finds.mission=mission
   c.strikes(world.course,tick-1+k,at,1/60)
   c.update(1/60,p,at,world,eyes[i],car?.kind??null,false,car??null)
  }
  total++;vehicle+=+(s.vehicles.length>0);held+=+s.vehicles.some(v=>v.held!==undefined)
  old+=+!!cams[0].culprit;current+=+!!cams[1].culprit
  if(!eyes[0].matrixWorld.equals(eyes[1].matrixWorld)||eyes[0].near!==eyes[1].near||eyes[0].fov!==eyes[1].fov){
    changes++;if(first<0)first=tick;last=tick
  }
 }
 was=[...p.position];prior=look
}
console.log(code,play.apart,total,vehicle,held,changes,first,last,old,current)

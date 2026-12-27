import {plan} from './lab/plan.ts'
import {guideOf} from '../src/lab/adapter.ts'
import {drawn} from '../src/client/core/leaves.ts'
import {Stage} from './lab/witness.ts'
import {inside} from '../src/client/core/solid.ts'
import {ChaseCamera as Before} from '../src/client/core/zzbefore.ts'
import './lab/gait.ts'
import {Player} from '../src/lab/session.ts'
import {levelFor} from './lab/level.ts'
import {Object3D, PerspectiveCamera,Vector3} from 'three/webgpu'
import {ChaseCamera} from '../src/client/core/camera.ts'
import {Hook,engine} from '../src/client/characters/physical/hook.ts'
import {Animator} from '../src/client/characters/players/animator.ts'
import {B} from '../src/client/characters/players/data.ts'
import {outline} from '../src/client/characters/players/outline.ts'
import {settings} from '../src/client/core/settings.ts'
import {ready,dice} from './characters/physical/course.ts'
import {footing,newFooting} from '../src/shared/footing.ts'
import {solidRay} from '../src/client/core/aim.ts'
import {ANIMS} from '../src/shared/constants.ts'
import {inMan} from '../src/client/core/solid.ts'
import fs from 'node:fs'
import v8 from 'node:v8'

const key=process.argv[2], code=key.slice(0,2),mission=fs.readdirSync('content/missions').find(m=>m.startsWith(code+'-')), name='tools/zzgame'+key
const file=code==='16'?'16-first-day':code, stageSrc=await import('../src/client/stage/missions/'+file+'.ts')
const stage=new Stage(stageSrc['quietHours tollRoad dineIn newYear stillWater homeCourt highWater performance topDown epiphany lastMile quietFloor busLoop officeHours openGym firstDay'.split(' ')[+code-1]]), group=new Object3D()
const level=await levelFor(mission)
const saved=fs.existsSync(name+'.json')
const rec=saved?JSON.parse(fs.readFileSync(name+'.json')):plan(mission,level,'jumps',{minutes:1.6,waits:true}).recording
const play=new Player(rec,level()), game=play.session.game, records=saved?JSON.parse(fs.readFileSync(name+'-f.json')):Array.from({length:(rec.ticks-10)*2},(_,i)=>[i/60,10+Math.floor(i/2)])
const start=Math.max(1,records[0][1]-90)
const original=new Before(), lens=new PerspectiveCamera(56,16/9,0.08,800), pairs=[], world=game.world, course=world.course, cam=new ChaseCamera(), eye=new PerspectiveCamera(56,16/9,0.08,800), {rig}=await ready('assets/built/characters/players'), h=new Hook(0,rig), an=new Animator(rig), mount=new Object3D()
dice(); settings.fov=56
function read(t){let out,look;while(play.session.tick<t){look=play.look();out=play.next()}return {s:out.snapshot,events:out.events,look,guide:guideOf(game)}}
let obj=read(start), p=obj.s.players[0], before=p.position, prev=obj.look, last=start, lastTime=0
const s={state:p,position:[...p.position],yaw:p.yaw,pitch:p.pitch,zoom:0,shoulder:1,seat:null,helping:false,lowered:false,safe:false,cold:false,friend:null,watched:false}
const ctx={params:new URLSearchParams('body=2'),camera:eye,world:{groundHeight:(x,z)=>world.groundHeight(x,z),floorBelow:(x,z,max)=>world.groundHeight(x,z,max)},environment:{wetness:0,snow:0},level:{world},snapshot:obj.s}
const down={hips:[0,1,0],head:[0,1.6,0],falls:false,outer:[]}
for(let i=0;i<2000&&!engine();i++)await new Promise(r=>setTimeout(r,5))
if(!engine())throw Error('no engine')
const under=newFooting(), death=ANIMS.indexOf('death'),out=[], result=[]

const current=cam,currentEye=eye, count=records[0][1]-start-1
const frames=[...Array.from({length:count},(_,i)=>[records[0][0]+(i-count)/30,start+i+1]),...records]
const collected=[[],[]]
for(const row of frames){
 const [sec,t]=row, tm=sec*1000,k=Math.max(0,Math.min(1,((sec-records[0][0])*30+records[0][1]-t+0.5)))
 const dt=lastTime?Math.min(0.1,(tm-lastTime)/1000):1/60;lastTime=tm
 for(let j=last+1;j<=t;j++){
  before=p.position;prev=obj.look;obj=read(j);p=obj.s.players[0];ctx.snapshot=obj.s; const f=stage.read(game,obj.s,obj.events);drawn(f.notes)
  for(const e of obj.events){h.event(e);for (const cam of [original, current]) {if(e.type==='body'&&e.player&&e.who===0)cam.touched(e);if(e.type==='shot'&&e.shooter===0)cam.shot(e.weapon,p.aiming);if(e.type==='playerHurt'&&e.player===0)cam.shake(Math.min(0.6,0.15+e.amount/60));if(e.type==='explosion')cam.shake(Math.max(0,0.9-Math.hypot(...e.position.map((v,i)=>v-p.position[i]))/(e.radius*5)))}}
 }
 last=t
 const at=p.position.map((x,i)=>before[i]+k*(x-before[i])),look=obj.look,gaze=course?.state.gaze
 for (const [cam,eye] of [[original,lens],[current,currentEye]]) {
 cam.yaw=prev[0]+Math.atan2(Math.sin(look[0]-prev[0]),Math.cos(look[0]-prev[0]))*k;cam.pitch=prev[1]+(look[1]-prev[1])*k
 cam.guide=gaze?{...obj.guide,low:gaze.low??0}:null
 cam.down=down;cam.army=obj.s.soldiers;cam.others=obj.s;cam.finds.mission=rec.recipe.mission
 cam.slope=course&&footing(course,at,t-1+k,under)?under.up:null
 cam.strikes(course,t-1+k,at,dt)
 const car=obj.s.vehicles.find(v=>v.id===p.vehicle);cam.update(dt,p,at,world,eye,car?.kind??null,false,car??null)
 }

 if(sec>=0)for(const [j,c,e] of [[0,original,lens],[1,cam,eye]]){
  const pos=e.position.toArray()
  let masked=true,margin=0,head=0
  for(const bone of [down.head,down.hips]){
   const v=new Vector3().fromArray(at).add(new Vector3().fromArray(bone)),d=v.clone().sub(e.position),l=d.length()
   if(solidRay(world,pos,d.normalize().toArray(),l,true)>=l-.12)masked=false
   v.project(e);if(bone===down.head)head=Math.max(Math.abs(v.x),Math.abs(v.y),v.z>=1?100:0);margin=Math.max(margin,Math.abs(v.x),Math.abs(v.y),v.z>=1?100:0)
  }
  collected[j].push([sec,t,...pos,e.rotation.y,e.rotation.x,...at,+inside(world,pos),+masked,margin,look[0],look[1],+down.falls,e.fov,head,+p.aiming,p.stunt?.kind??0,c.apart,+c.lastDraw?.moving||0,...down.head,...down.hips])
 }
 Object.assign(s,{climbTick:t-1+k,state:p,position:at,yaw:cam.yaw,pitch:cam.pitch,zoom:cam.zoom,shoulder:cam.shoulder})
 ctx.local=s;ctx.alpha=k;an.update(dt,s,world,null);mount.position.fromArray(an.mountPosition);mount.quaternion.fromArray(an.mountQuaternion);h.update(dt,ctx,an,s,mount);group.position.fromArray(at);group.rotation.y=an.yaw;group.updateMatrix()
 down.falls=h.falls;down.floor=an.floor
 const q=an.pose.p,c=Math.cos(an.yaw),z=Math.sin(an.yaw)
 for(const [d,i] of [[down.hips,B.pelvis*3],[down.head,B.head*3]]) {d[0]=q[i]*c+q[i+2]*z;d[1]=q[i+1];d[2]=q[i+2]*c-q[i]*z}
 outline(an.pose,group.matrix,at,down.outer)

}
for (const [j,rows] of collected.entries()){
 let lost=0,bad=0,length=0,when=0,off=0;let last, jumps=0, turns=0,rel=0,peak=0,clip=0,hidden=0,out=0,run=0,max=0,changed=0
 for(const [i,r] of rows.entries()){
  if(last){
   const d=[2,3,4].map(k=>r[k]-last[k]),v=Math.hypot(...d),dt=Math.max(r[0]-last[0],1/120)
   const shift=d.map((x,k)=>x-r[7+k]+last[7+k]),speed=Math.hypot(...shift)/dt
   if(v>.9&&v/dt>25) Math.abs(Math.atan2(Math.sin(r[5]-last[5]),Math.cos(r[5]-last[5])))>Math.PI/18?turns++:jumps++
   if(speed>21.001){rel++;peak=Math.max(peak,speed)}
  }
  if(r[17]>1){lost++;bad+=last?r[0]-last[0]:0;if(bad>length){length=bad;when=r[1]}}else bad=0
  if(r[17]>.8)off++
  clip+=r[10];hidden+=r[11];out+=+(r[12]>.8);run=r[11]?run+1:0;max=Math.max(run,max)
  changed+=+r.slice(2,7).some((x,n)=>Math.abs(x-collected[0][i][n+2])>1e-6);last=r
 }
 console.log(key,j,play.apart,rows.length,{lost,off,ms:Math.round(length*1000),when,jumps,turns,rel,peak:Math.round(peak),clip,hidden,out,max,changed})
 if (j && ['02','06','11','11ramp','10','09','03','12'].includes(key))fs.writeFileSync(process.env.OUT_DIR+'/'+key+'-'+j+'.json',JSON.stringify({mission,rows},(k,x)=>typeof x==='number'?+x.toFixed(5):x))
}

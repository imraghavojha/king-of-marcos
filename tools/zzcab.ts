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


const code='11', hz=+process.argv[2],delay=+process.argv[3]||0,skip=+process.argv[4]||1080,mission='11-last-mile',name='tools/zzcab'
const {lastMile}=await import('../src/client/stage/missions/11.ts')
const stage=new Stage(lastMile),group=new Object3D(),level=await levelFor(mission)
const rec=JSON.parse(fs.readFileSync(name+'.json'))
const play=new Player(rec,level()), game=play.session.game, start=903
const frames=[]
for(let i=start+1;i<=1315+1e-6;i+=30/hz){
 if(i>skip && i<skip+delay*.03-1e-5)continue
 frames.push([(i-start)/30,Math.ceil(i-1e-6),1+i-Math.ceil(i-1e-6)])
}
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


const current=cam,currentEye=eye, collected=[[],[]]
for(const row of frames){

 const [sec,t,k]=row,tm=1000*sec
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

 if(t>=1015)for(const [j,c,e] of [[0,original,lens],[1,cam,eye]]){
  const pos=e.position.toArray()
  let masked=true,margin=0
  for(const bone of [down.head,down.hips]){
   const v=new Vector3().fromArray(at).add(new Vector3().fromArray(bone)),d=v.clone().sub(e.position),l=d.length()
   if(solidRay(world,pos,d.normalize().toArray(),l,true)>=l-.12)masked=false
   v.project(e);margin=Math.max(margin,Math.abs(v.x),Math.abs(v.y),v.z>=1?100:0)
  }
  collected[j].push([sec,t,...pos,e.rotation.y,e.rotation.x,...at,+inside(world,pos),+masked,margin,look[0],look[1],+down.falls,e.fov,c.back,c.began,c.round,c.raise,c.glance,c.bows,c.culprit?.id??-1,c.steady.left,c.tight,c.open,c.shut,c.lift,c.height,c.floor,c.stop,c.cut,c.part,c.apart,c.cramped,c.lies_,p.deck,p.vehicle,p.stunt?.kind,gaze?.step,course.under(at,t-1+k),...c.position,c.strike?.secs,c.blown,c.fallen.much,c.close,c.wait])
 }
 Object.assign(s,{climbTick:t-1+k,state:p,position:at,yaw:cam.yaw,pitch:cam.pitch,zoom:cam.zoom,shoulder:cam.shoulder})
 ctx.local=s;ctx.alpha=k;an.update(dt,s,world,null);mount.position.fromArray(an.mountPosition);mount.quaternion.fromArray(an.mountQuaternion);h.update(dt,ctx,an,s,mount);group.position.fromArray(at);group.rotation.y=an.yaw;group.updateMatrix()
 down.falls=h.falls;down.floor=an.floor
 const q=an.pose.p,c=Math.cos(an.yaw),z=Math.sin(an.yaw)
 for(const [d,i] of [[down.hips,B.pelvis*3],[down.head,B.head*3]]) {d[0]=q[i]*c+q[i+2]*z;d[1]=q[i+1];d[2]=q[i+2]*c-q[i]*z}
 outline(an.pose,group.matrix,at,down.outer)

}
const key=hz+'-'+delay+'-'+skip
fs.writeFileSync(process.env.OUT_DIR+'/'+key+'.json',JSON.stringify(collected,(k,x)=>typeof x==='number'?+x.toFixed(5):x))
for(const [i,r] of collected.entries()){
 const w=r.filter(v=>v[1]>=1080&&v[1]<1228)
 let gone=0,max=0;for(const v of w){gone=v[12]>1?gone+1:0;max=Math.max(gone,max)}
 console.log(key,i,play.apart,w.length,'inside',w.filter(v=>v[10]).length,'head/hips out',w.filter(v=>v[12]>1).length,'peak',max/hz,'at 1140',w.find(v=>v[1]>=1140).slice(2,7).join(' '))
}

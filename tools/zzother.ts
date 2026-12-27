import {epiphany} from '../src/client/stage/missions/10.ts'
import {toLocal} from '../src/shared/course.ts'
import {dineIn} from '../src/client/stage/missions/03.ts'
import {tollRoad} from '../src/client/stage/missions/02.ts'
import {inside} from '../src/client/core/solid.ts'
import {lastMile} from '../src/client/stage/missions/11.ts'
import { ChaseCamera as Before } from '../src/client/core/zzbefore.ts'
import {topDown} from '../src/client/stage/missions/09.ts'
import {quietFloor} from '../src/client/stage/missions/12.ts'
import {busLoop} from '../src/client/stage/missions/13.ts'
import {Stage} from './lab/witness.ts'
import {firstDay} from '../src/client/stage/missions/16-first-day.ts'
import {drawn,folk} from '../src/client/core/leaves.ts'
import {homeCourt} from '../src/client/stage/missions/06.ts'
import {newYear} from '../src/client/stage/missions/04.ts'
import {guideOf} from '../src/lab/adapter.ts'
const name=process.argv[2], stage=new Stage(name==='m10'?epiphany:name.startsWith('roof')?dineIn:name==='m2'?tollRoad:name==='truck'?lastMile:name==='kellam'?topDown:name==="floor"?quietFloor:name.startsWith('bridge')?busLoop:name==='crush'?firstDay:name[0]==='a'?newYear:homeCourt), group=new Object3D()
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
const rec=JSON.parse(fs.readFileSync(name.startsWith('roof')?process.env.OUT_DIR+'/'+name+'.rec':'tools/'+name+'.json','utf8')), level=await levelFor(rec.recipe.mission,rec.recipe.campaign), play=new Player(rec,level()), game=play.session.game
const roof=name.startsWith('roof')?JSON.parse(fs.readFileSync(process.env.OUT_DIR+'/'+name+'.json','utf8')):null
const records=roof?roof.slice(0,760).map((r,i)=>[i/30,r.tick]):JSON.parse(fs.readFileSync('tools/'+name+'-f.json','utf8')), start=records[0][1]-90;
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
let init=[],post=[],helper
cam.steady??={frame:()=>[0,0]};const frame=cam.steady.frame.bind(cam.steady)
cam.steady.frame=(...a)=>{init=[...a[4],a[5],a[6],a[7],a[8],+a[11]];const ret=frame(...a);post=[...a[4],...ret];return ret}
const current=cam, currentEye=eye; const frames=[...Array.from({length:89},(_,i)=>[records[0][0]+(i-89)/30,start+i+1]),...records]
for(const row of frames){
 const [sec,t]=row, tm=sec*1000,k=Math.max(0,Math.min(1,((sec-records[0][0])*30+records[0][1]-t+0.5)))
 const dt=lastTime?Math.min(0.1,(tm-lastTime)/1000):1/60;lastTime=tm
 for(let j=last+1;j<=t;j++){
  before=p.position;prev=obj.look;obj=read(j);p=obj.s.players[0];ctx.snapshot=obj.s; const f=stage.read(game,obj.s,obj.events);drawn(f.notes);helper=f.notes.find(n=>n.key==="person:lee")
  for(const e of obj.events){h.event(e);for (const cam of [original, current]) {if(e.type==='body'&&e.player&&e.who===0)cam.touched(e);if(e.type==='shot'&&e.shooter===0)cam.shot(e.weapon,p.aiming);if(e.type==='playerHurt'&&e.player===0)cam.shake(Math.min(0.6,0.15+e.amount/60));if(e.type==='explosion')cam.shake(Math.max(0,0.9-Math.hypot(...e.position.map((v,i)=>v-p.position[i]))/(e.radius*5)))}}
 }
 last=t
 const at=p.position.map((x,i)=>before[i]+k*(x-before[i])),look=obj.look,gaze=course.state.gaze
 for (const [cam,eye] of [[original,lens],[current,currentEye]]) {
 cam.yaw=prev[0]+Math.atan2(Math.sin(look[0]-prev[0]),Math.cos(look[0]-prev[0]))*k;cam.pitch=prev[1]+(look[1]-prev[1])*k
 cam.guide=gaze?{...obj.guide,low:gaze.low??0}:null
 cam.down=down;cam.army=obj.s.soldiers;cam.others=obj.s;cam.finds.mission=rec.recipe.mission
 cam.slope=footing(course,at,t-1+k,under)?under.up:null
 cam.strikes(course,t-1+k,at,dt)
 cam.update(dt,p,at,world,eye)
 }
 const output=(cam,e)=>[e.position.toArray(),e.rotation.toArray(),e.fov,e.near,cam.steady.left,cam.steady.closeUp]
 if(sec>=records[0][0]) pairs.push({t,fall:h.falls||p.floored,st:p.stunt?.kind,pre:output(original,lens),post:output(cam,eye),catching:cam.steady.catching,hold:cam.steady.holding})
 Object.assign(s,{climbTick:t-1+k,state:p,position:at,yaw:cam.yaw,pitch:cam.pitch,zoom:cam.zoom,shoulder:cam.shoulder})
 ctx.local=s;ctx.alpha=k;an.update(dt,s,world,null);mount.position.fromArray(an.mountPosition);mount.quaternion.fromArray(an.mountQuaternion);h.update(dt,ctx,an,s,mount);group.position.fromArray(at);group.rotation.y=an.yaw;group.updateMatrix()
 down.falls=h.falls;down.floor=an.floor
 const q=an.pose.p,c=Math.cos(an.yaw),z=Math.sin(an.yaw)
 for(const [d,i] of [[down.hips,B.pelvis*3],[down.head,B.head*3]]) {d[0]=q[i]*c+q[i+2]*z;d[1]=q[i+1];d[2]=q[i+2]*c-q[i]*z}
 outline(an.pose,group.matrix,at,down.outer)
 const pos=eye.position.toArray(), near=records.find(r=>r[1]===t), hits=[], inframe=[], points=[],bones=[B.head,B.pelvis,B.handL,B.handR,B.calfL,B.calfR,B.footL,B.footR]
 const raw=[tm,t,0,0,...pos,0,0,0,0,0,0,0,dt,init[5],init[6],0,eye.rotation.y,eye.rotation.x,eye.rotation.z,eye.fov,...at,+h.falls,p.floored||0,0,0,1]
 for(let i=0;i<bones.length;i++){
  const v=new Vector3().fromArray(q,3*bones[i]).applyMatrix4(group.matrix);v.y+=i===0?.13:i>=6?-.07:0
  const d=v.clone().sub(eye.position),l=d.length(); d.normalize()
  const hit=solidRay(world,pos,d.toArray(),l,true)<l-.12
  let men=false
  for(let u=.1;u<l-.15;u+=.18)if(inMan(cam.army,[pos[0]+u*d.x,pos[1]+u*d.y,pos[2]+u*d.z],death)){men=true;break}
  points.push(v.toArray());v.project(eye);hits.push(+hit+2*(+men));inframe.push(v.toArray());raw.push(v.x,v.y,v.z,+hit)
 }
 raw.push(world.groundHeight(at[0],at[2],at[1]+.2));out.push(raw)
 if(sec<records[0][0])continue
 const board=course.def.pieces.findIndex(p=>p.id==='board')
 const where=v=>board<0?null:toLocal(course.poseAt(board,t-1+k),v)
 const rays=points.slice(0,2).map(v=>{const d=new Vector3(...v).sub(eye.position),l=d.length();const i=course.ray(...pos,...d.normalize().toArray(),l-.12,true);return [course.def.pieces[i]?.id,course.distance]})
 result.push({near:eye.near,where:where(pos),real:where(row.slice(2,5)),rays,piece:course.def.pieces[cam.strike?.piece]?.id,inside:inside(world,pos),step:gaze?.step,deck:p.deck,t,k,sec,st:p.stunt?.kind,aim:p.aiming,stance:p.stance,grip:cam.steady.catchTime,br:cam.steady.bearing,floored:p.floored,within:cam.strike?.within(at),pull:cam.guide?.pull,round:cam.round,raise:cam.raise,glance:cam.glance,bows:cam.bows,dt,at,init,post,pos,yaw:eye.rotation.y,pitch:eye.rotation.x,back:cam.back,boom:cam.blowLens.much,secs:cam.strike?.secs,floor:cam.floor,high:cam.height,fall:h.falls,lie:cam.fallen.much,left:cam.steady.left,side:cam.steady.side,look,hits,inframe,points,fov:eye.fov,film:row.slice(2,7)})
}
const diff=pairs.filter(v=>JSON.stringify(v.pre)!==JSON.stringify(v.post))
console.log(name,play.apart,pairs.length,'fall',result.filter(v=>v.fall||v.floored).length,'changed',diff.length,'fall changed',diff.filter(v=>v.fall).length,JSON.stringify(diff[0]))
fs.writeFileSync(process.env.OUT_DIR+'/'+name+'-pose.json',JSON.stringify(result))

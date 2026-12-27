import './lab/gait.ts'
import {plan} from './lab/plan.ts'
import {levelFor} from './lab/level.ts'
import {Lens,sight,project} from './lab/view.ts'
import {mattersNow,guideOf,bigStep} from '../src/lab/adapter.ts'
import {yaw,room} from '../content/missions/03-dine-in/places.ts'
import {inside} from '../src/client/core/solid.ts'
import {solidRay} from '../src/client/core/aim.ts'
import fs from 'node:fs'
const mission='03-dine-in',level=await levelFor(mission),origin=room(0,0), out=process.env.OUT_DIR
const local=([x,y,z])=>[(x-origin[0])*Math.cos(yaw)-(z-origin[2])*Math.sin(yaw),y-origin[1],-(x-origin[0])*Math.sin(yaw)-(z-origin[2])*Math.cos(yaw)]
const turn=x=>Math.atan2(Math.sin(x),Math.cos(x)),f=x=>x.toFixed(2),v=a=>a.map(f).join(',')
for(let seed=1;seed<=+(process.argv[2]||6);seed++){
 const rows=[],summary={};let lens, last, over=-1, scene=false
 const rec=plan(mission,level,'camera',{seed,act:'supper',minutes:8,until(g,s,events,look){
  const p=s.players[0],tick=s.tick,world=g.world,guide=guideOf(g)
  lens??=new Lens(world);lens.tick=tick;const a=lens.camera,e=lens.step(s,p,look,events,guide)
  e.at=[...(a.lastDraw?.eye??e.at)];
  const m=mattersNow(g)[0],step=m?.step??'-'
  if(step==='groan')scene=true
  if(!scene)return false
  if(over<0&&step==='-')over=tick
  const w=m?sight(world,e,p,m,undefined,s.soldiers):{}, at=p.position
  const body=p.floored?[.24,.38]:p.stance==='crouch'?[.81,1.18]:[1.1,1.61]
  const probes=body.map(h=>{
   const target=[at[0],at[1]+h,at[2]],ray=target.map((n,i)=>n-e.at[i]),len=Math.hypot(...ray)
   const [x,y,z]=project(e,target),reach=solidRay(world,e.at,ray.map(n=>n/len),len,true)
   return [x,y,z,reach-len]
  })
  const rate=last?Math.hypot(turn(e.yaw-last.yaw),e.pitch-last.pitch)*30*180/Math.PI:0;last=e
  const frame=probes.every(([x,y,z])=>z>0&&Math.max(Math.abs(x),Math.abs(y))<=.8), hidden=probes.every(([x,y,z,h])=>h<-.12)
  const row={tick,step,player:local(at),stance:p.stance,st:p.stunt?.kind,down:p.floored,look:turn(look[0]-yaw),pitch:look[1],at:local(e.at),yaw:turn(e.yaw-yaw),tilt:e.pitch,fov:e.fov,round:a.round,raise:a.raise,glance:a.glance,back:a.back,probes,rate,frame,hidden,inside:inside(world,e.at),...w}
  rows.push(row)
  if(!summary[step])summary[step]={n:0,good:0,flat:0,in80:0,inside:0,hidden:0,streak:0,peak:0,max:0,lo:100,hi:-100}
  const r=summary[step];r.n++;r.good+=+!!w.good;r.flat+=+!!w.flat;r.inside+=+row.inside;r.in80+=+frame;r.hidden+=+hidden;r.streak=hidden?r.streak+1:0;r.peak=Math.max(r.peak,r.streak);r.max=Math.max(r.max,rate);r.lo=Math.min(r.lo,row.at[1]);r.hi=Math.max(r.hi,row.at[1])
  return rows.length>=760
 }})
 const file=out+'/'+(process.argv[3]||'roof')+seed
 fs.writeFileSync(file+'.json',JSON.stringify(rows));fs.writeFileSync(file+'.rec',JSON.stringify(rec.recording))
 for(const [step,r] of Object.entries(summary)) console.log(seed,step,'seen',r.good+'/'+r.n,'flat',r.flat,'in80',r.in80,'inside',r.inside,'hidden',r.hidden,'peak',r.peak,'speed',f(r.max),'Y',f(r.lo),f(r.hi))
 if(seed===1)for(const r of rows.filter((r,i)=>i%30===0))console.log(r.tick,r.step,v(r.player),r.st||r.stance,r.down||0,'look',f(r.look),f(r.pitch),'eye',v(r.at),f(r.yaw),f(r.tilt),'back',f(r.back),'probe',v(r.probes[0]),r.good?'ok':r.flat?'flat':'miss')
}

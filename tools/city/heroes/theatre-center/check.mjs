// Run after hero.ts build. Test the actual quantized tile with terrain, not just the source model.
import fs from 'node:fs'
import {World} from '../../../../src/sim/world.ts'
import {loadCityTile} from '../../../../src/shared/city-load.ts'
import {HeightField} from '../../../../src/shared/height.ts'
import {stepMovement,newMotion} from '../../../../src/shared/movement.ts'
const terrain=new HeightField(fs.readFileSync('assets/built/city/ground/height.bin').buffer)
for(const slug of process.argv.slice(2)){
 const dir='tools/city/heroes/'+slug+'/', site=JSON.parse(fs.readFileSync(dir+'site.json'))
 const raw=fs.readFileSync('assets/built/city/buildings/heroes/'+slug+'.panels')
 const [b]=loadCityTile(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)).buildings
 const world=new World([b],terrain)
 let errors=0,samples=0
 function check({name,path},walk){
   let p={position:[...path[0]],motion:newMotion(),velocity:[0,0,0],stance:'stand',vehicle:null}
   for(let i=1;i<path.length;i++){
     let a=path[i-1],c=path[i],steps=Math.ceil(Math.hypot(...c.map((v,j)=>v-a[j]))/.12)
     for(let j=0;j<=steps;j++){
       const [x,y,z]=a.map((v,k)=>v+(c[k]-v)*j/steps),g=world.groundHeight(x,z,y+.39)
       samples++
       if(Math.abs(g-y)>.38||world.blocked(x,g,z,.33,1.74)){
         console.log(slug,name,'soldier stopped', [x,y,z,g].map(n=>n.toFixed(2)),world.nearby(x,z).filter(k=>{const b=world.boxes[k].panel;return world.hp[k]&&Math.hypot(b.center[0]-x,b.center[2]-z)<3&&Math.abs(b.center[1]-y)<2}).slice(0,8))
         errors++;return
       }
     }
     if(walk)for(let t=0;t<steps*3+20;t++){
       let dx=c[0]-p.position[0],dz=c[2]-p.position[2]
       if(Math.hypot(dx,dz)<.2&&Math.abs(c[1]-p.position[1])<.4)break
       if(t===steps*3+19){console.log(slug,name,'player stopped',p.position,'before',c);errors++;return}
       p=stepMovement(p,{yaw:Math.atan2(-dx,-dz),pitch:0,moveX:0,moveY:1,seq:t,buttons:0,weaponSlot:0},world)
     }
   }
 }
 site.routes.forEach(r=>check(r,true))
 if(site.stages){
   const fx={random:()=>.5,events:[],crush(){}}
   const stages=[]
   for(const {name,ids} of site.stages){
     const pre=world.hp.slice()
     world.collapse(fx,b.id,ids)
     const gone=Array.from(pre.keys()).filter(i=>pre[i]&&!world.hp[i])
     console.log(name,gone.length,'removed',world.hp.filter(v=>v>0).length,'standing')
     stages.push({name,ids,fallen:gone})
     if(name!=='final'){
       for(const i of gone)if(b.panels[i].storey<5||site.protected.includes(i))throw Error('premature collapse '+i)
       site.routes.filter(r=>r.name.startsWith('Core')).forEach(r=>check(r,true))
     }else if(world.hp.some(v=>v>0))throw Error('final failed')
   }
   fs.writeFileSync(dir+'collapse.json',JSON.stringify(stages,null,1)+'\n')
 }
 console.log(slug,samples,'samples',errors,'failures')
 if(errors)process.exitCode=1
}

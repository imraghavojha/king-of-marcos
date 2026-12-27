import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=pathToFileURL(process.cwd()+'/').href
const {Game}=await import(root+'src/sim/index.ts')
const {levelFor}=await import(root+'tools/lab/level.ts')
const {walled}=await import(root+'content/missions/15-open-gym/reins.ts')
const get=await levelFor('15-open-gym')
for(const [xx,zz,heading] of [[-1284.72,-2.6,Math.PI],[-1284.72,-2.3,Math.PI],[-1284.72,-1.2,Math.PI/2],[-1284.72,-1.2,-Math.PI/2],[-1282,-3,Math.PI],[-1285,-3.5,Math.PI],[-1285.5,-2.5,Math.PI],[-1285.9,-2.8,Math.PI],[-1286.2,-2.7,Math.PI],[-1287.2,-2.2,Math.PI]]) {
const o=get(), g=new Game({seed:1,mission:o.mission.id,players:[{id:0,name:'',character:'raghav'}]},o)
const s=g.s, n=s.counters, v=s.army.view, p=s.players[0]
function tick(){
 p.position=[-1260,21.85,-9];p.health=100;p.velocity=[0,0,0]
 g.input(0,{seq:s.time+1,moveX:0,moveY:0,yaw:0,pitch:0,weaponSlot:0,buttons:0});g.tick()
}
s.next='duel'
for(let k=0;k<6;k++)tick()
g.runtime.act({director:false})
const i=n['boss/rider/slot']
assert.ok(i>=0)

const mark=(key,value)=>n['boss/rider/'+key]=value
n['captain/there']=s.time-110
mark('rule/horse',1);mark('phaseAt',s.time-240);mark('bare',s.time-20);mark('pen',2);mark('fetch',s.time-20);mark('wounds',2);mark('bleeds',s.time-20);mark('showed',s.time-100)
v.x[i]=xx; v.z[i]=zz; v.y[i]=g.world.groundHeight(v.x[i],v.z[i],23);v.yaw[i]=heading
const start=walled(g,xx,v.y[i],zz,heading,true)
let blocked=0
console.log('start',xx,zz,heading.toFixed(2),start)
for(let k=0;k<160;k++){
 tick()
 const h=g.runtime.vehicle('orsola/horse')
 const pos=h?.position??[v.x[i],v.y[i],v.z[i]], yaw=h?.yaw??v.yaw[i]
 const bad=walled(g,...pos,yaw,true)
 if(bad)blocked++
 if(h||bad&&blocked===1)console.log(k,h?.tag??'rider',pos.map(a=>a.toFixed(2)).join(' '),yaw.toFixed(2),bad,'pen',n['boss/rider/pen'],'phase',n['boss/rider/phase'])
 if(h)break
}
console.log('overlaps',blocked)
}

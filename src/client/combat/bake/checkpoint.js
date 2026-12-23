// shot.mjs --query "only=render,terrain,buildings,characters,combat,ui&play&mission=yard"
const {ctx,modules}=game;
const combat=modules.find(m=>m.name==='combat');
const {fx,flights,hazards,specialists,rigs}=combat;
const {render}=await import('/src/client/render/api.ts');
const {soldierPose}=await import('/src/client/characters/index.ts');
const {predictLocalShot,filterLocalEchoes}=await import('/src/client/combat/prediction.ts');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
for(let n=0;n<50&&!ctx.local;n++)await new Promise(requestAnimationFrame);
game.pause(true);
await ctx.renderer.setAnimationLoop(null);
const s=ctx.snapshot,a=s.soldiers,me=ctx.local.state;
let pose;
for(let i=0;i<a.count;i++)if((pose=soldierPose(ctx,a.id[i])))break;
assert(pose,'No animated soldier');
const local=me.id,at=me.position.slice(),counter={shots:0};
fx.reports.add(()=>counter.shots++);
const input={seq:me.ackSeq+1,moveX:0,moveY:0,yaw:me.yaw,pitch:me.pitch,buttons:1,weaponSlot:0};
const pending=[];
predictLocalShot(ctx,input,e=>pending.push(e));
assert(pending.length===1,'Missing prediction');
combat.events(pending);
let echo={...pending[0],seed:353};
combat.events(filterLocalEchoes(ctx,[echo,{type:'soldierHit',position:pose.chest,soldier:pose.id,part:'torso',impulse:[0,0,-4],armor:'none'}]));
assert(counter.shots===1,'Duplicate echo');
combat.events([{type:'rangedWarning',player:local,soldier:pose.id,unit:'crossbowman',position:pose.head,ticks:33},
  {type:'soldierDeath',soldier:pose.id,look:12,impulse:[0,0,-3],cause:'bullet',position:at},
  {type:'playerHurt',player:local,from:pose.chest,amount:11},
  {type:'projectile',kind:'arrow',origin:pose.head,velocity:[0,2,12],id:5}]);
specialists.play('hook',at,pose.chest,341);
fx.ignite(at,.63,4,125);
fx.debris.casing(pose.chest,new game.THREE.Vector3(1,0,0),13,'pistol');
combat.update(1/60,ctx);
assert(hazards.warnings.some(w=>w.left>0),'Missing ranged cue');
assert(fx.lamps.some(l=>l.shared.candela>0),'Missing muzzle pulse');
for(let i=0;i<60;i++)combat.update(1/60,ctx);
const pool=fx.wounds.slots.find(v=>v.pool>=0);
assert(pool,'Missing floor pool');
const initial=render.decals.data[pool.pool*12+10];
for(let i=0;i<23;i++)combat.update(1/60,ctx);
assert(render.decals.data[pool.pool*12+10]>initial,'Pool failed to spread');
const before=ctx.snapshot;
const cloud={soldier:33,position:at.slice(),ticks:90,radius:2.6};
const fresh={...before,tick:before.tick+1,smoke:[cloud],fires:[{position:at,radius:1.4,ticks:70}]};
ctx.snapshot=fresh;combat.update(1/30,ctx);
cloud.position[0]+=.8;fresh.tick++;
combat.update(1/30,ctx);
const owned=specialists.slots.filter(p=>p.id===33&&p.kind==='censer'&&p.life>p.age);
assert(owned.length===1&&owned[0].from.x===cloud.position[0],'Detached moving smoke volume');
specialists.explosion({type:'explosion',kind:'grenade',radius:3,position:cloud.position,seed:874});
assert(owned[0].life===0,'Cloud not dispersed');
const oldWorld=ctx.world,oldLevel=ctx.level;
ctx.world={...oldWorld,raycast:(o,d)=>({point:[o[0],o[1]+d[1]*2,o[2]],normal:[0,-1,0],surface:'concrete',building:7,panel:1,distance:2})};
const cursor=fx.debris.cursor;
combat.events([{type:'mission',phase:'kellam/warn/3',id:'09-top-down'}]);
combat.update(1/30,ctx);
assert(cursor!==fx.debris.cursor,'Kellam warning did not shed debris');
const depth=ctx.camera.position.z;
ctx.level={...oldLevel,world:{ground:{waterLevel:()=>2,terrainHeight:()=>1}}};
fresh.flood={startZ:depth-5,endZ:depth+4,frontZ:depth,drawdown:2,crest:1.35};
fresh.tick++;
combat.update(1/30,ctx);
assert(fx.particles.pool.some(p=>p.life>0&&p.vel.z===5.6),'Flood front missing spray');
ctx.world=oldWorld;ctx.level=oldLevel;ctx.snapshot=before;
const broken={};
for(const mod of modules)mod.reset?.(broken,ctx);
assert(!render.decals.count&&!fx.particles.pool.some(p=>p.age<p.life)&&!fx.debris.pool.some(p=>p.life>0)&&
  !fx.plumes.slots.some(p=>p.life>0)&&!fx.wounds.slots.some(p=>p.life>0)&&!fx.fires.some(f=>f.life>0)&&
  !fx.lamps.some(l=>l.shared.candela>0)&&!flights.slots.some(f=>f.age>=0)&&!specialists.slots.some(p=>p.life>0)&&
  !hazards.warnings.some(w=>w.left>0)&&!rigs.get(local).parent.visible,'Stale effects after checkpoint');
console.log('PLAY passed shot prediction, echo, soldier pose, warning, blood growth and checkpoint reset');

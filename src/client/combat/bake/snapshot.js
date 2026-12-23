// Run with shot.mjs --query "only=combat,&tier=high". No range or game input required.
const {ctx,THREE:T}=game,combat=game.modules.find(m=>m.name==='combat');
const {ANIMS,UNITS,WEAPONS}=await import('/src/shared/constants.ts');
const {emptySoldiers}=await import('/src/sim/state.ts');
const {renderer,scene,camera}=ctx;
await renderer.setAnimationLoop(null);
const player={id:0,character:'raghav',position:[0,0,0],weapon:'carbine',yaw:0,pitch:0,stance:'stand',vehicle:null,ammo:12,reserve:43,health:99,blindTicks:36};
const soldiers=emptySoldiers(10);
const roster=['netter','siphoneer','pavise','lantern','sapper','climber','hookman','porter','looter','falconer'];
const poses=['throw','operate','brace','operate','attackHigh','climb','thrust','throw','shoot','throw'];
soldiers.count=10;
soldiers.shield??=new Uint8Array(10);
for(let i=0;i<10;i++) {
  soldiers.id[i]=i+1;soldiers.unit[i]=UNITS.indexOf(roster[i]);soldiers.anim[i]=ANIMS.indexOf(poses[i]);
  soldiers.x[i]=i-5;soldiers.z[i]=-6;soldiers.phase[i]=.94;soldiers.yaw[i]=Math.PI;
}
soldiers.shield[2]=15;
const snap=ctx.snapshot={tick:1,players:[player],soldiers,vehicles:[],fires:[],smoke:[{soldier:37,position:[0,1,-4],radius:3,ticks:125}],
  birds:[{soldier:10,position:[0,3,-4],target:0,ticks:90}],lightsOut:175};
let blackout=false, reportCount=0;
const reports=new Set();
combat.specialists.blackout.add(active=>blackout=active);
combat.fx.reports.add((e,signature,looted)=>{if(looted)reportCount++;else reports.add(signature.report);});
combat.update(1/30,ctx);
const exists=k=>combat.specialists.slots.some(p=>p.kind===k && p.life>p.age);
for(const key of ['net','siphon','pavise','mirror','sap','grapple','hook','falcon','censer']) {
  if(!exists(key))throw Error('Missing '+key);
}
if(!blackout || +combat.specialists.glare.style.opacity<.6)throw Error('Lamp presentation');
combat.events([{type:'projectile',kind:'bolt',origin:[3,1.42,-6],velocity:[0,0,53],id:9},
  {type:'projectile',kind:'boulder',origin:[2,1.42,-6],velocity:[0,3,15],id:10}]);
if(!exists('cover') || reportCount!==1)throw Error('Projectile owner routing');
soldiers.shield[2]=11;
snap.tick++;snap.lightsOut=0;player.netTicks=104;
combat.update(1/30,ctx);
const wall=combat.specialists.slots.find(p=>p.kind==='pavise');
if(blackout||wall.mask!==11)throw Error('Pavise quadrant or blackout restore');
soldiers.shield[2]=0;snap.tick++;
combat.update(1/30,ctx);
if(wall.fall<0)throw Error('Pavise did not fall');
for(const weapon of WEAPONS) {
  player.weapon=weapon; combat.update(1/30,ctx);
  combat.events([{type:'shot',weapon,origin:[0,1,0],direction:[0,0,-1],seed:149,shooter:0}]);
  combat.update(1/30,ctx);
}
if(reports.size!==WEAPONS.length)throw Error('Duplicate or missing report');
renderer.render(scene,camera);

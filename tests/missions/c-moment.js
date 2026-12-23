// Jump cuts for camera checks, not a completion test. Run from shot.mjs
// with --eval tests/missions/c-moment.js and the normal play query.
if (!game) return;
const {ctx,view,predictor} = game;
const {Game} = await import('/src/sim/index.ts');
const {mission,ground,tiles} = ctx.level;
const id=mission.id.slice(0,2);
const [where, goal, look, pitch] = {
  11:['square','Pack the cold box','cooler',-.05],
  12:['bridge','Follow the scratching','carrel',-.08],
  13:['high','Break the siege tower','breach',-.35],
  14:['northCast','Turn the trebuchets','eastWall',.02],
  15:['standard','Lower your weapon','crown',0],
}[id];
game.pause(true);
await new Promise(r=>setTimeout(r,250));
const g=new Game({mission:mission.id,seed:1,players:[{id:0,name:'',character:'raghav'}]},
  {mission,ground:ground??undefined,tiles,capacity:3000});
g.runtime.begin(mission.objectives.findIndex(o=>o.id===goal));
const p=g.s.players[0];
p.position=[...g.point(where)];
if(id==='13')g.s.counters['tower/moving']=-3120;
if(id==='13')g.runtime.act({spawn:{unit:'siegeTower',at:'breach',group:'tower'}});
if(id==='11')g.s.vehicles[0].position=[...g.point('square')];
const [x,,z]=g.point(look);
view.yaw=Math.atan2(p.position[0]-x,p.position[2]-z);
view.pitch=pitch;
for(let i=0;i<30;i++) {
  g.input(0,{seq:i+1,buttons:0,moveX:0,moveY:0,yaw:view.yaw,pitch,weaponSlot:0});
  const result=g.tick();
  ctx.snapshot=ctx.previous=result.snapshot;
  if(i===0)for(const mod of game.modules) mod.events?.(result.events,ctx);
}
predictor.answer({...p,ackSeq:100000});

// shot.mjs --eval. Record the real post stack while scripted inputs drive the live simulation.
if(!game) return;
const {ctx,input,view}=game, combat=game.modules.find(m=>m.name==='combat');
const {renderer,params}=ctx;
if(!ctx.draw || !combat || combat.range)throw Error('Expected live mission and post stack');
const id=params.get('mission'), frames=[];
const next=()=>new Promise(requestAnimationFrame);
for(let i=0;i<100&&!ctx.local;i++)await next();
if(!ctx.local)throw Error('Player never appeared');
console.log('PLAY exposure',window.__render.frame.exposure.value);
input.select(Number(params.get('slot')??(id==='yard'?3:id==='01-quiet-hours'?1:0)));
if(params.has('approach')) {
  input.scripted={moveX:0,moveY:1,yaw:0,pitch:0};
  input.press(8);
  const start=ctx.snapshot.tick;
  while(ctx.snapshot.tick-start<152){
    const [x,y,z]=ctx.local.position,b=ctx.snapshot.soldiers;
    let min=Infinity;
    for(let i=0;i<b.count;i++) min=Math.min(min,Math.hypot(b.x[i]-x,b.z[i]-z));
    if(min<Number(params.get('approach')))break;
    await next();
  }
  input.scripted.moveY=0;input.release(8);
}
input.press(2);
const find=()=>{
  const [x,y,z]=ctx.local.position,b=ctx.snapshot.soldiers;
  let best=Infinity,index=-1;
  for(let i=0;i<b.count;i++) {
    if(b.anim[i]===21)continue;
    const dx=b.x[i]-x,dz=b.z[i]-z,dist=Math.hypot(dx,dz),yaw=Math.atan2(-dx,-dz);
    const score=dist*(2.4-1.4*Math.cos(yaw-view.yaw));
    if(score<best){best=score;index=i;}
  }
  if(index<0)return;
  const dx=b.x[index]-x,dz=b.z[index]-z;
  view.yaw=Math.atan2(-dx,-dz);
  view.pitch=Math.atan2(b.y[index]-y-.34,Math.hypot(dx,dz));
};
for(let i=0;i<(params.has('approach')?6:40);i++)await next();
if(params.has('target'))find();
if(params.has('pitch'))view.pitch=Number(params.get('pitch'));
if(params.has('yaw'))view.yaw=Number(params.get('yaw'));
for(let i=0;i<18;i++)await next();
const old=combat.events.bind(combat),draw=ctx.draw,stats={};
let flash=false;
combat.events=(batch,context)=>{
  for(const e of batch){
    stats[e.type]=(stats[e.type]??0)+1;
    if(e.type==='shot')flash=true;
    if(e.type==='impact')stats[e.surface]=(stats[e.surface]??0)+1;
  }
  old(batch,context);
};
let start=0,pressed=false;
await new Promise(resolve=>{
  ctx.draw=()=>{
    draw();
    const now=performance.now();
    if(!start)start=now;
    const ms=now-start;
    if(!pressed&&ms>250){input.press(1);pressed=true;}
    if(ms>2290)input.release(1);
    if(params.has('track') && ms>100 && ms<2080) find();
    if(ms>2900){ctx.draw=draw;resolve();return;}
    if(!flash&&frames.length&&frames.at(-1).ms+32>ms)return;
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=432;
    canvas.getContext('2d').drawImage(renderer.domElement,0,0,768,432);
    if(flash && stats.shot<=2){
      const at=combat.rigs.get(ctx.transport.playerId).root.getObjectByName('muzzle').getWorldPosition(new game.THREE.Vector3());
      console.log('PLAY muzzle',at.distanceTo(ctx.camera.position),at.project(ctx.camera).toArray().join(','),'cd',Math.max(...combat.fx.lamps.map(p=>p.shared.candela)),'exposure',window.__render.frame.exposure.value);
    }
    frames.push({ms,canvas,flash});flash=false;
  };
});
combat.events=old;
input.release(3);
console.log('PLAY mission '+JSON.stringify({id,stats,frames:frames.length,weapon:ctx.local.state.weapon,weather:ctx.environment.weather,hour:ctx.environment.hour,position:ctx.local.position}));
for (const frame of frames)console.log('PLAY frame '+Math.round(frame.ms)+' '+Number(frame.flash)+' '+frame.canvas.toDataURL('image/jpeg',.94).split(',')[1]);

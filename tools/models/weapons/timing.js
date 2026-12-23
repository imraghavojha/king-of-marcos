// Paired GPU timestamps on an identical range scene with and without combat draws.
const {ctx,THREE:T}=game, combat=game.modules.find(m=>m.name==='combat');
const {renderer,scene,camera}=ctx;
await renderer.setAnimationLoop(null);
const surface=new T.RenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType});
renderer.setRenderTarget(surface);
renderer.shadowMap.enabled=ctx.params.has("shadows");
const timer=new T.GPUTimer(renderer);
const cpu=[],gpu=[],base=[],paired=[];
const rangeStart=scene.children.indexOf(combat.range.mount);
const items=scene.children.filter((obj,i)=>i<rangeStart || obj===combat.rigs.get(0).parent);
const shown=items.map(o=>o.visible);
async function frame(enabled) {
  for(let i=0;i<items.length;i++) items[i].visible=enabled && shown[i];
  timer.begin();
  renderer.render(scene,camera);
  return (await timer.end())?.delta;
}
const pairs=[];
for(let i=0;i<230;i++) {
  const start=performance.now();
  combat.update(1/60,ctx);
  const cost=performance.now()-start;
  for(let j=0;j<items.length;j++) shown[j]=items[j].visible;
  let on,off;
  if(i%2) {on=frame(true);off=frame(false);}
  else {off=frame(false);on=frame(true);}
  for(let j=0;j<items.length;j++) items[j].visible=shown[j];
  if(i>=50) {cpu.push(cost); pairs.push(Promise.all([on,off]));}
  if(i%10===9) await renderer.backend.device.queue.onSubmittedWorkDone();
}
renderer.backend.resolveTimestamps();
for(const [on,off] of await Promise.all(pairs)){
  if(on!=null && off!=null){gpu.push(on);base.push(off);paired.push(on-off);}
}
const fmt=a=>{
  a.sort((x,y)=>x-y);
  return a.length?['median '+a[Math.floor(a.length*.5)].toFixed(3),'p95 '+a[Math.floor(a.length*.95)].toFixed(3),'mean '+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(3)].join('    '):'unsupported';
};
renderer.setRenderTarget(null);
surface.dispose();
renderer.render(scene,camera);
const el=document.createElement('pre');
el.style.cssText='position:fixed;inset:10px auto auto 10px;color:white;background:#080c11;padding:24px;font:18px/1.7 monospace';
el.textContent=[ctx.tier+'    '+innerWidth+'x'+innerHeight+'    '+cpu.length+' frames (ms)','combat update   '+fmt(cpu),'range with FX   '+fmt(gpu),'range alone     '+fmt(base),'GPU difference  '+fmt(paired)].join('\n');
document.body.appendChild(el);

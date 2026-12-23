// shot.mjs --query 'only=render,terrain,combat&tier=low&hour=15&res=1280x720' --size 2560x1440
const {ctx}=game, {renderer,scene,camera,world}=ctx;
const combat=game.modules.find(m=>m.name==='combat'), {fx,specialists}=combat;
const render=game.modules.find(m=>m.name==='render'), terrain=game.modules.find(m=>m.name==='terrain');
if (!ctx.draw || !fx.api || !fx.particles.api) throw Error('Shared renderer is not active');
console.log('PLAY real renderer and combat services active');
const x=-261,z=23,y=world.groundHeight(x,z);
const at=(distance,lateral,height=0)=>{
  const east=x+.989*distance+.144*lateral,south=z-.144*distance+.989*lateral;
  return [east,world.groundHeight(east,south)+height,south];
};
camera.position.set(x,y+1.65,z);
camera.fov=47;camera.aspect=16/9;camera.updateProjectionMatrix();
camera.lookAt(x+14,y+1.45,z-2);
ctx.environment.hour=15;ctx.environment.wind=[1.36,0,3.4];
for(let j=0;j<20;j++) await new Promise(requestAnimationFrame);
await renderer.setAnimationLoop(null);
const image=document.createElement('canvas');
image.width=2560;image.height=1440;
image.style.cssText='position:fixed;inset:0;width:100%;height:100%';
const out=image.getContext('2d');
function step() {
  renderer.updateFrame(1/60);
  render.update(1/60,ctx);
  terrain.update(1/60,ctx);
  combat.update(1/60,ctx);
  ctx.draw();
}
for(let i=0;i<4;i++){
  for(const pool of [fx.particles.pool,fx.debris.pool,fx.fires,fx.plumes.slots,specialists.slots])for(const p of pool)p.life=0;
  for(const l of fx.lamps)l.intensity=l.lamp.intensity=0;
  fx.api.render.decals.clear();fx.api.render.snapWeather();
  camera.lookAt(x+14,y+(i===2?4:1.45),z-2);
  for(let j=0;j<5;j++)step();
  if(i<2) combat.handle({type:'explosion',position:at(11,1.6,.14),kind:i===0?'dynamite':'propane',radius:4.6,seed:19});
  if(i===2) {
    fx.ignite(at(27,3),2.8,42,777);fx.ignite(at(55,-18),3.7,42,818);
    for(let j=0;j<147;j++)fx.update(1/12);
  }
  if(i===3){
    combat.panel=()=>({surface:'wood',center:at(4,0,1)});
    combat.handle({type:'panelBreak',building:0,panel:1,point:at(4,0,1.35),impulse:[-.87,1.2,0],seed:2810});
  }
  for(let j=0;j<18;j++)step();
  out.drawImage(renderer.domElement,(i%2)*1280,Math.floor(i/2)*720,1280,720);
}
document.body.appendChild(image);

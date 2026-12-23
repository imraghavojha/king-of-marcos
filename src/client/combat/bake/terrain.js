// shot.mjs ?only=render,terrain,combat&scene=blast. No synthetic lights when render is selected.
const {ctx,THREE:T}=game,combat=game.modules.find(m=>m.name==='combat');
const {renderer,scene,camera,world,params}=ctx;
const x=-261,z=23,y=world.groundHeight(x,z);
const at=(distance,lateral,height=0)=>{
  const east=x+.989*distance+.144*lateral,south=z-.144*distance+.989*lateral;
  return [east,world.groundHeight(east,south)+height,south];
};
const test=params.get('scene')??'blast';
console.log("PLAY post stack",!!ctx.draw,"lights",!!combat.fx.api,"decals",!!combat.fx.particles.api);
const terrain=game.modules.find(m=>m.name==='terrain');
const integrated=game.modules.some(m=>m.name==='render');
camera.position.set(x,y+1.65,z);
camera.lookAt(x+14,y+(test==='column'?4:1.45),z-2);
camera.fov=test==='column'?52:47;camera.updateProjectionMatrix();
if(!integrated) {
  const sun=new T.DirectionalLight(0xffe1bd,2.65);
  sun.position.set(-14,19,12);
  scene.add(sun,new T.HemisphereLight(0xc1d8ef,0x937c59,1.3));
  scene.background=new T.Color(0xabc4ca);
  scene.fog=new T.FogExp2(0xc3cad1,.009);
}
ctx.environment.hour=15;ctx.environment.wind=[1.36,0,3.4];
for(let j=0;j<22;j++)await new Promise(r=>requestAnimationFrame(r));
const fx=combat.fx;
if(test==='column'){
  fx.ignite(at(27,3),2.8,42,777);
  fx.ignite(at(55,-18),3.7,42,818);
  for(let i=0;i<147;i++)fx.update(1/12);
} else if(test==='wood') {
  combat.panel=()=>({surface:'wood',center:at(6,0,1)});
  combat.handle({type:'panelBreak',building:0,panel:1,point:at(6,0,1.35),impulse:[-.87,1.2,0],seed:2810});
} else if(test==='wall') {
  combat.specialists.play('censer',at(9,0,1),at(5,0),127);
  for(let n=-3;n<=3;n++)combat.specialists.play('pavise',at(10,n*1.24),at(2,0),n+4,n+100);
} else combat.handle({type:'explosion',position:at(11,1.6,.14),kind:test==='gas'?'propane':'dynamite',radius:4.6,seed:19});
const time=Number(params.get('t')??.28);
for(let j=0;j<time*60;j++)combat.update(1/60,ctx);
await renderer.setAnimationLoop(null);
terrain.update(0,ctx);
renderer.updateFrame(1/60);
if(ctx.draw)ctx.draw();else renderer.render(scene,camera);
const image=document.createElement('canvas');
image.width=innerWidth;image.height=innerHeight;
image.style.cssText='position:fixed;inset:0;width:100%;height:100%';
image.getContext('2d').drawImage(renderer.domElement,0,0);
document.body.appendChild(image);

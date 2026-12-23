// shot.mjs --query 'only=combat&range=army&pause&light=day' --size 2560x1440
const {ctx}=game, combat=game.modules.find(m=>m.name==='combat');
const {renderer,scene,camera}=ctx;
const {range,fx,specialists}=combat;
await renderer.setAnimationLoop(null);
await new Promise(r=>setTimeout(r,190));
renderer.setSize(960,540,false);
camera.aspect=16/9;camera.updateProjectionMatrix();
const sheet=document.createElement('canvas');
sheet.width=2560;sheet.height=1440;
sheet.style.cssText='position:fixed;inset:0;width:100vw;height:100vh';
const out=sheet.getContext('2d');
const shots=[['siphon',.48],['burst',.24],['censer',1.07],['net',.43],['hook',.36],['grapple',.56],
  ['pavise',.2],['pavise',1.07],['pavise',2.27],['mirror',.13],['snuff',.19],['falcon',.81],
  ['sap',.82],['door',.15],['cover',.24],['looted',.019]];
for(let i=0;i<shots.length;i++) {
  for(const pool of [fx.particles.pool,fx.debris.pool,fx.fires,fx.plumes.slots,specialists.slots])for(const p of pool)p.life=0;
  for(const l of fx.lamps)l.intensity=l.lamp.intensity=0;
  specialists.blind=0;specialists.glare.style.opacity=0;
  const [kind,t]=shots[i];
  range.special(kind);
  for(let j=0;j<Math.ceil(t*60);j++)combat.update(1/60,ctx);
  renderer.updateFrame(1/24);renderer.render(scene,camera);
  const x=i%4*640,y=Math.floor(i/4)*360;
  out.drawImage(renderer.domElement,x,y,640,360);
  if (+specialists.glare.style.opacity>0) {
    out.fillStyle='rgba(255,242,206,'+specialists.glare.style.opacity+')';
    out.fillRect(x,y,640,360);
  }
}
document.body.appendChild(sheet);

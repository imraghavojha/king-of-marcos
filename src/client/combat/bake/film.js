// --size 5120x4320 --query 'only=combat&range=army&pause' . Untile 8x12 at 24 fps.
const {ctx}=game,combat=game.modules.find(m=>m.name==='combat'),{range}=combat;
const {renderer,scene,camera}=ctx;
await renderer.setAnimationLoop(null);
await new Promise(r=>setTimeout(r,150));
const sheet=document.createElement('canvas');
sheet.width=5120;sheet.height=4320;
sheet.style.cssText='position:fixed;inset:0;width:100vw;height:100vh';
const out=sheet.getContext('2d');
renderer.setSize(1280,720,false);
camera.aspect=16/9; camera.updateProjectionMatrix();
for(let i=0;i<96;i++) {
  if(i===0) range.special('pavise');
  if(i===6) range.special('net');
  if(i===14) range.special('falcon');
  if(i===32) range.special('grapple');
  if(i===46) range.special('siphon');
  if(i===68) range.special('burst');
  if(i===74) range.special('door');
  combat.update(1/48,ctx);combat.update(1/48,ctx);
  renderer.updateFrame(1/24);renderer.render(scene,camera);
  out.drawImage(renderer.domElement,i%8*640,Math.floor(i/8)*360,640,360);
}
document.body.appendChild(sheet);

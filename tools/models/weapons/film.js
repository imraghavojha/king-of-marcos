// shot.mjs --size 5120x3240 --query "only=combat&range=action&pause&light=day"
// One contact sheet of 72 consecutive 24fps frames. Unpack with ffmpeg untile=8x9.
const {ctx,THREE:T}=game;
const combat=game.modules.find(m=>m.name==='combat'),range=combat.range;
const {renderer,scene,camera}=ctx;
await renderer.setAnimationLoop(null);
const night=ctx.params.get('light')==='night',rain=ctx.params.get('light')==='rain';
await new Promise(r=>setTimeout(r,160));
const sheet=document.createElement('canvas');
sheet.width=5120;sheet.height=3240;
sheet.style.cssText='position:fixed;inset:0;width:100vw;height:100vh';
const out=sheet.getContext('2d');
renderer.setSize(1280,720,false);
camera.aspect=16/9;
camera.updateProjectionMatrix();
range.auto=false;
if (night) camera.lookAt(0,6.95,-26);
if (rain) range.player.weapon='pumpShotgun';
for(let i=0;i<72;i++) {
  if(night) {
    if(i===2||i===19||i===38||i===54) combat.handle({type:'explosion',kind:'firework',seed:12891+i*57,
      position:[Math.sin(i*.3)*10,8+(i%5),-35-i%11],radius:4});
    if(i===5) range.volley();
  } else {
    if(i===1) range.volley();
    if([4,29,54].includes(i) || (!rain && i%6===2)) range.fire();
    if(i===18) range.breakWall();
    if(i===31) range.blast(rain?1:2);
    if(i===47) combat.handle({type:'explosion',kind:'boulder',position:[-3,.15,-6.1],radius:4.1,seed:19});
    if(i===61) combat.handle({type:'impact',surface:'wood',position:[-.09,1.27,-5.2],normal:[0,0,1],energy:95,seed:161});
  }
  combat.update(1/48,ctx);
  combat.update(1/48,ctx);
  renderer.render(scene,camera);
  out.drawImage(renderer.domElement,i%8*640,Math.floor(i/8)*360,640,360);
}
document.body.appendChild(sheet);

// Freeze an action frame for shot.mjs. Use only=combat&range=action&pause.
const {ctx}=game,combat=game.modules.find(m=>m.name==='combat');
const {renderer,scene,camera}=ctx,range=combat.range;
await renderer.setAnimationLoop(null);
await new Promise(r=>setTimeout(r,140));
range.auto=false;
const night=ctx.params.get('light')==='night',rain=ctx.params.get('light')==='rain';
if(night) camera.lookAt(0,6.95,-26);
if(rain) range.player.weapon='pumpShotgun';
for(let i=0;i<72;i++) {
  if(night) {
    if(i===1||i===19||i===38||i===54) combat.handle({type:'explosion',kind:'firework',seed:12891+i*57,
      position:[Math.sin(i*.3)*10,8+(i%5),-35-i%11],radius:4});
  } else {
    if(i===2) range.volley();
    if(i===49) range.breakWall();
    if(i===54) range.blast(rain?1:2);
    if(i===44||i===58||(!rain && i===71)) range.fire();
  }
  combat.update(1/60,ctx);
}
renderer.render(scene,camera);
const image=document.createElement('canvas');
image.width=innerWidth;image.height=innerHeight;
image.style.cssText='position:fixed;inset:0;width:100%;height:100%';
image.getContext('2d').drawImage(renderer.domElement,0,0);
document.body.appendChild(image);

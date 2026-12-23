// Browser evaluation for shot.mjs at 2400x1080, only=combat&range=inspect&pause.
const {ctx,THREE:T}=game;
const combat=game.modules.find(m=>m.name==='combat'), range=combat.range;
const {renderer,scene,camera}=ctx;
await renderer.setAnimationLoop(null);
await new Promise(r=>setTimeout(r,150));
const sheet=document.createElement('canvas');
sheet.width=2400; sheet.height=1080;
sheet.style.cssText='position:fixed;inset:0;width:100vw;height:100vh';
const out=sheet.getContext('2d');
renderer.setSize(960,540,false);
camera.aspect=16/9;
camera.updateProjectionMatrix();
const model= combat.rigs.get(0);
range.auto=false;
const box=new T.Box3(),centre=new T.Vector3(),size=new T.Vector3();
const weapons=Object.keys(model.models);
for(let i=0;i<weapons.length;i++) {
  const id=weapons[i];
  range.player.weapon=id;
  combat.update(.016,ctx);
  box.setFromObject(model.root,true);
  box.getCenter(centre);box.getSize(size);
  const dist=Math.max(size.z*1.17,size.y*1.93);
  camera.position.copy(centre).add(new T.Vector3(.97,.18,.244).multiplyScalar(dist));
  camera.lookAt(centre);
  renderer.render(scene,camera);
  out.drawImage(renderer.domElement,i%5*480,Math.floor(i/5)*270,480,270);
}
document.body.appendChild(sheet);

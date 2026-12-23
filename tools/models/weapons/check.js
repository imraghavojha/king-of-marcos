// shot.mjs --size 2560x3312 --query "only=combat&range=inspect&pause&light=day"
// Exercise and render each frame. Keep five samples from each sequence for review.
const {ctx,THREE:T}=game, combat=game.modules.find(m=>m.name==='combat');
const {renderer,scene,camera}=ctx;
const {range,fx}=combat;
const {WEAPON_STATS}=await import('/src/shared/weapons.ts');
const {WEAPONS,SURFACES}=await import('/src/shared/constants.ts');
const rig=combat.rigs.get(0);
await renderer.setAnimationLoop(null);
await new Promise(r=>setTimeout(r,100));
renderer.setSize(384,216,false);
renderer.shadowMap.enabled=false;
const sheet=document.createElement('canvas');
sheet.width=2560;sheet.height=3312;
sheet.style.cssText='position:fixed;inset:0;width:100vw;height:100vh';
const out=sheet.getContext('2d');
camera.aspect=16/9;
camera.updateProjectionMatrix();
let index=0;
function step(sample) {
  combat.update(1/30,ctx);
  renderer.render(scene,camera);
  if(sample) {
    out.drawImage(renderer.domElement,index%10*256,Math.floor(index/10)*144,256,144);
    index++;
  }
  const m=rig.root.matrixWorld.elements;
  if(m.some(n=>!Number.isFinite(n))) throw Error('Invalid weapon transform');
}
function clear(){
  for(const p of fx.particles.pool) p.life=0;
  for(const p of fx.debris.pool) p.life=0;
  for(const fire of fx.fires) fire.life=0;
  for(const p of fx.lamps) p.intensity=0;
  fx.particles.marks.mesh.visible=false;
  fx.particles.markIndex=fx.particles.markCount=0;
}
const box=new T.Box3(),centre=new T.Vector3(),size=new T.Vector3();
for(const id of WEAPONS) {
  clear();
  range.player.weapon=id;
  range.player.ammo=0;
  range.player.reloading=false;
  combat.update(0,ctx);
  const model=rig.models[id];
  for(const socket of ['right','muzzle','port','sight','magazine']) {
    if (!model.getObjectByName(socket)) throw Error(id+' missing '+socket);
  }
  box.setFromObject(rig.root,true);
  box.getCenter(centre);box.getSize(size);
  const dist=Math.max(size.z*1.44,size.y*2.31,.55);
  camera.position.copy(centre).add(new T.Vector3(.85,.24,.48).multiplyScalar(dist));
  camera.lookAt(centre);
  range.fire();
  const reload=WEAPON_STATS[id].reload;
  const frames=Math.max(12,reload.reduce((n,s)=>n+s.ticks,0));
  const samples=[0,4,14,14+Math.floor(frames*.43),14+Math.floor(frames*.85)];
  for (let i=0;i<15+frames;i++) {
    range.player.reloading=i>=14;
    step(samples.includes(i));
  }
}
rig.parent.visible=false;
range.player.stance='dead';
range.player.reloading=false;
camera.position.set(.31,1.6,-2.6);
camera.lookAt(0,1.23,-5.31);
const pos=[0,1.23,-5.31];
for(const surface of SURFACES) {
  clear();
  combat.handle({type:'impact',surface,position:pos,normal:[0,0,1],energy:124,seed:index*4157});
  for(let f=0;f<24;f++) step([0,2,5,10,20].includes(f));
}
camera.position.set(.45,1.73,5);
camera.fov=51; camera.updateProjectionMatrix();
for(let i=0;i<6;i++) {
  clear();
  camera.lookAt(0,i===5?7:1.9,-12);
  range.blast(i);
  for(let f=0;f<70;f++) step([0,3,9,21,58].includes(f));
}
if(index!==230) throw Error('Incomplete review sequence: '+index);
const props=await combat.props();
const prop=new T.Object3D();
prop.position.set(0,3,-2);
scene.add(prop);
if(!props.release(prop,[.1,.1,.1],[1,1,1],[2,3,4])) throw Error('Rapier pool full');
for(let i=0;i<180;i++) props.update(1/60);
if (!(prop.position.y>.06 && prop.position.y<.2)) throw Error('Ground collision: '+prop.position.y);
document.body.appendChild(sheet);

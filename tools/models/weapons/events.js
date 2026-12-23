// Non-range smoke test. Supply ?only=combat, so no synthetic range is mounted.
const {ctx,THREE:T}=game,combat=game.modules.find(m=>m.name==='combat');
await ctx.renderer.setAnimationLoop(null);
if(combat.range) throw Error('Expected simulation event path');
const {WEAPONS}=await import('/src/shared/constants.ts');
const player={id:ctx.transport.playerId,weapon:'pistol',position:[0,0,0],velocity:[0,0,0],yaw:0,pitch:0,stance:'stand',
  reloading:false,ammo:8,reserve:34,aiming:true,vehicle:null};
ctx.snapshot={tick:0,players:[player],vehicles:[],soldiers:{count:0}};
const mount=new T.Group();mount.name='weaponMount:'+player.id;
mount.position.set(.3,1.41,-.6);
ctx.scene.add(mount,new T.HemisphereLight(0xffffff,0x807060,2));
ctx.camera.position.set(.62,1.59,.36);
ctx.camera.lookAt(0,1.3,-5);
let cues=0;
combat.cues.add(()=>cues++);
const origin=[.2,1.4,-.6],direction=[0,0,-1],position=[0,1.3,-4];
const pool=combat.fx.particles.pool;
for(let i=0;i<WEAPONS.length;i++) {
  player.weapon=WEAPONS[i];
  combat.update(.016,ctx);
  combat.events([{type:'shot',shooter:player.id,weapon:player.weapon,origin,direction,seed:i+70},
    {type:'soldierHit',position,soldier:12,part:'torso',armor:'none',impulse:direction}]);
  for(let j=0;j<8;j++) combat.update(.016,ctx);
}
if (cues!==WEAPONS.length) throw Error('Lost hit cues');
if(pool!==combat.fx.particles.pool || pool.length!==2100) throw Error('Pool resized');
combat.events([{type:'playerHurt',player:player.id,amount:30,from:[5,1,0]}]);
combat.update(.016,ctx);
if(+combat.edge.style.opacity<.2) throw Error('Missing damage feedback');
combat.panel=()=>({center:position,surface:'wood'});
combat.events([{type:'collapse',building:0,panels:[0,1],seed:6}]);
combat.update(.016,ctx);
ctx.renderer.render(ctx.scene,ctx.camera);

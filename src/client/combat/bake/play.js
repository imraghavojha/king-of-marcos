// Live worker simulation. Run with ?only=render,terrain,combat&play&mission=yard&debug=bodies
const {ctx,input}=game;
const combat=game.modules.find(m=>m.name==='combat');
let shots=0;
combat.fx.reports.add((e,sig,enemy)=>{if(!enemy && e.weapon==='carbine')shots++;});
const frame=()=>new Promise(requestAnimationFrame);
for(let i=0;i<60&&!ctx.local;i++)await frame();
if(!ctx.local || combat.range)throw Error('Missing live player');
input.select(3);input.press(2);
for(let i=0;i<30;i++)await frame();
input.press(1);
for(let i=0;i<42;i++)await frame();
if(shots<1)throw Error('No gun report from live simulation');
const root=combat.rigs.get(ctx.transport.playerId).root;
if(root.children[0].name!=='carbine')throw Error('Incorrect active rig');
const muzzle=root.getObjectByName('muzzle').getWorldPosition(new game.THREE.Vector3());
if(muzzle.distanceTo(new game.THREE.Vector3(...ctx.local.position))>2.7)throw Error('Gun lost local player');
console.log('PLAY combat',shots,'shots, active post stack',!!ctx.draw);

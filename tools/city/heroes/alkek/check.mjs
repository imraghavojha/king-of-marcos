// node --experimental-strip-types tools/city/heroes/alkek/check.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { World } from '../../../../src/sim/world.ts';
import { loadCityTile, Structure } from '../../../../src/shared/city-load.ts';
import { HeightField } from '../../../../src/shared/height.ts';
import { stepMovement } from '../../../../src/shared/movement.ts';
import { excavate } from './grade.mjs';
const buffer=(name)=>readFileSync('assets/built/city/'+name).buffer;
const ground=new HeightField(buffer('ground/height.bin'));
for(const slug of ['alkek','lbj-center','lbj-garage']) {
  const read=name=>JSON.parse(readFileSync('tools/city/heroes/'+slug+'/'+name+'.json'));
  const info=read('hero'), {routes}=read('fixtures');
  const building=loadCityTile(buffer('buildings/heroes/'+slug+'.panels')).buildings[0];
  const props=read('fixtures'),panels=building.panels;
  for(const key of ['surfaces','furniture','shelves','panes','rails']){
    for(const [owner] of props[key])assert.ok(panels[owner],slug+' orphaned '+key+' '+owner);
  }
  for(const [id,x,y,z,w] of props.shelves){
    const p=panels[id];
    assert.ok(Math.hypot(p.center[0]-x,p.center[1]-y-1.11,p.center[2]-z)<.005,'stale shelf index');
    assert.ok(Math.abs(2*p.half[0]-w)<.004);
  }
  for(const p of panels)if(p.kind==='stair')assert.ok(Math.abs(p.pitch)<38*Math.PI/180);
  for(const p of panels)if(p.opening&&p.opening[1]<.01-p.half[1]&&p.opening[3]-p.opening[1]>2){
    assert.ok(p.opening[2]-p.opening[0]>=1,'narrow doorway');
  }
  for(const [x,y,z,power,r] of props.lights)assert.ok([x,y,z,power,r].every(Number.isFinite)&&power>0&&r>0);
  const probes=readFileSync('tools/city/heroes/'+slug+'/indirect.bin');
  assert.equal(probes.readUInt32LE(0),0x42504d4b);
  assert.equal(probes.length,44+24*probes.readUInt32LE(8)*probes.readUInt32LE(12)*probes.readUInt32LE(16));
  const world=new World([building],ground);
  if(!process.argv.includes('--raw')) excavate(ground,info);
  const walls=building.panels.flatMap((p,i)=>p.kind==='wall'?[i]:[]);
  const worst=Math.max(...walls.map(i=>new Structure(building).remove([i]).length));
  if(worst>=building.panels.length/3)throw Error(slug+' loses a third of the structure to one wall');
  console.log(slug,'worst wall takes down',worst,'more panels');
  if(slug==='lbj-garage'){
    const [X,,Z]=info.origin,c=Math.cos(info.yaw),s=Math.sin(info.yaw);
    let last=0,maxRise=0;
    for(let i=0;i<96;i++){
      const u=44-i*.25,v=-8.6;
      const x=X+c*u-s*v,z=Z-s*u-c*v,y=world.groundHeight(x,z,16);
      if(i)maxRise=Math.max(maxRise,Math.abs(y-last));
      last=y;
      if(world.blocked(x,y,z,1.95,12))throw Error('Siege tower clearance at '+[x,y,z]);
    }
    console.log('Siege tower, 3.9 m wide x 12 m tall. Largest rise per 25 cm',maxRise.toFixed(3));
  }
  let failed=0;
  for(const [label,route] of routes) {
    let bad='';
    for (const points of [route,route.slice().reverse()]) {
      let player={position:points[0].slice(),velocity:[0,0,0],stance:'stand',vehicle:null};
      for(let j=1;j<points.length;j++){
        const [x,h,z]=points[j-1], [a,b,c]=points[j],d=Math.hypot(a-x,c-z);
        const n=Math.ceil(d/.09);
        for(let i=0;i<=n;i++){
          let t=i/n,u=x+(a-x)*t,v=z+(c-z)*t,y=h+(b-h)*t;
          let top=world.groundHeight(u,v,y+.37);
          if (world.blocked(u,top,v,.33,1.74)||Math.abs(y-top)>.12) {
            const hit=world.nearby(u,v).find(k=>{
              if(world.hp[k]<=0)return false;
              const temp=world.hp[k];world.hp[k]=0;const free=!world.blocked(u,top,v,.33,1.74);world.hp[k]=temp;return free;
            });
            bad ||= 'soldier '+[u,y,v,top].map(n=>n.toFixed(2))+' panel '+hit;break;
          }
        }
        for(let k=0;k<35+d*12;k++){
          let [u,,v]=player.position;
          if(Math.hypot(a-u,c-v)<.18)break;
          player=stepMovement(player,{seq:k,buttons:0,moveX:0,moveY:1,yaw:Math.atan2(u-a,v-c),pitch:0},world);
        }
        if(Math.hypot(a-player.position[0],c-player.position[2])>.24||Math.abs(b-player.position[1])>.4) {
          bad ||= 'player '+player.position.map(n=>n.toFixed(2))+' expected '+points[j];break;
        }
      }
    }
    if(bad){failed++;console.log(label,route[0],bad);}
  }
  console.log(slug,routes.length-failed,'/',routes.length);
  if(failed)process.exitCode=1;
}

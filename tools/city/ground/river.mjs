// Probe the real solo/server tick against an idle player and a passive soldier.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SnapshotEncoder,SnapshotDecoder,WorldFrame} from '../../../src/shared/codec.ts';
import {Game} from '../../../src/sim/index.ts';
import {stepMovement} from '../../../src/shared/movement.ts';
import {loadHeight,GROUND_PATH,sewellStage} from '../../../src/shared/height.ts';

const h=loadHeight(readFileSync('assets/built/'+GROUND_PATH).buffer);
const z=96;
const start=[468,h.heightAt(468,z,'ground'),z];
const other=[474,h.heightAt(474,z,'ground'),z];
const g=new Game({mission:'07-high-water',seed:37,players:[{id:0,character:'raghav',name:'test'}]},{
  ground:h,capacity:4,mission:{id:'07-high-water',start,areas:{},objectives:[],
    setup:[{spawn:{unit:'levy',at:other,passive:true}}]}
});
const encoder=new SnapshotEncoder(3),decoder=new SnapshotDecoder(3),frame=new WorldFrame();
const stage=(tick,release)=>{
  const target=sewellStage({...h.flood},tick,release);
  g.runtime.act({flood:target});
  assert.deepEqual(h.flood,target);
};
let maxWireError=0;
const player=g.s.players[0],army=g.s.army.view;
const speed=()=>Math.abs(stepMovement(player,{seq:1,buttons:0,moveX:1,moveY:0,weaponSlot:0,yaw:0,pitch:0},g.world).velocity[0]);
stage(0,null);
const dry=speed();
assert.equal(h.waterDepth(start[0],z),0);
stage(620,0);
const wet=speed();
assert.ok(Math.abs(wet/dry-.45)<1e-6);
const depth=g.world.waterHeight(start[0],z)-player.position[1];
assert.equal(depth,h.waterDepth(start[0],z));
assert.ok(depth>.6);
let peak=0,soldierPeak=0,count=0,maxError=0;
for(let tick=0;tick<=620;tick++){
  stage(tick,0);
  const f=h.flood;
  // Independently evaluate the two GPU vertex rows and their interpolant.
  function row(u){
    const idx=(u-h.fine.z)/2*h.fine.width+(468-h.fine.x)/2;
    const t=Math.min(1,Math.max(0,(u-f.frontZ+4)/8));
    return Math.fround(h.water[idx]*.01+4*t*(1-t)*f.crest-t*f.drawdown);
  }
  for(let i=80;i<104;i+=.25){
    const lo=2*Math.floor(i/2),w=(i-lo)/2;
    const y=(1-w)*row(lo)+w*row(lo+2);
    maxError=Math.max(maxError,Math.abs(y-h.waterLevel(468,i)));
    count++;
  }
  const push=h.wavePush(...start);
  soldierPeak=Math.max(soldierPeak,h.wavePush(...other));
  assert.equal(h.wavePush(468,-39,z),0);
  assert.equal(h.wavePush(320,-50,z),0);
  peak=Math.max(peak,push);
  const {snapshot}=g.tick();
  assert.deepEqual(snapshot.flood,h.flood);
  if(tick%15===0){
    frame.update(snapshot);
    const bytes=encoder.encode(frame,{tolerance:new Float32Array(1).fill(.04),budget:10000,events:[],ref:[0,0,0],stamp:7,echo:null});
    const restored=decoder.decode(bytes).world.flood;
    assert.ok(restored);
    encoder.acknowledge(decoder.ack);
    for(const k of Object.keys(f))maxWireError=Math.max(maxWireError,Math.abs(restored[k]-f[k]));
  }
}
assert.ok(maxError<.00001);
assert.ok(peak>5.9&&soldierPeak>5.9);
assert.equal(h.wavePush(...start),0);
const playerDz=player.position[2]-z,soldierDz=army.z[0]-z;
assert.ok(playerDz>1&&soldierDz>1);
assert.ok(Math.abs(playerDz-soldierDz)<.005);
assert.ok(maxWireError<.001);
const checkpoint=g.save(),saved={...h.flood};
stage(0,null);
g.restore(checkpoint);
assert.deepEqual(h.flood,saved);
console.log(JSON.stringify({samples:count,maxWireError,depth,firstTickDry:dry,firstTickWet:wet,maxStageErrorM:maxError,
  peakSharedDriftMps:peak,soldierPeak,actualPlayerDz:playerDz,actualSoldierDz:soldierDz},null,2));

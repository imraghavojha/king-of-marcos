import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { cutGround } from '../../../src/shared/city-load.ts';
import { GROUND_PATH, STRIDE, loadHeight, solidKinds } from '../../../src/shared/height.ts';

const bytes=readFileSync('assets/built/'+GROUND_PATH);
const h=loadHeight(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));

test('ground binary validates its length',()=>{
  assert.throws(()=>loadHeight(bytes.buffer.slice(0,128)),/Invalid/);
});
test('the survey origin is Old Main and the skirt returns finite heights',()=>{
  // The interior build can cut below the Old Main floor after ground
  // compilation. Accept precisely that cut or the original survey datum.
  const index='assets/built/city/buildings/index.json';
  const fine={x:0,z:0,width:1,height:1,step:2,values:new Int16Array(1)};
  if(existsSync(index))cutGround({fine},JSON.parse(readFileSync(index,'utf8')).cuts);
  const origin=h.heightAt(0,0);
  assert.ok(Math.abs(origin)<.01||origin===fine.values[0]/100);
  for(const [x,z] of [[-5560,3400],[7234,100],[0,-9100],[0,4528]])
    assert.ok(Number.isFinite(h.terrainHeight(x,z)));
});
test('I-35 and Loop 82 support simultaneous upper and lower traffic',()=>{
  for(const [x,z] of [[2546.8,-415.9],[1223.04,-323.71]]){
    const y=h.heightAt(x,z,'ground');
    const deck=h.heightAt(x,z);
    assert.ok(deck-y>4.5,'expected clearance at '+x+','+z+' was '+(deck-y));
    assert.equal(h.heightAt(x,z,y),y);
    assert.equal(h.heightAt(x,z,deck),deck);
    assert.equal(h.surfaceAt(x,z,'top'),'asphalt');
    assert.ok(h.slopeAt(x,z,'top')<.12);
  }
});
test('Sewell Park drains, crests and refills independently of Spring Lake',()=>{
  const stage=h.waterLevel(465,64),bed=h.terrainHeight(465,64);
  const lake=h.waterLevel(511,-196);
  assert.ok(Number.isFinite(lake)&&stage-bed>.55);
  Object.assign(h.flood,{drawdown:3,frontZ:40,crest:2});
  assert.equal(h.waterDepth(465,64),0);
  h.flood.frontZ=64;
  assert.ok(h.waterLevel(465,64)>stage);
  h.flood.frontZ=120;
  assert.equal(h.waterLevel(465,64),stage);
  assert.equal(h.waterLevel(511,-196),lake);
  assert.equal(h.terrainHeight(465,64),bed);
  Object.assign(h.flood,{drawdown:0,frontZ:0,crest:0});
});
test('all collision categories are present and have positive thickness',()=>{
  const counts=new Uint32Array(solidKinds.length);
  for(let i=0;i<h.solids.length;i+=STRIDE){
    counts[h.solids[i+13]]++;
    assert.ok(h.solids[i+12]>0);
  }
  assert.ok(counts.every(n=>n>0));
});
test('quarter metre material runs agree with the two metre far texture',()=>{
  const g=h.fine;
  for(let i=0;i<h.cover.length;i+=97)
    assert.equal(h.materialAt(g.x+(i%g.width)*2,g.z+Math.floor(i/g.width)*2),h.cover[i]);
});

test('a shot from below the interstate hits an underside with downward normal',async()=>{
  const {groundRay}=await import('../../../src/client/world/terrain/raycast.ts');
  const cast=groundRay(h);
  const x=2546.8,z=-415.9,eye=h.heightAt(x,z,'ground')+1.68;
  const hit=cast([x,eye,z],[0,1,0],30);
  assert.ok(hit&&hit.normal[1]<-.9&&hit.distance>1.2);
  assert.equal(cast([x,eye,z],[0,1,0],1),null);
  assert.equal(cast([465,-38,64],[0,-1,0],15)?.surface,'water');
});

test('scan arrays have complete mip chains and the fallback expands every layer',async()=>{
  const {expand512}=await import('../../../src/client/world/terrain/fallback.ts');
  for(const name of ['colour','relief']){
    const bytes=readFileSync('assets/built/city/ground/'+name+'.bc7');
    let size=0;
    for(let n=1024;n>=1;n>>=1)size+=Math.max(n,4)**2*12;
    assert.equal(bytes.length,size);
    const raw=expand512(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),12);
    assert.equal(raw.length,512*512*4*12);
    for(let i=0;i<12;i++){
      const layer=raw.subarray(i*512*512*4,(i+1)*512*512*4);
      let sum=0,squares=0;
      for(let k=0;k<layer.length;k+=4){
        sum+=layer[k];squares+=layer[k]**2;
      }
      const mean=sum/(512*512);
      assert.ok(mean>25&&mean<224&&squares/(512*512)-mean**2>6,name+' layer '+i);
    }
  }
});

test('vegetation can reject paving on both sides of the widened Quad',()=>{
  assert.equal(h.surfaceAt(-261,23,'ground'),'brick');
  assert.equal(h.surfaceAt(-261,21,'ground'),'brick');
  assert.equal(h.surfaceAt(-187,684,'ground'),'asphalt');
  assert.equal(h.surfaceAt(-188,697,'ground'),'concrete');
});

test('north, west and south shopfronts and the traced drive-through are paved',()=>{
  for(const [x,z] of [[-159,663],[-253,722],[-155,789]])
    assert.equal(h.surfaceAt(x,z,'ground'),'concrete');
  assert.equal(h.surfaceAt(2641,-357,'ground'),'asphalt');
  assert.equal(h.surfaceAt(-184.5,673.72,'ground'),'foliage');
});

test('blades reference real masts and unit road directions',()=>{
  const props=new Float32Array(readFileSync('assets/built/city/ground/props.bin').buffer);
  const signs=JSON.parse(readFileSync('assets/built/city/ground/blades.json','utf8'));
  assert.equal(signs.length,props.filter((v,i)=>i%8===5&&v===0).length);
  const labels=new Set<string>();
  for(const {prop,roads,id} of signs){
    assert.equal(props[prop*8+5],0);
    assert.ok(roads.length>0&&roads.length<=2);
    for(const [name,u,v] of roads){
      assert.ok(name.length&&Math.abs(Math.hypot(u,v)-1)<1e-5);
      labels.add(name);
    }
    if(id==='n151490615')assert.deepEqual(roads.map(([name]:[string])=>name),['Aquarena Springs Drive','Eastwood Street']);
  }
  assert.ok(Math.ceil(labels.size/3)*48<=4096);
});

test('winter rye occupies less than a tenth of open turf and no tree crowns',()=>{
  let green=0,open=0;
  for(const id of h.cover){
    if(id===1)green++;
    if(id===0||id===1||id===5)open++;
  }
  assert.ok(green>0&&green/open<.1);
  const g=h.fine;
  const trees=JSON.parse(readFileSync('data/geo/trees.json','utf8'));
  for(const {x,z,radius} of trees){
    const i0=Math.max(0,Math.ceil((x-radius-g.x)/g.step));
    const j0=Math.max(0,Math.ceil((z-radius-g.z)/g.step));
    const i1=Math.min(g.width-1,Math.floor((x+radius-g.x)/g.step));
    const j1=Math.min(g.height-1,Math.floor((z+radius-g.z)/g.step));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      if(h.cover[j*g.width+i]===1)
        assert.ok(Math.hypot(g.x+i*g.step-x,g.z+j*g.step-z)>radius);
    }
  }
});

test('the four-lane portion of West Sessom has paved shoulders beyond both outer lanes',()=>{
  const roads=JSON.parse(readFileSync('data/geo/roads.json','utf8')).roads;
  let count=0;
  for(const r of roads){
    if(r.name!=='West Sessom Drive'||r.lanes!==4)continue;
    const a=r.points;
    for(let j=1;j<a.length-1;j++){
      const [x,,z]=a[j];
      const u=a[j+1][0]-a[j-1][0],v=a[j+1][2]-a[j-1][2],len=Math.hypot(u,v);
      for(const d of [-6.29,6.29]){
        assert.equal(h.materialAt(x-v*d/len,z+u*d/len),8);
        count++;
      }
    }
  }
  assert.ok(count>300);
});

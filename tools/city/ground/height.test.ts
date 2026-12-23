import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GROUND_PATH, STRIDE, loadHeight, solidKinds } from '../../../src/shared/height.ts';

const bytes=readFileSync('assets/built/'+GROUND_PATH);
const h=loadHeight(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));

test('ground binary validates its length',()=>{
  assert.throws(()=>loadHeight(bytes.buffer.slice(0,128)),/Invalid/);
});
test('the survey origin is Old Main and the skirt returns finite heights',()=>{
  assert.ok(Math.abs(h.heightAt(0,0))<.1);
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

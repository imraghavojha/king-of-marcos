import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Stepper } from '../../src/client/core/predict.ts';
import { nextUpload, releaseBytes } from '../../src/client/core/bytes.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { heightPacking } from '../../src/shared/height-pack.ts';
import { columns } from '../../src/shared/columns.ts';
import { loadHeight } from '../../src/shared/height.ts';
import { loadCityTile } from '../../src/shared/city-load.ts';

test('background upgrades take distinct display frames and never detach shared buffers', async () => {
  const callbacks = [], order = [];
  globalThis.requestAnimationFrame = fn => callbacks.push(fn);
  try {
    const pending = [1,2,3,4].map(i=>nextUpload().then(()=>order.push(i)));
    for (let i=0; i<4; i++) {
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(callbacks.length,1);
      assert.equal(order.length,i);
      callbacks.shift()();
    }
    await Promise.all(pending);
    assert.deepEqual(order,[1,2,3,4]);
  } finally { delete globalThis.requestAnimationFrame; }
  const shared = new SharedArrayBuffer(65536), own = new ArrayBuffer(65536);
  releaseBytes(shared); releaseBytes(own);
  assert.equal(shared.byteLength,65536);
  if (own.transfer) assert.equal(own.byteLength,0);
});

test('a late frame can advance eight cheap ticks without losing time', () => {
  const s = new Stepper();
  let ticks = 0;
  assert.equal(s.catchUp(TICK_DT*8,0,()=>ticks++,()=>0),false);
  assert.equal(ticks,8);
  s.catchUp(TICK_DT*200,0,()=>ticks++,()=>0);
  assert.equal(ticks,16);
  assert.ok(s.alpha >= 0 && s.alpha < 1);
});

test('the worker queue stays bounded under sustained load and recovers', () => {
  const s = new Stepper();
  let flight = 0, skips = 0, worst = 0, draws = 0, last = false;
  for(let i=0;i<600;i++){
    if(i%4===0 && flight)flight--;
    const skipped=s.catchUp(1/60,flight,()=>flight++,()=>0);
    assert.ok(!last || !skipped);
    if (skipped) skips++; else draws++;
    worst=Math.max(worst,flight);
    last=skipped;
  }
  assert.equal(worst,8);
  assert.ok(skips > 0 && draws >= 300);
  let caught=0;
  s.catchUp(0,0,()=>caught++,()=>0);
  assert.equal(caught,8);
  assert.equal(s.catchUp(0,0,()=>caught++,()=>0),false);
});

test('an expensive step yields the view before another catch-up step', () => {
  const s = new Stepper();
  let now = 0, ticks = 0;
  const expensive=()=>{ticks++;now+=40;};
  assert.equal(s.catchUp(.2,0,expensive,()=>now),true);
  assert.equal(ticks,1);
  assert.equal(s.catchUp(.04,0,expensive,()=>now),false);
  assert.equal(ticks,2);
  s.catchUp(0,0,()=>ticks++,()=>now);
  assert.equal(ticks,7);
  assert.ok(s.alpha > .19 && s.alpha < .21);
});

const root = process.env.BUILT ?? 'assets/built', dist = process.env.DIST ?? 'refs/perf/dist';
function raw(path){ return readFileSync(root+'/'+path); }
function buffer(bytes,shared=false){
  const out=shared?new SharedArrayBuffer(bytes.length):new ArrayBuffer(bytes.length);
  new Uint8Array(out).set(bytes);
  return out;
}

test('shared ground and tiles decode identically, with independent flood state', () => {
  const bytes=raw('city/ground/height.bin'), encoded=heightPacking(buffer(bytes),false);
  assert.ok(Buffer.from(heightPacking(encoded,true)).equals(bytes),'height byte round trip');
  const shared=buffer(bytes,true),a=loadHeight(shared),b=loadHeight(shared),c=loadHeight(buffer(bytes));
  assert.equal(a.fine.values.buffer,b.fine.values.buffer);
  a.flood.crest=12;
  assert.equal(b.flood.crest,0);
  for(let i=0;i<1000;i++)assert.equal(a.terrainHeight(i*2.6-1000,130-i),c.terrainHeight(i*2.6-1000,130-i));
  const city=JSON.parse(raw('city/buildings/index.json'));
  const tile=raw('city/buildings/tiles/'+city.buildings.find(b=>b.panels).tile+'.bin');
  assert.deepEqual(loadCityTile(buffer(tile,true)).buildings,loadCityTile(buffer(tile)).buildings);
});

test('first-view texture chains and every sound resolve to the exact original bytes', { skip: existsSync(dist+'/packs/manifest.json') ? false : dist+' is not here, it stays on the Mac' }, () => {
  const m=JSON.parse(readFileSync(dist+'/packs/manifest.json'));
  function packed(path){
    const f=m.files[path], block=readFileSync(dist+'/packs/'+m.shards[f.s].id+'.pack').subarray(f.o,f.o+f.n);
    const data=f.z?gunzipSync(block):block;
    if(f.stride)return Buffer.from(columns(buffer(data),f.stride,true));
    return f.heightDelta?Buffer.from(heightPacking(buffer(data),true)):data;
  }
  assert.ok(packed('city/ground/height.bin').equals(raw('city/ground/height.bin')),'Terrain differs from this build. Use the matching BUILT snapshot.');
  for(const file of ['plants','instances']){
    const path='vegetation/'+file+'.bin', unpacked=packed(path);
    const source=raw(path);
    assert.ok(unpacked.equals(m.files[path].stride?gunzipSync(source):source), path);
  }
  for(const k of ['colour','relief','a','b']){
    const folder=k.length===1?'city/buildings/textures/':'city/ground/';
    const preview=packed(folder+'preview/'+k+'.bc7');
    assert.ok(preview.equals(raw(folder+(k.length===1?'low/':'')+k+'.bc7').subarray(-preview.length)), k);
  }
  const original=JSON.parse(raw('audio/sounds.json')), all=raw('audio/sfx.bin');
  const manifest=JSON.parse(packed('audio/sounds.json')), first=packed('audio/sfx.bin'), extra=packed('audio/extra.bin');
  for(const [key,entry] of Object.entries(original.sfx)){
    const next=manifest.sfx[key], bank=next.extra?extra:first;
    for(const [i,[offset,n,seconds]] of entry.v.entries()){
      const [at,bytes,duration]=next.v[i];
      assert.equal(seconds,duration);
      assert.equal(bytes,n);
      assert.ok(bank.subarray(at,at+bytes).equals(all.subarray(offset,offset+n)),key);
    }
  }
});

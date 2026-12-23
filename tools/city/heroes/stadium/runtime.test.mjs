import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import * as THREE from 'three/webgpu';
import {installVenue} from './runtime.mjs';

test('the relay, bank timer, board, damaged bank and blackout work independently',()=>{
  const text=[];
  const fakeCanvas={getContext:()=>({fillText:value=>text.push(value),fillRect(){}})};
  const saved=globalThis.document;
  globalThis.document={createElement:()=>fakeCanvas};
  try{
    const data=JSON.parse(readFileSync(new URL('venue.json',import.meta.url)));
    const lights=[],banks=[],mounted=new Map();
    const add=opt=>{const l={...opt,set(v){Object.assign(this,v)},remove(){this.gone=true}};lights.push(l);return l};
    const render={lights:{add,floodlight(opt){const l=add(opt);banks.push(l);return l}},
      probes:{add:(key,bytes)=>mounted.set(key,bytes),remove:key=>mounted.delete(key)}};
    const ctx={scene:new THREE.Scene()},gone=new Set();
    const probe=new Uint8Array(68).fill(3);
    const venue=installVenue(ctx,THREE,render,data,{probes:[['test',probe.buffer]],standing:i=>!gone.has(i)});
    const signal=part=>venue.events([{type:'mission',phase:'stadium/'+part}]);
    signal('dark');assert.equal(new Uint8Array(mounted.get('test'))[44],0);assert(lights.every(l=>l.flicker||!l.candela));
    signal('relay');assert.equal(new Uint8Array(mounted.get('test'))[44],3);assert(banks.every(l=>l.candela===0));
    signal('floodlights');
    for(let i=1;i<=6;i++){
      venue.update(.84);assert.equal(banks.filter(l=>l.candela>0).length,i);
    }
    assert.equal(banks[5].candela,440000);
    signal('colour');assert.equal(banks[0].color,0xff3042);
    gone.add(data.banks[2].panel);venue.update(7);
    assert.equal(banks[2].candela,0);assert.equal(banks[0].color,0xf2f6ff);
    signal('countdown');venue.update(2.5);assert.equal(text.at(-1),'00:08');
    signal('salvo');assert(text.includes('HAPPY NEW YEAR'));
    venue.dispose();assert.equal(ctx.scene.children.length,0);assert(lights.every(l=>l.gone));assert.equal(mounted.size,0);
  }finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved}
});

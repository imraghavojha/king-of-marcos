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
    for(let i=1;i<=4;i++){
      venue.update(.84);assert.equal(banks.filter(l=>l.candela>0).length,i);
    }
    assert.equal(banks[3].candela,440000);
    signal('colour');assert.equal(banks[0].color,0xff3042);
    gone.add(data.banks[2].panel);venue.update(7);
    assert.equal(banks[2].candela,0);assert.equal(banks[0].color,0xf2f6ff);
    signal('countdown');venue.update(2.5);assert.equal(text.at(-1),'00:08');
    signal('salvo');assert(text.includes('HAPPY NEW YEAR'));
    venue.dispose();assert.equal(ctx.scene.children.length,0);assert(lights.every(l=>l.gone));assert.equal(mounted.size,0);
  }finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved}
});

test('spectacle, glazing and court finish follow the relevant panel mask',()=>{
  const original=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
  try{
    for(const slug of ['stadium','strahan']){
      const data=JSON.parse(readFileSync(new URL('../'+slug+'/venue.json',import.meta.url)));
      const dead=new Set(),ctx={scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),environment:{hour:23,wetness:.74}};
      ctx.camera.position.fromArray(data.origin);
      const add=opt=>({position:new THREE.Vector3(...opt.position),set(v){Object.assign(this,v)},remove(){}});
      const render={lights:{add,floodlight:add},probes:{add(){},remove(){}}};
      const v=installVenue(ctx,THREE,render,data,{standing:id=>!dead.has(id),field:true});
      const panes=ctx.scene.children[0].children.find(o=>o.renderOrder===10&&o.isInstancedMesh);
      assert.equal(panes.count,data.windows.length);
      const matrix=new THREE.Matrix4();
      panes.getMatrixAt(0,matrix);assert(matrix.determinant()>0);
      dead.add(data.windows[0].panel);v.update(.1);
      panes.getMatrixAt(0,matrix);assert.equal(matrix.determinant(),0);
      if(slug==='stadium'){
        v.events([{type:'mission',id:'04-new-year',phase:'stadium/salvo'}]);
        v.update(1.36);
        let trail;
        ctx.scene.traverse(o=>{if(o.renderOrder===23)trail=o});
        assert(trail.visible&&trail.count>800&&trail.count<=2500);
        v.update(5);v.update(.016);assert.equal(trail.visible,false);
      }else{
        let finish;
        ctx.scene.traverse(o=>{if(o.material?.isMeshPhysicalNodeMaterial)finish=o});
        assert(finish?.visible);dead.add(data.court);v.update(.1);assert.equal(finish.visible,false);
      }
      v.dispose();assert.equal(ctx.scene.children.length,0);
    }
  }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
});

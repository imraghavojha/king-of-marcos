import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {loadCityTile,Structure} from '../../../../src/shared/city-load.ts';
import {readMeshes} from '../../../../src/client/world/buildings/mesh-file.ts';
import {NodeIO} from '@gltf-transform/core';
import {fileURLToPath} from 'node:url';
import {selectSet} from './runtime.mjs';
const buffer=file=>new Uint8Array(readFileSync(file)).buffer;
for(const slug of ['stadium','strahan','jowers']){
  const dir=new URL('../'+slug+'/',import.meta.url);
  const data=JSON.parse(readFileSync(new URL('venue.json',dir)));
  const base='assets/built/city/buildings/heroes/'+slug;
  const {buildings:[building]}=loadCityTile(buffer(base+'.panels'));
  const meshes=readMeshes(buffer(base+'.mesh'));
  assert.equal(building.panels.length,data.panels);
  const glb=await new NodeIO().read(fileURLToPath(new URL('model.glb',dir)));
  const panelProps=glb.getRoot().listNodes().map(node=>node.getExtras()).filter(p=>p.panel);
  assert.equal(panelProps.length,data.panels);
  const setName=slug==='stadium'?'tournament':'prison';
  if(data.firstSet!=null)panelProps.forEach(({set},i)=>assert.equal(set===setName,i>=data.firstSet));
  if(slug==='strahan')assert.equal(panelProps.filter(p=>p.set==='bleachers').length,12);
  if(slug==='stadium')assert.equal(data.banks.length,4);
  assert(data.windows.every(w=>w.panel>=0&&w.panel<panelProps.length&&w.w>0&&w.h>0));
  assert(meshes.near.index.length/3<=(slug==='stadium'?150000:60000));
  assert(meshes.inside.index.length/3<=120000);
  const clean=selectSet(data,building,meshes,false);
  assert.equal(clean.building.panels.length,data.firstSet??data.panels);
  for(const [i,p] of clean.building.panels.entries()){
    assert(p.supports.every(k=>k<clean.building.panels.length),'permanent panel supported by set '+i);
    if(p.kind==='stair')assert(Math.abs(p.pitch)*180/Math.PI<=38);
  }
  for(const p of data.volumes){
    const bytes=buffer(new URL(p.file,dir)),header=new Uint32Array(bytes,0,5);
    assert.equal(header[0],0x42504d4b);assert.equal(bytes.byteLength,44+header[2]*header[3]*header[4]*24);
    assert(new Uint16Array(bytes,44).some(v=>v!==0));
  }
  let most=0;
  for(const [i,p] of building.panels.entries())if(p.kind==='wall'){
    const fall=new Structure(building).remove([i]);
    most=Math.max(most,fall.length);
  }
  console.log(slug,'max secondary failures after single wall loss',most,'/',building.panels.length);
  const text=[
    '# '+({stadium:'Stadium and End Zone Complex',strahan:'Strahan and University Events Center',jowers:'Jowers Center'})[slug],
    '', 'World metres, X east, Y up, Z south. Heights are foot levels except where an object or display is named. Service rooms and gameplay paths are estimates.','',
    '| Place | X | Y | Z |','|---|---:|---:|---:|',
    ...data.places.map(([label,p])=>'| '+label+' | '+p.join(' | ')+' |'),
    ...[...data.banks,...data.screens].map(({position:p},i)=>'| '+(i<data.banks.length?'Floodlight':'Display')+' | '+p.join(' | ')+' |'),
    '', '## Model', '',
    'The compiled model has '+building.panels.length+' panels. '+(data.firstSet!=null?'The removable set starts at panel '+data.firstSet+'. ':'')+(data.volumes.length===1?'There is one baked probe volume.':'There are '+data.volumes.length+' baked probe volumes.'),
    '', '| Mesh | Triangles |','|---|---:|',...Object.entries(meshes).map(([key,g])=>'| '+key+' | '+g.index.length/3+' |'),
    '', 'The controller adds '+data.windows.length+' transparent panes at runtime. The mesh counts above exclude controller geometry, animated effects and people.',
    '', 'See [build, runtime and survey notes]('+(slug==='stadium'?'':'../stadium/')+'NOTES.md).',''
  ];
  writeFileSync(new URL('PLACES.md',dir),text.join('\n'));
}

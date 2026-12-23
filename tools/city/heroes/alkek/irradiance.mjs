// Run after hero.ts build. The direct lamps are live. Bake their bounce only.
import {readFileSync,writeFileSync} from 'node:fs';
import {readMeshes} from '../../../../src/client/world/buildings/mesh-file.ts';
import {bakeProbes} from '../../../../src/client/render/bake.ts';
const volumes={
  alkek:[[-439,-3,-10],[-364,32,102],2],
  'lbj-center':[[-607,5,-61],[-471,28,66],2.2],
  'lbj-garage':[[-674,13,-85],[-580,28,9],2],
};
for(const slug of process.argv.length>2?process.argv.slice(2):Object.keys(volumes)){
  const dir='tools/city/heroes/'+slug+'/';
  const {lights}=JSON.parse(readFileSync(dir+'fixtures.json'));
  const {origin}=JSON.parse(readFileSync(dir+'hero.json'));
  const {near,inside}=readMeshes(readFileSync('assets/built/city/buildings/heroes/'+slug+'.mesh').buffer);
  const n=near.index.length+inside.index.length;
  const triangles=new Float32Array(n*3),albedo=new Float32Array(n);
  let i=0;
  for(const mesh of [near,inside])for(const v of mesh.index){
    for(let j=0;j<3;j++){
      triangles[i*3+j]=mesh.position[v*3+j]+origin[j];
      if(i%3===0)albedo[i+j]=(mesh.tint[v*4+j]/255)**2;
    }
    i++;
  }
  const [min,max,spacing]=volumes[slug];
  // Importance sample adjacent luminaires together for the indirect pass.
  const groups=new Map();
  for(const [x,y,z,cd] of lights){
    const key=[Math.floor(x/6),Math.round(y),Math.floor(z/6)].join('/');
    const v=groups.get(key)??[0,0,0,0];
    v[0]+=x*cd;v[1]+=y*cd;v[2]+=z*cd;v[3]+=cd;groups.set(key,v);
  }
  const emitters=Array.from(groups.values(),([x,y,z,cd])=>[x/cd,y/cd,z/cd,cd,8.4]);
  const bytes=await bakeProbes({triangles,albedo,bounds:{min,max},spacing,
    rays:24,bounces:3,sun:null,sky:[45,54,68],
    lights:emitters.map(([x,y,z,candela,radius])=>({position:[x,y,z],candela,radius,color:[1,.966,.916],direction:[0,-1,0],angle:1.36})),
  });
  writeFileSync(dir+'indirect.bin',new Uint8Array(bytes));
  console.log(slug,n/3,'triangles',bytes.byteLength,'bytes');
}

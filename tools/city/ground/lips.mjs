// Probe the strip occupied by the kerb at regular stations, including
// the exposed part of a rolled-down return. The question is whether the
// concrete mask reaches the carriageway when the raised kerb pulls away.
import {readFileSync} from 'node:fs';
import {loadHeight} from '../../../src/shared/height.ts';
const road=JSON.parse(readFileSync('data/geo/roads.json')).roads;
const h=loadHeight(readFileSync(process.argv[2]??'assets/built/city/ground/height.bin').buffer);
const shots=JSON.parse(readFileSync('refs/review/art/CAMERAS.json'));
for(const id of ['R13','R16','R66']){
  const [x,,z]=shots[id].from;
  let samples=0,gaps=0;
  for(const r of road){
    if(!['primary','secondary','tertiary','residential','unclassified','trunk'].includes(r.class)||r.bridge||r.tunnel)continue;
    for(const side of [-1,1]){
      if(!(r.sidewalk==='both'||r.sidewalk===(side>0?'right':'left')||
          r.sidewalk==='unknown'&&['primary','secondary','tertiary'].includes(r.class)))continue;
      const d=side*(r.width*.5+.09);
      for(let i=1;i<r.points.length;i++){
        const [a,,b]=r.points[i-1],[c,,e]=r.points[i];
        const len=Math.hypot(c-a,e-b);
        if(len<.1||Math.hypot(a-x,b-z)>42+len)continue;
        const u=(c-a)/len,v=(e-b)/len;
        for(let t=.125;t<len;t+=.25){
          const p=a+u*t-v*d,q=b+v*t+u*d;
          if(Math.hypot(p-x,q-z)>42)continue;
          samples++;
          if(h.materialAt(p,q)<8)gaps++;
        }
      }
    }
  }
  console.log(id,{samples,gaps});
}

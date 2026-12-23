// Virtual eye-height dolly. Sample each centreline at <= 20 cm, inspect
// heights 1 cm either side of every discontinuity candidate to exclude grade.
import { PerspectiveCamera } from 'three';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { loadHeight, GROUND_PATH } from '../../../src/shared/height.ts';

const h=loadHeight(readFileSync(process.argv[2]??'assets/built/'+GROUND_PATH).buffer);
const {roads}=JSON.parse(readFileSync('data/geo/roads.json'));
const out=process.argv[3]??'refs/shots/terrain';
mkdirSync(out,{recursive:true});
const camera=new PerspectiveCamera(60,16/10,.08,6000);
const counts={}, issues=[], worst={}, byClass={};
let distance=0, frames=0, steps=0,landings=0;
const groundNodes=new Set();
for(const road of roads) if(!road.bridge && road.elevationSource!=='portalEstimate')
  for(const [x,,z] of road.points) groundNodes.add(x+','+z);
for (const r of roads) {
  const seen=new Set();
  function flag(type,x,z,size=0) {
    if (!seen.has(type)) {
      seen.add(type);
      counts[type]=(counts[type]??0)+1;
      byClass[r.class]??={};
      byClass[r.class][type]=(byClass[r.class][type]??0)+1;
    }
    const item={id:r.id,type,x:+x.toFixed(3),z:+z.toFixed(3),size:+size.toFixed(3)};
    if (!worst[type] || worst[type].size<size) worst[type]=item;
    if (issues.at(-1)?.id===r.id && issues.at(-1).type===type && Math.hypot(issues.at(-1).x-x,issues.at(-1).z-z)<1) return;
    issues.push(item);
  }
  let last,prev;
  const layer=r.bridge?'top':r.elevationSource==='portalEstimate'?'tunnel':'ground';
  if(layer!=='ground')for(const [x,,z] of [r.points[0],r.points.at(-1)]){
    if(!groundNodes.has(x+','+z))continue;
    landings++;
    const delta=Math.abs(h.heightAt(x,z,layer)-h.heightAt(x,z,'ground'));
    if(delta>.05)flag('landing',x,z,delta);
  }
  for (let i=1;i<r.points.length;i++) {
    const [ax,,az]=r.points[i-1], [bx,,bz]=r.points[i];
    const len=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.ceil(len/.2));
    distance+=len;
    camera.rotation.y=Math.atan2(ax-bx,az-bz);
    for(let j=i===1?0:1;j<=n;j++){
      const t=j/n,x=ax+t*(bx-ax),z=az+t*(bz-az);
      const at=(x,z)=>h.heightAt(x,z,layer);
      const y=at(x,z), eye=y+1.68;
      frames++;
      camera.position.set(x,eye,z);
      camera.updateMatrixWorld();
      if (!Number.isFinite(camera.matrixWorld.elements[13])) throw new Error('Invalid sample '+r.id);
      let hits=0, deck=false, tunnel=false;
      // Check for structural obstructions at eye height on any route.
      for (const p of h.nearby(x,z)) {
        const k=h.solids[p+13];
        if(k===5||k===8){
          const ceiling=h.solidHeight(p,x,z);
          if(ceiling>eye&&ceiling-h.solids[p+12]<eye)flag('obstruction',x,z,ceiling-y);
        }
        if (k!==0&&k!==1&&k!==2&&k!==3&&k!==7&&k!==9) continue;
        const v=h.solidHeight(p,x,z);
        if (k===0 && v>-Infinity) deck=true;
        if (k===7 && v>-Infinity) tunnel=true;
        if (Math.abs(y-v)<.008) hits++;
      }
      if (hits>1 && j>0 && j<n && Math.abs(h.heightAt(x+.011,z,layer)-y)<.025) {
        let inside=0;
        for (const p of h.nearby(x,z)) {
          if (Math.abs(h.solidHeight(p,x+.011,z+.009)-y)<.008) inside++;
        }
        if (inside>1) flag('overlap',x,z,inside);
      }
      const mat=h.materialAt(x,z);
      if ((r.bridge && !deck || layer==='tunnel' && !tunnel) && j!==0 && j!==n ||
        !r.bridge && !r.tunnel && !(mat===3 || mat>=8&&mat<=13)) flag('gap',x,z);
      if (r.class==='steps') {steps++;continue;}
      if(last){
        if (Math.abs(y-last.y)>.05) {
          let lo=last,hi={x,y,z};
          for(let k=0;k<5;k++){
            const u=(lo.x+hi.x)*.5,v=(lo.z+hi.z)*.5,m={x:u,y:at(u,v),z:v};
            if(Math.abs(m.y-lo.y)>Math.abs(hi.y-m.y))hi=m;else lo=m;
          }
          if(Math.abs(hi.y-lo.y)>.05)flag('step',hi.x,hi.z,Math.abs(hi.y-lo.y));
        }
        if(prev && (y-last.y)*(last.y-prev.y)<0 && Math.min(Math.abs(y-last.y),Math.abs(last.y-prev.y))>.06)
          flag('spike',x,z,Math.abs(y-last.y));
      }
      prev=last; last={x,y,z};
    }
  }
}
const summary={roads:roads.length,distanceKm:distance/1000,frames,landings,stairSamples:steps,affectedRoads:counts,worst,byClass};
console.log(JSON.stringify(summary,null,2));
writeFileSync(out+'/roads.json',JSON.stringify({summary,issues},null,2));

if (issues.length) process.exitCode=1;

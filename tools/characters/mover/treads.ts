// Reads every flight of stairs as it is drawn and writes src/client/characters/mover/flights.ts.
// The simulation knows a flight only as a ramp. Run it again after a building was baked:
//   node tools/characters/mover/treads.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const T=new URL('../../../',import.meta.url).pathname, B=T+'assets/built/city/buildings/';
const { readMeshes } = await import(T+'src/client/world/buildings/mesh-file.ts');
const { loadCityTile } = await import(T+'src/shared/city-load.ts');
const { readLooks } = await import(T+'src/client/world/buildings/look.ts');
const { contextOf } = await import(T+'src/client/world/buildings/facade.ts');
const ab=(f:string)=>{const b=readFileSync(f); return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const index=JSON.parse(readFileSync(B+'index.json','utf8'));
const tiles=[...new Set(index.buildings.map((b:any)=>b.tile))] as string[];
const meshes=new Map<string,any>(); const out:any[]=[];
for (const name of tiles) {
  if (!existsSync(B+'tiles/'+name+'.bin')) continue; const tile=loadCityTile(ab(B+'tiles/'+name+'.bin')), { looks, panels }=readLooks(tile.extra); let at=0;
  for (const [i,b] of tile.buildings.entries()) {
    const next=at+b.panels.length*4, c=contextOf(b,looks[i],panels.slice(at,next)); at=next;
    const st=b.panels.map((p:any,k:number)=>[p,k]).filter(([p]:any)=>p.kind==='stair'); if (!st.length) continue;
    if (!b.hero) continue;
    const slug=c.look.hero; if (!meshes.has(slug)) { meshes.clear(); meshes.set(slug,existsSync(B+'heroes/'+slug+'.mesh') ? readMeshes(ab(B+'heroes/'+slug+'.mesh')) : null); }
    const m=meshes.get(slug), o=c.heroOrigin; if (!m) { console.log('no mesh',slug); continue; }
    for (const [p,k] of st) {
      const s=Math.sin(p.yaw), co=Math.cos(p.yaw), sp=Math.sin(p.pitch), cp=Math.cos(p.pitch), run=p.half[2]*cp, N=Math.round(run*2/.01), prof=new Float32Array(N+20).fill(-9); let tris=0;
      for (const part of ['near','inside']) { const M=m[part]; if (!M?.ranges) continue; const a0=M.ranges[2*k], n=M.ranges[2*k+1];
        for (let t=a0;t<a0+n;t+=3) { const P=[0,1,2].map(q=>{ const j=M.index[t+q]*3, dx=M.position[j]+o[0]-p.center[0], dy=M.position[j+1]+o[1]-p.center[1], dz=M.position[j+2]+o[2]-p.center[2]; return [dx*co-dz*s, dy, dx*s+dz*co]; });
          const e=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]], f=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]], nx=e[1]*f[2]-e[2]*f[1], ny=e[2]*f[0]-e[0]*f[2], nz=e[0]*f[1]-e[1]*f[0], L=Math.hypot(nx,ny,nz); if (Math.abs(ny)<.995*L||L<1e-6) continue; tris++;
          // section with the plane u = u0 (a little off the middle, so that the diagonal does not matter)
          for (const u0 of [.013*p.half[0], .5*p.half[0], -.5*p.half[0]]) { const cut:number[][]=[]; for (let q=0;q<3;q++) { const A=P[q],C=P[(q+1)%3]; if ((A[0]-u0)*(C[0]-u0)<0) { const g=(u0-A[0])/(C[0]-A[0]); cut.push([A[1]+(C[1]-A[1])*g,A[2]+(C[2]-A[2])*g]); } }
            if (cut.length===2) { let [A,C]=cut; if (A[1]>C[1]) [A,C]=[C,A]; for (let g=Math.max(0,Math.ceil((A[1]+run)/.01+5)); g<=Math.min(N+19,(C[1]+run)/.01+5); g++) { const v=(g-5)*.01-run, y=A[0]+(C[0]-A[0])*(v-A[1])/Math.max(1e-6,C[1]-A[1]), ramp=(p.half[1]-v*sp)/cp; if (y>ramp-.35&&y<ramp+.45) prof[g]=Math.max(prof[g],y); } } }
        } }
      // steps of the profile
      const lev:number[][]=[]; for (let g=0;g<prof.length;g++) { if (prof[g]<-8) continue; const v=(g-5)*.01-run, l=lev[lev.length-1]; if (l&&Math.abs(l[2]-prof[g])<.02) { l[1]=v; } else lev.push([v,v,prof[g]]); }
      out.push({slug,id:b.id,k,center:p.center,half:p.half,yaw:p.yaw,pitch:p.pitch,run:2*run,rise:2*p.half[2]*sp,tris,lev:lev.map(l=>l.map(x=>+x.toFixed(3)))});
    } } }
const o=out, shapes:string[]=[], key=new Map<string,number>(), at:Record<string,[number,number][]>={}; let kept=0,max=0;
for(const r of o){ if(Math.abs(r.pitch)<.08) continue; const L=r.lev, n=L.length; if(n<2) continue;
 const R=(L[n-1][2]-L[0][2])/(n-1); // edges between treads
 const xs:number[]=[],ys:number[]=[]; for(let i=1;i<n;i++){xs.push(i);ys.push((L[i][0]+L[i-1][1])/2);} const mx=xs.reduce((a,b)=>a+b)/xs.length,my=ys.reduce((a,b)=>a+b)/ys.length;
 let D=n>2?xs.reduce((a,x,i)=>a+(x-mx)*(ys[i]-my),0)/xs.reduce((a,x)=>a+(x-mx)**2,0):L[0][1]-L[0][0]; const v0=my-D*mx;
 let e=0; for(let i=0;i<n;i++){ e=Math.max(e,Math.abs(L[i][2]-L[0][2]-i*R)); if(i) e=Math.max(e,Math.abs(ys[i-1]-v0-i*D)); } if(e>.03){console.log('skip',r.slug,r.k,e.toFixed(3),n);continue;} max=Math.max(max,e);
 const q=(x:number)=>Math.round(x*200)*5; const s=[n,q(v0),Math.round(D*1000),q(L[0][2]),Math.round(R*1000)].join(); if(!key.has(s)){key.set(s,shapes.length);shapes.push(s);} (at[r.id]??=[]).push([r.k,key.get(s)!]); kept++; }
// panel numbers as differences
const lines=Object.entries(at).map(([id,l])=>`  ${id}: '${l.sort((a,b)=>a[0]-b[0]).map(([k,s],i)=>`${(k-(i?l[i-1][0]:0)).toString(36)}.${s.toString(36)}`).join(' ')}',`);
writeFileSync(T+'src/client/characters/mover/flights.ts',`// Made by tools/characters/mover/treads.ts from the drawn meshes. Do not edit.
/** Every regular flight as it is drawn: how many treads, where the first begins and how deep each is along
 * the panel, how high the first lies over its centre and how much each next one adds. Millimetres. */
export const shapes = '${shapes.join(' ')}';
/** Per building: panel.shape, base 36, each panel counted from the one before. */
export const flights: Record<number, string> = {
${lines.join('\n')}
};
`); console.log('kept',kept,'shapes',shapes.length,'max',max);

import { readFile } from 'node:fs/promises';
import { buildHero } from '/Users/kuldeepojha/.t3/projects/kingofmarcos/tools/city/buildings/hero.ts';
import { loadHeight } from '/Users/kuldeepojha/.t3/projects/kingofmarcos/src/shared/height.ts';
import { World } from '/Users/kuldeepojha/.t3/projects/kingofmarcos/src/sim/world.ts';
import { NodeIO } from '@gltf-transform/core';
const [slug, a, b, n] = process.argv.slice(2), A=a.split(',').map(Number), B=b.split(',').map(Number);
const root='/Users/kuldeepojha/.t3/projects/kingofmarcos/tools/city/heroes/';
const { building, info } = await buildHero(slug, 1);
const names: string[] = []; const scene=(await new NodeIO().read(`${root}${slug}/model.glb`)).getRoot().listScenes()[0];
const walk=(x:any)=>{ if((x.getExtras() as any).panel) names.push(x.getName()); x.listChildren().forEach(walk); }; scene.listChildren().forEach(walk);
const f=await readFile('/tmp/king-of-marcos-campus/assets/built/city/ground/height.bin');
const world=new World([building], loadHeight(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength) as ArrayBuffer));
world.boxes.forEach((q,i)=>{ if(q.panel.kind==='door') world.hp[i]=0; });
const [ox,oy,oz]=info.origin, c=Math.cos(info.yaw), s=Math.sin(info.yaw);
const W=(p:number[])=>[ox+p[0]*c-p[1]*s, oy+p[2], oz-p[0]*s-p[1]*c];
let y=W(A)[1]; const N=Number(n??20);
for(let i=0;i<=N;i++){ const l=[0,1,2].map(k=>A[k]+(B[k]-A[k])*i/N), p=W(l); const g=world.groundHeight(p[0],p[2],y+0.39);
  const who:string[]=[]; for(const j of world.nearby(p[0],p[2])){ const save=world.hp[j]; if(save<=0) continue; const all=world.hp.slice(); world.hp.fill(0); world.hp[j]=save; const gr=world.ground; world.ground=undefined; if(world.blocked(p[0],g,p[2],0.33,1.74)) who.push(names[j]); world.ground=gr; world.hp.set(all); }
  const terr=world.ground!; const hb=world.hp.slice(); world.hp.fill(0); const tb=world.blocked(p[0],g,p[2],0.33,1.74); world.hp.set(hb);
  console.log(l.map(v=>v.toFixed(2)).join(','),'floor',(g-oy).toFixed(2),'terrain',(terr.heightAt(p[0],p[2],'ground')-oy).toFixed(2),world.blocked(p[0],g,p[2],0.33,1.74)?'BLOCKED '+who.join(' ')+(tb?' [terrain solid]':''):'ok'); if(g>y-0.8) y=g; }

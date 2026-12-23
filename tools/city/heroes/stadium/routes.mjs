import {readFileSync} from 'node:fs';
import {loadCityTile} from '../../../../src/shared/city-load.ts';
import {loadHeight} from '../../../../src/shared/height.ts';
import {World} from '../../../../src/sim/world.ts';
import {offset} from './kit.mjs';

const bytes=file=>new Uint8Array(readFileSync('assets/built/city/'+file)).buffer;
const buildings=['stadium','strahan','jowers'].map((name,id)=>{
  const b=loadCityTile(bytes('buildings/heroes/'+name+'.panels')).buildings[0];
  b.id=id;
  return b;
});
const world=new World(buildings,loadHeight(bytes('ground/height.bin')));
let failures=0;
for(const name of ['stadium','strahan','jowers']){
  const read=file=>JSON.parse(readFileSync(new URL('../'+name+'/'+file+'.json',import.meta.url)));
  const info=read('hero'),data=read('venue');
  const at=p=>offset(info.origin,info.yaw,...p);
  const routes=name==='stadium'?[
    ['pickup',[[1.65,.18,149],[1.65,.18,80],[4,.14,70],[4,.14,-23]],1.23,2.3],
    ['horse',[[-1.65,.18,145],[-1.65,.18,82],[-4,.14,69],[-4,.14,-21]],.68,2.8],
    ['breaker',[[78,.3,-5],[65,.26,-5],[65,.26,-7.65]]],
    ['stealth',[[59.3,.61,39],[59.3,.18,-5],[65,.26,-5],[65,.26,-7.65]]],
    ['relay to tunnel',[[65,.26,-7.65],[65,.26,-5],[59,.18,-5],[58,.18,-6],[35,.14,-6]]],
    ['joust',[[6,.14,-20],[6,.14,77]],1.23,2.3],
    ['crate run',[[6,.14,46],[20,.14,46],[24.7,.14,37]]],
    ['locker',[[-9.5,.15,82],[-9.5,.18,95],[-9.5,.18,117],[-9.5,.18,143]]],
    ['weights',[[9.5,.15,82],[9.5,.18,95],[9.5,.18,117],[9.5,.18,143]]],
    ['gate',[[3,0,-82],[3,.18,-64]]],
    ['suite',[[-72,13.1,-9],[-72,13.1,62]]],['press',[[-74,24.3,-7],[-74,24.3,62]]],
    ['tunnel',[[38,.15,7],[56,.2,7]]]
  ]:name==='strahan'?[
    ['outer',[[43,.29,-5.2],[16,.26,-5.2],[-7.5,.32,-5.2],[-7.5,.32,-4],[-26.5,.38,-4],[-27.7,.38,-5.1],[-36,.38,-5.1]]],
    ['dock',[[-72,0,-4],[-45.5,.38,-4],[-44,.38,-5.2],[-36,.38,-5.2]]],
    ['link',[[-36,.38,0],[-36,.32,8],[-34.7,.32,10],[-34.7,.32,14],[-36,.32,15.8],[-36,.32,29],[-39,.32,30],[-39,.32,79],[-39,.32,90]]],
    ['locker',[[-39,.32,37],[-46,.32,37]]],
    ['bypass',[[-27.7,.35,-17],[-27.7,.35,11]]],
    ...[-1,1].flatMap(s=>[-1,1].map(t=>['cell',[[-36+4.6*s,.375,-4+7.7*t],[-36+4.6*s,.375,-4+7.7*t-2*t*s],[-36,.375,-4+7.7*t-2*t*s]]]))
  ]:[['link',[[6,.44,-40],[6,.44,38]]]];
  for(let j=0;j<data.places.length;j++){
    const [label,p]=data.places[j];
    if(label.endsWith(' foot')){
      const q=data.places[j+1][1];
      routes.push([label.slice(0,-5),[p,q],undefined,undefined,true]);
    }
  }
  for(const [label,points,r,h,global] of routes){
    const path=global?points:points.map(at);
    let checks=0,bad;
    for(const radius of r?[r]:[.31,.33]){
      let y=path[0][1];
      for(let j=1;j<path.length&&!bad;j++){
        const a=path[j-1],b=path[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.11);
        for(let k=0;k<=n;k++){
          const [x,expected,z]=a.map((v,i)=>v+(b[i]-v)*k/n);
          const ny=world.groundHeight(x,z,y+.39);
          if(ny>y+.391||y-ny>.5||world.blocked(x,ny,z,radius,h??1.75)){
            const local=offset([0,0,0],-info.yaw,x-info.origin[0],ny-info.origin[1],z-info.origin[2]);
            const ids=world.nearby(x,z).filter(i=>{
              const before=world.hp[i];world.hp[i]=0;const hit=!world.blocked(x,ny,z,radius,h??1.75);world.hp[i]=before;return hit;
            });
            bad=[...local.map(v=>v.toFixed(2)),(expected-info.origin[1]).toFixed(2),ids.slice(0,2).map(i=>world.boxes[i].id)];break;
          }
          y=ny;checks++;
        }
      }
    }
    if(bad)failures++;
    console.log(name,label,bad?'BLOCK '+JSON.stringify(bad):'pass '+checks);
  }
}
process.exitCode=failures?1:0;

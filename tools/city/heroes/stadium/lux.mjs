// Horizontal illuminance at working height. Matches the direct-light range,
// dimming and RGB-to-Y weights in render/lights, plus sampled probe irradiance.
import {readFileSync} from 'node:fs';
import {DataUtils,Color} from 'three';
import {offset} from './kit.mjs';
const cells={
  stadium:[['Suite','press',-73,13.1,25],['Press','press',-71,24.3,27],['Lifting','training',17,.2,102],['Locker','training',-15,.18,95],['Hospitality','hospitality',0,6.12,120],['Breaker','Electrical-5',65,.26,-5]],
  strahan:[['Locker','link',-47,.32,38],['Team hall','link',-39,.32,52],['Entry','entry',-6,.32,-5],['Maple','bowl',-36,.37,-4]],
  jowers:[['Link','passage',6,.44,1]]
};
for(const [slug,rooms] of Object.entries(cells)){
  const root=new URL('../'+slug+'/',import.meta.url),data=JSON.parse(readFileSync(new URL('venue.json',root)));
  for(const [room,name,x,y,z] of rooms){
    const bytes=new Uint8Array(readFileSync(new URL(name+'.bin',root))).buffer;
    const count=new Uint32Array(bytes,8,3),o=new Float32Array(bytes,20,3),d=new Float32Array(bytes,32,3),p=new Uint16Array(bytes,44);
    const light=l=>l[0]*.2126+l[1]*.7152+l[2]*.0722;
    const taps=[];
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const q=offset(data.origin,data.yaw,x+i*.8,y+.85,z+j*.8);
      const [a,b,c]=q.map((v,k)=>Math.max(0,Math.min(count[k]-1,Math.round((v-o[k])/d[k]))));
      const start=((c*count[1]+b)*count[0]+a)*12;
      let lux=light([0,4,8].map(k=>Math.max(.12*DataUtils.fromHalfFloat(p[start+k+3]),DataUtils.fromHalfFloat(p[start+k+1])+DataUtils.fromHalfFloat(p[start+k+3]))));
      for(const l of data.lamps){
        const v=l.position.map((v,k)=>v-q[k]),r=Math.hypot(...v),cos=v[1]/r;
        if(r>l.radius||cos<=0)continue;
        const w=l.group==='diffuser'?Math.min(1,Math.max(0,(cos-Math.cos(1.52))/(Math.cos(1.52*.54)-Math.cos(1.52)))):1;
        lux+=light(new Color(l.color).toArray())*l.candela*w*w*(3-2*w)*cos*(1-(r/l.radius)**4)**2/(r*r);
      }
      taps.push(lux);
    }
    taps.sort((a,b)=>a-b);
    console.log(slug,room,...[taps[0],taps[12],taps.at(-1)].map(Math.round));
  }
}

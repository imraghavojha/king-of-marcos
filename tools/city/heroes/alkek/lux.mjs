// Horizontal work-plane estimate. Matches the direct-light radius and soft
// edge in lights.ts, then adds the interpolated irradiance on an up normal.
import {readFileSync} from 'node:fs';
import {DataUtils} from 'three';
const rooms=[
 ['alkek','lobby',-2,18.5,3.18],['alkek','lab 440',-5,-30,13],
 ['alkek','reading',-13,-25,17.4],['lbj-center','arrival',19,-26.5,9.56],
 ['lbj-center','market',31,33,9.56],['lbj-center','ballroom',30,-8,14.27],
 ['lbj-garage','parking',10,-7,14.05]
];
for(const [slug,room,u,v,floor] of rooms){
  const dir='tools/city/heroes/'+slug+'/';
  const {origin:[X,,Z],yaw}=JSON.parse(readFileSync(dir+'hero.json'));
  const {lights}=JSON.parse(readFileSync(dir+'fixtures.json'));
  const data=readFileSync(dir+'indirect.bin'),c=Math.cos(yaw),s=Math.sin(yaw);
  const counts=new Uint32Array(data.buffer,data.byteOffset+8,3);
  const coords=new Float32Array(data.buffer,data.byteOffset+20,6);
  const samples=[];
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const x=X+c*(u+i*.56)-s*(v+j*.56),z=Z-s*(u+i*.56)-c*(v+j*.56),y=floor+.75;
    let total=0;
    for(const [a,b,d,p,r] of lights){
      const dy=b-y,dist=Math.hypot(x-a,y-b,z-d);
      if(dy<0||dy>(p>1550?7:5.18)||dist>=r)continue;
      const hit=dy/dist,cut=Math.cos(1.35),t=Math.max(0,Math.min(1,(hit-cut)/(Math.cos(1.35*.42)-cut)));
      total+=p*hit*t*t*(3-2*t)*(1-(dist/r)**4)**2/(dist*dist);
    }
    const pos=[x,y+.25,z].map((a,i)=>(a-coords[i])/coords[i+3]);
    for(let k=0;k<8;k++){
      let weight=1;
      const [a,b,d]=pos.map((value,j)=>{
        const v=Math.floor(value)+((k>>j)&1);weight*=1-Math.abs(value-v);return v;
      });
      const index=44+24*(a+counts[0]*(b+counts[1]*d));
      const val=k=>DataUtils.fromHalfFloat(data.readUInt16LE(index+2*k));
      total+=weight*(val(5)+val(7));
    }
    samples.push(total);
  }
  samples.sort((a,b)=>a-b);console.log(room,'lux p10 / median / p90',...[8,40,72].map(i=>Math.round(samples[i])));
}

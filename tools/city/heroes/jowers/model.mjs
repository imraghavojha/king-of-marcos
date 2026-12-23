import {Model,range,brick,trim,tan,iron,roof,C,steel,red,white,turn} from '../stadium/kit.mjs';
const m=new Model(new URL('./',import.meta.url));
const ring=m.info.footprints[0].map(([x,y])=>[x,-y]),walls=[];
for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=Math.hypot(x-u,z-v),n=Math.ceil(len/4.7),w=len/n;
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,a=x+(u-x)*t,b=z+(v-z)*t;
    const gate=(b<-46&&Math.abs(a-6)<4)||(b>47&&Math.abs(a-7)<4)||a>63&&Math.abs(b)<3;
    const h=b<-34?7.48:6.18,y=(h-2)/2;
    const g=m.wall('gym edge',a,b,w,-2,h,gate?null:brick,Math.atan2(z-v,u-x),{build:'brick',...(gate?{opening:[-w*.39,-y-2,w*.39,3.6-y]}:{})},.41);
    walls.push(g);
    if(gate){
      g.box(tan,0,(h+3.6)/2-y,0,w,h-3.6,.46);
      for(const s of [-1,1])g.box(trim,s*w*.445,.8-y,0,w*.11,5.6,.47);
      g.box(steel,0,3.6-y,0,w,.19,2.16);
      g.text('JOWERS',red,0,4.4-y,.26,w*.83,.61);
      m.place('Jowers door',a,.46,b);
    }else{
      g.box(tan,0,-y,0,w,2.1,.49);
      if(w>3){
        g.box(iron,0,3.74-y,0,w-.64,1.85,.46);
        for(const s of [-1,1])for(const t of [-1,1])g.box('paint#425459',s*(w-.66)/4,3.74-y,t*.24,(w-.76)/2,1.71,.03);
        g.box(trim,0,2.72-y,0,w-.47,.16,.71);
      }
    }
    g.box(trim,0,h-y-.24,0,w,.48,.69);
    g.box(trim,-w/2+.1,0,0,.22,h+2,.67);
  }
}
// Slice the nonconvex survey at its returns, so neither the courts nor the link spill outside.
const cuts=[...new Set(ring.map(([,z])=>Math.round(z)))].sort((a,b)=>a-b);
for(let j=1;j<cuts.length;j++){
  const z=(cuts[j-1]+cuts[j])/2,d=cuts[j]-cuts[j-1];
  const xs=ring.flatMap(([x,a],i)=>{
    const [u,b]=ring[(i+1)%ring.length];
    return (a>z)!==(b>z)?[x+(u-x)*(z-a)/(b-a)]:[];
  }).sort((a,b)=>a-b);
  for(let k=0;k<xs.length;k+=2){
    const x=(xs[k]+xs[k+1])/2,w=xs[k+1]-xs[k],h=z<-35?7.4:6;
    const support=walls.filter(p=>Math.abs(p.at[2]-z)<d/2+4&&Math.abs(p.at[0]-x)<w/2+4);
    m.slab('gym roof',x,h,z,w,d,'membrane#bfae9e',{kind:'roof',support,storey:1});
    m.slab('link',x,.44,z,w,d,C,{},.6);
    m.far.box(brick,x,h/2,z,w,h,d);
  }
}
for(const x of [-36,32]){
  const g=m.wall('high gym',x,2,32,6,12.6,tan,0,{support:walls.filter(p=>Math.abs(p.at[0]-x)<15)},29);
  g.box(roof,0,3.32,0,32.6,.47,29.6);
  g.box(trim,0,1,0,32.1,.7,29.1);
  m.far.box(tan,x,9,2,32,6,29);
}
for(const x of [-1,12]){
  m.wall('passage',x,0,65,.44,6,white,turn,{build:'block'});
  for(let j=-4;j<=4;j++)m.lamp(x+(x<0?3:-3),5,j*8,1000,9);
}
m.slab('threshold',6,.44,-47,5,1.2,C);m.place('Jowers link',6,.44,-35);
m.volume('passage',[-2,0,-40],[12,6,46]);
await m.save();

import type { HeightField } from '../../../shared/height.ts';

const NEAR=[1,6,1];
/** Which of the four soils a survey class is: leaf litter, gravel, river mud, pale rock. The others are turf. */
const kind=(id:number)=>id===2?0:id===3||id===6?1:id===4?2:id===7?3:-1;
/**
 * How much of each soil lies around a survey point, 0 to 1, into `out`. A mean over the points next to it, so that a bed has no
 * corners of two metres. Paved points do not count. They used to be turf, which left a strip of grass between every bed and its path.
 */
export function soils(h:HeightField,i:number,j:number,out:number[]){
  const {width,height,values}=h.fine,c=h.cover;
  let all=0;out[0]=out[1]=out[2]=out[3]=0;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
    const u=i+a,v=j+b;if(u<0||v<0||u>=width||v>=height)continue;
    const id=c[u+v*width];if(id>7)continue;
    const w=NEAR[a+1]*NEAR[b+1],k=kind(id);
    all+=w;if(k>=0)out[k]+=w;
  }
  if(!all)return out;
  for(let k=0;k<4;k++)out[k]/=all;
  // What the rain takes off a slope lies at its foot: there some of the leaf litter is gravel.
  if(out[0]>.3&&i>1&&j>1&&i<width-2&&j<height-2){
    const o=i+j*width,hollow=((values[o-2]+values[o+2]+values[o-2*width]+values[o+2*width])*.25-values[o])*.01;
    const foot=Math.min(1,Math.max(0,(hollow-.1)/.35))*.45*out[0];
    out[0]-=foot;out[1]+=foot;
  }
  return out;
}

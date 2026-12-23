/** Expand only the 512px mip on adapters without BC support. The local offline
 * encoder emits exclusively BC7 mode 6 (one pair of RGBA endpoints). */
export function expand512(buffer:ArrayBuffer,layers:number,size:512|1024=1024){
  const src=new Uint8Array(buffer,size===512?0:1024*1024*layers,512*512*layers);
  const out=new Uint8Array(512*512*4*layers);
  const ends=new Uint8Array(8);
  const weights=[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64];
  for(let p=0;p<src.length;p+=16){
    if((src[p]&127)!==64)throw new Error('Unexpected BC7 compression mode');
    for(let i=0;i<8;i++){
      const bit=7+7*i,o=p+(bit>>>3);
      const value=((src[o]|(src[o+1]<<8))>>>(bit&7))&127;
      ends[i]=value*2+((src[p+7+(i&1)]>>>((i&1)?0:7))&1);
    }
    const base=(p>>>11)*8192+(p&2047);
    for(let i=0;i<16;i++){
      const index=(src[p+8+(i>>>1)]>>>((i&1)*4))&15;
      const t=weights[i===0?index>>>1:index];
      const pos=base+(i>>>2)*2048+(i&3)*4;
      for(let k=0;k<4;k++)out[pos+k]=(ends[k*2]*(64-t)+ends[k*2+1]*t+32)>>>6;
    }
  }
  return out;
}

import type { Vec3 } from '../../../shared/types.ts';

export interface Faces {
  joint:number[];
  face(a:Vec3,b:Vec3,c:Vec3,d:Vec3,tint:number,shade?:number):void;
}

const up=(a:Vec3,b:Vec3,c:Vec3)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);

/** Preserve the collision mesh's AC diagonal. Joint distances are interpolated
 * from both ends, so the shader needs no midpoint or reversed return strip. */
export function lid(batch:Faces,a:Vec3,b:Vec3,c:Vec3,d:Vec3,tint:number,scored:boolean){
  const first=up(a,b,c),second=up(a,c,d),reverse=first+second<0;
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
  if(first*second<0){
    // Tight bends can fold an offset across itself. Preserve each collision
    // triangle independently instead of averaging opposite normals.
    batch.face(a,first<0?c:b,first<0?b:c,a,tint);
    batch.face(a,second<0?d:c,second<0?c:d,a,tint);
  }else{
    batch.face(a,reverse?d:b,c,reverse?b:d,tint);
    if(scored){
      const j=batch.joint,k=j.length-8;
      for(let i=0;i<4;i++){
        const start=reverse?i<2:i===0||i===3;
        j[k+2*i]=start?0:length;j[k+2*i+1]=start?length:0;
      }
    }
  }
  return reverse;
}

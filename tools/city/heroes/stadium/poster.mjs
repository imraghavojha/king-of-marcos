// Recreate only the audience snapshot in the isolated walk review. The real
// campaign populates the same positions and later orders this company to flee.
import {Army} from '../../../../src/client/characters/army/index.ts';
import {packLook} from '../../../../src/shared/look.ts';
import {seats,yaw} from '../../../../content/missions/04-new-year/places.ts';
export async function previewStand(ctx){
  const army=new Army(),count=seats.length;
  await army.init(ctx);
  const bytes=()=>new Uint8Array(count),floats=()=>new Float32Array(count);
  const soldiers={count,id:new Uint16Array(count),look:new Uint16Array(count),unit:bytes(),anim:bytes(),pose:bytes(),phase:floats(),flags:bytes(),shield:bytes(),x:floats(),y:floats(),z:floats(),yaw:floats()};
  seats.forEach(([x,y,z],i)=>{
    soldiers.id[i]=i+1;
    soldiers.look[i]=packLook(2,[2,4,7,13][i%4],(709*i+355)%1024);
    soldiers.x[i]=x;soldiers.y[i]=y;soldiers.z[i]=z;soldiers.yaw[i]=yaw-Math.PI/2;
    soldiers.flags[i]=2;soldiers.pose[i]=6;soldiers.phase[i]=(i*.718)%1;
  });
  const view=Object.create(ctx);
  view.snapshot=view.previous={soldiers};view.alpha=1;
  return ()=>army.update(1/60,view);
}

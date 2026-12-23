import type { Batch } from './geometry.ts';
import type { HeightField } from '../../../shared/height.ts';
import type { Vec3 } from '../../../shared/types.ts';

function beam(batch:Batch,a:Vec3,b:Vec3,w:number,h:number,colour:number){
  const dx=b[0]-a[0],dz=b[2]-a[2],k=w*.5/Math.max(.0001,Math.hypot(dx,dz));
  const side=(p:Vec3,s:number):Vec3=>[p[0]-dz*k*s,p[1],p[2]+dx*k*s];
  batch.prism(side(a,1),side(b,1),side(b,-1),side(a,-1),h,colour);
}
function column(batch:Batch,p:Vec3,w:number,h:number,colour:number){
  beam(batch,[p[0]-w*.5,p[1],p[2]],[p[0]+w*.5,p[1],p[2]],w,h,colour);
}
function lerp(a:Vec3,b:Vec3,t:number,dy=0):Vec3{
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+dy,a[2]+(b[2]-a[2])*t];
}

/** Replacement visible profile for three overlapping rectangular colliders.
 * A single continuous section prevents coincident faces along the fascia. */
export function trim(batch:Batch,h:HeightField,p:number,a:Vec3,b:Vec3,c:Vec3,d:Vec3){
  const data=h.solids,kind=data[p+13],depth=data[p+12],tint=data[p+15];
  const near=(n:number)=>Math.abs(depth-n)<.001;
  if(kind===4 && (near(.34)||near(.055)))return true;
  if(kind===4&&near(.88)){
    const shoulder=(b[0]-a[0])*(d[2]-a[2])>(b[2]-a[2])*(d[0]-a[0]);
    const interstate=a[0]>2450&&a[0]<2620&&a[2]<-355&&a[2]>-480;
    const steel=interstate&&shoulder;
    const profile=steel?[[0,-.9],[0,-.57],[1,-.57],[1,-.9]] :
      [[-.16,-.9],[-.16,-.65],[.18,-.41],[.34,-.006],[.42,.025],[.93,.025],[1,-.02],[1,-.9]];
    for(let i=1;i<profile.length;i++){
      const [x0,y0]=profile[i-1],[x1,y1]=profile[i];
      batch.face(lerp(a,d,x0,y0),lerp(b,c,x0,y0),lerp(b,c,x1,y1),lerp(a,d,x1,y1),0,i===1?.68:1);
    }
    if(steel){
      const folds=[[.4,.07],[.09,.015],[.08,-.045],[.35,-.1],[.08,-.165],[.09,-.22],[.4,-.27]];
      for(let i=1;i<folds.length;i++){
        const [x0,y0]=folds[i-1],[x1,y1]=folds[i];
        batch.face(lerp(a,d,x0,y0),lerp(b,c,x0,y0),lerp(b,c,x1,y1),lerp(a,d,x1,y1),1,i%2?.87:1);
      }
      column(batch,lerp(a,d,.65,.058),.122,.632,1);
      column(batch,lerp(a,d,.17,-.067),.044,.052,8);
    }
    return true;
  }
  if(kind===5&&near(.86)){
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const count=Math.max(2,Math.round(length/2.63));
    for(let i=0;i<count;i++){
      const point=lerp(lerp(a,d,.5),lerp(b,c,.5),(i+.5)/count,.117);
      column(batch,point,.59,.13,8);
    }
    const drain=lerp(a,d,.5,.59),base=h.terrainHeight(drain[0],drain[2]);
    if(drain[1]>base+.45){
      column(batch,drain,.155,drain[1]-base+.04,1);
      for(let i=1;i<drain[1]-base;i+=1.82)column(batch,[drain[0],drain[1]-i,drain[2]],.184,.057,2);
    }
  }
  if(kind===5&&near(3.3)){
    // Abutment top is 32 cm below the road and 1.15 m deep.
    const s=lerp(a,d,.5,.332),t=lerp(b,c,.5,.332);
    const q=lerp(s,t,.5,-.004);
    const crown=.006*Math.hypot(t[0]-s[0],t[2]-s[2]);
    s[1]-=crown;t[1]-=crown;
    beam(batch,s,q,.082,.035,8);beam(batch,q,t,.082,.035,8);
  }
  if(kind===4&&near(.07)&&tint===2&&a[0]>409&&a[0]<477&&a[2]>115&&a[2]<197){
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const mid=lerp(a,d,.5),end=lerp(b,c,.5);
    if(mid[1]>-40.4){
      const count=Math.ceil(length/.143);
      for(let i=0;i<count;i++)column(batch,lerp(mid,end,i/count,.071),.031,1.16,16);
      beam(batch,lerp(mid,end,0,.008),lerp(mid,end,1,.008),.085,.043,17);
    }
    batch.prism(a,b,c,d,depth,16);
    return true;
  }
  return false;
}

/** Scatter accumulates on the road side of a kerb. Hardware follows the
 * terrain triangle at every vertex, even at the toe of an embankment. */
export function gutter(batch:Batch,h:HeightField,p:number,a:Vec3,b:Vec3,d:Vec3){
  const len=Math.hypot(b[0]-a[0],b[2]-a[2]);
  if(len<.8||Math.abs(h.solids[p+12]-.31)>.001)return;
  // Neighbouring records have consecutive IDs. An unwhitened first
  // random draw put the same rusty drain along a whole run of kerb.
  let seed=Math.imul((p>>4)^0x109beda,0x9e3779b1);
  seed=Math.imul(seed^(seed>>>16),0x85ebca6b);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const u=(b[0]-a[0])/len,v=(b[2]-a[2])/len;
  const side=Math.sign((d[0]-a[0])*v-(d[2]-a[2])*u);
  const at=(s:number,r:number,dy=.009):Vec3=>{
    const x=a[0]+s*u-side*r*v,z=a[2]+s*v+side*r*u;
    return [x,h.terrainHeight(x,z)+dy,z];
  };
  const plate=(s:number,r:number,w:number,l:number,t:number,dy=.009)=>{
    batch.face(at(s-l/2,r-w/2,dy),at(s+l/2,r-w/2,dy),at(s+l/2,r+w/2,dy),at(s-l/2,r+w/2,dy),t);
  };
  const mid=len*.5;
  // Bias inlets toward downhill runs. Streaks extend onto the apron.
  const basin=at(mid,.3)[1]<Math.max(at(-2,.3)[1],at(len+2,.3)[1]);
  const selector=rand();
  if(selector<.029&&basin&&len>1.4){
    plate(mid,.193,.35,1.15,2);
    plate(mid,.193,.286,1.06,8,.018);
    for(let i=-7;i<=7;i++)plate(mid+i*.068,.193,.29,.026,2,.023);
    for(let i=0;i<9;i++)plate(mid+rand()-.5,.427+rand()*.06,.28*rand(),.052,18,.01);
  }else if(selector>.029&&selector<.052&&len>1.2){
    // Cast ring, centre disc, traction ribs and lift holes.
    const r=1.24;
    const centre=at(mid,r,.017);
    const pt=(j:number,rad:number,dy:number)=>at(mid+rad*Math.cos(j*Math.PI/10),r+rad*Math.sin(j*Math.PI/10),dy);
    for(let i=0;i<20;i++){
      const v=pt(i,.308,.018),w=pt(i+1,.308,.018);
      batch.face(centre,v,w,centre,2);
      batch.face(v,w,pt(i+1,.35,.013),pt(i,.35,.013),8);
    }
    for(let i=-4;i<=4;i++)plate(mid+i*.055,r,.53-.014*i*i,.012,8,.027);
    plate(mid,r-.219,.046,.092,8,.031);plate(mid,r+.219,.046,.092,8,.031);
  }else if(selector>.052&&selector<.074) {
    plate(mid,.215,.274,.48,2);
    plate(mid,.215,.235,.44,2,.016);
    for(let i=-2;i<=2;i++)plate(mid,.215+i*.04,.013,.37,8,.021);
  }
  for(let i=0,n=Math.floor(rand()*8);i<n;i++){
    const s=rand()*len,r=.019+rand()**2*.38,w=.023+rand()*.047;
    batch.face(at(s-w,r,.013),at(s,r-w*.58,.021),at(s+w,r,.016),at(s,r+w*.62,.012),rand()<.56?18:19);
    if(i===2&&selector<.46){
      for(let j=0;j<4;j++){
        const tip=at(s+(rand()-.5)*.12,.035+rand()*.041,.04+rand()*.083);
        batch.face(at(s-.011,.019),at(s+.011,.02),tip,tip,20);
      }
    }
    if(i===3&&selector<.12)batch.face(at(s-.06,r),at(s+.056,r+.023,.026),at(s+.044,r+.085,.016),at(s-.064,r+.075,.03),3);
  }
}

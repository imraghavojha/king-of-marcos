// What closes the stands of the arena: end walls with a rail, a stringer and a jamb, the stepped underside with its beams, the steel below the rows
// that push in, and the back wall of the concourse. Everything hangs on the panels that are there already, so no panel gets another number, and the
// rows that push in take their ends along. A part with `solid` is a solid box of its own (furniture in HERO.md).
import {offset,sides,range,pi,C,red,gold,iron,steel,white,black,light} from '../stadium/kit.mjs';

const trim_='ashlar#dfd4bb',board='paint#5e2236',cream='block#d6cdbb',maroon='block#6a2538',dark='paint#26282b',galv='steel#9a9c98',rib='concrete#b3aa9c',pane='paint#2b3a40';
/** Eight corners: the bottom four and then the top four, each along (0, 1), then across. */
const block=(g,m,p,skip=[])=>{
  // The two ends of a bank mirror each other: whichever way round the corners come, the faces look outwards.
  const [a,b,c]=[1,2,4].map(i=>p[i].map((v,k)=>v-p[0][k])),flip=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0])<0;
  [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]].forEach((f,i)=>{if(!skip.includes(i))g.face(m,...(flip?[...f].reverse():f).map(k=>p[k]))});
};
/** An upright box without the faces nobody sees: 0 below, 1 above, 2 -z, 3 +z, 4 -x, 5 +x. */
export const crate=(g,m,x,y,z,w,h,d,skip=[])=>block(g,m,range(8).map(i=>[x+((i&1)-.5)*w,y+((i>>2)-.5)*h,z+(((i>>1)&1)-.5)*d]),skip);
/** A bar without its two ends. */
export const bar=(g,m,a,b,w,h=w)=>{
  const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),up=Math.abs(d[1])>.99*l?[0,0,1]:[0,1,0];
  const r=[up[1]*d[2]-up[2]*d[1],up[2]*d[0]-up[0]*d[2],up[0]*d[1]-up[1]*d[0]],k=Math.hypot(...r),R=r.map(v=>v/k),U=[d[1]*R[2]-d[2]*R[1],d[2]*R[0]-d[0]*R[2],d[0]*R[1]-d[1]*R[0]].map(v=>v/l);
  block(g,m,range(8).map(i=>(i&1?b:a).map((v,j)=>v+R[j]*w*(((i>>1)&1)-.5)+U[j]*h*((i>>2)-.5))),[4,5]);
};
// Condensed painted numerals: strokes follow a single outline through the corners. No pixel grid at the player's eye.
const figures={
  0:[[.5,0],[.18,.025],[0,.14],[0,.86],[.18,.975],[.5,1],[.82,.975],[1,.86],[1,.14],[.82,.025],[.5,0]],
  1:[[.08,.82],[.55,1],[.55,0]],
  2:[[.02,.79],[.06,.91],[.26,.99],[.73,.99],[.96,.9],[1,.75],[.94,.63],[0,.08],[0,0],[1,0]],
  3:[[0,.96],[.92,.96],[.33,.55],[.72,.55],[.96,.44],[.98,.16],[.78,.03],[.26,0],[.03,.1],[0,.19]],
  4:[[.74,0],[.74,1],[0,.33],[1.08,.33]],
  5:[[.96,1],[.09,1],[.04,.56],[.32,.62],[.76,.61],[.98,.49],[.98,.17],[.8,.04],[.24,0],[.02,.13]],
  6:[[.88,.98],[.52,.96],[.12,.74],[0,.46],[0,.15],[.21,.02],[.75,.02],[1,.15],[1,.39],[.79,.52],[.33,.53],[0,.44]],
  7:[[0,.98],[1,.98],[.27,0]],
  8:[[.5,.5],[.09,.63],[.04,.83],[.25,.98],[.75,.98],[.96,.83],[.91,.63],[.5,.5],[.04,.36],[0,.17],[.2,.02],[.8,.02],[1,.17],[.96,.36],[.5,.5]],
};
figures[9]=figures[6].map(([x,y])=>[1-x,1-y]);
function sectionPlate(g,number,origin,yaw){
  const at=(x,y,z)=>offset(origin,yaw,x,y,z);
  g.box('paint#e7dec7',...at(0,0,-.009),.43,.21,.015,yaw);
  g.front('paint#9a773a',...at(0,-.088,0),.41,.009,yaw);
  for(const [i,key] of [...number].entries()){
    const points=figures[key].map(([x,y])=>[(i-1)*.099+(x-.5)*.067,(y-.5)*.125+.004]);
    const perpendicular=([x,y],[u,v])=>{const d=Math.hypot(u-x,v-y);return [(y-v)/d,(u-x)/d]};
    const line=points.map(([x,y],j)=>{
      const a=perpendicular(points[Math.max(j-1,0)],points[j||1]);
      const b=perpendicular(points[Math.min(j,points.length-2)],points[Math.min(j+1,points.length-1)]);
      const k=.0095/Math.max(.55,1+a[0]*b[0]+a[1]*b[1]);
      return sides.map(s=>at(x+s*k*(a[0]+b[0]),y+s*k*(a[1]+b[1]),.002));
    });
    for(let j=1;j<line.length;j++)g.face(red,line[j-1][0],line[j][0],line[j][1],line[j-1][1]);
  }
}
/** One end of a bank, in the bank's own upright frame: u along the rows, v up, w up the stand. */
export function end(slab,b,s,{closed=0,rail=false,capRail=false,number=null,name='stand end'}){
  const L=b.count*b.depth,edge=w=>s*((b.width+(b.flare??0)*w/L)/2+.02),nose=w=>b.rise*(w/b.depth+1)-b.sink;
  // Across the wall, square to its own line: the fans run apart.
  const du=s*(b.flare??0)/2/L,len=Math.hypot(1,du),n=[-1/len*s,du/len*s];
  const at=(w,v,t)=>[edge(w)+n[0]*t,v,w+n[1]*t];
  const plank=(g,mat,w0,w1,low,high,t0,t1,skip)=>block(g,mat,[at(w0,low(w0),t0),at(w1,low(w1),t0),at(w0,low(w0),t1),at(w1,low(w1),t1),at(w0,high(w0),t0),at(w1,high(w1),t0),at(w0,high(w0),t1),at(w1,high(w1),t1)],skip);
  // The importer measures each collision box in the child node's axes. Rotate these axes to follow a fan's splayed edge.
  const part=(label,solid=true)=>{
    const g=slab.part(name+' '+label,b.front,b.yaw,solid);
    if(solid&&du){
      const angle=Math.atan(du),face=g.face.bind(g);
      g.yaw+=angle;
      g.face=(mat,...points)=>face(mat,...points.map(p=>offset([0,0,0],-angle,...p)));
    }
    return g;
  };
  const top=w=>nose(w)+(capRail ? .055 : .3),under=w=>nose(w)-b.rise-.3,floor=()=>0;
  const bars=(g,w0,w1)=>{
    plank(g,steel,w0,w1,w=>top(w)+.64,w=>top(w)+.69,.045,.095,w0<=0?[5]:[4,5]);
    plank(g,dark,w0,w1,w=>top(w)+.3,w=>top(w)+.33,.055,.085,[0,4,5]);
    plank(g,dark,w0,w0+.045,top,w=>top(w)+.65,.05,.09,[0,1]);
  };
  // A return rail along the east passage sits inside the original solid wall envelope.
  const returnRail=(g,w0,w1)=>{
    plank(g,iron,w0,w1,w=>top(w)+.23,w=>top(w)+.275,.042,.092,[1,5]);
    plank(g,steel,w0,w1,w=>top(w)+.275,w=>top(w)+.28,.042,.092,[0,4,5]);
    plank(g,iron,w0+.02,w0+.066,top,w=>top(w)+.24,.045,.09,[0,1]);
  };
  // Closed down to the floor where nobody could stand under the rows anyway.
  const step=closed/Math.max(1,Math.round(closed/1.04));
  for(let w=0;w<closed-.01;w+=step){
    const g=part('wall');
    const from=w||-.03,ends=w?[4,5]:[5];
    const panel=['paint#612337','paint#602236','paint#68273a','paint#5e1e32','paint#652338'][Math.round(w/step)];
    plank(g,panel,from,w+step,floor,top,0,.14,[0,1,...ends]);
    plank(g,black,from-(w?0:.012),w+step,floor,()=>.13,-.012,w?0:.14,[0,3,...ends]);
    plank(g,galv,from-(w?0:.02),w+step,w=>top(w),w=>top(w)+.035,-.02,.16,[0,...ends]);
    if(w>0)plank(g,dark,w-.008,w+.008,()=>.13,top,-.004,0,[0,1,3,4,5]);
    if(rail)bars(g,w,w+step);
    if(capRail)returnRail(g,w,w+step);
  }
  const g=part('fascia',false),cut=closed;
  // Above that a deep board with a channel of steel under it, up to the last row.
  plank(g,board,cut,L,under,top,0,.14,[0,1,4]);
  plank(g,galv,cut,L,w=>top(w),w=>top(w)+.035,-.02,.16,[0,4]);
  plank(g,iron,cut,L,w=>under(w)-.03,w=>under(w)+.05,-.05,.16,[4]);
  plank(g,iron,cut,L,w=>under(w)+.17,w=>under(w)+.22,-.05,0,[3,4]);
  for(let w=cut+1.3;w<L-.3;w+=1.56)plank(g,dark,w-.008,w+.008,under,top,-.004,0,[0,1,3,4,5]);
  if(rail)for(let w=cut,k=(L-cut)/Math.round((L-cut)/1.56);w<L-.01;w+=k)bars(part('rail'),w,w+k);
  if(capRail){
    for(let w=cut;w<L-.01;w+=1.3)returnRail(g,w,w+1.3);
    plank(g,iron,L-.046,L,top,w=>top(w)+.24,.045,.09,[0,1]);
  }
  if(closed){
    // The jamb: where the wall ends a post stands under the stringer, on a plate.
    const p=part('steel post');
    plank(p,iron,closed-.02,closed+.16,floor,w=>under(closed)+.05,-.02,.16,[0,1]);
    const q=part('plate',false);
    plank(q,galv,closed-.09,closed+.23,floor,()=>.02,-.08,.22,[0]);
    plank(q,'paint#c9a13f',closed-.024,closed+.164,()=>.25,()=>1.45,-.024,.164,[0,1]);
  }
  if(number){
    // Narrow folded trim and a return at the foot of the section sign, visible at arm's length.
    plank(g,iron,0,cut,()=>.13,()=>.158,-.015,0,[0,3,5]);
    plank(g,galv,0,cut,w=>top(w)-.13,w=>top(w)-.111,-.006,0,[0,1,3,4,5]);
    const w=closed-1.5,face=at(w,nose(w)-.52,-.016),a=Math.atan2(-n[0],-n[1]);
    sectionPlate(g,number,face,a);
    if(capRail){
      // Rivets beside the joints, pale chips at boot height and a pair of torn cloth-tape repairs.
      for(let i=1;i<5;i++){
        const z=i*step;
        for(const v of [.22,top(z)-.18])g.front(galv,...at(z+.04,v,-.008),.018,.018,a);
        for(let j=0;j<4;j++){
          const v=.2+.13*(1+Math.sin(i*31+j*17)),u=z-.17-.15*j;
          g.front(j%2?'paint#783e44':'paint#46202c',...at(u,v,-.005),.05+.022*j,.009+.003*j,a);
        }
      }
      for(const d of [-.08,.075]){
        const z=step*2+d,y=top(z)-.29;
        const q=(u,v)=>at(z+u,y+v+.22*u,-.012);
        const strip=[q(-.112,-.024),q(.113,-.024),q(.101,.023),q(-.1,.023)];
        g.face('canvas#b7a989',...(s>0?strip.reverse():strip));
      }
    }
  }
}
/** Aisles have their own handrails. A channel closes the narrow gap between the stair and the cut treads. */
export function aisleEdge(slab,b,s){
  const g=slab.part('aisle return',b.front,b.yaw),L=b.count*b.depth,H=b.count*b.rise;
  const p=(w,v,x)=>[s*(b.width/2+x),v+H*w/L,w];
  block(g,rib,range(8).map(i=>p(i&1?L:0,i&4 ? .235 : -.45,i&2 ? .056 : -.035)),[0]);
}
/** The underside: the back of every step, and the beams that carry them. `beams` across the width from -1 to 1, `cross` metres up the stand. */
export function under(slab,b,{beams=[],cross=[],mat=rib,deep=.4,wide=.3,from=0,plate=.13+b.sink}){
  const L=b.count*b.depth,half=w=>(b.width+(b.flare??0)*w/L)/2,g=slab.part('underside',b.front,b.yaw,false);
  for(let i=0;i<b.count;i++){
    const w0=i*b.depth,w1=w0+b.depth,y=b.rise*(i+1)-plate,u0=half(w0),u1=half(w1),low=y-b.rise;
    g.face(C,[-u0,y,w0+.1],[u0,y,w0+.1],[u1,y,w1+.1],[-u1,y,w1+.1]);
    if(i)g.face('concrete#a89f92',[u0,low,w0+.1],[u0,y,w0+.1],[-u0,y,w0+.1],[-u0,low,w0+.1]);
  }
  const line=w=>b.rise*w/b.depth-plate+.02;
  for(const k of beams){
    const x=w=>k*(half(w)-wide/2-.16),q=(w,v,s)=>[x(w)+s*wide/2,v,w];
    block(g,mat,[q(from,line(from)-deep,-1),q(L,line(L)-deep,-1),q(from,line(from)-deep,1),q(L,line(L)-deep,1),q(from,line(from)+.15,-1),q(L,line(L)+.15,-1),q(from,line(from)+.15,1),q(L,line(L)+.15,1)],[1]);
  }
  for(const w of cross)g.box(mat,0,line(w)-deep-.16,w,half(w)*2-.34,.42,.34);
}
/** Frames of angle iron under the rows that push in, only where nobody can stand. */
export function frames(slab,b,n,far){
  const g=slab.part('frames',b.front,b.yaw,false),line=w=>b.rise*w/b.depth-.16-b.sink;
  for(const i of range(n)){
    const u=(i/(n-1)-.5)*(b.width-.8);
    bar(g,iron,[u,line(.85)+.02,.85],[u,line(b.count*b.depth)+.02,b.count*b.depth],.07,.16);
    for(const w of [2.4,far-.5]){crate(g,iron,u,line(w)/2,w,.07,line(w),.07,[0,1]);crate(g,galv,u,.012,w,.2,.024,.2,[0])}
    bar(g,galv,[u,.08,1.6],[u,line(far-.5)-.1,far-.5],.045);
    crate(g,dark,u,.05,far*.55,.1,.1,far*.8,[0]);
  }
  bar(g,galv,[-(b.width-.8)/2,.1,far-.5],[(b.width-.8)/2,line(far-.5)-.08,far-.5],.04);
  for(const w of [3.9,6.2])crate(g,iron,0,line(w)-.09,w,b.width-.2,.08,.08,[1,4,5]);
}
/** The back of the stand towards the concourse, on the wall that is there: painted block up to a stripe, and what hangs on it. All of it flat. */
export function back(g,W,H,kind,number){
  const y=v=>v-H/2,f=.095,flat=(m,x,v,w,h,d,out=0)=>d<.02?g.front(m,x,y(v),f+out+d,w,h):crate(g,m,x,y(v),f+out+d/2,w,h,d,[2]);
  flat(maroon,0,.76,W,1.4,.05);flat(cream,0,(1.54+H-.3)/2,W,H-.3-1.54,.05);
  flat(gold,0,1.5,W,.08,.06);flat(black,0,.075,W,.15,.07);
  flat(galv,0,H-.16,W+.06,.3,.1);flat(iron,0,H-.31,W+.06,.04,.16);
  for(const s of sides){flat(galv,s*(W/2-.03),H/2,.1,H,.09);crate(g,galv,s*(W/2+.008),0,.02,.02,H,.36,[0,1])}
  const door=(x,w,label)=>{
    flat(iron,x,1.12,w+.16,2.24,.09);
    const leaves=w>1.3?2:1;
    for(const i of range(leaves)){
      const u=x+(i-(leaves-1)/2)*w/leaves,l=w/leaves-.03,s=leaves>1?(i?-1:1):1;
      flat('paint#7b8285',u,1.08,l,2.1,.02,.09);flat(galv,u,.22,l-.06,.36,.008,.11);
      flat(pane,u+s*l*.2,1.62,.18,.62,.008,.11);flat(steel,u+s*(l/2-.12),1.04,.05,.24,.05,.11);
      if(leaves>1)flat(steel,u,1.02,l-.12,.05,.05,.11);
    }
    if(label){flat(red,x,2.52,Math.max(.9,w*.7),.3,.03,.05);g.text(label,'paint#f1ead8',x,y(2.52),f+.085,Math.max(.72,w*.55),.15)}
  };
  const sheet=(x,v,w,h,tint,lines)=>{
    flat(dark,x,v,w+.08,h+.08,.03,.05);flat(tint,x,v,w,h,.006,.08);
    for(const [a,c,d,e] of lines)flat(d,x,v+h*a,w*c,h*e,.003,.086);
  };
  if(kind==='doors'){door(-W*.18,1.9,number);sheet(W*.28,1.95,.62,.9,'paint#d8d2c0',[[.3,.8,red,.16],[.05,.7,'paint#8f8a7c',.03],[-.05,.7,'paint#8f8a7c',.03],[-.15,.5,'paint#8f8a7c',.03]]);flat('paint#a02a22',W*.42,1.35,.32,.68,.12,.05)}
  if(kind==='games'){for(const i of [-1,0,1])sheet(i*W*.27,2.05,.95,1.35,i?red:'paint#cdb67c',[[.3,.8,i?gold:red,.14],[-.02,.55,i?'paint#3a1622':'paint#8b7440',.4],[-.36,.86,i?gold:red,.08]])}
  if(kind==='store'){door(W*.26,.95,'STAFF');flat(galv,-W*.14,1.95,1.5,1.1,.05,.05);for(const i of range(7))flat(iron,-W*.14,1.5+i*.15,1.4,.05,.012,.1);flat('paint#c9a13f',-W*.42,1.6,.4,.6,.09,.05);flat(black,-W*.42,1.68,.2,.2,.004,.14)}
  if(kind==='notices'){
    sheet(-W*.2,1.95,2.2,1.05,'canvas#a98a5e',[]);
    range(9).forEach(i=>{const a=Math.sin(i*12.9)*.5;flat(['paint#e6e0cf','paint#cfd6d2','paint#d9c68c'][i%3],-W*.2-.9+(i%5)*.44+a*.1,2.2-Math.floor(i/5)*.46+a*.08,.25,.33,.004,.087)});
    door(W*.3,.95,number);
  }
  // Conduit along the top with its drops, a sprinkler main below the beam.
  crate(g,galv,0,y(H-.5),f+.09,W,.045,.045,[1,4,5]);
}
/** Over a way between two banks: a deep beam with the number of the section on both sides. A solid part of the wall beside it. */
export function lintel(g,at,yaw,w,low,high,number){
  const p=g.part('steel lintel',at,yaw,true),h=high-low,mid=(low+high)/2;
  p.box(board,0,mid,0,w,h,.3);
  const q=g.part('sign',at,yaw,false);
  q.box(iron,0,low-.015,0,w,.05,.36);q.box(galv,0,high+.02,0,w,.04,.36);
  for(const s of sides){q.box(gold,0,low+.12,s*.157,w,.04,.012);q.text(number,'paint#efe3c4',0,mid+.06,s*.156,.62,.3,s>0?0:pi)}
  // Lamps over the way, in housings.
  for(const s of sides){q.box(dark,s*w*.28,low-.07,0,.44,.07,.2);q.box(light,s*w*.28,low-.11,0,.36,.015,.13)}
}
/** Pipes, a tray with cables and lamps in housings, hung under the upper rows along the concourse. */
export function services(slab,b,w){
  const g=slab.part('services',b.front,b.yaw,false),y=b.rise*w/b.depth-.78,W=b.width;
  bar(g,'paint#7a2a26',[-W/2,y+.1,w],[W/2,y+.1,w],.11);bar(g,galv,[-W/2,y+.12,w+.26],[W/2,y+.12,w+.26],.07);
  crate(g,galv,0,y+.12,w-.34,W,.09,.3,[1,4,5]);
  for(const i of range(3)){const u=(i-1)*W*.36;crate(g,iron,u,y+.02,w-.03,.05,.05,.86,[1]);for(const s of [-.42,.36])crate(g,iron,u,y+.33,w+s,.02,.7,.02,[0,1])}
  for(const u of [-W*.24,W*.24]){
    crate(g,'paint#8f938c',u,y+.02,w+1.15,1.24,.1,.22);crate(g,light,u,y-.035,w+1.15,1.14,.015,.13,[1]);
    for(const s of sides)crate(g,iron,u+s*.5,y+.46,w+1.15,.015,.8,.015,[0,1]);
  }
}
/** Foot, band and head of a column `h` high from the floor, whose own panel is `w` thick. `low` is where the floor is in its frame. */
export function column(g,w,low,h,concrete){
  if(concrete){
    crate(g,black,0,low+.08,0,w+.05,.16,w+.05,[0]);crate(g,'paint#692137',0,low+.82,0,w+.012,1.32,w+.012,[0,1]);crate(g,gold,0,low+1.52,0,w+.014,.08,w+.014,[0,1]);
    for(const s of sides)for(const t of sides)crate(g,galv,s*(w/2-.02),low+.82,t*(w/2-.02),.075,1.3,.075,[0]);
    crate(g,rib,0,low+h-.12,0,w+.34,.24,w+.34,[1]);crate(g,rib,0,low+h-.32,0,w+.16,.16,w+.16,[1]);
  }else{
    crate(g,galv,0,low+.015,0,w+.16,.03,w+.16,[0]);crate(g,'paint#c9a13f',0,low+.6,0,w+.012,1.14,w+.012,[0,1]);crate(g,galv,0,low+h-.02,0,w+.18,.04,w+.18,[1]);
  }
}
/** The side of an outer wall that looks into the yard: the same windows as outside, a door with its hood and lamp, gutter, downpipe, a vent. `v` is measured from the yard's floor. */
export function yard(wall,w,floor,top,kind,windows){
  const g=wall.part('yard side',wall.at,wall.yaw+pi),f=.215,at=v=>floor+v-wall.at[1],flat=(m,x,v,W,h,d,out=0)=>d<.02?g.front(m,x,at(v),f+out+d,W,h):crate(g,m,x,at(v),f+out+d/2,W,h,d,[2]);
  const T=top-floor;
  // The coping stands out over it. Below hangs the gutter on its hooks, and at the joint the pipe goes down into the ground.
  crate(g,galv,0,at(T-.62),f+.12,w,.13,.15,[4,5]);crate(g,dark,0,at(T-.55),f+.12,w,.012,.11,[0,2,3,4,5]);
  for(const k of [-.32,.32])crate(g,iron,k*w,at(T-.56),f+.07,.03,.2,.14,[1,2]);
  if(kind!=='vent'){
    const x=-w/2+.22;
    crate(g,galv,x,at((T-.62)/2+.15),f+.1,.1,T-.92,.1,[0,1,2]);bar(g,galv,[x,at(.32),f+.1],[x,at(.1),f+.26],.1);
    for(const v of [1.1,3.2,5.2])crate(g,iron,x,at(v),f+.06,.17,.05,.13,[2]);
  }
  flat(trim_,0,1.0,w,.09,.06);
  // The brick returns at each bend meet under a narrow metal corner guard, including the buff base.
  crate(g,'steel#81776c',w/2-.07,at(.42),f+.059,.14,.84,.026,[0,2]);
  if(kind==='pipe'){
    flat(iron,w*.28,1.66,.46,.52,.025);
    flat('paint#d6d0b9',w*.28,1.66,.41,.47,.006,.025);
    flat(red,w*.28,1.82,.37,.086,.006,.031);
    for(const k of range(3))flat(dark,w*.28,1.69-k*.06,.26,.014,.004,.031);
  }
  if(kind==='door'){
    const x=w>4?.7:.2;
    flat(iron,x,1.13,1.2,2.26,.08);flat('paint#6d2b30',x,1.08,1.02,2.12,.02,.07);flat(galv,x,.2,.96,.32,.008,.092);flat(pane,x+.24,1.6,.2,.6,.008,.092);flat(steel,x-.4,1.05,.05,.22,.05,.09);
    crate(g,galv,x,at(2.62),f+.32,1.6,.06,.64,[2]);for(const s of sides)bar(g,iron,[x+s*.68,at(2.2),f],[x+s*.68,at(2.6),f+.56],.04);
    lampBox(g,x+1.15,at(2.45),f);
    flat(red,x,2.95,1.1,.26,.03);g.text('POOL','paint#f1ead8',x,at(2.95),f+.04,.6,.14);
  }else if(kind==='vent'){
    flat(iron,.1,2.6,1.7,1.2,.06);for(let i=0;i<8;i++)flat(galv,.1,2.12+i*.137,1.56,.05,.03,.06);
    crate(g,galv,-w*.32,at(1.45),f+.12,.5,.7,.24,[2]);flat('paint#c9a13f',-w*.32,1.55,.2,.18,.004,.24);crate(g,galv,-w*.32,at(3.1),f+.05,.05,2.6,.05,[0,1,2]);
  }
  if(windows)for(const s of sides){
    const x=s*.73;
    flat(iron,x,3.9,1.4,2.73,.06);flat('paint#2c3f47',x,3.9,1.22,2.51,.006,.06);
    flat(iron,x,4.35,1.22,.06,.03,.06);flat(iron,x,3.6,.05,2.51,.03,.06);flat('ashlar#dfd4bb',x,2.47,1.5,.13,.16);
  }
}
/** A lamp in a cage of iron, as beside every back door. */
export function lampBox(g,x,y,f){crate(g,iron,x,y,f+.05,.2,.3,.1,[2]);crate(g,light,x,y-.02,f+.13,.13,.2,.08,[2]);crate(g,iron,x,y+.1,f+.14,.22,.03,.14);for(const s of sides)crate(g,iron,x+s*.075,y-.03,f+.175,.012,.24,.012,[0,1,2])}
/** The edge of a flat roof: a board of sheet metal all the way round, a drip, and the joists under it. */
export function eaves(slab,at,yaw,w,d,step=2.4){
  const g=slab.part('eaves',at,yaw);
  for(const s of sides){
    crate(g,'steel#8d8a84',0,-.06,s*(d/2+.03),w+.12,.5,.06);crate(g,'steel#8d8a84',s*(w/2+.03),-.06,0,.06,.5,d);
    crate(g,galv,0,.2,s*(d/2),w+.2,.04,.2);crate(g,galv,s*(w/2),.2,0,.2,.04,d);
    crate(g,iron,0,-.27,s*(d/2-.22),w,.3,.14,[1]);
  }
  const n=Math.floor(w/step);for(let i=0;i<n;i++)crate(g,'steel#77736d',(i+.5-n/2)*step,-.25,0,.1,.26,d-.5,[1]);
}
/** A wall between two rooms, painted like the concourse on both sides, with a cap on top. `kinds`: what hangs on the side towards the hall, one for each stretch. */
export function painted(g,W,H,kinds){
  for(const s of sides){
    const p=g.part('paint',g.at,g.yaw+(s>0?0:pi)),y=v=>v-H/2,f=.14;
    if(kinds?.length&&s>0){
      const signX=W*.22;
      p.front(iron,signX,y(2.15),f+.016,1.22,.54);
      p.front(board,signX,y(2.15),f+.021,1.16,.48);
      p.text('POOL',white,signX,y(2.15),f+.026,.78,.2);
      lampBox(p,signX,y(2.64),f);
      for(const k of sides)crate(p,galv,k*(W/2-.06),0,f+.012,.11,H,.024,[0,1,2]);
    }
    if(kinds?.length&&s<0){
      // The same wall as the back of the stands, thinner boards.
      const w=W/kinds.length;
      kinds.forEach((k,i)=>{const q=g.part('hall side',offset(g.at,g.yaw,(i-(kinds.length-1)/2)*w,0,-.045),g.yaw+pi);back(q,w,H,k,'POOL')});
      continue;
    }
    p.front(maroon,0,y(.76),f+.006,W,1.4);p.front(gold,0,y(1.5),f+.008,W,.08);p.front(black,0,y(.07),f+.01,W,.14);
  }
  const c=g.part('cap',g.at,g.yaw);crate(c,galv,0,H/2+.02,0,W+.04,.05,.36);
}

// East yard and concourse stay on their original slabs. Each bay owns its two narrow joints. There is
// no second sheet of paving under the joints, even where the old and new wings meet.
export function paving(g,left,right,start,finish,outside=false){
  const floor=.225,dx=(right-left)/3,n=Math.round((finish-start)/3.85),dz=(finish-start)/n;
  const tones=outside?['tileFloor#b6a996','tileFloor#b2a593','tileFloor#b9ad9a']:['concreteWorn#a69f94','concreteWorn#a49e93','concreteWorn#a9a297'];
  const rect=(m,x,z,w,d)=>g.mark(m,x+w/2,floor,z+d/2,w,d);
  const seam=outside?'granite#776959':'concrete#7b766f';
  for(const i of range(3)){
    const x=left+i*dx;
    rect(seam,x,start,.014,finish-start);
    for(const j of range(n)){
      const z=start+j*dz;
      rect(seam,x+.014,z,dx-.014,.014);
      rect(tones[(i*i+5*j+Math.floor(j/3))%3],x+.014,z+.014,dx-.014,dz-.014);
    }
  }
}

// Mud tracked in at the doors becomes faint crescents and dry straw in the narrow ways between stands.
// Coordinates here are in model metres so a trail continues across the boundary of two floor panels.
export function tracks(g){
  const [cx,,cz]=g.at,[width,depth]=g.props.size;
  const fits=(x,z,r)=>Math.abs(x-cx)<width/2-r&&Math.abs(z-cz)<depth/2-r;
  const random=k=>{const a=Math.sin(179.73*k+4.4)*4138.97;return a-Math.floor(a)};
  const patch=(x,z,w,d,material,k)=>{
    if(!fits(x,z,Math.max(w,d)))return;
    const points=range(9).map(i=>{
      const a=-2*pi*i/9,r=.65+.35*random(k+i);
      return [x-cx+w*r*Math.cos(a),.227,z-cz+d*r*Math.sin(a)];
    });
    g.face(material,...points);
  };
  // The polish of the sealed floor fades beside the loading route. Only the middle is worn pale.
  for(const [x,z,w,d] of [[-21.9,11.2,1.6,2.6],[-12.2,13.3,1.9,1.15],[-10.6,2.5,1.18,2.2],[-15.1,-4,2.15,.75],[-36,18,.85,2.1],[-57,-4,1.6,.85]]){
    patch(x,z,w,d,'concreteWorn#aea89c',x+z);
  }
  for(const [x,z,a,count] of [[-2,26,-1.48,7],[-12,17,-1.95,5],[-15.2,12,-2.56,5],[-12,3.9,-2.82,6],[-15.8,-4,-1.54,6],[-59,-4.3,1.51,5],[-36,22,3.09,5],[-36,-30,.07,5]]){
    const c=Math.cos(a),s=Math.sin(a);
    for(let i=0;i<count;i++){
      const k=x*31+z+i*5.46,l=i*.68+.12*random(k),off=(i%2?1:-1)*(.12+.13*random(k+2));
      const u=x+s*l+c*off,v=z+c*l-s*off;
      if(!fits(u,v,.32))continue;
      if(i===0||i===3)patch(u+.17,v-.04,.28,.19,'concreteWorn#908679',k);
      // The U is open at the heel. Parts of the rim are missing when the mud is nearly gone.
      const angle=a+.31*(random(k+1)-.5);
      const rim=(j,r)=>offset([u-cx,.23,v-cz],angle,r*Math.sin(j),0,r*1.16*Math.cos(j));
      for(let j=-3;j<3;j++){
        if(random(k+j+9)<.16+i*.05)continue;
        const t=j*.67;
        g.face(i<2?'concreteWorn#685342':'concreteWorn#857666',rim(t,.049),rim(t,.071),rim(t+.67,.071),rim(t+.67,.049));
      }
      for(const j of range(3)){
        const b=random(k+j+15),r=.015+.022*b;
        g.mark(j?'concreteWorn#817264':'concreteWorn#75614d',u-cx+(b-.5)*.38,.232,v-cz+.25*random(k+j+21),r,r*.65,k+j);
      }
    }
    if(!fits(x+.45,z,.55))continue;
    for(const j of range(12)){
      const t=x+j*2.34;
      g.mark(j%3?'canvas#b29a66':'canvas#827047',x-cx+.45+.62*(random(t)-.5),.231+j*.0004,z-cz+.6*(random(t+1)-.5),.009,.08+.17*random(t+3),a+random(t+4)*2.8);
    }
  }
}

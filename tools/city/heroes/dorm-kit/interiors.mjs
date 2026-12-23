// Plan dimensions from the housing sheets. Local +y points to the bedroom window.
import {seq,sides,turn,PI,sin,cos,black,steel,bone,oak,bronze,light,wine,tile} from '../theatre-center/kit.mjs'
export const cream='drywall#e7dcbf',gold='paint#d6b26a',maple='lumber#c49a64',navy='canvas#303953',walnut='lumber#7a4330',mat='carpet#73353a'
export function bedroom(s,floor,kind,n,x,y,z,a){
  const jackson=kind==='Jackson',suite=kind==='Jacinta'
  const w=jackson?3.7:2.7,d=jackson?4.3:3.7,base=[x,y,z]
  const p=(u,v,h=0)=>turn([u,v,h],a,base)
  const q=floor.global.at(x,y,z,a),wood=jackson?maple:'lumber#92704c',frame=jackson?maple:black
  const room=(u,v,U,V,door=0)=>s.room(kind+' '+n,p(u,v),p(U,V),z,z+3.21,cream,1,door,{supports:[floor]})
  room(-w/2,0,w/2,0,1.42)
  if(n===0||!jackson)room(-w/2,0,-w/2,d,kind==='Tower'?1.12:0)
  room(w/2,0,w/2,d,kind==='Tower'?1.12:0)
  q.box(0,d/2,.017,w,d,.034,suite?'woodFloor#965e40':jackson?'tileFloor#c4af88':'tileFloor#d9d7d1')
  q.box(0,d/2,3.17,w,d,.09,'ceilingTile#dddace')
  q.box(0,d/2,3.09,1.06,.29,.09,light)
  const bed=(k,loft)=>{
    const b=q.at(k*(w/2-.53),suite?2.46:jackson?1.96:2.44)
    for(let t of sides){
      for(let j of sides)b.box(t*.423,j*.98,.84,.059,.068,1.68,frame)
      for(let j=0;j<5;j++)b.box(0,t*.98,.36+j*.29,.86,.065,.085,frame)
      b.box(.421*t,0,loft-.1,.066,1.95,.176,frame)
    }
    b.box(0,0,loft+.079,.89,2.03,.15,navy)
    if(n%3===1||k===1){
      b.box(0,.77,loft+.22,.66,.38,.14,'canvas#d9d3bd')
      b.box(.015,-.52,loft+.205,.93,.86,.095,n%2?mat:'canvas#909d99')
      for(let j of seq(6))b.box(.015,-.88+j*.09,loft+.261,.93,.022,.023,bone)
    }
  }
  bed(1,suite?1.25:.78)
  if(!suite)bed(-1,jackson?.78:1.46)
  function drawers(u,v,W,H){
    q.box(u,v,H/2,W,.55,H,wood)
    for(let j=0;j<3;j++){
      q.box(u,v-.29,H*(j+.5)/3,W-.044,.036,H/3-.025,maple)
      q.box(u,v-.32,H*(j+.5)/3,.18,.045,.033,steel)
    }
  }
  if(jackson){
    q.box(0,3.88,.78,3.57,.69,.084,maple)
    for(let k of sides){
      drawers(k*1.48,3.91,.62,.76)
      q.box(k*1.74,2.17,1.85,.078,1.51,.66,'canvas#a88057')
      for(let j=0;j<2;j++)q.box(k*1.57,2.24,2.26+j*.35,.47,1.88,.057,wood)
      q.chair(.8*k,3.21,0,PI,wine)
    }
  }else{
    const h=q.at(-.969,.68,0,PI/2)
    for(const k of sides)h.box(k*.419,0,.91,.05,.58,1.82,wood)
    for(const v of [.12,1.45,1.82])h.box(0,0,v,.88,.57,.059,wood)
    h.rod([-.38,0,1.35],[.38,0,1.35],.02,steel)
    const desk=q.at(suite?-.97:.99,suite?2.83:.7,0,PI/2)
    desk.box(0,0,.76,1.08,.61,.064,wood)
    for(const k of sides)desk.box(k*.48,0,.38,.078,.58,.76,wood)
    drawers(-.94,1.96,.68,.73)
    if(suite)desk.chair(0,-.49,0,PI,wine)
  }
  // An open carton, a few textbooks, a loose key, fairy lights left on a pin board.
  const box=q.at(n%2?.27:-.26,2.84,.04,n*.39)
  for(let k of sides){box.box(k*.24,0,.17,.015,.39,.34,'osb#a77b4e');box.box(0,k*.19,.17,.49,.018,.34,'osb#a77b4e')}
  for(let j of seq(4))box.box(.04,0,.056+j*.086,.31,.27,.079,[wine,navy,bone,maple][j])
  if(n%2)for(let i of seq(14))q.box(-w/2+.13,.46+i*.2,2.77-.17*sin(i*.61),.057,.065,.065,i%2?light:'paint#d16f53!0.8')
  s.lamp(...p(0,d/2,2.86),190,3.15)
  s.place(kind+' bedroom '+(n+1),...p(0,1.16))
  s.route('Room '+n,p(0,-1),p(0,1.23))
  s.shot('room'+n,p(0,-.33,1.53),p(0,2.81,1.21),65)
}
export function reception(s,q,kind){
 const jackson=kind==='Jackson',tower=kind==='Tower'
 const sign=tower?'TOWEL HALL':jackson?'JACKSUN HALL':'SAN JACINTA HALL'
 q.box(0,0,.56,4.8,.83,1.12,jackson?walnut:wine)
 q.box(0,0,1.15,4.92,.94,.084,jackson?'granite#436553':'granite#bdb5aa')
 q.box(0,1.53,1.61,5.48,.27,3.22,cream)
 q.box(0,1.29,2.69,5.31,.26,.81,jackson?black:wine)
 q.at(0,0,0,PI).text(sign,0,-1.15,2.67,4.1,.39,gold,true)
 if(jackson)for(let j of seq(18))q.box(0,1.32,1.24+j*.055,4.63,.06,.052,steel)
 if(tower)q.at(0,0,0,PI).text('TXSL',0,.422,.64,2.86,.65,bone,true)
 for(let i of seq(4))q.rod([-1.96+i*1.31,.82,3.31],[-1.96+i*1.31,.82,3.43],.102,light,9)
}
export function lifts(q){
 q.box(0,0,1.61,5.54,.31,3.22,wine)
 for(let k of sides){
   q.box(k*1.28,.18,1.24,1.98,.18,2.49,bronze)
   for(let t of sides)q.box(k*1.28+.451*t,.29,1.16,.89,.069,2.32,steel)
   q.box(k*1.28,.17,2.71,.31,.083,.12,light)
 }
 q.box(0,.23,1.18,.16,.067,.43,steel)
}
export function sofa(q,m){
 q.box(0,0,.28,1.87,.78,.43,m)
 q.box(0,.34,.58,1.92,.21,.69,m)
 for(let j of sides){
   q.box(.89*j,0,.53,.14,.8,.38,m);q.box(.41*j,-.04,.52,.79,.58,.16,m)
   q.box(.41*j,.16,.77,.79,.16,.47,m)
 }
}
export function stair(s,floor,x,y,z,h,label){
 const q=s.ramp('student stair',[x,y,z],[x,y+7,h],2.25,'concrete#bcb3a7',0,{inside:1,supports:[floor]})
 const n=q.props.size[1]
 for(let j=0;j<23;j++)q.top.box(0,(j-11)*n/23,.019,2.23,.051,.034,steel)
 for(let t of sides){
   q.top.box(t*1.09,0,.96,.057,n,.057,bronze)
   for(let j=-3;j<=3;j++)q.top.box(t*1.09,j*n/7,.48,.057,.055,.96,bronze)
 }
 s.place(label+' foot',x,y,z);s.place(label+' landing',x,y+7.62,h)
 s.route(label,[x,y-.61,z],[x,y,z],[x,y+7,h],[x,y+7.61,h])
}

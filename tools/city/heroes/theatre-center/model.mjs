import {Site,seq,sides,polar,turn,between,PI,sin,cos,hypot,atan2,abs,min,max,ceil,round,black,steel,bone,oak,bronze,light,wine} from './kit.mjs'
const s=new Site('theatre-center')
const red='brickPainted#a7473f@0.15',door='paint#812f2c',blue='paint#43536a',plate='paint#395e7b',deck='concreteWorn#b08f82',cream='concrete#dad3bf',cap='membrane#694739'
const dark='paint#2e2e31',wood='woodFloor#594238',plaster='drywall#ddd2b8',ground=.26
const ring=s.info.footprints[0].map(p=>p.slice())
// Split two corner vertices at the north and west door centres. Keep the measured ellipse.
for(const i of [9,0]){
  const p=ring[i],l=ring.at(i-1),r=ring[i+1]
  ring.splice(i,1,between(l,p,.5),between(p,r,.5))
}
const outer=(p,r)=>p.map(v=>v*(1+r/hypot(...p)))
const oct=i=>[...polar(PI/8+i*PI/4,11.6)].map((v,j)=>v+2*j)
const boxes=[],tower=[]
for(let i=0;i<ring.length;i++){
  let A=ring[(i+1)%ring.length],B=ring[i],C=outer(A,2.7),D=outer(B,2.7),w=hypot(A[0]-B[0],A[1]-B[1]),entry=abs(atan2(A[1]+B[1],A[0]+B[0])/(PI/2)-round(atan2(A[1]+B[1],A[0]+B[0])/(PI/2)))<.04
  let q=s.wall('glazed masonry',A,B,-1.8,5.65,red,0,{build:'brick',hole:entry?[-1.29,1.84,1.29,4.85]:null})
  let up=s.wall('drum',A,B,5.65,11.65,red,1,{build:'brick'})
  boxes.push(up)
  up.foot.box(0,0,5.97,w+.04,.36,.105,black)
  const r=s.poly('deck',[A,B,D,C],ground,deck,0,{t:.36,under:'concrete#705c54'})
  let f=q.foot.at(0,0,2.06)
  if(entry){
    for(let j of sides){
      const leaf=f.at(j*1.31,-.51,0,PI/2)
      leaf.box(0,0,1.34,1.24,.09,2.68,door)
      leaf.box(0,.052,1.52,.85,.035,.38,black)
      leaf.box(0,.09,1.14,1,.05,.053,steel)
      f.box(j*1.32,.16,1.4,.09,.16,2.82,door)
    }
    f.box(0,.22,2.86,2.8,.38,.17,door)
    for(let j=0;j<7;j++)f.box(0,.14,3.04+j*.07,.83,.08,.04,'paint#672e29')
    s.lamp(...turn([0,.6,3.42],q.a,[q.p[0],q.p[1],0]),130)
  }else{
    const rail=s.wall('deck guard',C,D,ground,1.33,null,0,{kind:'rail',build:'railing',t:.055,supports:[r]})
    rail.foot.rail(rail.props.size[0],1.03,.28)
    if(i%2===0){rail.foot.box(-rail.props.size[0]/2,0,.53,.37,.4,1.1,cream);rail.foot.box(-rail.props.size[0]/2,0,1.1,.4,.43,.08,bone)}
  }
  const N=entry?1:round(w/2.2),span=w*1.09/N
  const fr=f.at(0,2.14,0)
  for(let z of [7.21,7.42])fr.box(0,0,z,N*span+.08,.08,.072,blue)
  for(let j=0;j<N;j++){
    let m=fr.at(span*(j-(N-1)/2),0)
    m.box(-span/2,0,4, .108,.125,8,blue)
    const pt=(a,r,y)=>[r*cos(a),y,8+r*sin(a)*min(1,2.4/span)]
    for(let k=0;k<10;k++){
      let a=k*PI/10,b=(k+1)*PI/10,r=span/2
      for(let t of sides){
        const p=[pt(a,r-.056,.06*t),pt(b,r-.056,.06*t),pt(b,r+.056,.06*t),pt(a,r+.056,.06*t)]
        m.face(blue,...(t===1?p:p.reverse()))
      }
      m.face(blue,pt(a,r+.056,.06),pt(b,r+.056,.06),pt(b,r+.056,-.06),pt(a,r+.056,-.06))
    }
    for(let k of [-1,0,1])m.box(k*span*.22,0,7.32,.041,.074,k?2.86:3.57,blue)
    for(let k of [-1,1])for(let j of [0,1,2]){
      const x=k*span*(j%2?.32:.11),z=6.01+j*.7+(k>0?.35:0)
      m.box(x,0,z,span*.18,.066,.32,plate,20)
    }
  }
  // Wedge from the exact survey edge to its projection on the octagonal fly loft.
  function inset([x,y]){
    y-=2
    const scale=11.6*cos(PI/8)/max(...seq(8).map(i=>x*cos(i*PI/4)+y*sin(i*PI/4)))
    return [x*scale,2+y*scale]
  }
  const angular=p=>(atan2(p[1]-2,p[0])+PI*2)%(PI*2)
  const corners=seq(8).map(oct).filter(p=>(angular(A)-angular(p)+PI*2)%(PI*2)<(angular(A)-angular(B)+PI*2)%(PI*2))
  const edges=[inset(A),...corners,inset(B)]
  for(let j=0;j<edges.length-1;j++)s.poly('membrane',[between(A,B,j/(edges.length-1)),between(A,B,(j+1)/(edges.length-1)),edges[j+1],edges[j]],11.46,cap,2,{kind:'roof',under:dark,supports:[up]})
  s.far.face(red,[...B,0],[...A,0],[...A,11.6],[...B,11.6])
}
for(let i=0;i<8;i++){
  let A=oct(i+1),B=oct(i),q=s.wall('board formed loft',A,B,11.21,23.07,'concrete#d5ceba@0.48',3,{t:.38,back:dark,supports:boxes.filter(p=>cos(atan2(p.p[1]-2,p.p[0])-(i+1)*PI/4)>.85)})
  for(let x=-4;x<=4;x+=2)q.box(x,.192,0,.028,.01,11.84,'concrete#9d9a90',16)
  for(let z of [-2,2,5.87])q.box(0,.2,z,8.93,.03,.047,'paint#aaaba0',16)
  tower.push(q)
}
s.poly('loft cap',seq(8).map(oct),23.03,'membrane#998e80',4,{kind:'roof',under:dark,supports:tower})
s.far.rod([0,2,11.5],[0,2,23.07],11.6,cream,8)
s.far.face(cap,...ring.map(p=>[...p,11.6]))
const banks=[[138.31,-35.99,196.89],[210.51,-36,250.65],[156.25,-35.89,322.42],[84.88,-34.8,269.23]]
for(let i=0;i<4;i++){
  const name=['North','East','South','West'][i],A=s.local(banks[i]),B=[[1.18,29.02],[25.95,-.22],[1.38,-29.39],[-25.98,-.23]][i].concat(ground-.025)
  A[2]+=.105
  const a=atan2(B[1]-A[1],B[0]-A[0])-PI/2
  s.place(name+' bank',...A);s.place(name+' door',...B)
  const path=[A,B,turn([0,i%2?21.8:25,ground],-i*PI/2)]
  s.route(name+' bridge',A,B,[0,0,0].map((_,k)=>k===2?ground:path[2][k]))
  for(let j=0;j<8;j++){
    const start=between(A,B,j/8),end=between(A,B,(j+1)/8)
    const b=s.ramp('bridge '+name,start,end,3.35,deck,0,{kind:'floor',t:.32,under:'concreteWorn#74675a'})
    const L=b.props.size[1]
    for(const side of sides){
      const p=b.top.at(1.53*side,0,0,PI/2)
      p.rail(L,1.04,.255)
      if(j%2===0||j===7){
        const h=p.at(j===7?L/2:-L/2,0)
        h.box(0,0,.56,.4,.43,1.17,cream);h.box(0,0,1.16,.45,.48,.075,bone)
        h.box(-.21,0,.4,.03,.28,.2,bone)
      }
    }
    if(i===3&&!j){
      const sign=b.top.at(2.82,-L/2,0,PI)
      sign.sign('Theatre/Canter');sign.text('430 Noon',0,.052,.5,.71,.105)
      s.shot('west-sign',[-68,-3.8,2.36],[-32,1,4.3],44)
    }
  }
}
for(let k of [-1,1]){
  const island=s.floor('fountain',-42,k*24,-41,k*24+1,-1.32,black)
  for(let j=0;j<15;j++){
    const fan=island.top.at(0,0,0,j*2*PI/15)
    for(let i=0;i<5;i++){
      const p=t=>[3*t,0,6.5*t*(1-t)]
      fan.rod(p(i/5),p((i+1)/5),.022,'paint#b9cece',3,.032,false)
    }
  }
  for(let j=0;j<140;j++){
    const x=-59+s.random()*4,y=k*(4+s.random()*16),h=1+s.random()*2
    island.global.rod([x,y,-1.45],[x+s.random()*.6,y+.3,h-1],.041,j%3?'canvas#888458':'canvas#b19a66',3,.006,false)
  }
  for(let j=0;j<3;j++){
    const x=-57+j*13,y=k*(32+13*j),tree=island.global.at(x,y,-1)
    tree.rod([0,0,0],[.8,0,14],.64,'planks#64584e',7,.12)
    for(let i=0;i<18;i++){
      const b=tree.at(.35,0,4+i*.48,i*2.4)
      b.rod([0,0,0],[4,0,3],.15,'planks#685e55',4,.035,false)
      for(let t of sides)b.rod([3,0,2.25],[4.8,2*t,4],.068,'planks#67564d',3,.01,false)
    }
  }
}
s.shot('west',[-59,0,2.22],[-24,0,5.8],51)
s.shot('pano060',[-54,0,2.14],[-26,12,6],63)
s.shot('pano120',[-54,0,2.14],[-26,-14,5],63)
s.shot('northwest',[-53,47,1.8],[-18,7,7],52)
// PAC. Trace the stepped perimeter. Stone corner pavilions frame the double-height curtain wall.
const buff='ashlar#c5ab88',clay='clayTile#b66f57',pac=s.info.footprints[1]
const pacWalls=[]
for(const i of seq(pac.length)){
  let A=pac[(i+1)%pac.length],B=pac[i],len=hypot(A[0]-B[0],A[1]-B[1]),n=ceil(len/5)
  for(let j=0;j<n;j++){
    const p=s.wall('PAC limestone',between(A,B,j/n),between(A,B,(j+1)/n),-1,13.19,buff,0,{build:'limestone'})
    pacWalls.push(p)
    if(len/n>2.6){
      for(let h of [5.2,10]){
        p.global.at(p.p[0],p.p[1],h,p.a).box(0,.14,0,len/n-.64,.15,3.5,'paint#3d474b')
        p.global.at(p.p[0],p.p[1],h,p.a).box(0,.24,0,.11,.1,3.5,bronze)
      }
    }
    p.box(0,.12,6.92,len/n+.04,1,.36,clay)
  }
}
for(const [x,y,X,Y,z] of [[-175,-60,-99,-42,13.3],[-166,-85,-100,-60,13.3],[-174,-100,-116,-85,13.3],[-162,-105,-117,-100,13.3],[-152,-94,-123,-62,29.55],[-109,-52,-98,-43,19],[-111,-83,-99,-74,19]]){
  const q=s.floor('PAC roof',x,y,X,Y,z,clay,1,{kind:'roof',t:z>15?z-13:1,under:buff,supports:pacWalls.filter(p=>p.p[0]>x-6&&p.p[0]<X+6&&p.p[1]>y-6&&p.p[1]<Y+6).concat(pacWalls.slice(0,2))})
  if(z>15){
    q.box(0,0,0,X-x+.06,Y-y+.06,z-13.02,buff)
    q.top.box(0,0,-.16,X-x+1.3,Y-y+1.3,.36,clay)
    if(z<20){
      const arch=q.global.at(X+.12,(y+Y)/2,3,-PI/2)
      arch.box(0,0,5.5,5,.17,11,black)
      for(let j=0;j<16;j++){
        let p=i=>[2.5*cos(i*PI/16),.09,11+2.5*sin(i*PI/16)]
        arch.face(black,[0,.09,11],p(j),p(j+1))
      }
      for(let j=-2;j<=2;j++)arch.box(j,.11,6.4,.095,.13,12.6,bronze)
    }
  }
  s.far.box((x+X)/2,(y+Y)/2,z/2,X-x,Y-y,z,buff)
}
s.shot('pac',[-58,-93,3.8],[-114,-61,11],52)
// The room list and seating capacities are known. This plan is designed for the Herald.
const z=ground,gallery=6.16,stage=1.88,inner={inside:1},slab=(...p)=>s.floor(...p)
const lobby='carpet#682328',vinyl='tileFloor#53443a'
const front=s.poly('island slab',ring,z,vinyl,0,{...inner,t:.28})
const g=front.global
for(let i=0;i<ring.length;i++){
  const A=outer(ring[i],-3.1),B=outer(ring[(i+1)%ring.length],-3.1),a=atan2(A[1]+B[1],A[0]+B[0])
  const w=hypot(B[0]-A[0],B[1]-A[1])
  const door=abs(sin(2*a))<.12||i%4===2
  if(!(A[0]<-17&&abs(A[1])<7))s.room('ring',A,B,z,5.98,plaster,0,door&&w>2.9?2.25:0)
  const apron=s.poly('gallery',[A,B,ring[(i+1)%ring.length],ring[i]],gallery,vinyl,1,{...inner,under:plaster,supports:[boxes[i]]})
  s.room('upper ring',A,B,gallery,11.24,plaster,1,door&&w>2.9?2.25:0,{supports:[apron]})
  const p=apron.global.at((A[0]+B[0])/2,(A[1]+B[1])/2,0,atan2(B[1]-A[1],B[0]-A[0]))
  for(let k of [4.7,4.83])p.box(0,-.27,k,w+.1,.06,.07,bronze)
  if(!door&&i%2===0){
    p.box(0,-.12,1.93,1.12,.1,1.55,black)
    p.box(0,-.18,1.93,1.01,.04,1.41,i%3?wine:blue)
    p.text(i%3?'MACBETH':'THE TEMPEST',0,-.21,2.13,.89,.14,bone,true)
  }
  if(i%2===0){
    const at=outer(between(A,B,.5),1.4)
    for(let h of [4.13,9.6])s.lamp(...at,h,350,6)
    p.box(0,-1.43,5.89,1.31,.21,.12,light)
  }
}
g.box(-16.2,0,z+.012,8,12,.023,lobby)
const ticket=s.room('box office',[-19,4],[-14.5,4],z,5.9,wine,0,0,{hole:[-1.8,1,1.8,2.43]})
ticket.foot.box(0,-.1,.96,4,.52,.12,oak)
ticket.foot.at(0,0,0,PI).text('TICKETS',0,.09,2.73,1.91,.27,bone)
for(let i=0;i<3;i++){
  g.box(-18+i*2.6,-4.3,.73,2.2,.58,.15,oak)
  for(let t of sides)g.box(-18+i*2.6+t*.86,-4.3,.49,.14,.52,.45,black)
}
s.lamp(-15,0,3.85,500,8)
s.place('Box office',-15,2.9,z)
for(let k of sides){
  s.room('wings',[k*10,-11],[k*10,11],z,11.28,dark,0,2.86)
  s.room('crossover',[-10,k*11],[10,k*11],z,5.94,dark,0,3.6)
  const stairs=s.ramp('gantry stair',[k*13,2,z],[k*13,11,gallery],2.24,black,0,{...inner,supports:[boxes[k>0?28:11]]})
  const flight=stairs.top
  for(let i of seq(31)){
    const step=flight.at(0,(i-15)*10.77/31)
    step.box(0,0,.026,2.23,.05,.05,steel)
    for(let t of sides)if(i%3===0)step.box(t*1.09,0,.5,.044,.044,1,steel)
  }
  for(let t of sides)flight.box(t*1.09,0,1, .05,10.9,.05,steel)
  const landing=slab('upper crossover',k*12-3,11,k*12+3,14,gallery,dark,1,{...inner,supports:[stairs]})
  const cat=slab('side catwalk',k*8-1,-9,k*8+1,13,gallery,black,1,{...inner,build:'steelDeck',supports:[landing]})
  for(let y=-8;y<10;y+=3){
    cat.top.at(-k, y-2,0,PI/2).rail(3,1,.5)
    cat.top.box(.8*k,y-2,2.62,.058,.058,5.25,steel)
  }
  s.place('Gantry stair '+k,k*13,2,z);s.place('Catwalk '+k,k*8,2,gallery)
  s.route('Gantry '+k,[k*13,1,z],[k*13,2,z],[k*13,11,gallery],[k*13,12.5,gallery],[k*8,12.5,gallery],[k*8,-8,gallery])
}
slab('cross grid',-7,-9,7,-7,gallery,black,1,{...inner,build:'steelDeck'})
const booth=slab('control room',-6,-15,6,-9,gallery,vinyl,1,inner)
s.room('booth glass',[-6,-9],[6,-9],gallery,10.4,black,1,0,{hole:[-4.8,1,4.8,3.3]})
for(const k of sides)s.room('booth side',[6*k,-15],[6*k,-9],gallery,10.4,black,1,1.9)
slab('projection walkway',-9,-11,9,-9,gallery,black,1,inner)
for(let i=0;i<4;i++){
  let q=booth.top.at(-4.2+2.8*i,1.35)
  q.box(0,0,.7,2.55,.8,.12,bronze);q.box(0,.24,1.14,.9,.09,.64,black);q.box(0,.18,1.14,.83,.04,.55,'paint#447899!0.3')
  for(let j=0;j<12;j++)q.box(.061*j-.35,-.18,.78,.024,.16,.07,j%3?steel:light)
  q.chair(0,-.65,0,PI)
}
s.place('Booth',0,-12,gallery);s.lamp(0,-12,8.7,200)
s.room('shop north',[-8,19],[8,19],z,6.3,'block#b5ac9c',0,3.1)
for(let k of sides){
  s.room('shop side',[k*8,11],[k*8,19],z,6.3,'block#b5ac9c',0,2.25)
  const q=g.at(k*4.9,16,z)
  q.box(0,0,.88,3.21,1.2,.16,oak)
  for(let t of sides)q.box(t*1.31,0,.41,.13,1,.82,bronze)
  q.box(0,0,1.08,.08,.66,.28,steel)
  for(let i=0;i<12;i++)q.box(0,2.4,.3+i*.19,3.88,.41,.13,i%3?oak:'osb#bc9662')
  s.lamp(k*4.5,15,4.4,620)
}
s.place('Scene shop',0,15,z)
slab('scene shop ceiling',-8,11,8,19,6.51,vinyl,1,inner)
for(const [x,y,X,Y,label] of [[-15,-12,-10,-6,'Dressing A'],[-10,-17,-4,-11,'Dressing B'],[3,-17,12,-11,'Studio']]){
  const studio=x>0,m=studio?dark:plaster
  s.room(label,[x,y],[X,y],z,5.93,m,0,2)
  for(let t of [x,X])s.room(label,[t,y],[t,Y],z,5.93,m,0,1.92)
  const deck=slab(label,x,y,X,Y,gallery,vinyl,1,inner)
  s.place(label,(x+X)/2,(y+Y)/2,z);s.lamp((x+X)/2,(y+Y)/2,3.65,420)
  if(studio){
    for(let i=0;i<8;i++)deck.global.box(x+.5+i,y+3,5.51,.06,5.9,.06,steel)
    for(let j of seq(3))for(let i of seq(9))deck.global.chair(4+i*.76,-16.4+j*.75,z,PI)
    deck.global.box(7.5,-12.37,z+.12,6,2,.24,black)
  }else for(let j=1;j<=3;j++){
    const q=deck.global.at(x+j*1.31,y+.19,z,PI)
    q.box(0,0,1.63,1.14,.12,1.28,'steel#b9c2c1')
    q.box(0,.17,.91,1.31,.65,.12,oak)
    for(let k of sides)for(let i=0;i<5;i++)q.rod([.55*k,.05,1.14+i*.24],[.55*k,.18,1.14+i*.24],.062,light,8)
  }
}
// Raised stage and seating decks leave a continuous low orchestra trench, open at both ends.
const props={...inner,build:'woodFloor',t:stage-z}
const traps=[]
for(let i of seq(7))for(let j of seq(5)){
  const trap=(i===1||i===5)&&j===2,x=i*2-7,y=j*2-3
  const p=slab(trap?'trap':'stage',x,y,x+2,y+2,stage,trap?'woodFloor#654f3e':wood,0,props)
  if(trap){traps.push(p.id);s.place('Trap '+i,x+1,y+1,stage);p.top.box(0,-.83,.008,.32,.055,.015,steel)}
}
for(let k of sides){
  s.ramp('stage left right',[k*9.8,0,z],[k*7,0,stage],2.55,wood,0,inner)
  s.ramp('upstage escape',[k*5,10.1,z],[k*5,7,stage],2.12,wood,0,inner)
  s.place('Scene dock '+k,k*5,10.1,z)
  s.route('Wing '+k,[13*k,0,z],[9.8*k,0,z],[7*k,0,stage],[5*k,0,stage],[5*k,7,stage],[5*k,10.1,z])
  const truss=g.at(k*6.27,6.37,stage)
  for(let t of sides)for(let u of sides)truss.box(t*.56,u*.54,3.61,.12,.12,7.22,oak)
  for(let j of seq(15))truss.box(0,-.55,j*.42,1.22,.13,.1,oak)
  for(let j of seq(12)){
    const p=t=>[-k*6.27*(1-cos(t*PI/24)),0,7.8*sin(t*PI/24)]
    truss.rod(p(j),p(j+1),.21,'lumber#7b4932',6,.21,false)
  }
  for(let j of seq(18))g.rod([k*9.49,1+j*.4,.26],[k*9.49,1+j*.4,10.6],.21,j%2?'canvas#302f35':'canvas#382e34',7,.21,false)
  for(let j of seq(8))g.rod([k*8.91,2+j*.18,1],[k*8.91,2+j*.18,11],.027,'canvas#bba281',4)
  s.lamp(k*6,1,5.18,1600,9,0x42bde5)
  s.banner(9.12*k,5,5.7,k*PI/2)
}
for(let j=0;j<5;j++){
  const riser=slab('house',-7,-10.75+j,7,-9.75+j,stage+.3*(4-j),dark,0,{...props,t:stage-z+.3*(4-j),supports:[boxes[18],boxes[19]]})
  for(let i=0;i<18;i++)riser.top.chair((i-8.5)*.71,0,0,PI)
}
s.place('Orchestra pit',0,-4.37,z);s.place('Revolve',0,2,stage)
s.route('Pit',[-8,-4.38,z],[8,-4.38,z])
const fly=[]
for(let j=0;j<3;j++){
  const y=1+j*2.3
  const bar=s.wall('fly batten',[-6.3,y],[6.3,y],9.4,9.54,black,2,{...inner,t:.13,kind:'rail',build:'railing',supports:tower})
  for(let t of sides)bar.box(t*5,0,6.6,.035,.035,13.2,steel)
  const x=j===0?-4:j===1?4:0
  const flat=s.wall('painted flat',[x-2,y],[x+2,y],j===2?3.8:5.7,9.38,j===2?'canvas#c19862':'canvas#bf8370',2,{...inner,build:'studSiding',t:.11,supports:[bar]})
  const a=flat.foot.at(0,0,0,PI)
  for(let i of seq(3))for(let k of sides)a.box(1.07*k,.071,.66+i*1.03,.97,.025,.67,'paint#374e61')
  a.box(0,.08,1.01,.71,.065,2.02,wine)
  a.box(0,.086,3.4,3.93,.04,.46,bone)
  a.text(j===2?'TEXAS SLATE':'ARBA',0,.119,3.4,3,.31,wine,true)
  if(j===2)for(let i of seq(7))a.box(-1.8+i*.6,.076,4.51,.16,.05,1.67,door)
  s.place('Fly '+j+' impact',x,y,stage);fly.push({bar:bar.id,flat:flat.id,position:s.world([x,y,stage])})
}
for(let j of seq(14)){
  g.box(0,j-6,10.72,18,.09,.09,steel);g.box(j-6.5,1.4,10.59,.1,14,.1,steel)
}
s.place('House',0,-9.42,stage+.9);s.place('West lobby',-16,0,z)
s.route('West lobby',[-24.5,0,z],[-10.2,0,z])
s.shot('house',[0,-9.46,4.43],[0,2,4.4],47)
s.shot('scaffold',[2,-6.9,3.96],[0,5,5.7],64)
s.shot('lobby',[-22,0,1.92],[-12,2,2.02])
s.shot('shop',[0,12,1.93],[5,17,1.74])
s.extra={traps,fly,spots:[s.world([-4,-4,9.1]),s.world([4,-4,9.1])],probes:[[-23,-26,0],[23,26,12]]}
await s.save(`The active Mainstage and Studio are flexible black boxes. The room list is documented. All interior positions, the pit, seating, stage machinery and lights are fight design. The PAC shares this model and reaches 29.55 m above the theatre datum, explaining the compiler height warning. The pond uses terrain water. The bridge decks follow surveyed landings. Fountain spray and bare trees are static approximations.

Use World.collapse with local panels ${traps.join(' or ')} to open a trap. Fly bars ${fly.map(p=>p.bar+' drops panel '+p.flat).join(', ')} release their flats. The stage cue and lighting controls are in show.mjs. Site coordinates and test paths are in site.json.`)

import { clamp,mix,face,type Score } from '../score.ts';
const yaw=-2.3466918522558746;
export const dineIn:Score=f=>{
  const supper=f.is('Stay for supper'), truce=!f.from('Get past the guards');
  if(f.is('Follow the soup cart','Walk with the escort','Pass under the neon')){
    const a=f.at(f.is('Follow the soup cart')?f.m.start:'cook'),b=f.at(f.is('Follow the soup cart')?'cook':'cobbler');
    const cart=mix(a,b,clamp(f.is('Pass under the neon')?1:(f.elapsed+4)/36)),turn=face(a,b);
    f.put('cart','cart',cart,{yaw:turn});
    f.actor('soup','cook',f.at(cart,0,0,1.05,turn),f.has('camp/bowls')?'work':'walk',turn);
    f.put('pot','bucket',f.at(cart,0,1.46,0,turn),{size:1.67});
    f.light('mess',f.at(cart,0,2.2),286,7);
    f.actor('tailor','owner',f.at('cobbler',0,0,.46),f.has('camp/awl')?'wave':'work');
    f.put('tools','tools','sole');
    f.light('stove',f.at('cobbler',0,1.71),210,6);
  }
  f.light('drive',f.at('awning',0,2.1),465,9,0xc77aff);
  f.light('counter',f.at('counter',0,2.28),140,6,0xfedcb7);
  f.light('grill',f.at('prep',0,2.1),185,7,0xc3d7fd);
  const spot=(x:number,y:number,z:number)=>f.at('table',x,y,z,yaw);
  const wrap=f.age('meal/wrap'),fold=clamp(wrap/2.9);
  if(truce){
    const time=f.elapsed,writing=supper&&time>=5&&time<12;
    f.actor('quartermaster','quartermaster',spot(-.17,-.77,-1.28),writing?'write':supper&&time>=24&&time<32?'wrap':!f.active('bread')&&supper?'eat':'sit',yaw+Math.PI);
    f.light('supper',spot(0,1.05,-.66),74,4,0xffae61);
    const center=spot(.14,.107,-.69);
    f.put('ledger','ledger',center,{yaw});
    f.put('leaf','cover',f.at(center,0,.057),{yaw,roll:supper?clamp(time/1.27)*3.13:0});
    f.put('tally','quill',spot(.31+.055*Math.sin(f.t*5),.169,-.7),{yaw,roll:writing?.15*Math.sin(7*f.t):1.3});
    if(!supper||f.active('bread'))f.put('loaf','meal',spot(-.51,.041,-.58),{yaw});
    if(fold>0)f.put('wrapped','parcel',spot(-.48,.088,-.57+.49*fold),{yaw,size:.5+.5*fold,roll:(1-fold)*.67});
  }else if(!f.is('complete'))f.put('toGo','parcel',f.at('pass',.32,.89,.22,yaw),{yaw});
  if(f.active('breakerPin'))f.put('cold','pin','breakerPin',{yaw,roll:f.has('cooler/bang')?.12*Math.sin(f.t*8):0});
  if(f.active('bell')){
    f.put('sign','bell','bell',{yaw,roll:.13*Math.sin(f.t),size:1.63});
    f.light('search',f.at('sign',0,-1),1800,11,0xc79af2);
  }
  if(f.is('Intercept the supply cart','Turn the queue around')){
    const tip=f.has('lane/spill')||f.has('lane/crash');
    f.put('supply','cart',f.at('speaker',0,tip?.5:0),{yaw,roll:tip?1.3:0});
  }
  if(f.active('cutBand')||f.s.bossPhase==='cases'){
    const rattle=f.recent('cases/rattle',1)?.08*Math.sin(31*f.t):0;
    f.put('strap','band','cutBand',{yaw,roll:rattle});f.put('buckle','latch','unbuckle',{yaw:yaw+1.57});
    f.light('cases',f.at('stack',.62,.4,.77,yaw),104,3);
  }
  if(f.s.bossPhase==='rack'||f.active('pullChain')){
    const age=f.age('rack/swing');
    f.put('chain','chain',f.at('pullChain',0,2.05),{yaw,roll:.16*Math.sin(age*3.25)*(f.recent('rack/creak',1)?1.7:1)});
    f.put('catch','latch','shootLatch',{yaw,size:1.35});
    f.light('pull',f.at('chain',0,.72,.53,yaw),130,4);
    f.light('latch',f.at('latch',0,.28,.44,yaw),63,2);
    if(age>=0&&age<3.7)f.actor('show','cook',f.at('chain',0,-1.1,.51,yaw),'pull',yaw);
  }
  if(f.has('cases/spill')||f.s.bossPhase==='rack'||f.from('Pack the food')){
    const u=f.has('cases/spill')?clamp(f.age('cases/spill')*1.32):1;
    for(let i=0;i<3;i++)f.put('flour'+i,'crate',f.at('stack',i*.55*u,-1.5*u,.61*u*(1+i%2),yaw),{yaw:yaw+i*.54,roll:(i-1)*u*.25});
  }
};

// Follows every man who is called out, in a counted game (same commit, crew, seed). One JSON line: o = sums, L = spreads, E = every approach from 5 to 30 m.
//   node --experimental-strip-types --no-warnings docs/handoff/pressure/zz-four.ts <folder of the checkout to play> <mission id> <crew> <seed>
// four-table.py <folder>: b3-<mission>-<crew>-1.json (before) against f3-… (after). four-way.py <files>: who arrives, by distance, company and sight.
const [R,m,crew,seed]=[process.argv[2],process.argv[3],+process.argv[4],+process.argv[5]];
const {play}=await import(R+'/tools/lab/curve.ts'); const {levelFor}=await import(R+'/tools/lab/level.ts'); const {UNITS}=await import(R+'/src/shared/constants.ts');let pressed=(g:any)=>true;try{({pressed}=await import(R+'/src/sim/drive.ts'))}catch{}
const RG=new Set(['crossbowman','longbowman','firePot','siphoneer','netter','pavise','lantern','hookman','falconer','censer']);
const E:any[]=[];const o:any={},add=(k:string,n=1)=>{o[k]=(o[k]??0)+n},L:any={},push=(k:string,v:number)=>(L[k]??=[]).push(v);
const ep=new Map<number,any>(),bl=new Map<number,any>();let lastHit=[-1e9,-1e9,-1e9,-1e9],lastBlow=[-1e9,-1e9,-1e9,-1e9];
const c=play({mission:m,crew,seed,minutes:25} as any,await levelFor(m),2000,(g:any,ev:any[])=>{
 const s=g.s,a=s.army,b=a.view,t=s.time,P=s.players;
 const D=(i:number,p:any)=>Math.hypot(b.x[i]-p.position[0],b.z[i]-p.position[2]);
 const cause=new Map(ev.filter(e=>e.type==='soldierDeath').map(e=>[e.soldier,e.cause]));
 for(const e of ev){if(e.type==='playerDowned'){add('downs')}
  if(e.type==='playerHurt'){const k=P.findIndex((p:any)=>p.id===e.player);add('hits');add('hitHurt',e.amount);if(k>=0){push('gapHit',Math.min(60,(t-lastHit[k])/30));lastHit[k]=t;}
   {let w='nobody near (fall, fire, stone, engine)';for(let i=0;i<b.count;i++){const q=Math.hypot(b.x[i]-e.from[0],b.z[i]-e.from[2]);if(q<1.5&&!b.engine[i]){w=a.boss[i]?'boss':RG.has(UNITS[b.unit[i]])?'shooter':'melee';break}}add('hurt from '+w,e.amount);const pp=P[k];if(pp&&pp.health<=0)add('down by '+w);}
   for(const x of bl.values())if(x.p===e.player&&t-x.t<120&&Math.hypot(x.x-e.from[0],x.z-e.from[2])<4)x.hit=true;}}
 if(s.weaponsLowered)return;
 const seen=new Set<number>();
 for(let i=0;i<b.count;i++){const id=b.id[i];seen.add(id);const al=a.hp[i]>0,sh=RG.has(UNITS[b.unit[i]]);
  let d=1e9,k=0;P.forEach((p:any,j:number)=>{if(p.health>0){const q=D(i,p);if(q<d){d=q;k=j}}});
  // called out, on foot, to strike
  const e=ep.get(id),on=al&&!a.boss[i]&&!b.engine[i]&&(a.cast[i]>0||a.sent?.[i]>0);
  if(!e&&on&&!sh&&!a.wind[i])ep.set(id,{t,d,sent:!!a.sent?.[i],k,min:d,x:P[k].position[0],z:P[k].position[2]});
  else if(e){if((t-e.t)%3===0){let c=0;for(const p of P)if(p.health>0&&!g.world.covered(b.x[i],b.y[i]+1.3,b.z[i],p.position[0],p.position[1]+1.4,p.position[2]))c++;e.eyes=(e.eyes??0)+c;if(c)e.seen=(e.seen??0)+.1;e.n=(e.n??0)+1;if(e.n===1)e.open=c}e.sent||=!!a.sent?.[i];e.min=Math.min(e.min,d);let end='';if(!al)end='killed';else if(a.wind[i]>0||a.press[i])end='strikes';else if(b.pose[i]===7||a.panic[i])end='flees';else if(a.stun[i]||a.thrown[i]||a.dazed[i]){e.hurt=(e.hurt??0)+1;if(!a.cast[i]&&!a.sent?.[i])end='knocked back'}else if(!on)end='called off';else if(t-e.t>450)end='15 s and not there';
   if(end){if(e.d<5||e.d>30||t-e.t<8&&end!=='killed'){add('ep/not counted');ep.delete(id);continue}const S=(e.sent?'sent ':'own ');add('ep/'+S+end);add('ep/'+S+'all');add('ep/ALL '+end);E.push([+e.d.toFixed(1),e.t,end,+(e.seen??0).toFixed(1),e.open??0,+((e.eyes??0)/Math.max(1,e.n??1)).toFixed(2),+((t-e.t)/30).toFixed(1),e.k,e.sent?1:0]);push('min/'+end,e.min);push('d0/'+end,e.d);push('dt/'+end,(t-e.t)/30);if(end==='killed'){push('dEnd',d);add('by/'+cause.get(id))}
    if(end==='called off'||end[0]==='1')push('ran',Math.hypot(P[e.k].position[0]-e.x,P[e.k].position[2]-e.z)/Math.max(.5,(t-e.t)/30));ep.delete(id);}}
  // the blow itself
  const w=bl.get(id);
  if(al&&a.wind[i]>0&&!w){const p=P.find((q:any)=>q.id===a.target[i])??P[k];bl.set(id,{t,p:p.id,sh,x:b.x[i],z:b.z[i],d:D(i,p),px:p.position[0],pz:p.position[2],n:a.wind[i]});const n=P.indexOf(p);push(sh?'gapShot':'gapBlow',Math.min(60,(t-lastBlow[n])/30));lastBlow[n]=t;add('blows');}
  else if(w){w.x=b.x[i];w.z=b.z[i];if(!al&&!w.done){w.done='killed before'}else if(!a.wind[i]&&!w.done){w.done=a.stun[i]||a.thrown[i]||a.dazed[i]||a.flinch[i]?'stopped by a hit':'out'; w.e=t;const p=P.find((q:any)=>q.id===w.p);if(p){w.de=D(i,p);w.mv=Math.hypot(p.position[0]-w.px,p.position[2]-w.pz);w.down=p.health<=0}}
   if(w.done&&(w.done!=='out'||t-w.e>45||w.hit)){if(!w.sh&&w.done==='out'){const g=w.hit?'hit':'miss';push('blow d start '+g,w.d);push('blow d end '+g,w.de??0);push('player moved '+g,w.mv??0);push('wind s '+g,(w.e-w.t)/30);if(w.down)add('blow target went down')}add('blow/'+(w.sh?'shot ':'melee ')+(w.hit?'hits':w.done==='out'?'misses':w.done));bl.delete(id)}}
 }
 for(const id of ep.keys())if(!seen.has(id)){add('ep/removed');ep.delete(id)}
 if(t%6)return;
 const free=(i:number)=>a.hp[i]>0&&!b.pose[i]&&!a.passive[i]&&!b.engine[i]&&!a.panic[i];
 let party=new Set<number>(),any=false,fm=0;const struck=new Set<number>();let str=0,way=0;
 P.forEach((p:any,k:number)=>{if(p.health<=0)return;let n=0,w10=0;for(let i=0;i<b.count;i++)if(free(i)&&D(i,p)<25&&Math.abs(b.y[i]-p.position[1])<6){n++;party.add(i);if(D(i,p)<10)w10++}
  add('alive');if(n){add('near');push('n/player',n);push('n10',w10);const v=Math.hypot(p.velocity[0],p.velocity[2]);add(v>4?'v/runs':v>1.2?'v/walks':'v/stands');const f=Math.min(...P.filter((q:any)=>q!==p&&q.health>0).map((q:any)=>Math.hypot(q.position[0]-p.position[0],q.position[2]-p.position[2])));if(isFinite(f))push('friend',f);}});
 if(party.size){add('T');push('n/party',party.size);let foot=0;for(const i of party){if(!RG.has(UNITS[b.unit[i]]))foot++;if(a.wind[i]>0||a.press[i]){str++;struck.add(a.target[i])}else if((a.cast[i]>0||a.sent?.[i]))way++}
  push('n/foot',foot);push('str',str);push('way',way);if(str>1)add(struck.size>1?'two/different':'two/same');add('mood/'+s.acts.mood);if(!pressed(g))add('not pressed');else{const up=P.filter((p:any)=>p.health>0).length;add('P');if(party.size>=up+1)add('P/enough');if(foot>=up+1)add('P/enoughFoot');if(str+way>=up+1)add('P/full');}}
});
const q=(x:number[],p:number)=>{const y=[...x].sort((u,v)=>u-v);return y.length?+y[Math.floor(p*(y.length-1))].toFixed(1):null};
const mean=(x:number[])=>+(x.reduce((u,v)=>u+v,0)/x.length).toFixed(2);
console.log(JSON.stringify({m,crew,seed,s:c.seconds,E,fin:c.finished,o:Object.fromEntries(Object.entries(o).sort()),L:Object.fromEntries(Object.entries(L).map(([k,v]:any)=>[k,{n:v.length,mean:mean(v),q25:q(v,.25),med:q(v,.5),q75:q(v,.75)}]))}));

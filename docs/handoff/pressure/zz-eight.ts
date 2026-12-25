// Mission 8 with four, by act: who wounds, how many archers and others are up, who joins and is killed, what the two rules of mercy stop. One JSON line.
//   node --experimental-strip-types --no-warnings docs/handoff/pressure/zz-eight.ts <folder of the checkout to play> <seed>
const [R,seed]=[process.argv[2],+process.argv[3]];
const {play}=await import(R+'/tools/lab/curve.ts');const {levelFor}=await import(R+'/tools/lab/level.ts');const {UNITS}=await import(R+'/src/shared/constants.ts');
const A:any={};let act='';const add=(k:string,n=1)=>{const o=A[act]??={};o[k]=(o[k]??0)+n};
let was=new Map<number,any>();const down=new Map<number,number>();
const c=play({mission:'08-command-performance',crew:4,seed,minutes:25} as any,await levelFor('08-command-performance'),2000,(g:any,ev:any[])=>{
 const s=g.s,a=s.army,b=a.view,t=s.time,P=s.players;act=g.mission.acts[s.step]?.id??'end';add('ticks');
 const name=(i:number)=>(a.boss[i]?'BOSS ':'')+UNITS[b.unit[i]]+(b.engine[i]?'(engine)':'');
 for(const e of ev){if(e.type==='playerHurt'){let w='nobody near',bd=1.8;for(let i=0;i<b.count;i++){const q=Math.hypot(b.x[i]-e.from[0],b.z[i]-e.from[2]);if(q<bd&&Math.abs(b.y[i]-e.from[1])<3){bd=q;w=name(i)}}
   add('hurt/'+w,e.amount);add('hits/'+w);const p=P.find((q:any)=>q.id===e.player);if(p&&p.health<=0)add('downBy/'+w);}
  if(e.type==='playerDowned')add('downs');if(e.type==='playerRevived')add('revived');if(e.type==='soldierDeath')add('dead');}
 const now=new Map<number,any>();
 for(let i=0;i<b.count;i++){if(!(a.hp[i]>0))continue;const w=a.wind[i]>0,o=was.get(b.id[i]);if(w&&!o?.w)add('blows/'+name(i));
  if(o?.w&&!w){const p=P.find((q:any)=>q.id===o.t);if(p&&p.health<=0&&o.left>2)add('dropped, target down')}
  now.set(b.id[i],{w,t:a.target[i],left:a.wind[i]});
  if(a.sent?.[i]===t)add('sent or striking');}
 was=now;
 P.forEach((p:any)=>{const m=s.guards[p.id];if(p.health>0){add('alive');if(m?.still>t)add('still');add('health',p.health);let n=0;for(let i=0;i<b.count;i++)if(a.hp[i]>0&&!b.pose[i]&&!a.passive[i]&&Math.hypot(b.x[i]-p.position[0],b.z[i]-p.position[2])<6)n++;add('men6',n);if(p.dragging!==undefined)add('drags');if(s.kit[P.indexOf(p)].rescue>0)add('rescues');}else add('lies');});
 let men=0,off=0;for(let i=0;i<b.count;i++)if(a.hp[i]>0&&!b.pose[i]&&!a.passive[i]&&!a.boss[i]&&!b.engine[i]){men++;if(a.cast[i])off++}if(t%3===0)for(let i=0;i<b.count;i++){const u=UNITS[b.unit[i]];if(!(a.hp[i]>0)||a.boss[i]||b.engine[i])continue;const K=b.pose[i]||a.passive[i]?'posed/':'free/';add(K+u);if(b.pose[i]||a.passive[i]||(u!=='crossbowman'&&u!=='pavise'))continue;
  let k=-1,d=1e9;P.forEach((p:any,j:number)=>{if(p.health>0){const q=Math.hypot(b.x[i]-p.position[0],b.z[i]-p.position[2]);if(q<d){d=q;k=j}}});if(k<0)continue;const p=P[k];add('ar/'+u);add('arD/'+u,d);
  if(a.wind[i]>0){add('ar aims/'+u);continue}if(a.glance[i]&1){add('ar no sight/'+u);continue}if(a.stun[i]||a.flinch[i]||a.dazed[i]||a.panic[i]||a.deaf[i]>t){add('ar hurt/'+u);continue}if(a.delay[i]>0){add('ar own pause/'+u);continue}
  let m=false;const x=p.position[0]-b.x[i],z=p.position[2]-b.z[i];for(let j=0;j<b.count;j++){if(j===i||!(a.hp[j]>0))continue;const X=b.x[j]-b.x[i],Z=b.z[j]-b.z[i],l=(X*x+Z*z)/d;if(l>0.6&&l<d-0.4&&Math.abs(X*z-Z*x)/d<0.5&&Math.abs(b.y[j]-b.y[i])<1){m=true;break}}
  add((m?'ar own man in line/':t<(s.guards[p.id]?.shot??0)?'ar waits for turn/':'ar other/')+u);}
 {const z=g as any;z._q??={ids:new Map(),act:''};const Q=z._q,ar=(u:string)=>u==='crossbowman'||u==='pavise';if(Q.act!==act){Q.act=act;for(let i=0;i<b.count;i++)if(a.hp[i]>0&&!b.pose[i]&&!a.passive[i]&&!a.boss[i]&&!b.engine[i])add('START '+(ar(UNITS[b.unit[i]])?'archers':'others'))}
 for(let i=0;i<b.count;i++){const u=UNITS[b.unit[i]],id=b.id[i],free=a.hp[i]>0&&!b.pose[i]&&!a.passive[i]&&!a.boss[i]&&!b.engine[i];if(free&&!Q.ids.has(id)){Q.ids.set(id,t);add('JOIN '+(ar(u)?'archers':'others'))}}
 for(const e of ev)if(e.type==='soldierDeath'){const T=Q.ids.get(e.soldier);if(T!==undefined){const k=ar(e.unit)?'archers':'others';add('KILLED '+k);add('LIFE '+k,(t-T)/30)}}}
 add('men',men);add('cast',off);
 if(!s.director.enabled)add('director off');add('mood/'+s.acts.mood);if(s.weaponsLowered)add('truce');if(s.duel?.accepted)add('duel');
});
console.log(JSON.stringify({seed,s:c.seconds,A}));

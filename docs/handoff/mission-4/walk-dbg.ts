const R=new URL('../../', import.meta.url).href; const { levelFor }=await import(R+'tools/lab/level.ts'), { person }=await import(R+'tools/lab/person.ts'), { Session }=await import(R+'src/lab/session.ts'), { led }=await import(R+'src/lab/adapter.ts'), { bowl, local }=await import(R+'content/missions/04-new-year/places.ts'), { front, members, DOOR, PEOPLE }=await import(R+'content/missions/04-new-year/road.ts'), { enterAct }=await import(R+'src/sim/acts.ts');
const seed=+process.argv[2], crew=+(process.argv[3]??1), long=+(process.argv[4]??330), level=await levelFor('04-new-year'), names=['raghav','aadin','mohit','dhruv'];
let g:any; const S:any=new Session({mission:'04-new-year',seed,players:Array.from({length:crew},(_,i)=>({id:i,character:names[i],name:''}))} as any,level()), game=S.game; g=game.s; const who=g.players.map((_:any,i:number)=>person(game,seed+i*31,i));
let s:any=S.step([],[0,0]).snapshot, cues:string[]=[], downs=0;
const down=(x:number,z:number)=>{const q=bowl(x,z);return [q[0],game.world.groundHeight(q[0],q[2],-34),q[2]];};
enterAct(game,game.mission.acts.findIndex((a:any)=>a.id==='The road'));
g.players.forEach((p:any,i:number)=>(p.position=down(DOOR[0]+i%2,DOOR[1]+i))); PEOPLE.forEach((id:string,i:number)=>{game.runtime.person(id).position=down(DOOR[0]-3-i%3,DOOR[1]-4+i);}); g.counters.spared=-1; delete g.counters.spared; game.runtime.act({moveProp:'love',at:[+(process.argv[5]??30),0,0]});
const f=(p:any)=>p?local([p[0],p[1],p[2]]).map((q:number)=>q.toFixed(0)).join('/'):'-';
let t=0, shown=-999; for(;t<30*long&&downs<3;t++){ g=game.s;
  const r=S.step(who.map((w:any)=>w.play(led(game,s))),who[0].look); s=r.snapshot;
  for(const e of r.events??[]){ if(e.type==='mission'&&/^road/.test(e.phase)&&e.phase!=='road/bark') /turn|up\d|^road.(in|out)$/.test(e.phase)||cues.push(e.phase.slice(5)); if(e.type==='playerDowned'){downs++;cues.push('DOWN');} if(/checkpoint|restore|retry/i.test(e.type)) cues.push(e.type.toUpperCase()); }
  if((cues.length&&t-shown>240)||t-shown>=900||!s.objective){ shown=t; const v=g.army.view, p=g.players[0], up=[] as string[]; for(let i=0;i<v.count;i++) if(g.army.hp[i]>0&&!v.pose[i]){ const d=Math.hypot(v.x[i]-p.position[0],v.z[i]-p.position[2]); if(d<60) up.push(`${v.unit[i]}@${d.toFixed(0)}`); }
    const c=g.counters; console.log(`${(t/30).toFixed(0).padStart(4)} me ${f(p.position)} hp${p.health.toFixed(0)} ${p.stance[0]}${p.vehicle!==null?' CAR':''}${p.carrying?' carries':''} goal ${f(s.objective?.target)} front ${f(front(game.runtime))} n${members(game.runtime).length}${c['rd/far']!==undefined?' FAR':''} up ${up.length}: ${up.slice(0,4).join(' ')} | ${cues.join(' ')}`); cues=[]; }
  if(!s.objective) break; }
console.log(`seed ${seed} crew ${crew}: ${(t/30).toFixed(0)} s, downs ${downs}, ${s.objective?'NOT finished':'finished'}`);
export {};

const R=new URL('../../', import.meta.url).href; const { levelFor }=await import(R+'tools/lab/level.ts'), { person }=await import(R+'tools/lab/person.ts'), { Session }=await import(R+'src/lab/session.ts'), { actOf, led }=await import(R+'src/lab/adapter.ts'), { local }=await import(R+'content/missions/04-new-year/places.ts');
const seed=+process.argv[2], crew=+(process.argv[3]??1), level=await levelFor('04-new-year');
const names=['raghav','aadin','mohit','dhruv'];
const S:any=new Session({mission:'04-new-year',seed,players:Array.from({length:crew},(_,i)=>({id:i,character:names[i],name:''}))} as any,level()), game=S.game, g=game.s, who=g.players.map((_:any,i:number)=>person(game,seed+i*31,i)), wins=g.players.map((_:any,i:number)=>S.player?.(i));
let s:any={tick:0,players:g.players,soldiers:g.army.view,vehicles:g.vehicles,objective:g.objective,props:g.props,people:g.people,pickups:g.pickups}, act='', from=0, downs=0, kills=0, last:any={}, out:string[]=[], pr=-1, pt=0, d0=0, was=g.players.map(()=>true);
const clock=(t:number)=>`${Math.floor(t/1800)}:${String(Math.floor(t/30)%60).padStart(2,'0')}`;
let t=0; const t0=Date.now();
for(;t<30*60*24&&Date.now()-t0<400e3;t++){
  let view:any=s; try{ view=led(game,s); }catch{}
  const r=S.step(who.map((w:any)=>w.play(view)),who[0].look); s=r.snapshot; const ev=r.events??[];
  for(const e of ev){ if(e.type==='playerDowned') downs++; if(e.type==='soldierDeath') kills++; if(e.type==='checkpoint'||e.type==='restored') out.push(`   ${e.type} ${clock(t)}`); }
  const a=actOf(s), c=g.counters, rd=a==='The bowl'?(c.round??0):-1, over=rd>=0&&c['over/'+rd]!==undefined;
  const key=a+(rd>=0?` r${rd}${over?' breath':''}`:'');
  if(key!==act){ if(act) out.push(`${act.padEnd(20)} ${((t-from)/30).toFixed(0).padStart(4)} s  downs ${downs-d0} kills ${kills-pt}`); act=key; from=t; d0=downs; pt=kills; }
  if(!s.objective) break;
}
out.push(`${act.padEnd(20)} ${((t-from)/30).toFixed(0).padStart(4)} s  downs ${downs-d0} (last)`);
console.log(`seed ${seed} crew ${crew} whole ${clock(t)} ${s.objective?'NOT FINISHED at '+local(g.players[0].position).map((q:number)=>q.toFixed(0)):''}`); console.log(out.join('\n'));
export {};

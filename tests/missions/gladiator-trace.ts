// node --experimental-strip-types --no-warnings tests/missions/gladiator-trace.ts "plays along,stops" mast,thousands 9
// Why a player of the lab does or does not see a step of the big moment: what tools/lab/view.ts says, every so many ticks, in the metres of the stadium.
const R=new URL('../../', import.meta.url).href; const v:any=await import(R+'tools/lab/view.ts'), m:any=await import(R+'tools/lab/moments.ts'); const { levelFor }=await import(R+'tools/lab/level.ts'), { local }=await import(R+'content/missions/04-new-year/places.ts');
const habits=process.argv[2].split(','), steps=process.argv[3].split(','), every=+(process.argv[4]??6), level=await levelFor('04-new-year');
let rows:string[]=[], n:Record<string,number>={};
const was=v.Audience.prototype.after;
v.Audience.prototype.after=function(tick:number,s:any,e:any,looks:any,matters:any,guide:any){ const r=was.call(this,tick,s,e,looks,matters,guide);
 for(const q of matters) if(steps.includes(q.step)) s.players.forEach((p:any,i:number)=>{ const k=q.step+i; n[k]=(n[k]??-1)+1; if(n[k]%every) return; const eye=this.eyes[i], x=v.sight(this.world,eye,p,q), f=(a:any)=>a.map((b:number)=>b.toFixed(1)).join('/');
  rows.push(`${q.step} p${i} ${(n[k]/30).toFixed(1)}s ${x.good?'GOOD':'bad '} reach ${x.reached.toFixed(2)} h ${x.height.toFixed(2)} mid ${x.middle?.map((a:number)=>a.toFixed(2)).join()??'-'} around ${+x.around} | man ${f(local(p.position))} eye ${f(local(eye.at))} yaw ${(eye.yaw*57.3).toFixed(0)} pitch ${(eye.pitch*57.3).toFixed(0)} fov ${(eye.fov*57.3).toFixed(0)} | thing ${f(local(q.middle))} | ${p.stance}${p.stunt?' stunt':''}`); });
 return r; };
for(const h of habits){ rows=[]; n={}; const w=m.watch('04-new-year',level,'x',h,1,'The tower'); console.log('##',h); for(const s of w.seen) console.log('  ',s.step.padEnd(10),'p'+s.player,(100*s.good/s.ticks).toFixed(0)+'%',(s.ticks/30).toFixed(1)+'s'); console.log(rows.join('\n')); }
export {};

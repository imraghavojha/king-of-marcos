// Where each player stands and what he sees of each step of a big moment: <habit> <mission> <act> <seed>
const R='../';
const { Audience } = await import(R+'tools/lab/view.ts'); const V=await import(R+'tools/lab/view.ts');
const { watch } = await import(R+'tools/lab/moments.ts'); const { levelFor } = await import(R+'tools/lab/level.ts');
const habit=process.argv[2]??'plays along', mission=process.argv[3]??'14-office-hours', act=process.argv[4]??'site';
const a=Audience.prototype as any, was=a.after; let n=0;

const { ANIMS } = await import(R+'src/shared/constants.ts'); const D=['death','flee','knockdown','cower'].map((x:any)=>ANIMS.indexOf(x as any)); let last='';
a.after=function(tick:number,s:any,ev:any,looks:any,ms:any,g:any){ was.call(this,tick,s,ev,looks,ms,g); const step=ms[0]?.step??'before'; n++; if(step===last&&n%(ms.length?6:90)) return; last=step;
 const w=this.world, v=s.soldiers; s.players.forEach((p:any,i:number)=>{ const at=p.position, f:any[]=[]; for(let j=0;j<v.count;j++){ if(D.includes(v.anim[j])||v.pose?.[j]) continue; const d=Math.hypot(v.x[j]-at[0],v.z[j]-at[2]); if(d>45||w.covered(at[0],at[1]+1.5,at[2],v.x[j],v.y[j]+1.15,v.z[j])) continue; const off=Math.atan2(at[0]-v.x[j],at[2]-v.z[j])-looks[i][0]; f.push([d,`${army?.groups[army.group[j]]??'?'} ${d.toFixed(0)}m${Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<0.2?' AIMED':''} (${[v.x[j],v.y[j],v.z[j]].map((x:number)=>x.toFixed(0)).join()})`]); }
  f.sort((x,y)=>x[0]-y[0]); const m=ms[0], q=m?V.sight(w,this.eyes[i],p,m):null; console.log((tick/30).toFixed(1),'t',(G?.runtime?.piece?.('load')??-1).toFixed(1),'stand',p.stunt?JSON.stringify(p.stunt).slice(0,40):'',i,step,q?(q.good?'GOOD':'-')+' reach '+q.reached.toFixed(2)+' h '+q.height.toFixed(2):'','p',at.map((x:number)=>x.toFixed(1)).join(),p.stance,'yaw',looks[i][0].toFixed(2),'foes',f.length,f.slice(0,5).map((x)=>x[1]).join('; ')); }); };
let army:any,G:any; const { Session } = await import(R+'src/lab/session.ts'); const step0=(Session.prototype as any).step; (Session.prototype as any).step=function(...x:any[]){ army=this.game.s.army;G=this.game; return step0.apply(this,x); };
const r=watch(mission,(await levelFor(mission))as any,'x',habit as any,Number(process.argv[5]??1),act); for(const m of r.misses) console.log('MISS',m.what);
console.log('ALLOWED',r.allowed.join(),'steps',r.seen.map((x:any)=>`${x.step}/${x.player}:${Math.round(x.good/x.ticks*100)}%/${x.from}-${x.to}`).join(' '));

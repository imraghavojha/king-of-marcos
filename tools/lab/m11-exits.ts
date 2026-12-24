// How the player of mission 11 gets out of his car, when Mrs. Ybarra is taken, how much health a restart gives, and how long he is on foot.
//
//   node --experimental-strip-types --no-warnings tools/lab/m11-exits.ts <seed>        LAB_GAIT=1: the old walk. ROOT=<checkout>: from outside of it
//
// The same games as m11-downs.ts: play() of curve.ts, only listened to. "still for": seconds since the car last moved three metres.
import { pathToFileURL } from 'node:url';
const ROOT = process.env.ROOT ?? new URL('../../', import.meta.url).pathname, from = (path: string) => import(pathToFileURL(`${ROOT.replace(/\/$/, '')}/${path}`).href);
const { play } = await from('tools/lab/curve.ts'), { levelFor } = await from('tools/lab/level.ts'), { Session } = await from('src/lab/session.ts');
const [seed]=process.argv.slice(2).map(Number), step=Session.prototype.step; let her:any, seat:any=null, taken=-1, foot:Record<string,number>={}, all:Record<string,number>={}, still=0, pos=[0,0], restored=-1, w=(process.env.LAB_GAIT==='1'?'old':'new')+' '+seed;
Session.prototype.step=function(this:any,f:any,...l:any[]){ const o=step.call(this,f,...l), t=+(this.tick/30).toFixed(1), g=this.game, s=g.s, p=s.players[0], act=g.mission.acts[s.step]?.id;
 if(s.counters.her===2&&her!==2){ taken=t; console.log(w,'TAKEN',t,act,'he',p.vehicle===null?'on foot':'drives'); } if(her===2&&s.counters.her!==2) console.log(w,'BACK',t,act,'state',s.counters.her,'after',(t-taken).toFixed(0)); her=s.counters.her;
 const at=seat===null?null:s.vehicles[seat]?.position; if(at){ if(Math.hypot(at[0]-pos[0],at[2]-pos[1])>3){pos=[at[0],at[2]];still=t;} }
 if(seat!==null&&p.vehicle===null){ const q=s.objective?.target; console.log(w,'OUT',t,act,'her',her,'taken',taken<0?'-':(t-taken).toFixed(1)+' s ago','goal',q&&Math.hypot(q[0]-p.position[0],q[2]-p.position[2]).toFixed(1),'still for',(t-still).toFixed(1),'hp',p.health); }
 if(seat===null&&p.vehicle!==null) console.log(w,'IN',t,act,s.vehicles[p.vehicle].tag??s.vehicles[p.vehicle].kind);
 seat=p.vehicle; if(o.events.some((e:any)=>e.type==='mission'&&e.phase==='restore')) console.log(w,'RESTORE',t,act,'hp',p.health,p.vehicle===null?'on foot':'in a car',p.position.map((n:number)=>Math.round(n)).join());
 all[act]=(all[act]??0)+1; if(p.vehicle===null) foot[act]=(foot[act]??0)+1;
 return o; } as any;
const c=play({mission:'11-last-mile',crew:1,seed,minutes:20},await levelFor('11-last-mile'),1200);
console.log(w,'FOOT',JSON.stringify(Object.fromEntries(Object.keys(all).map(a=>[a,`${Math.round((foot[a]??0)/30)} of ${Math.round(all[a]/30)} s`]))),c.seconds,c.fell[0]);

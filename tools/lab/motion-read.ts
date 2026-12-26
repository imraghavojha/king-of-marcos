import { insight, type MovementObserver, type Being } from './contact.ts';
import { reset, writers, actors } from './motion-writers.ts';
import { Trace, type Finding, type Note, type Sample } from './motion-rules.ts';
import { Picture, dist, rig } from './motion-pose.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { beside, blows } from '../../src/shared/blow.ts';
import { isRestore, actOf } from '../../src/lab/adapter.ts';
import { handling, vehicleHeight } from '../../src/shared/vehicle.ts';
import type { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';

function support(g: Game, at: Vec3) {
  const [x,y,z] = at, w = g.world;
  let h = w.groundHeight(x,z,y+0.42);
  for (let k = 0; k < 8 && y-h > 0.06; k++) h = Math.max(h, w.groundHeight(x+Math.sin(k*Math.PI/4)*0.18,z+Math.cos(k*Math.PI/4)*0.18,y+0.42));
  if (y-h > 0.06) h = Math.max(h, w.course?.top(x,z,y+0.1) ?? -Infinity);
  if (y-h > 0.06) for (const c of g.s.vehicles) {
    const m = handling[c.kind], dx=x-c.position[0], dz=z-c.position[2], yaw=2*Math.atan2(c.rotation[1],c.rotation[3]);
    const sn=Math.sin(yaw), cs=Math.cos(yaw);
    if (Math.abs(dx*cs-dz*sn) < m.width+0.18 && Math.abs(dx*sn+dz*cs) < m.length+0.18 &&
        y > c.position[1]-0.1 && y < c.position[1]+vehicleHeight[c.kind]+0.12) return 0;
  }
  return Math.min(99, Math.max(0,y-h));
}
const round = (n: number) => +n.toFixed(4);
export class ReadMovement implements MovementObserver {
  rows: Finding[] = [];
  open = new Map<string, Finding>();
  traces = new Map<string, Trace>();
  pictures = new Map<string, Picture>();
  measured: Record<string, number> = {};
  body?: ReturnType<typeof rig>;
  drawing = 'player animator at 60 Hz';
  frames = 0; gravity = 0; film = 0; impacts = 0;
  current?: Sample;
  probes: string[] = [];
  inspect = false;
  constructor() {
    try { this.body = rig(); } catch (e) { this.drawing = String(e); }
  }
  before(g: Game) { reset(g); }
  solid(_b: Being, what: string, deep: number) { this.note(this.current!, 'through', deep, 'm', what); }
  note: Note = (s, kind, size, unit, detail = '', by = s.by) => {
    const id = [s.key,kind,s.act,s.step,unit,detail,by].join('|');
    let row = this.open.get(id);
    if (!row || row.to < s.tick-1) {
      row = { kind, from:s.tick, to:s.tick, tick:s.tick, act:s.act, step:s.step, key:s.key, who:s.who,
        at:s.at.map(round) as Vec3, by, size:round(size), unit, detail };
      this.open.set(id,row); this.rows.push(row);
    } else {
      row.to = Math.max(row.to,s.tick);
      if (size > row.size) { row.at = s.at.map(round) as Vec3; row.tick = s.tick; row.size = round(size); }
    }
  };
  after(...args: Parameters<MovementObserver['after']>) {
    const [g,t,s,events,eyes,cast,frame,film,walls] = args, a = g.s.army, v = a.view, w = g.world;
    if (isRestore(events) || film) { this.traces.clear(); this.pictures.clear(); }
    if (film) { this.film++; return; }
    const act = actOf(s), step = g.mission.acts?.[g.s.step]?.big?.steps[g.s.acts.big?.step ?? -1]?.id ?? String(g.s.step);
    const hits = new Set<string>(), up = new Set<string>(), blasts: { position: Vec3; radius: number }[] = [];
    for (const e of events) {
      if (e.type === 'playerHurt') hits.add('p'+e.player);
      if (e.type === 'soldierHit' || e.type === 'kick' || e.type === 'tumble') hits.add('s'+e.soldier);
      if (e.type === 'body') { const id=(e.player?'p':'s')+e.who; hits.add(id); if (e.push[1]>0) up.add(id); }
      if (e.type === 'explosion') blasts.push(e);
      if (e.type === 'brought') { this.pictures.delete('p'+e.player); this.traces.delete('p'+e.player); }
    }
    const landed = blows(w.course,g.s.time).filter(b => b.hit === g.s.time && b.force >= 0.3);
    this.impacts += landed.length;
    const notes = new Map(frame?.notes.filter(n=>n.model==='actor').map(n=>['a'+n.key,n]));
    const keys = new Set(cast.map(b=>b.key));
    for (const h of s.people ?? []) if (!keys.has('aperson:'+h.id)) cast.push({key:'aperson:'+h.id,shape:'person',
      who:h.kind,at:[...h.position],yaw:0,high:1.7,free:{}});
    const next = new Map<string,Trace>();
    for (const b of cast) {
      const {key,slot,at} = b;
      if (b.shape==='engine' || b.shape==='dog' || b.shape==='car') continue;
      const p = b.shape==='player' ? g.s.players.find(p=>'p'+p.id===key) : undefined;
      if (!p && !eyes.some((eye,i)=>dist(at,s.players[i].position)<=25 && insight(w,eye,b))) continue;
      const char = p ? 'friend '+String.fromCharCode(65+p.id) : b.who;
      const old = this.traces.get(key), trace = old ?? new Trace();
      next.set(key,trace);
      const n = notes.get(key), guest = key.startsWith('aperson:') ? g.s.people?.find(h=>'aperson:'+h.id===key) : undefined;
      const pose = p ? p.stance+'/'+(p.stunt?.kind??p.motion?.action??'')+'/'+(p.floored?'down':'') :
        slot!==undefined ? ANIMS[v.anim[slot]]+'/'+(v.pose?.[slot]??0) : n?.pose??guest?.mode??'horse';
      const veh = b.car!==undefined ? g.s.vehicles.find(c=>c.id===b.car) : undefined;
      const source = writers(slot,p?.position ?? guest?.position ?? veh?.position), st=p?.stunt;
      const line = st && (/^(swept|carried|climb|squeeze|rise)$/.test(st.kind) ? w.course?.def.lines?.[st.on]?.id : w.course?.def.edges?.[st.on]?.id);
      const named = st ? st.kind+'/'+(line??st.on)+' ' : '';
      const placed = actors.get(key.slice(1));
      const still = trace.last && dist(at,trace.last.at)<0.001;
      const fallback = placed ?? (still && trace.last?.by && !trace.last.by.includes(' state') ?
        trace.last.by.replace(/^\S+\/\S+ (?=(?:src|content)\/)/, '') :
        p?'src/sim/players.ts:421 player state (writer unknown)':slot!==undefined?'src/sim/army.ts:579 army state (writer unknown)':'unattributed');
      const by = named+(source?.horizontal??source?.vertical??fallback);
      const wet = !!p?.swimming || !!(slot!==undefined && v.water?.[slot] && v.water[slot]!==4) || /^(swim|afloat)/.test(pose)
        || (w.waterHeight?.(at[0],at[2])??-Infinity) >= at[1]+0.15;
      const seat = !!b.seat || guest?.mode==='carry' || n?.carrier!==undefined;
      const hand = !!(st && /^(climb|hang|pull|lift|held|grip)$/.test(st.kind)) || !!(slot!==undefined && (a.climb[slot] || a.cling[slot]))
        || /^(climb|hang|vault)/.test(pose) || !!(p && (p.motion?.action==='ladder'||p.motion?.action==='vault'||p.motion?.action==='climb'));
      const lying = !!p?.floored || !!(p?.stance==='dive' && p.motion?.action!=='roll') || p?.stance==='downed' ||
        /^(knockdown|lie|asleep|hauled|floor)/.test(pose) || !!n?.fall;
      const gap = seat || wet || p?.deck!==undefined ? 0 : support(g,at);
      const hit = hits.has(key) || blasts.some(e=>dist(at,e.position)<=e.radius);
      const upright = !seat && !lying && !hand && !wet && !/^(getUp|sit|kneel|crouch|dive|mantle|air|cower)/.test(pose) && gap<=0.06;
      const sample: Sample = {tick:t,key,who:char,at,yaw:b.yaw,pose,act,step,by,vertical:source?.vertical?named+source.vertical:by,
        gap,lying,upright,wet,hand,seat,hit,push:up.has(key),native:!!p&&!st,script:!!st||!!source?.horizontal?.startsWith('content/')};
      this.current = sample;
      if (this.inspect && p && (t%6===0 || landed.length)) {
        const strikes=landed.map(blow=>[w.course?.def.pieces?.[blow.piece]?.id??'call',blow.kind,round(blow.force),round(beside(blow,at[0],at[2])),round(blow.at[1]-at[1])].join('/'));
        this.probes.push([t,act,step,key,pose,at.map(round).join(','),round(gap),wet?'wet':'',hand?'held':'',hit?'hit':'',by,...strikes].join(' '));
      }
      this.measured[b.shape]=(this.measured[b.shape]??0)+1;
      const prior=trace.last, count=trace.nativeGravity;
      trace.read(sample,this.note);
      this.gravity += trace.nativeGravity-count;
      if (!hit && !seat) for (const blow of landed) {
        const d=Math.hypot(beside(blow,at[0],at[2]),Math.max(0,Math.abs(at[1]-blow.at[1])-1.7));
        if (d<=8) trace.blows.push({s:sample, force:blow.force, what:(w.course?.def.pieces?.[blow.piece]?.id??'call')+' '+blow.kind+' '+d.toFixed(2)+'m'});
      }
      if (!seat && !wet) walls(b);
      if (p && this.body && !seat && prior) {
        let ph=this.pictures.get(key);
        if (!ph) this.pictures.set(key,ph=new Picture(this.body));
        try {
          const result=ph.step(p,prior.at,w,p.yaw,p.pitch,upright);
          this.frames+=2;
          if (result.metres>0.4) this.note(sample,'snap',result.metres,'m','hip shift');
          if (result.degrees>60) this.note(sample,'snap',result.degrees,'deg','hip turn');
          if (result.slide>0.06) this.note(sample,'slide',result.slide,'m','ball of shoe');
        } catch(e) { this.drawing=String((e as Error).stack).split('\n').slice(0,3).join(' '); this.body=undefined; }
      } else if (p) this.pictures.delete(key);
    }
    this.traces=next;
  }
}

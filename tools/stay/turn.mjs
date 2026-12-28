// node --experimental-strip-types tools/stay/turn.mjs [mission number] [seconds]
// A rejection test. Play with real simulation inputs. A conservative perspective
// estimate here, actual camera and draw lists separately in the browser.
import { readdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const calls = new Map();
globalThis.traceCreation = (g, spec) => {
  const a = g.s.army;
  calls.set(a.run?.[0] ?? a.view.count, stack() + ' ' + (spec.group ?? spec.unit));
};
function stack() {
  return new Error().stack.split('\n').slice(3, 8).map(s => s.trim().replace(/file:.*\/(src\/sim|content\/missions)\//, '').replace(/:\d+\)?$/, '')).join(' / ');
}
registerHooks({load(url, context, next) {
  const source = next(url, context);
  if (url.endsWith('/sim/army.ts')) return { ...source, source: source.source.toString().replace(/export function spawn\([^)]*\) \{/, '$&globalThis.traceCreation(g,spec);') };
  return source;
}});
const { CHARACTERS, ANIMS } = await import('../../src/shared/constants.ts');
const { Session } = await import('../../src/lab/session.ts');
const { led } = await import('../../src/lab/adapter.ts');
const { person } = await import('../lab/person.ts');
const { levelFor } = await import('../lab/level.ts');
const missions = readdirSync('content/missions').filter(m => /^\d\d-/.test(m)).sort();
const death = ANIMS.indexOf('death');
async function run(mission) {
  const seed = 1, players = [{ id: 0, character: CHARACTERS[0], name: 'A' }];
  const start = await levelFor(mission);
  const session = new Session({ mission, seed, players, act: process.argv[4] }, start());
  const { game } = session, bot = person(game, seed, 0), gone = new Map(), faults = [];
  const { runtime } = game, retire = runtime.retire.bind(runtime);
  runtime.retire = function(id, now) {
    const ok = retire(id, now);
    if (ok && !game.s.army.hp[game.s.army.view.id.indexOf(id)]) gone.set(id, stack());
    return ok;
  };
  let reset=false, state = game.s, s = { ...state, soldiers: state.army.view, tick: 0 };
  let previous = new Map(), seen = new Map(), checked = 0, turns = 0, yaw = 0, t = 0, cycle = 0;
  const spans = [10, 17, 31, 13, 42, 19, 25, 62, 16, 91];
  function sample() {
    const v = s.soldiers, [px,py,pz] = s.players[0].position, next = new Map();
    const note = (id, type, x,y,z, where) => faults.push({ mission, second: +(t/30).toFixed(2), id, type,
      metres: +Math.hypot(x-px,z-pz).toFixed(1), seen: seen.get(id), where });
    function check(id,x,y,z,kind,alive,where) {
      const dx=x-px, dz=z-pz, d=Math.hypot(dx,dz), was=previous.get(id), car=typeof id==='string';
      next.set(id,{x,y,z,alive,where});
      if (t>1 && !was && d<=80 && !reset) note(id,'new',x,y,z,where);
      if (was && gone.has(id) && was.alive && !alive && (d<=80 || seen.has(id))) note(id,'retired',x,y,z,gone.get(id));
      if (was && (d<=80 || seen.has(id)) && Math.hypot(x-was.x,y-was.y,z-was.z) > (car ? 3 : 1.6))
        note(id,'jump',x,y,z,where);
      if (d>260 || !alive && !car && d>52) return;
      const front=-dx*Math.sin(yaw)-dz*Math.cos(yaw)+3;
      if (front > 0 && front*.93>Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw)) && Math.abs(y-py)<front*.58 &&
          (alive || car ? 1.65 : .4)*800/.577/front > 12 && !game.world.covered(px,py+1.6,pz,x,y+(alive || car ? 1 : .25),z)) {
        if (seen.has(id) && t-seen.get(id)>8) checked++;
        seen.set(id,t);
      }
    }
    for(let i=0;i<v.count;i++) check(v.id[i],v.x[i],v.y[i],v.z[i],v.unit[i],v.anim[i]!==death,calls.get(i)??state.army.groups[state.army.group[i]]);
    for(const c of s.vehicles) check('v'+c.id,...c.position,c.kind,c.health>0,c.tag??c.kind);
    for(const {state:b} of game.world.lot?.bodies.values()??[]) {
      check('p'+b.id,b.x,b.y,b.z,'parked',b.health>0,'parked-combat.bumpParked');
    }
    for(const [id,b] of previous) if(!next.has(id) && (seen.has(id)||Math.hypot(b.x-px,b.z-pz)<=80)) note(id,'gone',b.x,b.y,b.z,b.where);
    previous=next;
  }
  // The solo worker posts its first picture after tick one. No rendered
  // predecessor exists for changes made during that initial step.
  // Two longer waits reach different acts on the same two-minute tape.
  const waits=process.env.STAY_LONG==='1' ? new Map([[4,600],[17,300]]) : null;
  let home=0;
  while(game.s.objective && t<30*Number(process.argv[3]??120)) {
    const frame=bot.play(led(game,s)), hold=waits?.get(turns)??spans[turns%spans.length], length=hold+27;
    if (!cycle) home=frame.yaw;
    yaw=turns>=40 ? frame.yaw : home+Math.PI*Math.max(0,Math.min(1,cycle/6,(hold+12-cycle)/6));
    if (++cycle===length && turns<40) { cycle=0; turns++; }
    frame.yaw=yaw;
    gone.clear();
    ({ snapshot:s }=session.step([frame],[yaw,frame.pitch]));
    t++;
    reset=game.s!==state; if (reset) { state=game.s; previous.clear(); seen.clear(); }
    sample();
  }
  // Replay only through flagged ticks, tracing component writes for the
  // offending ID. A creation stack alone does not identify what moved it.
  const jumps=faults.filter(f=>f.type==='jump'&&typeof f.id==='number');
  if(jumps.length) {
    const replay=new Session(session.recipe,start());
    for(let i=0;i<Math.round(jumps.at(-1).second*30);i++) {
      const bad=jumps.filter(f=>Math.round(f.second*30)===i+1);
      const v=replay.game.s.army.view, real={x:v.x,y:v.y,z:v.z};
      if(bad.length) for(const key of Object.keys(real)) v[key]=new Proxy(real[key],{
        get(a,k){ const value=a[k]; return typeof value==='function'?value.bind(a):value; },
        set(a,k,value){
          if(Math.abs(a[k]-value)>.7) for(const f of bad) if(f.id===v.id[k]) {
            f.by=stack(); (f.steps??=[]).push([key,a[k],value]);
          }
          a[k]=value; return true;
        }
      });
      try { replay.step([session.tape.frame(i,0)],session.tape.look(i)); }
      finally { if(bad.length) Object.assign(v,real); }
    }
  }
  const summary={mission,t,turns,checked,seen:seen.size,parked:game.world.lot?.bodies.size??0,counts:Object.fromEntries(['new','gone','retired','jump'].map(k=>[k,faults.filter(f=>f.type===k).length]))};
  console.log(JSON.stringify(summary));
  writeFileSync((process.env.OUT_DIR??'/tmp')+'/'+mission+'.json',JSON.stringify({summary,faults}));
  return faults.length || turns<40;
}
for(const [i,m] of missions.entries()) if(!Number(process.argv[2]) || Number(process.argv[2])===i+1) if(await run(m)) process.exitCode=1;

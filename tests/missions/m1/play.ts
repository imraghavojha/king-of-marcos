// Bad players on the real level. Each does something stupid first and must still be able to finish.
// node --experimental-strip-types tests/missions/m1/play.ts [who|all] [seeds] [trace]
import mission from '../../../content/missions/01-quiet-hours/index.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import type { Snapshot, Vec3 } from '../../../src/shared/types.ts';
import { Game, type Mission } from '../../../src/sim/index.ts';
import { brain, isArmed, people } from './brain.ts';
import { level } from './level.ts';

const M = mission as unknown as Mission, A = M.areas, l = level(M);
const [who = 'all', seeds = '1'] = process.argv.slice(2).filter((a) => a !== 'trace' && !a.includes('=')), trace = process.argv.includes('trace'), from = process.argv.find((a) => a.startsWith('from='))?.slice(5), limit = Number(process.argv.find((a) => a.startsWith('limit='))?.slice(6) ?? 1500);
const crowd = people(M);
export function play(name: string, seed: number) {
  const plan = crowd[name], n = plan.n ?? 1;
  const g = new Game({ mission: M.id, seed, players: CHARACTERS.slice(0, n).map((character, id) => ({ id, character, name: character })) }, { mission: M, ...l, capacity: 3000 });
  const log: string[] = [], acts: Record<string, number> = {}, said: string[] = [];
  let wake = 0, act = '', downs = 0, retries = 0, dull = 0, dullest = 0, dullAt = 0, kills = 0, t = 0, most = 0, hurtAt = -1, gunAt = -1;
  let snap: Snapshot = g.tick().snapshot;
  if (from) {
    // Straight to a later act, armed, where that act usually begins.
    const spot: Record<string, Vec3> = { truck: [A.lot.center[0] - 2, A.lot.center[1], A.lot.center[2] + 4], drive: [A.lot.center[0] - 2, A.lot.center[1], A.lot.center[2] + 4], overpass: [2600, -25.6, -456] };
    snap.players.forEach((p, i) => { p.position = [...(spot[from] ?? M.start)] as Vec3; p.position[0] += i; const k = g.s.kit[i]; k.guns.push('huntingRifle'); k.clips.push(5); k.spare.push(30); });
    g.runtime.act({ goto: from }); snap = g.tick().snapshot;
  }
  const at = () => (t / 30).toFixed(0).padStart(4);
  const think = brain(M, g.world, plan, name, !!from), armed = (i: number) => isArmed(snap, i);
  for (t = 1; t < 30 * limit && snap.objective && retries < 5; t++) {
    for (let i = 0; i < n; i++) g.input(i, think(snap, i, t));
    const out = g.tick(); snap = out.snapshot; most = Math.max(most, g.runtime.remaining()); dull++;
    if (snap.objective?.id !== act) { act = snap.objective?.id ?? 'end'; acts[act] ??= Math.round(t / 30); if (trace) log.push(`${at()} == ${act}  at ${snap.players[0].position.map(Math.round)} hp ${snap.players[0].health} men ${g.runtime.remaining()}/${snap.soldiers.count}`); }
    const awake = g.runtime.remaining(); if (trace && awake > wake + 12) log.push(`${at()} ?? awake ${wake} -> ${awake}: ${out.events.filter((e) => e.type === 'mission' || e.type === 'shot' || e.type === 'explosion').map((e) => 'phase' in e ? e.phase : e.type).join(' ')} noise ${g.s.noise.toFixed(0)}`); wake = awake;
    if (gunAt < 0 && snap.players.some((_, i) => armed(i))) gunAt = Math.round(t / 30);
    if (g.runtime.remaining() > 0) dull = 0;
    for (const e of out.events) {
      if (e.type === 'line') { said.push(e.id); if (trace) log.push(`${at()}    ${e.speaker}: ${e.id}`); dull = 0; }
      if (e.type === 'mission' && e.phase === 'restore') { retries++; if (trace) log.push(`${at()} !! retry`); }
      if (e.type === 'mission' && trace && /\/|horn/.test(e.phase)) log.push(`${at()}    * ${e.phase}`);
      if (e.type === 'mission' || e.type === 'explosion') dull = 0;
      if (e.type === 'soldierDeath') kills++;
      if (e.type === 'playerHurt' && hurtAt < 0) hurtAt = Math.round(t / 30);
      if (e.type === 'playerDowned') { downs++; if (trace) log.push(`${at()} -- down (${act}) at ${snap.players[0].position.map(Math.round)}`); }
    }
    if (trace && t % 150 === 0 && act === 'overpass') { const a = g.s.army, who: Record<string, number> = {}; for (let k = 0; k < a.view.count; k++) if (a.hp[k] > 0 && !a.view.pose[k]) { const n = a.groups[a.group[k]]; who[n] = (who[n] ?? 0) + 1; } log.push(`${at()} .. awake ${JSON.stringify(who)}`); }
    if (trace && t % 300 === 0 && act === 'run') log.push(`${at()} .. runners ${g.s.people.filter((h) => /runner|mate/.test(h.id)).map((h) => h.id.replace('runner', '') + ':' + h.position.map(Math.round)).join(' ')}`);
    if (dull > dullest) { dullest = dull; dullAt = Math.round(t / 30); }
    if (trace && t % 900 === 0) log.push(`${at()} .  ${snap.players.map((p) => p.position.map(Math.round) + ' hp' + Math.round(p.health) + (p.vehicle !== null ? ' drives' : '')).join(' | ')}  awake ${g.runtime.remaining()} intensity ${g.runtime.intensity.toFixed(2)} charge ${((g.s.counters.charge ?? 0) + g.runtime.work('cables')).toFixed(2)}`);
  }
  if (trace) console.log(log.join('\n'));
  return { who: name, seed, end: snap.objective ? 'STUCK in ' + act : 'finished', sec: Math.round(t / 30), acts, hurtAt, gunAt, downs, retries, kills, most, dullest: Math.round(dullest / 30) + ' s before ' + dullAt };
}
if (process.argv[1]?.endsWith('play.ts')) {
  for (const w of who === 'all' ? Object.keys(crowd) : who.split(',')) for (let s = 1; s <= Number(seeds); s++) { const began = Date.now(); try { const r = play(w, s); console.log(JSON.stringify(r), Math.round((Date.now() - began) / 1000) + 's real'); } catch (e) { console.log(w, s, 'CRASH', (e as Error).stack?.split('\n').slice(0, 5).join('\n')); } }
}

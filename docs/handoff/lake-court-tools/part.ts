// Measures single acts of mission 5, also with disobedient players. The counter is tools/lab/zz-acts.ts of cloud/acts-558fd3ea. Not for build.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Game } from '../../../src/sim/index.ts';
import { levelFor } from '../../../tools/lab/level.ts';

type Row = Record<string, number>;
const NEAR = 25, EVERY = 6;
const heard = new Set<string>();
let rows: Record<string, Row> = {}, order: string[] = [], calm = 0, longest: Record<string, [number, number]> = {}, was: Float32Array = new Float32Array(0), wasZ: Float32Array = new Float32Array(0);
const reset = () => { rows = {}; order = []; calm = 0; longest = {}; was = new Float32Array(0); };
/** Why this man does not strike at this player just now. The first that fits. */
function why(g: any, i: number, p: any, k: number, owner: any): string {
  const { s } = g, a = s.army, v = a.view, d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
  if (!v.pose[i] && a.wind[i] > 0 && a.target[i] === p.id) return 'strikes';
  if (!v.pose[i] && (a.special[i] || a.press[i])) return 'strikes';
  if (v.pose[i] === 7 || a.panic[i]) return 'flees';
  if (v.pose[i] === 6) return 'staged';
  if (v.pose[i]) return owner && !owner.calm ? 'unnoticed' : 'staged';
  if (a.passive[i]) return a.startle[i] ? 'unnoticed' : 'passive';
  if (s.weaponsLowered) return 'truce';
  const big = g.mission.acts?.[s.step]?.big, b = s.acts.big;
  if (big && b && b.step >= 0 && !b.over && (big.steps[b.step].men ?? (b.step === big.steps.length - 1 ? 'busy' : 'fight')) !== 'fight') return 'moment';
  if (s.duel?.accepted) return 'duel';
  if (a.stun[i] || a.flinch[i] || a.dazed[i] || a.thrown[i] || a.burn[i] || a.deaf[i] > s.time) return 'hurt';
  if (a.boss[i]) return 'boss';
  if (a.hold[i] || a.call[i] || a.climb[i] || a.cling[i] || a.sentry[i]) return 'gesture';
  if (v.water?.[i]) return 'water';
  const guard = s.guards[p.id] ?? {}, unseen = (a.glance[i] & 1) > 0, high = Math.abs(v.y[i] - p.position[1]);
  if (high > 1.2 && d < 8) return 'height';
  if (unseen) return 'no sight';
  if (a.orders[i]) return 'orders';
  if (a.band[i]) return 'plan';
  if (p.health < 45 && (s.acts.mood === 'fade' || s.acts.mood === 'rest')) return 'mercy';
  const speed = was[i] === was[i] ? Math.hypot(v.x[i] - was[i], v.z[i] - wasZ[i]) / (EVERY / 30) : 0, shoots = RANGED.has(v.unit[i]);
  if (a.coverUntil[i] > s.time) return 'cover';
  if (a.delay[i]) return 'own pause';
  if (!shoots && d > 3.2) return speed > 0.8 ? 'coming' : a.slotUntil[i] > s.time ? 'front line' : 'stands off';
  if (s.time < (shoots ? guard.shot ?? 0 : guard.strike ?? 0) || (shoots ? g.crowd.arrows[k] : g.crowd.attacks[k]) >= 1) return 'turn';
  return shoots ? 'shooter, other' : 'other';
}
import { UNITS } from '../../../src/shared/constants.ts';
const RANGED = new Set(['crossbowman', 'longbowman', 'firePot', 'siphoneer', 'netter', 'pavise', 'lantern', 'hookman', 'falconer', 'censer'].map((u) => (UNITS as readonly string[]).indexOf(u)));
const add = (r: Row, k: string, n = 1) => { r[k] = (r[k] ?? 0) + n; };
const tick = (Game.prototype as any).tick;
(Game.prototype as any).tick = function (this: any) {
  const out = tick.call(this), { s } = this, a = s.army, v = a.view;
  if (!this.mission.acts) return out;
  const id = this.mission.acts[s.step]?.id ?? 'end';
  if (!rows[id]) { rows[id] = {}; order.push(id); calm = 0; heard.clear(); }
  const r = rows[id];
  add(r, 'ticks');
  for (const e of this.events) {
    if (e.type === 'playerHurt') { add(r, 'hurt', e.amount); calm = 0; }
    if (e.type === 'playerDowned') add(r, 'downs');
    // Somebody speaks, something is found, an author's signal: there is something to hear or to see.
    const sign = e.type === 'line' ? 'line ' + e.id : e.type === 'mission' && !/^(director|habits|answer|encounter|goal\/.*\/gone|restore|special)/.test(e.phase) ? e.phase : '';
    if (e.type === 'pickup' || e.type === 'supply' || (sign && !heard.has(sign))) calm = 0;
    if (sign) heard.add(sign);
  }
  if (s.time % EVERY) return out;
  add(r, 'n');
  const big = !!s.acts.big && s.acts.big.step >= 0 && !s.acts.big.over;
  if (s.director.enabled) add(r, 'director');
  if (big) add(r, 'big');
  if (s.weaponsLowered) add(r, 'truce');
  if (was.length < v.x.length) { was = new Float32Array(v.x.length).fill(NaN); wasZ = new Float32Array(v.x.length).fill(NaN); }
  const owner = new Map<number, any>();
  for (const q of s.acts.squads) for (let i = q.first; i < q.first + q.count; i++) owner.set(i, q);
  let danger = big;
  s.players.forEach((p: any, k: number) => {
    if (!(p.health > 0)) return;
    add(r, 'p');
    let men = 0, foes = 0, strikes = false, first = '', close = Infinity;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.engine[i]) continue;
      const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
      if (d > 40 || Math.abs(v.y[i] - p.position[1]) > 8) continue;
      const w = why(this, i, p, k, owner.get(i));
      if (w === 'strikes') strikes = danger = true;
      if (d > NEAR) continue;
      men++; add(r, 'why/' + w);
      if (!['staged', 'passive', 'flees'].includes(w)) foes++;
      if (!['staged', 'passive', 'flees', 'unnoticed', 'truce', 'moment'].includes(w)) danger = true;
      if (w === 'unnoticed') danger = true;
      if (d < close && !['staged', 'passive', 'flees'].includes(w)) { close = d; first = w; }
    }
    if (p.vehicle !== null) add(r, 'drives');
    if (men) add(r, 'men near'); add(r, 'men', men);
    if (foes) add(r, 'foes near'); add(r, 'foes', foes);
    if (strikes) add(r, 'attacked');
    else if (foes) add(r, 'nearest/' + first);
  });
  for (let i = 0; i < v.count; i++) { was[i] = v.x[i]; wasZ[i] = v.z[i]; }
  if (danger) calm = 0; else { calm += EVERY; const l = (longest[id] ??= [0, 0]); if (calm > l[0]) longest[id] = [calm, s.time - calm]; }
  return out;
};
const done = (more: object) => console.log(JSON.stringify({ ...more, order, acts: Object.fromEntries(order.map((id) => [id, { ...Object.fromEntries(Object.entries(rows[id]).map(([k, x]) => [k, Math.round(x)])), calm: Math.round((longest[id]?.[0] ?? 0) / 30), calmFrom: Math.round((longest[id]?.[1] ?? 0) / 30) }])) }));


// part.ts <from> <until> <crew> <seed> [who: usual|stands|back|past|shoots] [trace]
import { Session } from '../../../src/lab/session.ts';
import { person } from '../../../tools/lab/person.ts';
import { contender } from '../../../tools/lab/plays.ts';
import { along as alongWalk, STRINGS as STR } from '../../../content/missions/05-still-water/places.ts';
import { led, actOf, startAt } from '../../../src/lab/adapter.ts';
const [from, until, crewS, seedS, who = 'usual', trace] = process.argv.slice(2), crew = +crewS, seed = +seedS;
const C = ['raghav', 'aadin', 'mohit', 'dhruv'];
const s0 = new Session({ mission: '05-still-water', seed, players: C.slice(0, crew).map((character, id) => ({ id, character, name: '' })) } as never, (await levelFor('05-still-water'))()), g: any = s0.game;
startAt(g, from);
/* FOOT of the walk */ if (from === 'reeds') { g.s.weaponsLowered = false; g.s.counters['house/free'] = 0; g.s.players.forEach((p: any, i: number) => { p.position = [728.6 - i * 0.7, -39.7, -257 - i * 0.7]; p.velocity = [0, 0, 0]; delete p.under; }); }
const ps = C.slice(0, crew).map((_, i) => person(g, seed + i * 31, i)), ws = ps.map((_, i) => contender(g, i));
let s: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups };
let restarts = 0, t = 0, finished = false; const began: any = {};
const log = (...a: any[]) => { if (trace) console.error(...a); };
for (; t < 18000; t++) {
  const act = actOf(s); began[act] ??= t; const inAct = (t - began[act]) / 30;
  const down = who === 'careful' && act === 'reeds' && g.s.players.every((p: any) => alongWalk(p.position).s < 74); const to = down ? { ...led(g, s), weaponsLowered: true } : led(g, s); const inputs = ps.map((p, i) => { p.gaze = null; return ws[i](p.play(to as never), (y: number) => { p.gaze = [y, 0]; }); }) as any[];
  // Careful: he keeps the motor below what they hear, and shoots nobody who has not seen him.
  if (who === 'careful' && act === 'reeds') inputs.forEach((f, i) => { const p = g.s.players[i], w = alongWalk(p.position); if (w.s < 74) f.buttons &= ~(8 | 1 | 2048); if (STR.some((q: number) => Math.abs(q - w.s) < 2)) f.buttons |= 16; });
  if (who === 'careful' && act === 'lake') inputs.forEach((f, i) => { const v = g.s.players[i].vehicle; if (v !== null && Math.abs(g.s.vehicles[v].speed) > 3.1) f.moveY = 0; if (!g.s.acts.squads.some((q: any) => q.awake && !q.calm)) f.buttons &= ~1; });
  // The disobedient ones, for the first forty seconds of every act.
  if (inAct < 40) for (const f of inputs) {
    if (who === 'stands') { f.moveX = f.moveY = 0; f.buttons = 0; }
    if (who === 'back') f.moveY = -Math.abs(f.moveY || 1);
    if (who === 'past') f.buttons = (f.buttons | 8) & ~(128 | 16 | 2048 | 1);
    if (who === 'shoots') f.buttons = inAct % 0.5 < 0.25 ? f.buttons | 1 : f.buttons & ~1;
  }
  const r = s0.step(inputs, ...ps.map((p) => p.look)); s = r.snapshot;
  if (actOf(s) === until || !s.objective) { finished = true; break; }
  for (const e of r.events as any[]) { if (e.type === 'mission' && /^restore/.test(e.phase)) restarts++; if (e.type === 'line' || (e.type === 'mission' && !/^(director|bell\/\d$)/.test(e.phase)) || e.type === 'playerHurt') log((t / 30).toFixed(1), e.type === 'line' ? '"' + e.id : e.type === 'playerHurt' ? 'hurt ' + e.player + ' ' + e.amount : e.phase); }
  if (t % 90 === 0) log('   ', (t / 30).toFixed(0), actOf(s), g.s.players.map((p: any) => `${p.position.map((v: number) => v.toFixed(0)).join(',')}${p.vehicle !== null ? 'V' : ''}${p.under ? 'u' : p.swimming ? 'w' : ''} ${p.health | 0} air${p.air ?? '-'}`).join(' | '), 'watch', g.s.vehicles.filter((v: any) => v.health > 0 && v.held === undefined && v.tag !== 'glass').map((v: any) => v.tag + ' ' + Math.hypot(v.position[0] - g.s.players[0].position[0], v.position[2] - g.s.players[0].position[2]).toFixed(0)).join(' '));
}
done({ who, crew, seed, seconds: t / 30, finished, helped: 0, restarts, downs: +((Object.values(rows).reduce((n: number, r: any) => n + (r.downs ?? 0), 0) / crew) / (t / 18000)).toFixed(2) });

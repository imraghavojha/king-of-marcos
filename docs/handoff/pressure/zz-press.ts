// How many press the party at once against 2, 3, 4, 5, and what holds the nearest others back. After zz-acts.ts of the Level engine.
// What happens in each act: is the director on, who is near, who attacks, and why the others do not. One line of JSON for each game.
//   node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play <mission id> <crew> <seed>      the same game as tools/lab/curve.ts plays
//   node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts replay <mission's number> <lab-…json.gz …>   recordings of the lab, same build only
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';

type Row = Record<string, number>;
const NEAR = 25, EVERY = 6;
const heard = new Set<string>();
const beside = new Map<number, any>();
let sent = 0;
let rows: Record<string, Row> = {}, order: string[] = [], calm = 0, longest: Record<string, [number, number]> = {}, was: Float32Array = new Float32Array(0), wasZ: Float32Array = new Float32Array(0);
const reset = () => { rows = {}; order = []; calm = 0; longest = {}; beside.clear(); was = new Float32Array(0); };
/** What keeps him from noticing. The same sums as src/sim/wits.ts, so keep them alike. */
function unnoticed(g: any, i: number, p: any, d: number): string {
  const { s } = g, a = s.army, v = a.view;
  if (a.startle[i] || a.flinch[i]) return 'unnoticed, startled';
  // Whoever heard one shot and stayed where he was (nerve.ts: unrest) never gets past 79 of 100, whatever he sees.
  if (a.unrest?.[i] && a.wits[i] >= 78) return 'unnoticed, sees him but may not be sure after a shot';
  if (a.wits[i] >= 25) return 'unnoticed, looks already';
  const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], dy = p.position[1] - v.y[i], speed = Math.hypot(p.velocity[0], p.velocity[2]), hour = s.hour ?? 12;
  if (g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + (p.stance === 'crouch' ? 0.9 : 1.3), p.position[2])) return 'unnoticed, wall';
  const ahead = (-dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i])) / Math.max(0.1, d);
  if (ahead <= 0.25) return 'unnoticed, turned away';
  const see = (p.stance === 'crouch' ? 0.45 : p.stance === 'downed' ? 0.6 : 1) * (speed > 5 ? 1.6 : speed > 1 ? 1.1 : 0.75) * (hour < 6.4 || hour > 19.5 || s.lightsOut > 0 ? 0.5 : 1) * (s.weather === 'fog' ? 0.4 : s.weather === 'mist' || s.weather === 'storm' ? 0.65 : 1);
  const high = dy > 2.2 ? (a.skyward[i] ? 1.6 : 0.6) : a.skyward[i] ? 0.7 : 1;
  if (d >= Math.min(30, g.viewDistance * 0.25) * Math.min(1.15, see) * (ahead > 0.8 ? 1 : 0.75) * Math.min(1.15, high)) return 'unnoticed, too dark or too far';
  return 'unnoticed, in view';
}
/** Why this man does not strike at this player just now. The first that fits. */
function why(g: any, i: number, p: any, k: number, owner: any): string {
  const { s } = g, a = s.army, v = a.view, d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
  if (!v.pose[i] && a.wind[i] > 0 && a.target[i] === p.id) return 'strikes';
  if (!v.pose[i] && (a.special[i] || a.press[i])) return 'strikes';
  if (v.pose[i] === 7 || a.panic[i]) return 'flees';
  // Bosses are posed for everybody else and moved by their own file.
  if (v.pose[i] && a.boss[i]) return a.press[i] ? 'strikes' : s.weaponsLowered ? 'truce' : 'boss';
  if (v.pose[i] === 6) return 'staged';
  if (v.pose[i]) return owner && !owner.calm && !a.calm?.[i] ? unnoticed(g, i, p, d) : 'staged';
  if (a.passive[i]) return a.startle[i] ? 'unnoticed, startled' : 'passive';
  if (s.weaponsLowered) return 'truce';
  const big = g.mission.acts?.[s.step]?.big, b = s.acts.big;
  if (big && b && b.step >= 0 && !b.over && (big.steps[b.step].men ?? (b.step === big.steps.length - 1 ? 'busy' : 'fight')) !== 'fight') return 'moment';
  if (s.duel?.accepted) return 'duel';
  if (a.stun[i] || a.flinch[i] || a.dazed[i] || a.thrown[i] || a.burn[i] || a.deaf[i] > s.time) return 'hurt';
  if (a.boss[i]) return 'boss';
  if (a.hold[i]) return 'hold ' + a.hold[i]; if (a.call[i]) return 'call'; if (a.climb[i]) return 'climbs'; if (a.cling[i]) return 'clings'; if (a.sentry[i]) return 'sentry';
  if (v.water?.[i]) return 'water';
  const guard = s.guards[p.id] ?? {}, unseen = (a.glance[i] & 1) > 0, high = Math.abs(v.y[i] - p.position[1]);
  if (high > 1.2 && d < 8) return 'height';
  const speed = was[i] === was[i] ? Math.hypot(v.x[i] - was[i], v.z[i] - wasZ[i]) / (EVERY / 30) : 0, shoots = RANGED.has(v.unit[i]);
  if (unseen) return speed > 0.8 ? 'no sight yet, comes' : 'no sight, stands';
  if (a.orders[i]) return 'orders';
  if (a.band[i]) return 'plan';
  
  if (a.coverUntil[i] > s.time) return 'cover';
  if (a.delay[i]) return 'own pause';
  if (!shoots && d <= 3.2 && p.health < 45 && (s.acts.mood === 'fade' || s.acts.mood === 'rest') && s.time < guard.strike) return 'mercy';
  if (!shoots && d > 3.2) return speed > 0.8 ? 'coming' : a.slotUntil[i] > s.time ? 'front line' : 'stands off';
  if (s.time < (shoots ? guard.shot ?? 0 : guard.strike ?? 0) || (shoots ? g.crowd.arrows[k] : g.crowd.attacks[k]) >= 1) return 'turn';
  return shoots ? 'shooter, other' : 'other';
}
import { UNITS } from '../../src/shared/constants.ts';
import { anim as AN } from '../../src/sim/state.ts';
/** What one sees of somebody who has noticed: a shield goes up, he kneels, shouts, shoves, walks. After "Soldiers who fight back". */
const SEEN = new Set([AN.flinch, AN.cower, AN.shout, AN.shieldWall, AN.kneel, AN.shove, AN.brace, AN.run, AN.walk]);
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
  // Seconds, all players together, on ground that belongs to nobody, and how often riders were sent because of it.
  if (s.time % 30 === 0) for (const p of s.players) if (p.health > 0) { add(r, 'player seconds'); if (s.acts.outside[p.id] !== undefined) add(r, 'outside'); }
  if (s.acts.hunts > sent) add(r, 'hunts', s.acts.hunts - sent); sent = s.acts.hunts;
  for (const e of this.events) {
    if (e.type === 'playerHurt') { add(r, 'hurt', e.amount); calm = 0; }
    if (e.type === 'playerDowned') add(r, 'downs');
    // The engine's hunters (hunt in src/sim/director.ts): he went down with one of them within 6 m.
    if (e.type === 'playerDowned') { const p = s.players.find((q: any) => q.id === e.player), k = a.groups.indexOf('hunt'); if (p && k >= 0) for (let i = 0; i < v.count; i++) if (a.group[i] === k && a.hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 6) { add(r, 'downs, a hunter beside'); break; } }
    // Somebody is killed within 8 m of a man who is part of a scene. Three seconds later: did he do anything about it?
    if (e.type === 'soldierDeath') for (let i = 0; i < v.count; i++)
      if (a.hp[i] > 0 && v.pose[i] && v.pose[i] !== 7 && !a.boss[i] && !v.engine[i] && !beside.has(v.id[i]) && Math.hypot(v.x[i] - e.position[0], v.z[i] - e.position[2]) < 8 && Math.abs(v.y[i] - e.position[1]) < 3) beside.set(v.id[i], { at: s.time, id, pose: v.pose[i], anim: v.anim[i], x: v.x[i], z: v.z[i], yaw: v.yaw[i], did: false, close: Math.hypot(v.x[i] - e.position[0], v.z[i] - e.position[2]) < 5, held: a.steady[i] > s.time + 300 });
    // Somebody speaks, something is found, an author's signal: there is something to hear or to see.
    const sign = e.type === 'line' ? 'line ' + e.id : e.type === 'mission' && !/^(director|habits|answer|encounter|goal\/.*\/gone|restore|special|ranks)/.test(e.phase) ? e.phase : '';
    if (e.type === 'pickup' || e.type === 'supply' || (sign && !heard.has(sign))) calm = 0;
    if (sign) heard.add(sign);
  }
  if (beside.size) for (let i = 0; i < v.count; i++) {
    const m = beside.get(v.id[i]);
    if (!m) continue;
    if (!(a.hp[i] > 0)) { beside.delete(v.id[i]); continue; }
    if (!v.pose[i] || v.pose[i] === 7 || a.startle[i] || a.flinch[i] || Math.hypot(v.x[i] - m.x, v.z[i] - m.z) > 1 || (v.anim[i] !== m.anim && SEEN.has(v.anim[i])) || Math.abs(Math.atan2(Math.sin(v.yaw[i] - m.yaw), Math.cos(v.yaw[i] - m.yaw))) > 0.5) m.did = true;
    if (m.done) { if (s.time - m.at > 600) beside.delete(v.id[i]); continue; }
    if (s.time - m.at < 90) continue;
    const row = (rows[m.id] ??= {});
    add(row, 'beside a death'); if (m.did) add(row, 'beside, reacts');
    // `held`: told by the mission to stand, `steady`. The ranks of src/sim/ranks.ts are for them.
    for (const k of ['8 m', ...(m.close ? ['5 m'] : [])]) { add(row, (m.held ? 'held ' : 'free ') + k); if (m.did) add(row, (m.held ? 'held ' : 'free ') + k + ', reacts'); }
    // Once in twenty seconds each, or one long fight counts the same man again and again.
    m.done = true;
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
  press(this, r, owner);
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
      if (!['staged', 'passive', 'flees', 'truce', 'moment'].includes(w)) danger = true;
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

const GOAL = [0, 2, 3, 4, 5], HELD = new Set(['staged', 'passive', 'flees', 'truce', 'moment', 'boss', 'duel', 'height', 'water', 'hold 5']);
function press(g: any, r: Row, owner: Map<number, any>) {
  const { s } = g, a = s.army, v = a.view, up = s.players.filter((p: any) => p.health > 0 && p.vehicle === null);
  if (!up.length || s.weaponsLowered) return;
  const goal = GOAL[up.length], men: { d: number; w: string }[] = [];
  let strikes = 0, comes = 0; const per = new Map<number, number>(), sides = new Set<number>();
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i]) continue;
    let p = up[0], d = Infinity;
    for (const q of up) { const e = Math.hypot(v.x[i] - q.position[0], v.z[i] - q.position[2]); if (e < d) { d = e; p = q; } }
    if (d > NEAR || Math.abs(v.y[i] - p.position[1]) > 4) continue;
    const k = s.players.indexOf(p), w = why(g, i, p, k, owner.get(i));
    if (HELD.has(w) || w.startsWith('unnoticed')) continue;
    const mx = v.x[i] - (was[i] ?? NaN), mz = v.z[i] - (wasZ[i] ?? NaN), closing = -(mx * (v.x[i] - p.position[0]) + mz * (v.z[i] - p.position[2])) / Math.max(0.1, d) / (EVERY / 30);
    if (w === 'strikes') { strikes++; per.set(k, (per.get(k) ?? 0) + 1); sides.add(Math.floor((Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]) / Math.PI + 1) * 2) % 4 + k * 4); }
    else if (a.cast[i] && closing > 0.8 && d < 16) comes++;
    else men.push({ d, w: a.cast[i] ? 'cast, ' + w : w });
  }
  const free = strikes + comes + men.length;
  if (!free) return;
  add(r, 'mood/' + (s.acts.big && s.acts.big.step >= 0 && !s.acts.big.over ? 'big' : s.director.enabled ? s.acts.mood : 'no waves')); add(r, 'T'); add(r, 'T/A', strikes); add(r, 'T/I', comes); add(r, 'T/F', Math.min(20, free));
  if (strikes) add(r, 'T/any'); if (strikes + comes >= goal) add(r, 'T/full'); if (free >= goal) add(r, 'T/enough');
  add(r, 'T/n' + Math.min(6, strikes));
  if (sides.size > 1) add(r, 'T/sides');
  if (free >= goal && strikes + comes < goal) {
    men.sort((x, y) => x.d - y.d);
    for (const m of men.slice(0, goal - strikes - comes)) { add(r, 'hold/' + m.w); add(r, 'hold'); add(r, 'holdD', m.d); }
  }
}
const done = (more: object) => console.log(JSON.stringify({ ...more, order, acts: Object.fromEntries(order.map((id) => [id, { ...Object.fromEntries(Object.entries(rows[id]).map(([k, x]) => [k, Math.round(x)])), calm: Math.round((longest[id]?.[0] ?? 0) / 30), calmFrom: Math.round((longest[id]?.[1] ?? 0) / 30) }])) }));

const [mode, first, ...rest] = process.argv.slice(2);
if (mode === 'play') {
  const { play } = await import('./curve.ts'), crew = Number(rest[0]), seed = Number(rest[1] ?? 1);
  const c = play({ mission: first, crew, seed, minutes: 20 }, await levelFor(first), Number(rest[2] ?? 1200));
  done({ mission: first, who: 'curve', crew, seed, seconds: c.seconds, finished: c.finished, helped: c.helped.length, restarts: c.restarts.length, fell: c.fell, downs: +((c.fell.reduce((a, b) => a + b, 0) / crew) / (c.seconds / 600)).toFixed(2) });
} else {
  const { Player } = await import('../../src/lab/session.ts'), all = rest.flatMap((f) => JSON.parse(gunzipSync(readFileSync(f)).toString()).results) as any[];
  for (const r of all) {
    if (!r.recording || !r.job.mission.startsWith(first) || r.job.who.startsWith('moment')) continue;
    reset();
    const p = new Player(typeof r.recording === 'string' ? JSON.parse(r.recording) : r.recording, (await levelFor(r.job.mission))());
    while (!p.done && !(p.apart !== null)) p.next();
    done({ mission: r.job.mission, who: r.job.who, crew: p.rec.recipe.players.length, seconds: Math.round(p.session.tick / 30), of: Math.round(p.rec.ticks / 30), apart: p.apart });
  }
}

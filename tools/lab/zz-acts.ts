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
import { UNITS } from '../../src/shared/constants.ts';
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

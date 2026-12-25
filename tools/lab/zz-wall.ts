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
  if (a.hold[i] || a.call[i] || a.climb[i] || a.cling[i] || a.sentry[i]) return 'gesture';
  if (v.water?.[i]) return 'water';
  const guard = s.guards[p.id] ?? {}, unseen = (a.glance[i] & 1) > 0, high = Math.abs(v.y[i] - p.position[1]);
  if (high > 1.2 && d < 8) return 'height';
  const speed = was[i] === was[i] ? Math.hypot(v.x[i] - was[i], v.z[i] - wasZ[i]) / (EVERY / 30) : 0, shoots = RANGED.has(v.unit[i]);
  if (unseen) return speed > 0.8 ? 'no sight yet, comes' : 'no sight, stands';
  if (a.orders[i]) return 'orders';
  if (a.band[i]) return 'plan';
  if (p.health < 45 && (s.acts.mood === 'fade' || s.acts.mood === 'rest')) return 'mercy';
  if (a.coverUntil[i] > s.time) return 'cover';
  if (a.delay[i]) return 'own pause';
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
  // ONLY=wall: nothing behind that act is played, a third of the time.
  if (process.env.ONLY && rows[process.env.ONLY] && id !== process.env.ONLY) { done({ mission: first, who: 'curve', crew: s.players.length, seed: Number(rest[1] ?? 1), only: process.env.ONLY }); process.exit(0); }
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
  if (process.env.HURT && s.objective?.id === process.env.HURT) {
    const w = globalThis as any; w.hp ??= {};
    for (const p of s.players) {
      const before = w.hp[p.id] ?? p.health; w.hp[p.id] = p.health;
      if (p.health < before - 1) { const near = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !v.engine[i]).map((i) => [Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2], v.y[i] - p.position[1]), i]).sort((x, y) => x[0] - y[0]).slice(0, 4);
        console.error(`${(s.time / 30).toFixed(0)}s -${Math.round(before - p.health)} to ${Math.round(p.health)} at ${p.position.map((n: number) => n.toFixed(1)).join()} vy ${p.velocity[1].toFixed(1)} ${p.stance} ${p.motion?.action ?? ''} fires near ${s.fires.filter((f: any) => Math.hypot(f.position[0] - p.position[0], f.position[2] - p.position[2]) < 4).length} | ${near.map(([d, i]) => `${d.toFixed(1)}m ${a.groups[a.group[i]]} pose ${v.pose[i]} anim ${v.anim[i]} wind ${a.wind[i]}`).join('; ')} | events ${out.events.filter((e: any) => /hurt|hit|fall|damage/i.test(e.type)).map((e: any) => e.type + ':' + (e.cause ?? '')).join()}`); }
    }
  }
  if (process.env.CHASE && s.objective?.id === 'chase') {
    const w = globalThis as any, p = s.players[0], t = s.vehicles[0], from = s.counters.stolen ?? s.time, car = s.vehicles.find((c: any) => c.id === p.vehicle);
    for (const e of out.events) if ((e.type === 'mission' && !/^(life|encounter|street)/.test(e.phase)) || e.type === 'line' || e.type === 'playerHurt') (w.seen ??= []).push(e.type === 'line' ? '"' + e.id.slice(0, 26) + '"' : e.type === 'playerHurt' ? 'HURT' : e.phase);
    if (s.time % 90 === 0) { const d = Math.hypot(t.position[0] - p.position[0], t.position[2] - p.position[2]); console.error(`+${((s.time - from) / 30).toFixed(0)}s truck ${d.toFixed(0)} m ahead at ${t.speed.toFixed(0)} m/s, ${car ? 'drives ' + Math.hypot(car.velocity[0], car.velocity[2]).toFixed(0) : 'on foot'} hp ${Math.round(p.health)}: ${(w.seen ?? []).join(', ')}`); w.seen = []; }
  }
  if (process.env.RUN && s.time % 240 === 0 && /run|wagons/.test(s.objective?.id ?? '')) {
    const p = s.players[0], car = s.vehicles.find((c: any) => c.id === p.vehicle), hers = s.vehicles.find((c: any) => c.id === s.counters['her/car']), t = s.objective.target;
    const near = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !v.pose[i]).map((i) => [Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]), i]).sort((x, y) => x[0] - y[0]).slice(0, 3);
    console.error(`${(s.time / 30).toFixed(0)}s ${s.objective.id} "${s.objective.goal}" at ${p.position[0].toFixed(0)},${p.position[2].toFixed(0)} ${car ? `drives ${car.kind} ${Math.hypot(car.velocity[0], car.velocity[2]).toFixed(0)} m/s health ${Math.round(car.health)}` : 'on foot'} hp ${Math.round(p.health)} her ${s.counters.her} to her car ${hers ? Math.hypot(hers.position[0] - p.position[0], hers.position[2] - p.position[2]).toFixed(0) + ' m, health ' + Math.round(hers.health) : '-'} to the marker ${t ? Math.hypot(t[0] - p.position[0], t[2] - p.position[2]).toFixed(0) : '-'} m | ${near.map(([d, i]) => d.toFixed(0) + 'm ' + a.groups[a.group[i]]).join(', ')}`);
  }
  if (process.env.BREATH && s.objective?.id === 'wall' && s.counters.seen !== undefined && s.time % 30 === 0 && s.time - s.counters.seen < 330) {
    const live = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !v.engine[i]), p0 = s.players[0], eye = [p0.position[0], p0.position[1] + 1.6, p0.position[2]];
    const mass = live.filter((i) => /^mass/.test(a.groups[a.group[i]])), seen = mass.filter((i) => !this.world.covered(eye[0], eye[1], eye[2], v.x[i], v.y[i] + 1.3, v.z[i])).length;
    console.error(`breath +${((s.time - s.counters.seen) / 30).toFixed(0)}s: beginning a blow ${live.filter((i) => a.wind[i]).length}, missiles of theirs ${s.missiles.filter((m: any) => m.enemy).length}, assault ${live.filter((i) => a.groups[a.group[i]] === 'assault').length}, behind the tower ${mass.length}, of these in the player's line of sight ${seen}, player at ${p0.position.map((n: number) => n.toFixed(0)).join()} noise ${Math.round(s.noise)}`);
  }
  if (process.env.WHERE && s.objective?.id === 'wall' && s.time % 240 === 0) {
    const p0 = s.players[0].position, near = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !v.engine[i] && !v.pose[i]).map((i) => ({ i, d: Math.hypot(v.x[i] - p0[0], v.z[i] - p0[2]) })).sort((x, y) => x.d - y.d).slice(0, 5);
    console.error(`${(s.time / 30).toFixed(0)}s player ${p0.map((n: number) => n.toFixed(0)).join()} hp ${Math.round(s.players[0].health)} goal ${s.objective.target?.map((n: number) => n.toFixed(0)).join()} | assault alive ${[...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'assault').length} | ` + near.map(({ i, d }) => `${d.toFixed(0)}m ${a.groups[a.group[i]]} @${v.x[i].toFixed(0)},${v.y[i].toFixed(0)},${v.z[i].toFixed(0)} ${s.time - (s.counters['fray/' + v.id[i]] ?? -999) < 5 ? 'MAY' : ''}${s.counters['up/' + v.id[i]] !== undefined ? 'climbs' : ''} anim ${v.anim[i]} delay ${a.delay[i]} hp ${a.hp[i]}`).join('; '));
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

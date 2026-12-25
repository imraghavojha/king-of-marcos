// Why a mission puts nobody down. One game, one line for each act. Made of zz-press.ts and zz-four.ts (docs/handoff/pressure).
//   node --experimental-strip-types --no-warnings tools/lab/zz-easy.ts <mission id> <crew> <seed> [why]
// Everything is for one player and one minute in which he is up. `m10`, `m25`: men awake within 10 and 25 m on average. `scene`: men within 25 m who are
// part of a scene or passive. `alone`: seconds in a minute without a man awake within 25 m. `blows`: begun, from close by + shots and throws. `hit`: how many
// of them hurt. `lost`: health, by close blows / shots / anything else. `back`: health, by pack / friend / himself / mission. `low`: least health of anybody.
// With `why`: what the men awake within 25 m did instead of striking, by act.
import { UNITS } from '../../src/shared/constants.ts';
import { play } from './curve.ts';
import { levelFor } from './level.ts';

const RANGED = new Set(['crossbowman', 'longbowman', 'firePot', 'siphoneer', 'netter', 'pavise', 'lantern', 'hookman', 'falconer', 'censer']);
const [mission, crew, seed, more] = [process.argv[2], +process.argv[3], +(process.argv[4] ?? 1), process.argv[5]];
type Row = Record<string, number>;
const rows = new Map<string, Row>(), whys = new Map<string, Row>(), low = new Map<string, number>(), health: number[] = [], blows = new Map<number, { who: number; at: number; shot: boolean; x: number; z: number; act: string; hit?: boolean }>();
let last = 0, print = 2166136261;
/** One number for the whole game: the same before and after a change means nothing has changed for this crew. */
const mix = (x: number) => { print = Math.imul(print ^ Math.round(x * 1000), 16777619) >>> 0; };
const add = (r: Row, k: string, n = 1) => { r[k] = (r[k] ?? 0) + n; };
const c = play({ mission, crew, seed, minutes: 25 } as any, await levelFor(mission), 2000, (g: any, events: readonly any[]) => {
  const s = g.s, a = s.army, v = a.view, act = g.mission.acts?.[s.step]?.id ?? 'end', t = s.time;
  let r = rows.get(act)!, w = whys.get(act)!;
  if (!r) { rows.set(act, (r = {})); whys.set(act, (w = {})); low.set(act, 100); }
  const restored = t < last || events.some((e) => e.type === 'mission' && /^restore/.test(e.phase)); last = t;
  if (restored) { blows.clear(); add(r, 'again'); }
  const taken = new Map<number, number>(), pack = new Set<number>(), up = new Map<number, number | null>();
  for (const e of events) {
    if (e.type === 'playerDowned') add(r, 'downs');
    if (e.type === 'supply' && e.reward === 'heal') pack.add(e.player);
    if (e.type === 'playerRevived') up.set(e.player, e.by);
    if (e.type !== 'playerHurt') continue;
    taken.set(e.player, (taken.get(e.player) ?? 0) + e.amount);
    // Whose was it? A blow that is running, else whoever stands where it came from.
    let by = '';
    for (const b of blows.values()) if (b.who === e.player && t - b.at < 120 && Math.hypot(b.x - e.from[0], b.z - e.from[2]) < (b.shot ? 6 : 4)) { if (!b.hit) { b.hit = true; add(rows.get(b.act)!, b.shot ? 'shots hit' : 'close hit'); } by = b.shot ? 'shot' : 'close'; break; }
    if (!by) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]) < 1.5) { by = RANGED.has(UNITS[v.unit[i]]) ? 'shot' : 'close'; break; }
    add(r, 'lost ' + (by || 'else'), e.amount);
  }
  s.players.forEach((p: any, k: number) => {
    const was = health[k] ?? p.health, back = p.health - was + (taken.get(p.id) ?? 0);
    health[k] = p.health;
    if (back > 0 && !restored) add(r, 'back ' + (pack.has(p.id) ? 'pack' : up.has(p.id) ? (up.get(p.id) === null ? 'himself' : 'friend') : up.size ? 'friend' : 'mission'), back);
    if (p.health > 0) { add(r, 'up'); low.set(act, Math.min(low.get(act)!, p.health)); }
  });
  // Blows.
  if (!s.weaponsLowered) for (let i = 0; i < v.count; i++) {
    const id = v.id[i], b = blows.get(id), on = a.hp[i] > 0 && !v.engine[i] && a.wind[i] > 0;
    if (b) { if (a.hp[i] > 0) { b.x = v.x[i]; b.z = v.z[i]; } if (!on && t - b.at > 60) blows.delete(id); }
    if (on && (!b || b.at < t - 1 && !a.wasOn?.[i])) {
      if (b && (b as any).on) continue;
      const shot = RANGED.has(UNITS[v.unit[i]]);
      blows.set(id, { who: a.target[i], at: t, shot, x: v.x[i], z: v.z[i], act }); (blows.get(id) as any).on = true;
      add(r, shot ? 'shots' : 'close');
    } else if (b && !on) (b as any).on = false;
  }
  if (t % 6) return;
  for (const p of s.players) { mix(p.position[0]); mix(p.position[1]); mix(p.position[2]); mix(p.health); }
  for (let i = 0; i < v.count; i += 7) { mix(v.x[i]); mix(v.z[i]); mix(a.hp[i]); }
  s.players.forEach((p: any, k: number) => {
    if (!(p.health > 0)) return;
    add(r, 'n'); if (p.vehicle !== null) add(r, 'drives');
    let ten = 0, near = 0, scene = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.engine[i]) continue;
      const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]), high = Math.abs(v.y[i] - p.position[1]);
      if (d > 25 || high > 8) continue;
      if (v.pose[i] || a.passive[i] || s.weaponsLowered) { scene++; continue; }
      near++; if (d < 10) ten++;
      if (more) add(w, a.wind[i] > 0 || a.press[i] ? 'strikes' : a.panic[i] ? 'panic' : a.stun[i] || a.flinch[i] || a.dazed[i] || a.thrown[i] ? 'hurt' : a.boss[i] ? 'boss' : a.hold[i] ? 'hold' + a.hold[i] : a.call[i] ? 'call' : a.climb[i] ? 'climbs' : a.sentry[i] ? 'sentry' : v.water?.[i] ? 'water' : RANGED.has(UNITS[v.unit[i]]) ? 'shooter' : a.orders[i] ? 'orders' : a.band[i] ? 'plan' : high > 1.2 ? 'height' : a.glance[i] & 1 ? 'no sight' : a.sent[i] ? 'sent' : a.cast[i] ? 'cast' : a.delay[i] ? 'own pause' : s.acts.mood && s.acts.mood !== 'peak' && s.acts.mood !== 'build' ? 'mood ' + s.acts.mood : d > 10 ? 'waits > 10' : 'waits < 10');
    }
    add(r, 'm10', ten); add(r, 'm25', near); add(r, 'scene', scene); if (!near) add(r, 'alone');
  });
});
const f = (n: number, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : '-').padStart(6), total: Row = {}, head = 'act              min   m10   m25 scene alone | blows close+shots  hit close+shots | lost close/shot/else       | back pack/friend/himself/mission | low downs';
const line = (id: string, r: Row, least: number) => {
  const m = (r.up ?? 0) / 1800, per = (k: string) => (r[k] ?? 0) / m, n = r.n ?? 1, avg = (k: string) => (r[k] ?? 0) / n;
  console.log(id.padEnd(14) + f(m) + f(avg('m10')) + f(avg('m25')) + f(avg('scene')) + f(avg('alone') * 60, 0) + ' |' + f(per('close')) + f(per('shots')) + '  ' + f(per('close hit')) + f(per('shots hit')) + ' |' + f(per('lost close') + per('lost shot') + per('lost else'), 0) + ' =' + f(per('lost close'), 0) + f(per('lost shot'), 0) + f(per('lost else'), 0) + ' |' + f(per('back pack'), 0) + f(per('back friend'), 0) + f(per('back himself'), 0) + f(per('back mission'), 0) + ' |' + f(least, 0) + f(r.downs ?? 0, 0) + (r.drives ? `  drives ${Math.round((100 * r.drives) / n)}%` : ''));
  if (more && whys.get(id)) { const w = Object.entries(whys.get(id)!).sort((x, y) => y[1] - x[1]), all = w.reduce((q, x) => q + x[1], 0); if (all) console.log('    ' + w.slice(0, 9).map(([k, x]) => `${k} ${Math.round((100 * x) / all)}%`).join(', ')); }
};
console.log(`${mission}, ${crew} player${crew > 1 ? 's' : ''}, seed ${seed}: ${c.seconds} s, finished ${c.finished}, restarts ${c.restarts.length}, put at the goal ${c.helped.length}, downs in ten minutes ${((c.fell.reduce((x, y) => x + y, 0) / crew) / (c.seconds / 600)).toFixed(2)}, print ${print.toString(16)}`);
console.log(head);
for (const [id, r] of rows) { line(id, r, low.get(id)!); for (const [k, n] of Object.entries(r)) add(total, k, n); }
line('ALL', total, Math.min(...low.values()));

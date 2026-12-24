// How long somebody has to get out of each attack of each boss, and how long an opening is against the way there and back.
//   node --experimental-strip-types --no-warnings tests/sim/boss-dodge.ts [attack] [easy|hard]     the new way of moving; LAB_GAIT=1 for the old one
// The attack is the real one: he is put in front of a player, chooses for himself, and gives his sign. From that tick on the player goes on with what he
// was doing (stands, W, sprints straight at him) for `late` ticks, and then takes the best way out that there is, on foot or with a dive. The number is the
// latest tick at which that still works: what is left for seeing it and deciding. Below 0 nobody gets out.
import '../../tools/lab/gait.ts';
import { gait, PACE } from '../../src/shared/gait.ts';
import { Button as B, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { archivist } from '../../src/sim/bosses/archivist.ts';
import { game, type C } from '../../src/sim/bosses/basis.ts';
import { study } from '../../src/sim/bosses/champion.ts';
import { herald } from '../../src/sim/bosses/herald.ts';
import { rider } from '../../src/sim/bosses/rider.ts';
import { blind } from '../../content/missions/12-quiet-floor/blind.ts';
import { stores } from '../../content/missions/03-dine-in/boss.ts';
import { captain } from '../../content/missions/10-epiphany/captain.ts';
import { champion } from '../../content/missions/04-new-year/champion.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { face, far, Ring } from './boss-ring.ts';

export type Start = 'stands' | 'walks' | 'sprints';
export interface Attack {
  id: string;
  /** Metres from him at which the sign comes. The usual one first. */
  from: number[];
  /** Signal from which on it makes sense to move. */
  sign: string;
  /** Signal of the blow. Afterwards nothing of it hurts any more. */
  blow: string;
  /** Ticks after the blow that still belong to it: he rides on. */
  after?: number;
  run(c: C): void;
  /** Where he stands before. */
  him?: Vec3;
  /** Ticks for which he cannot do anything afterwards. */
  open?: number;
  /** A blow in front of him: one does not get out of it through him. */
  front?: true;
  /** He strikes where somebody is going: they walk past him, not at him. */
  past?: true;
  /** What else is so in every tick before the sign. */
  before?(r: Ring): void;
}
const seen = (c: C, name: string, ids: string[], more: Record<string, number> = {}) => {
  if (c.counters['ready']) return;
  c.counters['ready'] = 1;
  for (const id of ids) { c.counters[`boss/${name}/lesson/${id}`] = 0; for (let p = 0; p < 4; p++) c.counters[`boss/${name}/saw/${id}/${p}`] = 1; }
  for (const [k, v] of Object.entries(more)) c.counters[`boss/${name}/${k}`] = v;
};
const at: Vec3 = [0, 0, -12];
const LIB = { floor: 0, way: [at, [9, 0, -12]] as Vec3[], book: [-9, 0, -13] as Vec3, desk: [0, 0, -20] as Vec3 };
const LAND = { at: [0, 0, -40] as Vec3, yaw: Math.PI, field: { center: [0, 0, -20] as Vec3, radius: 60 }, through: [[160, 0, 0], [170, 0, 0]] as Vec3[], inside: (p: Vec3) => p[0] > 150 };
const STAGE = { desk: at, marks: [[4, 0, -12], [-4, 0, -12]] as Vec3[], empty: [-5, 0, -8] as Vec3, wings: [[-9, 0, -10], [9, 0, -10]] as Vec3[], radius: 40, door: [0, 0, -30] as Vec3 };
const LISTS = { at: [0, 0, -40] as Vec3, yaw: Math.PI, middle: [0, 0, -15] as Vec3 };
const onFoot = (c: C, boss: 'champion' | 'orsolaCaptain') => { if (!c.counters['foot']) { c.counters['foot'] = 1; c.act({ boss, role: 'foot' }); } };

/** The study on foot, against one habit of the player. */
const studied = (against: number) => (c: C) => {
  study(c, LISTS);
  seen(c, 'study', ['swing', 'late', 'shove', 'rush', 'pass'], { phase: 1, phaseAt: 0, wounds: 1, against, learnt: -9999 });
  onFoot(c, 'champion');
  c.counters['boss/study/learnt'] = c.tick - 200;
};
export const ATTACKS: Attack[] = [
  { id: 'archivist staff, at a sound', past: true, from: [2.4, 1.6], sign: 'archivist/tell/staff', blow: 'archivist/blow/staff', open: 42, run: (c) => { archivist(c, LIB); seen(c, 'archivist', ['staff'], { 'rule/sound': 0, book: 0 }); } },
  // Somebody has made a noise, and stands there.
  { id: 'archivist staff, stood still', front: true, from: [1.4], sign: 'archivist/tell/staff', blow: 'archivist/blow/staff', open: 42, run: (c) => {
    archivist(c, LIB);
    seen(c, 'archivist', ['staff'], { 'rule/sound': 0, book: 0 });
    const m = c.counters, p = c.players[0].position;
    if (m['boss/archivist/blow'] === undefined && !m.done) Object.assign(m, { 'boss/archivist/goes': c.tick - 20, 'boss/archivist/heardAt': c.tick, 'boss/archivist/toX': p[0], 'boss/archivist/toY': 0, 'boss/archivist/toZ': p[2], 'boss/archivist/who': 0 }); else m.done = 1;
  } },
  { id: 'herald staff', front: true, from: [2.3, 1.5], sign: 'herald/tell/staff', blow: 'herald/blow/staff', open: 45, run: (c) => { herald(c, STAGE); seen(c, 'herald', ['staff', 'light'], { 'rule/light': 0, phase: 2, phaseAt: 0, wounds: 2 }); } },
  { id: 'herald light', from: [9], sign: 'herald/light/still', blow: 'herald/weight', run: (c) => { herald(c, STAGE); seen(c, 'herald', ['staff', 'light'], { 'rule/light': 0, scenes: 2 }); } },
  { id: 'herald light, knows', from: [9], sign: 'herald/light/still', blow: 'herald/weight', run: (c) => { herald(c, STAGE); seen(c, 'herald', ['staff', 'light'], { 'rule/light': 0, phase: 1, phaseAt: 0, wounds: 1, scenes: 2, 'habit/0': 3, 'far/0': 2.3 }); } },
  { id: 'rider pass', from: [25, 12, 45], sign: 'rider/line', blow: 'rider/open/wheel', open: 48, run: (c) => { rider(c, LAND); seen(c, 'rider', ['pass', 'cut', 'sabre'], { 'rule/horse': 0 }); } },
  // With the falcon over him the line stands still later.
  { id: 'rider pass, falcon', from: [25, 12], sign: 'rider/line', blow: 'rider/open/wheel', open: 48, before: (r) => { r.p().markedTicks = 200; }, run: (c) => { rider(c, LAND); seen(c, 'rider', ['pass', 'cut', 'sabre'], { 'rule/horse': 0 }); } },
  { id: 'rider cut, in the house', from: [5.2, 3.5], sign: 'rider/tell/cut', blow: 'rider/blow/cut', run: (c) => { rider(c, { ...LAND, at: [0, 0, -40], through: [[0, 0, -60], [0, 0, 60], [0, 0, 90]], inside: () => true }); seen(c, 'rider', ['pass', 'cut', 'sabre'], { 'rule/horse': 0, phase: 1, phaseAt: 0, wounds: 1, showed: -99, 'leg/n': 1, 'leg/by': 1 }); } },
  { id: 'rider sabre, on foot', front: true, from: [2.1, 1.4], sign: 'rider/tell/sabre', blow: 'rider/blow/sabre', open: 36, run: (c) => { rider(c, LAND); seen(c, 'rider', ['pass', 'cut', 'sabre'], { 'rule/horse': 0, phase: 2, phaseAt: 0, wounds: 2, whistle: 0, thrownAt: -999 }); c.counters['boss/rider/whistle'] = c.tick - 100; onFoot(c, 'orsolaCaptain'); } },
  { id: 'study pass', from: [25, 12], sign: 'study/line', blow: 'study/open/wheel', open: 50, run: (c) => { study(c, LISTS); seen(c, 'study', ['pass'], { greets: 0, salute: -99 }); } },
  { id: 'study swing', front: true, from: [2.5, 1.5], sign: 'study/tell/swing', blow: 'study/blow/swing', open: 48, run: studied(-1) },
  { id: 'study late', front: true, from: [2.5, 1.5], sign: 'study/tell/late', blow: 'study/blow/late', open: 55, run: studied(1) },
  { id: 'study shove', front: true, from: [2, 1.3], sign: 'study/tell/shove', blow: 'study/blow/shove', open: 30, run: studied(2) },
  { id: 'study rush', front: true, from: [6, 8.5], sign: 'study/tell/rush', blow: 'study/blow/rush', open: 66, run: studied(0) },
  { id: 'M10 captain sword', front: true, from: [4, 2.5], sign: 'captain/draws', blow: 'captain/swing', open: 34, him: at, run: (c) => {
    if (!c.counters['ready']) { c.counters['ready'] = 1; c.act({ spawn: { unit: 'boss', boss: 'pilgrimCaptain', at, group: 'judge', pose: 'patrol' } }); Object.assign(c.counters, { captain: 4, 'captain/at': 0, how: 0, stopped: 0, 'mo/done': 0 }); }
    // No map of the floor here: he only stands and strikes.
    const g = game(c) as { land?: unknown }, had = g.land;
    g.land = { near: () => -1, part: [] };
    const swings = c.counters['captain/swings'];
    captain(c);
    g.land = had;
    if (c.counters['captain/swings'] !== swings) c.counters['captain/openTo'] = c.tick + (c.counters['captain/rest'] ?? 0);
  } },
  // Mission 12 has an Archivist of its own. His floor is 17.4 m up; here he is told that everybody is on it.
  { id: 'M12 Archivist staff', from: [2.2, 1.2], sign: 'blind/lifts', blow: 'blind/strikes', open: 96, past: true, him: at, run: (c) => {
    const { army: a } = game(c).s, up = (p: PlayerState) => new Proxy(p, { get: (o, k) => (k === 'position' ? [o.position[0], o.position[1] + 17.4, o.position[2]] : Reflect.get(o, k)), set: (o, k, v) => Reflect.set(o, k, v) });
    if (!c.counters['ready']) { c.counters['ready'] = 1; c.act({ spawn: { unit: 'boss', boss: 'archivist', at, group: 'blind', pose: 'guard', passive: true, yaw: Math.PI, contingent: 'lantern' } }); Object.assign(c.counters, { blind: 0, novices: 0, 'blind/s': 0, 'blind/t': 0, 'blind/x': at[0], 'blind/y': 0, 'blind/z': at[2], 'blind/d': 0 }); }
    if (c.counters['blind/s'] === 0) c.counters['blind/t'] = c.tick;
    if (a.boss.some((b) => b > 0)) blind(new Proxy(c, { get: (o, k) => (k === 'players' ? o.players.map(up) : typeof Reflect.get(o, k) === 'function' ? (Reflect.get(o, k) as (...x: unknown[]) => unknown).bind(o) : Reflect.get(o, k)) }));
  } },
  { id: 'M4 Champion charge', from: [34, 20], sign: 'champion/charge', blow: 'champion/spent', open: 84, him: bowl(12, 12), run: (c) => {
    if (!c.counters['ready']) { c.counters['ready'] = 1; c.act({ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at: bowl(12, 12), group: 'champion', contingent: 'household', yaw: 0, fixed: true } }); Object.assign(c.counters, { round: 4, r4: 0, 'ch/fought': 0, 'ch/mode': 1, 'ch/at': c.tick }); }
    champion(c);
  } },
  { id: 'M4 Champion sword', front: true, from: [2.3, 1.5], sign: 'champion/shout', blow: 'champion/open', open: 60, him: bowl(12, 31), run: (c) => {
    if (!c.counters['ready']) { c.counters['ready'] = 1; c.act({ spawn: { unit: 'boss', boss: 'champion', role: 'foot', at: bowl(12, 31), group: 'champion', contingent: 'household', yaw: 0, fixed: true } }); Object.assign(c.counters, { round: 4, r4: 0, 'champion/foot': 0, 'ch/fought': 0, 'ch/mode': 0, 'ch/at': c.tick, 'ch/falls': 2 }); }
    champion(c);
  } },
  // A man like the others once he is out from behind his flour: only the army moves him. The signs are made here.
  { id: 'M3 Quartermaster ladle', front: true, from: [2.3, 1.5], sign: 'q/tell', blow: 'q/blow', open: 29, him: at, run: (c) => {
    const { army: a } = game(c).s;
    if (!c.counters['ready']) { c.counters['ready'] = 1; c.act({ spawn: { unit: 'boss', boss: 'quartermaster', at, group: 'host', contingent: 'redBoar', yaw: 0, fixed: true } }); }
    // His mission has him out on the floor, and nobody waits there for long enough to bore him.
    Object.assign(c.counters, { host: 2, 'host/at': c.tick });
    stores(new Proxy(c, { get: (o, k) => (k === 'id' ? 'supper' : typeof Reflect.get(o, k) === 'function' ? (Reflect.get(o, k) as (...x: unknown[]) => unknown).bind(o) : Reflect.get(o, k)) }));
    const i = a.boss.findIndex((b) => b > 0), w = i < 0 ? 0 : a.wind[i], was = c.counters['q'] ?? 0;
    c.counters['q'] = w;
    if (w > was) c.act({ signal: 'q/tell' });
    if (was && !w) { c.act({ signal: 'q/blow' }); c.counters['q/openTo'] = c.tick + a.delay[i]; }
  } },
  { id: 'any horseman', from: [3.6], sign: 'q/tell', blow: 'q/blow', open: 0, him: at, run: (c) => {
    const { army: a } = game(c).s;
    if (!c.counters['ready']) { c.counters['ready'] = 1; c.act({ spawn: { unit: 'cavalry', at, group: 'host', contingent: 'orsola', yaw: 0, fixed: true } }); }
    const w = a.view.count ? a.wind[0] : 0, was = c.counters['q'] ?? 0;
    c.counters['q'] = w;
    if (w > was) c.act({ signal: 'q/tell' });
    if (was && !w) c.act({ signal: 'q/blow' });
  } },
];

/** He is there, and nobody walks through him. */
export function solid(p: PlayerState, him: ArrayLike<number>) {
  const d = Math.max(0.05, far(p.position, him));
  if (d >= 0.75) return;
  const nx = (p.position[0] - him[0]) / d, nz = (p.position[2] - him[2]) / d, into = Math.min(0, p.velocity[0] * nx + p.velocity[2] * nz);
  p.position = [him[0] + nx * 0.75, p.position[1], him[2] + nz * 0.75];
  p.velocity = [p.velocity[0] - nx * into, p.velocity[1], p.velocity[2] - nz * into];
}
const speed = (s: Start) => (s === 'stands' ? 0 : s === 'walks' ? (gait.on ? PACE.jog : 4.8) : gait.on ? PACE.sprint : 7.65);
export interface Try { start: Start; from: number; late: number; way: number; dive: boolean; stop?: boolean; difficulty?: 'easy' | 'hard' }
/** Plays one attack. Null: he never began it. */
export function attempt(a: Attack, t: Try, seed = 5) {
  const r = new Ring(a.run, 1, [[0, 0, 0]], {}, seed, t.difficulty), v = speed(t.start), none = { moveX: 0, moveY: 0 };
  let sign = -1, blow = -1, hit = false, to = 0, d = 0;
  // Round him from the side he is on at first, so that he sees him and need not turn.
  for (let k = 0; k < 900; k++) {
    const p = r.p(), him = r.slot >= 0 ? r.boss : (a.him ?? at);
    if (sign < 0) {
      // Held in front of him with the speed of what he is doing, until he gives his sign.
      const x = him[0], z = him[2] + t.from;
      p.position = [x, 0, z];
      p.velocity = a.past ? [v, 0, 0] : [0, 0, -v];
      p.health = 100;
      if (p.motion) p.motion.ticks = 0;
      a.before?.(r);
    } else if (a.front) solid(p, him);
    const yaw = face(p.position, him), since = sign < 0 ? -1 : r.t - sign;
    if (since < 0 || since < t.late) {
      if (since <= 0) to = a.past ? yaw - Math.PI / 2 : yaw;
      r.play(1 / 30, () => ({ yaw: to, moveY: t.start === 'stands' ? 0 : 1, buttons: t.start === 'sprints' ? B.sprint : 0 }));
    } else r.play(1 / 30, () => t.stop ? none : { yaw: to + t.way, moveY: 1, buttons: B.sprint | (t.dive && since === t.late ? B.dive : 0) });
    if (sign < 0 && r.count(a.sign)) sign = r.when(a.sign)[0];
    if (sign >= 0 && r.events.some((e) => e.type === 'playerHurt')) hit = true;
    if (sign >= 0 && blow < 0 && r.when(a.blow).some((x) => x > sign)) { blow = r.t; d = far(r.p().position, r.boss); }
    if (hit || (blow >= 0 && r.t > blow + (a.after ?? 1))) break;
  }
  return sign < 0 ? null : { hit, ticks: (blow < 0 ? r.t : blow) - sign, sign, away: d };
}
const WAYS = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4);
/** The latest tick at which there is still a way out, and which. */
export function latest(a: Attack, start: Start, from: number, dive: boolean, difficulty?: 'easy' | 'hard') {
  let best = -1, way = '', away = 0, ticks = 0, sign = false;
  const go = (late: number) => {
    for (const w of [...WAYS, NaN]) {
      if ((a.front && Math.cos(w) > 0.5) || (Number.isNaN(w) && (dive || start === 'stands'))) continue;
      const x = attempt(a, { start, from, late, way: w, dive, stop: Number.isNaN(w), difficulty });
      if (!x) return false;
      sign = true;
      ticks = Math.max(ticks, x.ticks);
      if (!x.hit) { if (late >= best) [best, way, away] = [late, Number.isNaN(w) ? 'stops' : `${Math.round((w * 180) / Math.PI)}°`, x.away]; return true; }
    }
    return false;
  };
  // Not every tick: halves, from the first to the blow. Too early is no worse than too late for any of these, see `early`.
  if (!go(0)) { if (!sign) return null; if (!go(3)) return { late: -1, way: '-', away: 0, ticks }; }
  let lo = Math.max(0, best), hi = Math.max(ticks, lo) + 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (go(m)) lo = m; else hi = m; }
  return { late: lo, way, away, ticks };
}
/** The opening after a blow somebody has just got out of, 0.4 s after the sign: ticks to be beside him with a knife, and to be out of his reach again. */
export function opening(a: Attack, from: number, dive: boolean, reach = 3.2) {
  if (!a.open) return null;
  let best: { there: number; back: number; away: number; open: number } | null = null;
  // No further than he has to: whoever has a second to get going needs longer for the same way.
  for (const steps of [12, 18, 24, 30]) for (const way of WAYS) {
    if (a.front && Math.cos(way) > 0.5) continue;
    const r = new Ring(a.run, 1, [[0, 0, 0]], {}, 5);
    let sign = -1, blow = -1, to = 0, hit = false, away = 0, there = -1, back = -1, open = a.open;
    for (let k = 0; k < 900 && back < 0 && !hit; k++) {
      const p = r.p(), him = r.slot >= 0 ? r.boss : (a.him ?? at), d = far(p.position, him), yaw = face(p.position, him);
      if (sign < 0) { p.position = [him[0], 0, him[2] + from]; p.velocity = [0, 0, 0]; p.health = 100; to = yaw; a.before?.(r); }
      const since = sign < 0 ? -1 : r.t - sign;
      if (blow < 0) r.play(1 / 30, () => (since < 12 ? { yaw: to } : { yaw: to + way, moveY: since < 12 + steps || a.id.includes('pass') ? 1 : 0, buttons: B.sprint | (dive && since === 12 ? B.dive : 0) }));
      else if (there < 0) { r.play(1 / 30, () => ({ yaw, moveY: 1, buttons: B.sprint })); if (far(r.p().position, r.boss) < 1.7) there = r.t; }
      // A stab, and away.
      else { r.play(1 / 30, () => (r.t - there < 6 ? { yaw, moveY: 0 } : { yaw: yaw + Math.PI, moveY: 1, buttons: B.sprint })); if (far(r.p().position, r.boss) > reach) back = r.t; }
      if (sign < 0 && r.count(a.sign)) sign = r.when(a.sign)[0];
      if (sign >= 0 && blow < 0 && r.when(a.blow).some((x) => x > sign)) { blow = r.t; away = d; const until = Object.entries(r.g.s.counters).find(([k]) => k.endsWith('/openTo')); if (until && until[1] > r.t) open = until[1] - r.t; }
      if (blow < 0 || r.t <= blow + 1) hit ||= sign >= 0 && r.events.some((e) => e.type === 'playerHurt');
    }
    if (!hit && back > 0 && (!best || back - blow < best.back)) best = { there: there - blow, back: back - blow, away, open };
  }
  return best;
}
if (process.argv[1]?.endsWith('boss-dodge.ts')) {
  const only = process.argv[2] ?? '', what = process.argv[4], mine = (id: string) => id === only || (!ATTACKS.some((a) => a.id === only) && id.includes(only)), difficulty = process.argv[3] as 'easy' | 'hard' | undefined, s = (n?: number) => (n === undefined ? '  - ' : n < 0 ? 'none' : (n / 30).toFixed(2));
  if (what === 'names') { console.log(ATTACKS.map((a) => a.id).join('\n')); process.exit(); }
  if (!ATTACKS.some((a) => a.id === only)) console.log(`${gait.on ? 'new' : 'old'} gait, ${difficulty ?? 'regular'}. Seconds from the sign to the blow, and the latest reaction that still gets out: on foot from standing / W at him / sprint at him, then with a dive`);
  if (what === 'open') { for (const a of ATTACKS) if (mine(a.id) && a.open) {
    const x = opening(a, a.from[0], false), y = opening(a, a.from[0], true);
    console.log(`${a.id.padEnd(28)} open ${s((x ?? y)?.open ?? a.open)}   on foot: ${x ? `${x.away.toFixed(1)} m off, there ${s(x.there)}, out again ${s(x.back)}` : '-'}   dive: ${y ? `${y.away.toFixed(1)} m, there ${s(y.there)}, out again ${s(y.back)}` : '-'}`);
  } } else for (const a of ATTACKS) if (mine(a.id)) for (const from of a.from) {
    const all = [false, true].flatMap((dive) => (['stands', 'walks', 'sprints'] as Start[]).map((start) => latest(a, start, from, dive, difficulty)));
    console.log(`${a.id.padEnd(28)} ${String(from).padStart(4)} m  ${s(Math.max(...all.map((x) => x?.ticks ?? 0)))}  ${all.slice(0, 3).map((x) => s(x?.late)).join(' ')}   ${all.slice(3).map((x) => s(x?.late)).join(' ')}   ${all.map((x) => x?.way ?? '?').join(' ')}`);
  }
}

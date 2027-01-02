import { turnTo } from '../../../src/sim/lure.ts';
import { clearance, ARRIVAL } from '../../../src/sim/continuity.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { MissionContext, Prop } from '../../../src/sim/mission.ts';
import { wound } from '../../../src/sim/combat.ts';
import { anim } from '../../../src/sim/state.ts';
import { hidden } from '../../../src/sim/director.ts';
import { topple } from '../../../src/sim/kick.ts';
import { LOOSE } from '../../../src/sim/rest.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { CLIMBS, LADDERS, OUT_OF, towerWays } from './places.ts';

// Four ladders at once are more than one can be at. Whoever stands above one shoves it over, the others are held by those who were
// set free. Where nobody helps them, the marker goes. Every man on the way is a real one: one can hit him running, and on the rungs he falls.
type C = MissionContext;
const RUNS = 5, CLIMBS_AT = 1.9, CROSSES = 3.4,
  /** Seconds one of you is wanted at a ladder, once he is there. */
  CALLS = 12,
  /** And nobody calls longer than this, whether anybody has come or not. */
  LONGEST = 22,
  /** Between two men on one ladder. */
  GAP = 1.7,
  /** The same on the ground. */
  FILE = 1,
  /** Ticks after which the next one may let himself go from the sill, and for which whoever lands stays down on his knees. */
  NEXT = 34, SINKS = 10;
/** Every way as one line, with the distance at which he stands at the foot, and the whole length. */
const WAYS = CLIMBS.map(({ run, top, land, bridge, through = [] }) => {
  const points = [...run, top, land, ...through], at = [0];
  for (let n = 1; n < points.length; n++) at.push(at[n - 1] + Math.hypot(...points[n].map((v, j) => v - points[n - 1][j])));
  // Only the window is a drop. The palisade route loses 1.9 m too, but
  // on a flight of stairs. Its runners must not take a turn at the sill.
  const leap = points.findIndex((_, n) => points[n - 1] === OUT_OF);
  return { points, at, leap, falls: leap < 0 ? 0 : (at[leap] - at[leap - 1]) / Math.sqrt((2 * (points[leap - 1][1] - points[leap][1])) / 9.81), foot: bridge ? 0 : at[run.length - 1], over: at[run.length + 1], bridge: !!bridge, climbs: run.length };
});
/** Where hands take a ladder that leans there: its head, a hand's breadth above the sill. Whoever pushes it walks up to this (sim/offers.ts). */
const head = ({ top: [x, y, z], land }: (typeof CLIMBS)[number]): Vec3 => { const u = land[0] - x, v = land[2] - z, l = Math.hypot(u, v); return [x + (u / l) * 0.08, y + 0.15, z + (v / l) * 0.08]; };
export const ladderProps: Prop[] = CLIMBS.slice(0, LADDERS).map((climb, k) => ({ id: 'ladder' + k, at: head(climb), via: 'use', radius: 2.7, work: 0.8, says: 'Push ladder off', repeat: true, actions: [] }));

/** A tower burns and one sees the host. That sentence stands alone: four seconds before it was the third of three at once. */
export const hush = (c: C) => { const t = since(c, 'seen'); return t >= 0 && t < 5.5; };
/** So many may be at the wall at once. The engine itself decides how many of them strike. */
export const most = (c: C) => Math.round((16 + 8 * (c.players.length - 1)) * (host(c).s.acts.retries ? 0.75 : 1));
const CREWS: UnitId[][] = [['levy', 'manAtArms', 'levy'], ['spearman', 'levy', 'manAtArms'], ['levy', 'levy', 'penitent'], ['manAtArms', 'levy', 'spearman']],
  /** For three and four players: whoever is hit once at thirty metres does not arrive, and a wall nobody reaches is no siege. */
  STRONG: UnitId[][] = [['knight', 'manAtArms', 'spearman'], ['manAtArms', 'knight', 'manAtArms'], ['penitent', 'manAtArms', 'knight']];

// They peel off to the left in order. Put the first turn on the inside
// so nobody has to run through a file continuing round the next tower.
const LANES = [0.9, 0.3, -0.3, -0.9];
/** Where he is so far along his way, level, and beside its middle as long as he is on the ground. Round a corner it turns over 3.4 metres, and at the foot of the ladder all are in the middle. */
export function lane(k: number, d: number, x: number, z: number): [number, number] {
  const { points, at, foot, bridge } = WAYS[k], far = bridge ? 0 : LANES[k] * Math.min(1, Math.max(0, (foot - d) / 4));
  if (!far) return [x, z];
  const on = (q: number): [number, number] => { let n = 1; while (n < at.length - 1 && q > at[n]) n++; const a = points[n - 1], b = points[n], t = (q - at[n - 1]) / (at[n] - at[n - 1]); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
  const [ax, az] = on(d - 1.7), [bx, bz] = on(Math.min(foot, d + 1.7)), l = Math.hypot(bx - ax, bz - az) || 1;
  return [x - ((bz - az) / l) * far, z + ((bx - ax) / l) * far];
}
/** Whether they may start now: nobody of you has the place in sight. After three seconds they come all the same, the siege does not wait. */
export function unseen(c: C, key: string, places: () => Vec3[]): boolean {
  const g = host(c), due = (c.counters['dark/' + key] ??= c.tick);
  if (c.tick - due < 90 && ((c.tick - due) % 3 || !places().every(([x, y, z]) => hidden(g, x, y, z)))) return false;
  delete c.counters['dark/' + key];
  return true;
}
/** All four files start where they run. Starting on the centre line made the
 * outside men jump sideways by 90 cm in one tick. */
function approach(k: number, d: number): Vec3 {
  const { points, at } = WAYS[k], [x, y, z] = points[0], [X, , Z] = points[1];
  // Negative distance on a tower is the ladder inside its back wall.
  if (WAYS[k].bridge && d < 0) return [x, y + d, z];
  const [px, pz] = lane(k, d, x + (X - x) * d / at[1], z + (Z - z) * d / at[1]);
  return [px, y, pz];
}
const rung = (rank: number) => -2.05 - rank * 1.8;
/** Metres from the middle of a tower to its back wall, and to each side. The model has boards in front, on both sides and
 * under the deck, and only its back stands open. */
const BACK = 2.3, SIDE = 2;
/** Whether somebody stands where he looks through the open back at place `at` inside tower k. */
function throughBack(c: C, k: number, at: Vec3) {
  const [from, to] = CLIMBS[k].run, way = towerWays[k - 4], [mx, , mz] = way[way.length - 1], l = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const fx = (to[0] - from[0]) / l, fz = (to[2] - from[2]) / l, ahead = (x: number, z: number) => (x - mx) * fx + (z - mz) * fz, beside = (x: number, z: number) => (z - mz) * fx - (x - mx) * fz;
  return c.players.some(({ position: [x, , z], stance }) => {
    const a = ahead(x, z);
    if (stance === 'dead' || a >= -BACK) return false;
    const t = (-BACK - a) / (ahead(at[0], at[2]) - a), s = beside(x, z);
    return Math.abs(s + (beside(at[0], at[2]) - s) * t) < SIDE;
  });
}
/** Whether a file may appear on its rungs. The sight lines of `hidden` know the houses but not the tower, which is a machine:
 * asked alone it says "seen" for everybody on the wall, and the crews stayed in there as long as one looked at their bridge. */
export function deckClear(c: C, k: number, count: number) {
  for (let j = 0; j < count; j++) {
    const at = approach(k, rung(j));
    if (throughBack(c, k, at) && !hidden(host(c), ...at)) return false;
  }
  return true;
}
/** Some come out of the dark for ladder k, or over bridge k - 4. */
export function send(c: C, k: number, count: number) {
  const g = host(c), a = g.s.army, v = a.view, n = (c.counters['lad/sent'] = (c.counters['lad/sent'] ?? 0) + 1);
  // A defender can run along the wall towards the bend. Start the file
  // farther back on the same approach, keeping the tower bridge queue inside.
  let start = 0;
  if (!CLIMBS[k].bridge) {
    const close = () => {
      for (let j = 0; j < count; j++) {
        const [px, , pz] = approach(k, start - j * 2.2);
        if (clearance(g, px, pz) <= (ARRIVAL + 3) ** 2) return true;
      }
      return false;
    };
    while (start > -90 && close()) start -= 2;
    if (close()) return;
  }
  // Nor among those who are on their way to the same ladder already.
  if (!CLIMBS[k].bridge) for (const i of climbers(c)) if (c.counters[`up/${v.id[i]}/w`] === k && c.counters['up/' + v.id[i]] <= WAYS[k].foot) start = Math.min(start, c.counters['up/' + v.id[i]] - 2.2);
  if (start < -110) return;
  const behind = (j: number) => (CLIMBS[k].bridge ? rung(j) : start - j * 2.2);
  for (let j = 0; j < count; j++) {
    const first = v.count, was = new Set<number>();
    for (let i = 0; i < first; i++) if (a.hp[i] > 0) was.add(v.id[i]);
    c.act({ spawn: { unit: (c.players.length > 2 ? STRONG : CREWS)[n % 3][j % 3], at: approach(k, behind(j)), group: 'assault', fixed: true, passive: true } });
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !was.has(v.id[i])) {
      [c.counters['up/' + v.id[i]], c.counters[`up/${v.id[i]}/w`]] = [behind(j), k];
      // The deck is above the wheels. The open ground resolved at spawn
      // is not the floor of a man already on the rungs inside the tower.
      // placed: the first rung inside the tower fixes the spawn height.
      if (CLIMBS[k].bridge) [v.x[i], v.y[i], v.z[i]] = approach(k, behind(j));
    }
  }
}
function release(c: C, i: number) {
  const a = host(c).s.army, id = a.view.id[i];
  delete c.counters['up/' + id];
  delete c.counters[`up/${id}/w`];
  delete c.counters[`up/${id}/hp`];
  delete c.counters[`up/${id}/sinks`];
  a.passive[i] = a.gap[i] = a.climb[i] = 0;
}
const climbers = (c: C) => {
  const a = host(c).s.army, v = a.view, group = a.groups.indexOf('assault'), out: number[] = [];
  if (group > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === group && c.counters['up/' + v.id[i]] !== undefined) out.push(i);
  return out;
};
/** The drawn ladder goes over in so many seconds, ever faster, from where it leans to flat on the ground (stage/missions/16-first-day.ts draws the same). */
export const TIPS = 1.25, FLAT = 1.52;
export const tilt = (k: number) => { const { run, top } = CLIMBS[k], foot = run.at(-1)!; return Math.atan2(Math.hypot(top[0] - foot[0], top[2] - foot[2]), top[1] - foot[1]); };
/** Radians from upright at so many seconds after the shove, minus is towards the wall, and radians a second. */
export const tips = (k: number, t: number): [angle: number, pace: number] => { const lean = tilt(k), v = Math.min(1, Math.max(0, t / TIPS)); return [-lean + (FLAT + lean) * v * v, v < 1 ? (2 * (FLAT + lean) * v) / TIPS : 0]; };
/** Level, away from the wall. */
const outward = (k: number): [number, number] => { const { run, top } = CLIMBS[k], foot = run.at(-1)!, l = Math.hypot(foot[0] - top[0], foot[2] - top[2]) || 1; return [(foot[0] - top[0]) / l, (foot[2] - top[2]) / l]; };
/** Whoever stands on a ladder that goes over clings to it for a moment, each as long as he can. Then he falls, with the speed the rung had under him. Every tick, also once the wall is decided. */
export function clings(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  for (const key of Object.keys(counters)) {
    if (!key.startsWith('clings/') || key.endsWith('/w')) continue;
    const id = Number(key.slice(7)), i = v.id.indexOf(id), at = counters[key + '/w'], k = Math.floor(at / 1000), up = (at % 1000) / 100, t = (c.tick - counters[`lad/${k}/shoved`]) / 30, gone = i < 0 || i >= v.count || !(a.hp[i] > 0);
    const lets = !gone && c.tick >= counters[key]; if (gone || lets) { delete counters[key]; delete counters[key + '/w']; }
    if (gone) continue;
    const [angle, pace] = tips(k, t), [ox, oz] = outward(k), foot = CLIMBS[k].run.at(-1)!, s = Math.sin(angle) * up;
    // placed: on the same rung as a tick before, which goes over with him.
    [v.x[i], v.y[i], v.z[i]] = [foot[0] + ox * s, foot[1] + Math.cos(angle) * up, foot[2] + oz * s];
    a.passive[i] = 1; a.vy[i] = 0; a.climb[i] = lets ? 0 : 1; v.anim[i] = anim.climb;
    if (lets) { a.passive[i] = 0; const q = pace * up; wound(g, i, a.hp[i], [ox * Math.cos(angle) * q, -Math.sin(angle) * q, oz * Math.cos(angle) * q], 'fall'); }
  }
}
/** Metres a second downwards from which a falling man takes somebody off his feet: a drop of half a metre is a bump. */
const HEAVY = 3;
/** Whoever comes down from the ladder or the wall comes down on those who stand there, and not through them: the one below goes over, the way the other was going. Every tick. */
export function lands(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] > 0 || a.aboard[i] !== LOOSE || a.vy[i] > -HEAVY) continue;
    for (let j = 0; j < v.count; j++) {
      const x = v.x[j] - v.x[i], z = v.z[j] - v.z[i], up = v.y[i] - v.y[j];
      if (!(a.hp[j] > 0) || up < 0 || up > 1.9 || x * x + z * z > 0.36) continue;
      const fast = Math.hypot(a.vx[i], a.vz[i]), far = Math.hypot(x, z), [dx, dz] = fast > 0.5 ? [a.vx[i] / fast, a.vz[i] / fast] : far > 0.05 ? [x / far, z / far] : [Math.sin(v.yaw[j]), Math.cos(v.yaw[j])];
      topple(g, j, dx, dz, 1 + 0.5 * fast);
    }
  }
}
/** Metres of their way behind the corner. Whoever is still there does not count among those at the wall. */
const HID = 19;
export const fighting = (c: C) => c.alive('assault') - climbers(c).filter((i) => { const id = host(c).s.army.view.id[i]; return c.counters[`up/${id}/w`] < LADDERS && c.counters['up/' + id] < HID; }).length;
/** Is he on the way to a ladder, or on it? */
export const climbing = (c: C, id: number) => c.counters['up/' + id] !== undefined;

function moves(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c, all = climbers(c), last = WAYS.map(() => Infinity);
  // The approaches have different lengths. Once inside, the three files
  // feeding each exit have to queue by distance left, not distance run.
  const remaining = (i: number) => {
    const key = 'up/' + v.id[i];
    return WAYS[counters[key + '/w']].at.at(-1)! - counters[key];
  };
  all.sort((i, j) => remaining(i) - remaining(j) || i - j);
  const queue = { window: -Infinity, stair: -Infinity };
  for (const i of all) {
    const key = 'up/' + v.id[i], k = counters[key + '/w'], way = WAYS[k], up = counters['lad/' + k], end = way.at.at(-1)!;
    let d = counters[key];
    const on = d > way.foot + 0.4 && d < way.over;
    if (!(a.hp[i] > 0)) { release(c, i); continue; }
    if (on && !way.bridge && a.hp[i] < (counters[key + '/hp'] ?? a.hp[i]) - 18) {
      release(c, i);
      // He lets go and tips away from the wall. He had hardly any speed, and gets none from anybody.
      const [ox, oz] = outward(k);
      wound(g, i, 999, [ox * 0.8, 0, oz * 0.8], 'fall');
      continue;
    }
    counters[key + '/hp'] = a.hp[i];
    // Down in the yard. The knees take it, and then he is up.
    const sinks = counters[key + '/sinks'];
    if (sinks !== undefined) {
      if (c.tick >= sinks) release(c, i);
      else v.anim[i] = anim.kneel;
      continue;
    }
    const sill = way.leap < 0 ? Infinity : way.at[way.leap - 1];
    // On the ground he is anybody's. Whoever comes out to meet him has a fight.
    if (!on && d <= sill && (!way.bridge || d > way.over) && c.near([v.x[i], v.y[i], v.z[i]], 5)) { release(c, i); continue; }
    if (d >= way.foot && d < way.over && up === undefined && !way.bridge) {
      if (c.tick < (counters[`lad/${k}/down`] ?? 0)) { release(c, i); continue; }
      raise(c, k);
    }
    let n = 1;
    while (n < way.at.length - 1 && d > way.at[n]) n++;
    const climbs = !way.bridge && n === way.climbs, pace = climbs ? CLIMBS_AT : n === way.climbs + 1 || (way.bridge && n <= way.climbs) ? CROSSES : n === way.leap ? way.falls : RUNS;
    let next = d + pace / 30;
    // One after the other, and not before it stands.
    if (d <= way.foot && next > way.foot && !way.bridge && !(since(c, 'lad/' + k) > 2)) next = way.foot;
    // On the ladder a rung apart, and before it in a file: all of them used to wait on the one spot at its foot, inside each other.
    next = Math.max(d, Math.min(next, last[k] - (next >= way.foot ? GAP : FILE)));
    const exit = way.leap < 0 ? 'stair' : 'window';
    // A file along the walk crosses another ladder's landing. Leave room
    // there before stepping over the lip.
    const lip = way.at[way.climbs];
    if (next >= lip) next = Math.max(d, Math.min(next, end - queue[exit] - GAP));
    // Out of the window one at a time, whichever ladder he came by: nobody lands on the neck of the one before him.
    if (d <= sill && next > sill) {
      const soon = (counters['sill/next'] ?? 0) - c.tick;
      if (soon > 0 && soon <= NEXT) next = d;
      else counters['sill/next'] = c.tick + NEXT;
    }
    const waits = next === d;
    // Somebody goes through the pane first.
    if (d < sill - 0.6 && next >= sill - 0.6) pane(c, OUT_OF);
    counters[key] = d = next;
    last[k] = d;
    if (d >= lip) queue[exit] = end - d;
    a.climb[i] = climbs || (way.bridge && d < 0) ? 1 : 0;
    if (way.bridge && d < 0) {
      const [from, hinge] = way.points;
      // placed: inside the tower, the rung fixes x and z while he climbs to the deck.
      [v.x[i], v.y[i], v.z[i]] = approach(k, d);
      turnTo(g, i, Math.atan2(from[0] - hinge[0], from[2] - hinge[2]), 0.18);
      v.anim[i] = anim.climb;
      v.phase[i] = (d * 1.1 + 7) % 1;
      a.vy[i] = 0;
      a.passive[i] = 1;
      continue;
    }
    if (d >= end) {
      counters[`lad/${k}/over`] = (counters[`lad/${k}/over`] ?? 0) + 1;
      if (way.leap < 0) { release(c, i); continue; }
      const [x, y, z] = way.points[way.leap];
      [v.x[i], v.y[i], v.z[i]] = [x, g.world.groundHeight(x, z, y + 0.5), z];
      a.vy[i] = a.gap[i] = 0; v.anim[i] = anim.kneel;
      counters[key + '/sinks'] = c.tick + SINKS;
      continue;
    }
    // Spend the rest of this stride on the slope as soon as he crosses
    // the hinge. Waiting a tick here gave him a double step on the plank.
    if (way.bridge && n === 1 && d > way.at[n]) n++;
    const p = way.points[n - 1], q = way.points[n], t = Math.min(1, (d - way.at[n - 1]) / (way.at[n] - way.at[n - 1]));
    // Out of the window he drops: slowly at first, and then faster.
    const drops = n === way.leap, [x, z] = lane(k, d, p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t), y = p[1] + (q[1] - p[1]) * (drops ? t * t : t);
    // Everywhere else behind the wall he has a floor under his soles: a step, a stair, the yard.
    const under = n > way.climbs + 1 && !drops ? g.world.groundHeight(x, z, y + 0.5) : y;
    // placed: the next centimetres of his ladder, his window or his stair.
    [v.x[i], v.z[i]] = [x, z];
    // Onto a kerb he steps, in four or five steps of the game, and is not suddenly up there.
    const ground = n < way.climbs && !way.bridge ? g.world.groundHeight(x, z, y + 0.8) : NaN, was = v.y[i];
    v.y[i] = Number.isNaN(ground) ? (Math.abs(under - y) < 0.5 ? under : y) : Math.abs(ground - was) < 0.7 ? was + Math.max(-0.12, Math.min(0.12, ground - was)) : ground;
    turnTo(g, i, Math.atan2(p[0] - q[0], p[2] - q[2]), 0.18);
    // Through a window he ducks: it is a metre and twenty high. The engine's own men are in the same state there.
    const house = k < 2 || k === 4, window = house && ((way.bridge && n === way.climbs && way.at[n] - d < 1.45) || n === way.climbs + 1 || (Math.abs(y - OUT_OF[1]) < 0.7 && Math.hypot(x - OUT_OF[0], z - OUT_OF[2]) < 0.6));
    a.gap[i] = window ? 1 : 0;
    v.anim[i] = climbs ? anim.climb : window || drops ? anim.kneel : waits ? anim.idle : anim.run;
    v.phase[i] = climbs ? (d * 1.1) % 1 : ((c.tick + i * 5) / 19) % 1;
    a.vy[i] = drops ? -9 * t : 0;
    a.passive[i] = 1;
  }
}
export function raise(c: C, k: number) {
  c.counters['lad/' + k] = c.tick;
  c.act({ signal: `ladder/${k}/up` });
  c.act({ setProp: 'ladder' + k, active: true });
  // Its hooks go through the glass.
  pane(c, CLIMBS[k].top);
}
export function pane(c: C, [x, y, z]: Vec3, ramp = false) {
  const { world } = host(c);
  for (const j of world.around(x, z, 1)) {
    const { b, panel } = world.boxes[j], base = world.panelBase(b);
    if (base === undefined || !(world.hp[j] > 0)) continue;
    // The north bridge strikes the end of a drywall partition just inside
    // the window. Leaving it up put the whole file through that wall.
    const inside = ramp && panel.kind === 'partition' && panel.build === 'drywall' && world.boxes[j].owner === j;
    if ((panel.kind === 'window' || inside) && Math.hypot(panel.center[0] - x, panel.center[2] - z) < (inside ? 1 : 0.8) &&
        Math.abs(panel.center[1] - y - 0.55) < 0.8) c.act({ collapse: b, panels: [j - base] });
  }
}
function topples(c: C, k: number, seconds: number) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  delete counters['lad/' + k];
  counters[`lad/${k}/down`] = c.tick + seconds * 30;
  counters[`lad/${k}/over`] = 0;
  counters[`lad/${k}/shoved`] = c.tick;
  c.act({ signal: `ladder/${k}/falls` });
  c.act({ setProp: 'ladder' + k, active: false });
  for (const i of climbers(c)) {
    if (counters[`up/${v.id[i]}/w`] !== k) continue;
    const d = counters['up/' + v.id[i]], on = d > WAYS[k].foot + 0.4 && d < WAYS[k].over;
    if (d >= WAYS[k].over) continue;
    release(c, i);
    if (!on) continue;
    const id = v.id[i], foot = CLIMBS[k].run.at(-1)!;
    a.passive[i] = 1;
    // The shove takes 0.8 s. Release within the next 0.4 s for every roster order.
    counters['clings/' + id] = c.tick + 7 + ((id * 7) % 5);
    counters[`clings/${id}/w`] = k * 1000 + Math.round(100 * Math.min(9.9, Math.max(0.3, Math.hypot(v.x[i] - foot[0], v.y[i] - foot[1], v.z[i] - foot[2]))));
  }
}
/** Every tick of the siege. `open`: which of them are being used at the moment. */
export function ladders(c: C, open: readonly number[]) {
  const { counters } = c, crew = c.players.length, lone = crew === 1;
  for (let k = 0; k < LADDERS; k++) if (counters['lad/' + k] !== undefined && host(c).events.some((e) => e.type === 'mission' && e.phase === 'ladder' + k)) topples(c, k, lone ? 20 : 13);
  moves(c);
  for (const k of open) {
    const next = (counters[`lad/${k}/next`] ??= c.tick), 
      // The first crew always comes, however many are there: all four have to stand once.
      count = Math.min(2 + crew, Math.max(most(c) - 3 - fighting(c), counters[`lad/${k}/first`] === undefined ? 2 : 0));
    if (c.tick < next || c.tick < (counters[`lad/${k}/down`] ?? 0) - 11 * 30 || count < 1) continue;
    const due = counters['dark/lad' + k] ?? c.tick;
    if (!unseen(c, 'lad' + k, () => Array.from({ length: count }, (_, j) => approach(k, -j * 2.2)))) continue;
    // What he waited is taken off the next pause: as many come in a minute as before.
    counters[`lad/${k}/next`] = due + (lone ? 9 : crew > 2 ? 4 : 7) * 30;
    counters[`lad/${k}/first`] ??= c.tick;
    c.act({ signal: `ladder/${k}/comes` });
    send(c, k, count);
  }
  // One stands, and none of you is there: they call, from one place at a time, and the marker stays there until it has fallen or somebody has been
  // there for a while. Waiting for three who had come over kept everybody in the yard, twelve metres from every fight.
  // Those at the wall before those in the house, whose stairs one has to know, and not the same place twice running.
  for (const k of [2, 3, 0, 1].sort((p, q) => +(p === counters['calls/last']) - +(q === counters['calls/last']))) {
    if (c.near(CLIMBS[k].land, 9)) counters[`lad/${k}/over`] = 0;
    else if (counters['lad/' + k] !== undefined && (counters.calls ?? -1) < 0 && !hush(c) && (counters[`lad/${k}/over`] >= 3 || (since(c, 'lad/' + k) > 0.6 && c.tick >= (counters['calls/next'] ?? 0)))) {
      counters.calls = k;
      counters['calls/last'] = k;
      counters['calls/for'] = CALLS * 30;
      counters['calls/until'] = c.tick + LONGEST * 30;
      if (counters[`lad/${k}/over`] >= 3) c.act({ signal: `ladder/${k}/gives` });
      if (mark(c, k < 2 ? 'said/callHouse' : 'said/callWall')) c.act(k < 2 ? lines.callHouse : lines.callWall);
    }
  }
  const k = counters.calls ?? -1;
  if (k >= 0 && c.near(CLIMBS[k].land, 9)) counters['calls/for']--;
  if (k >= 0 && (counters['lad/' + k] === undefined || counters['calls/for'] <= 0 || c.tick > counters['calls/until'])) { counters.calls = -1; counters['calls/next'] = c.tick + 5 * 30; }
}
/** Finish the assault on the house and both bridges. The torch gets its own
 * two files at the gate, once the old ladders are clear of the wall. */
export function lastLadders(c: C) {
  if (mark(c, 'lad/reform')) drop(c, 2);
  moves(c);
  for (const k of [2, 3]) {
    if (c.counters['lad/' + k] !== undefined) {
      if (host(c).events.some(e => e.type === 'mission' && e.phase === 'ladder' + k)) topples(c, k, 20);
    } else if (c.big === 'light' && since(c, 'breach/lit') > (k === 2 ? 0.6 : 4.2) && c.tick >= (c.counters[`lad/${k}/down`] ?? 0)) {
      raise(c, k);
      send(c, k, 2);
    }
  }
}
/** Whoever is still on a rung comes down with it. */
export function drop(c: C, seconds = 9999) {
  for (let k = 0; k < LADDERS; k++) if (c.counters['lad/' + k] !== undefined) topples(c, k, seconds);
  for (const i of climbers(c)) release(c, i);
  c.counters.calls = -1;
}
/** Where they are calling from. */
export const calls = (c: C): Vec3 | undefined => ((c.counters.calls ?? -1) >= 0 ? CLIMBS[c.counters.calls].hand : undefined);

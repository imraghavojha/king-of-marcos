import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { MissionContext, Prop } from '../../../src/sim/mission.ts';
import { wound } from '../../../src/sim/combat.ts';
import { anim } from '../../../src/sim/state.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { CLIMBS, LADDERS, OUT_OF } from './places.ts';

// Four ladders at once are more than one can be at. Whoever stands above one shoves it over, the others are held by those who were
// set free. Where nobody helps them, the marker goes. Every man on the way is a real one: one can hit him running, and on the rungs he falls.
type C = MissionContext;
const RUNS = 5, CLIMBS_AT = 1.9, CROSSES = 3.4,
  /** Seconds one of you is wanted at a ladder, once he is there. */
  CALLS = 12,
  /** And nobody calls longer than this, whether anybody has come or not. */
  LONGEST = 22,
  /** Between two men on one ladder. */
  GAP = 1.7;
/** Every way as one line, with the distance at which he stands at the foot, and the whole length. */
const WAYS = CLIMBS.map(({ run, top, land, bridge, through = [] }) => {
  const points = [...run, top, land, ...through], at = [0];
  for (let n = 1; n < points.length; n++) at.push(at[n - 1] + Math.hypot(...points[n].map((v, j) => v - points[n - 1][j])));
  return { points, at, foot: bridge ? 0 : at[run.length - 1], over: at[run.length + 1], bridge: !!bridge, climbs: run.length };
});
export const ladderProps: Prop[] = CLIMBS.slice(0, LADDERS).map(({ hand }, k) => ({ id: 'ladder' + k, at: hand, via: 'use', radius: 2.3, work: 0.8, repeat: true, actions: [] }));

/** A tower burns and one sees the host. That sentence stands alone: four seconds before it was the third of three at once. */
export const hush = (c: C) => { const t = since(c, 'seen'); return t >= 0 && t < 5.5; };
/** So many may be at the wall at once. The engine itself decides how many of them strike. */
export const most = (c: C) => Math.round((16 + 8 * (c.players.length - 1)) * (host(c).s.acts.retries ? 0.75 : 1));
const CREWS: UnitId[][] = [['levy', 'manAtArms', 'levy'], ['spearman', 'levy', 'manAtArms'], ['levy', 'levy', 'penitent'], ['manAtArms', 'levy', 'spearman']],
  /** For three and four players: whoever is hit once at thirty metres does not arrive, and a wall nobody reaches is no siege. */
  STRONG: UnitId[][] = [['knight', 'manAtArms', 'spearman'], ['manAtArms', 'knight', 'manAtArms'], ['penitent', 'manAtArms', 'knight']];

/** Whether they may start now: nobody of you has the place in sight. After three seconds they come all the same, the siege does not wait. */
export function unseen(c: C, key: string, places: () => Vec3[]): boolean {
  const g = host(c), due = (c.counters['dark/' + key] ??= c.tick);
  if (c.tick - due < 90 && ((c.tick - due) % 3 || !places().every(([x, y, z]) => hidden(g, x, y, z)))) return false;
  delete c.counters['dark/' + key];
  return true;
}
/** Some come out of the dark for ladder k, or over bridge k - 4. */
export function send(c: C, k: number, count: number) {
  const g = host(c), a = g.s.army, v = a.view, [x, y, z] = CLIMBS[k].run[0], n = (c.counters['lad/sent'] = (c.counters['lad/sent'] ?? 0) + 1);
  // Where his way begins for each of them: one behind the other. moves() takes him from there. On a tower they queue inside it.
  const [X, , Z] = CLIMBS[k].run[1] ?? CLIMBS[k].top, l = Math.hypot(X - x, Z - z), at = (d: number, h: number): Vec3 => [x + ((X - x) / l) * d, h, z + ((Z - z) / l) * d];
  const behind = (j: number) => (CLIMBS[k].bridge ? (count - 1 - j) * 1.4 : -j * 2.2);
  for (let j = 0; j < count; j++) {
    const first = v.count, was = new Set<number>();
    for (let i = 0; i < first; i++) if (a.hp[i] > 0) was.add(v.id[i]);
    c.act({ spawn: { unit: (c.players.length > 2 ? STRONG : CREWS)[n % 3][j % 3], at: at(behind(j), y), group: 'assault', fixed: true, passive: true } });
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !was.has(v.id[i])) [c.counters['up/' + v.id[i]], c.counters[`up/${v.id[i]}/w`]] = [behind(j), k];
  }
}
function release(c: C, i: number) {
  const a = host(c).s.army, id = a.view.id[i];
  delete c.counters['up/' + id];
  delete c.counters[`up/${id}/w`];
  delete c.counters[`up/${id}/hp`];
  a.passive[i] = a.gap[i] = 0;
}
const climbers = (c: C) => {
  const a = host(c).s.army, v = a.view, group = a.groups.indexOf('assault'), out: number[] = [];
  if (group > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === group && c.counters['up/' + v.id[i]] !== undefined) out.push(i);
  return out;
};
/** Metres of their way behind the corner. Whoever is still there does not count among those at the wall. */
const HID = 19;
export const fighting = (c: C) => c.alive('assault') - climbers(c).filter((i) => { const id = host(c).s.army.view.id[i]; return c.counters[`up/${id}/w`] < LADDERS && c.counters['up/' + id] < HID; }).length;
/** Is he on the way to a ladder, or on it? */
export const climbing = (c: C, id: number) => c.counters['up/' + id] !== undefined;

function moves(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c, all = climbers(c), last = WAYS.map(() => Infinity);
  all.sort((i, j) => counters['up/' + v.id[j]] - counters['up/' + v.id[i]] || i - j);
  for (const i of all) {
    const key = 'up/' + v.id[i], k = counters[key + '/w'], way = WAYS[k], up = counters['lad/' + k], end = way.at.at(-1)!;
    let d = counters[key];
    const on = d > way.foot + 0.4 && d < way.over;
    if (!(a.hp[i] > 0)) { release(c, i); continue; }
    if (on && !way.bridge && a.hp[i] < (counters[key + '/hp'] ?? a.hp[i]) - 18) {
      release(c, i);
      wound(g, i, 999, [3, 0, 0], 'fall');
      continue;
    }
    counters[key + '/hp'] = a.hp[i];
    // On the ground he is anybody's. Whoever comes out to meet him has a fight.
    if (!on && (!way.bridge || d > way.over) && c.near([v.x[i], v.y[i], v.z[i]], 5)) { release(c, i); continue; }
    if (d >= way.foot && d < way.over && up === undefined && !way.bridge) {
      if (c.tick < (counters[`lad/${k}/down`] ?? 0)) { release(c, i); continue; }
      raise(c, k);
    }
    let n = 1;
    while (n < way.at.length - 1 && d > way.at[n]) n++;
    const climbs = !way.bridge && n === way.climbs, pace = climbs ? CLIMBS_AT : n === way.climbs + 1 || (way.bridge && n === 1) ? CROSSES : RUNS;
    let next = d + pace / 30;
    // One after the other, and not before it stands.
    if (d <= way.foot && next > way.foot && !way.bridge && !(since(c, 'lad/' + k) > 2)) next = way.foot;
    if (next >= way.foot) next = Math.max(d, Math.min(next, last[k] - GAP));
    const waits = next === d;
    // Somebody goes through the pane first.
    if (d < end - 4 && next >= end - 4 && d > way.over) pane(c, OUT_OF);
    counters[key] = d = next;
    last[k] = d;
    if (d >= end) {
      counters[`lad/${k}/over`] = (counters[`lad/${k}/over`] ?? 0) + 1;
      release(c, i);
      continue;
    }
    const p = way.points[n - 1], q = way.points[n], t = Math.min(1, (d - way.at[n - 1]) / (way.at[n] - way.at[n - 1]));
    // Out of the window he drops: slowly at first, and then faster.
    const drops = n > way.climbs + 1 && p[1] - q[1] > 1.5, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, y = p[1] + (q[1] - p[1]) * (drops ? t * t : t);
    // Everywhere else behind the wall he has a floor under his soles: a step, a stair, the yard.
    const under = n > way.climbs + 1 && !drops ? g.world.groundHeight(x, z, y + 0.5) : y;
    [v.x[i], v.z[i]] = [x, z];
    // Onto a kerb he steps, in four or five steps of the game, and is not suddenly up there.
    const ground = n < way.climbs && !way.bridge ? g.world.groundHeight(x, z, y + 0.8) : NaN, was = v.y[i];
    v.y[i] = Number.isNaN(ground) ? (Math.abs(under - y) < 0.5 ? under : y) : Math.abs(ground - was) < 0.7 ? was + Math.max(-0.12, Math.min(0.12, ground - was)) : ground;
    v.yaw[i] = Math.atan2(p[0] - q[0], p[2] - q[2]);
    // Through a window he ducks: it is a metre and twenty high. The engine's own men are in the same state there.
    const house = k < 2 || k === 4, window = house && (n === way.climbs + 1 || (Math.abs(y - OUT_OF[1]) < 0.7 && Math.hypot(x - OUT_OF[0], z - OUT_OF[2]) < 0.6));
    a.gap[i] = window ? 1 : 0;
    v.anim[i] = climbs ? anim.climb : window ? anim.kneel : waits || d < 0 ? anim.idle : anim.run;
    v.phase[i] = climbs ? (d * 1.1) % 1 : ((c.tick + i * 5) / 19) % 1;
    a.vy[i] = drops ? -9 * t : 0;
    a.passive[i] = 1;
  }
}
function raise(c: C, k: number) {
  c.counters['lad/' + k] = c.tick;
  c.act({ signal: `ladder/${k}/up` });
  c.act({ setProp: 'ladder' + k, active: true });
  // Its hooks go through the glass.
  pane(c, CLIMBS[k].top);
}
function pane(c: C, [x, y, z]: Vec3) {
  const { world } = host(c);
  for (const j of world.around(x, z, 1)) {
    const { b, panel } = world.boxes[j], base = world.panelBase(b);
    if (panel.kind === 'window' && base !== undefined && world.hp[j] > 0 && Math.hypot(panel.center[0] - x, panel.center[2] - z) < 0.8 && Math.abs(panel.center[1] - y - 0.55) < 0.8) c.act({ collapse: b, panels: [j - base] });
  }
}
function topples(c: C, k: number, seconds: number) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  delete counters['lad/' + k];
  counters[`lad/${k}/down`] = c.tick + seconds * 30;
  counters[`lad/${k}/over`] = 0;
  c.act({ signal: `ladder/${k}/falls` });
  c.act({ setProp: 'ladder' + k, active: false });
  for (const i of climbers(c)) {
    if (counters[`up/${v.id[i]}/w`] !== k) continue;
    const d = counters['up/' + v.id[i]], on = d > WAYS[k].foot + 0.4 && d < WAYS[k].over;
    if (d >= WAYS[k].over) continue;
    release(c, i);
    if (on) wound(g, i, a.hp[i], [4, 1, 0], 'fall');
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
    const due = counters['dark/lad' + k] ?? c.tick, [[x, y, z], [X, , Z]] = CLIMBS[k].run, l = Math.hypot(X - x, Z - z);
    if (!unseen(c, 'lad' + k, () => Array.from({ length: count }, (_, j) => [x + ((x - X) / l) * j * 2.2, y, z + ((z - Z) / l) * j * 2.2]))) continue;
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
/** The wall is decided, one way or the other. Whoever is still on a rung comes down with it. */
export function drop(c: C) {
  for (let k = 0; k < LADDERS; k++) if (c.counters['lad/' + k] !== undefined) topples(c, k, 9999);
  for (const i of climbers(c)) release(c, i);
  c.counters.calls = -1;
}
/** Where they are calling from. */
export const calls = (c: C): Vec3 | undefined => ((c.counters.calls ?? -1) >= 0 ? CLIMBS[c.counters.calls].hand : undefined);

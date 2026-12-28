import type { Game } from './index.ts';
import type { PlayerState, UnitId } from '../shared/types.ts';
import type { Contingent, MissionContext } from './mission.ts';
import { counter, unit as U } from './state.ts';
import { hidden, hunters, limitOf } from './director.ts';
import { pressed } from './drive.ts';
import { chance, muster } from './population.ts';
import { call, frontOf, secondOf } from './second.ts';

// Four guns kill a group before it arrives, and then the road is empty. From three players on, where a mission asks for it,
// a fight that has begun goes on for a while: when half of the last group is down the next one is already on its way, and it
// comes out of a door, from a stair or round a corner 12 to 18 m away where nobody looks, not from the end of the street. Each brings one
// man who ties somebody up or has to be dealt with first. A large group, or any if the team stands together, comes in two halves from two sides.
//
// It never begins a fight, only keeps one going. It never has more men after them than the act allows, waits while somebody
// lies on the ground or most of them are hurt, and after a few groups there is a rest.

export interface Feed {
  /** In which acts, and there only while this holds: `(c) => c.id === 'yard'`. Everywhere by default, so say it: nobody comes round the corner in a truce. */
  when?: (c: MissionContext) => boolean;
  /** Those the groups are made of. */
  units: readonly UnitId[];
  /** One of these in each group, in turn. Never a second hookman. Default hookman, crossbowman. */
  one?: readonly UnitId[];
  contingent?: Contingent;
  /** Groups until there is a rest, default 3, and seconds that lasts, default 24. */
  groups?: number;
  rest?: number;
  /** Groups in the whole act. Default 9. */
  most?: number;
  /** Men in a group with four players. Default 8. Fewer come if the act has no room for more, but never fewer than three. */
  men?: number;
}
export interface Fed {
  step: number;
  /** Groups in this act, and since the last rest. */
  sent: number;
  row: number;
  /** Nobody before this tick. */
  next: number;
  /** Kills so far, and when the last of them was. */
  kills: number;
  at: number;
  /** Men of the last group. */
  last: number;
}
const /** A fight is over when nobody has fallen on either side for so long. */
  OVER = 750,
  /** Between two groups at least. */
  GAP = 120,
  AFTER_DOWN = 240,
  NEAR = 12,
  FAR = 18,
  /** Steps to walk. A corner may take a few more than the straight way. */
  STEPS = 26,
  TOGETHER = 12,
  /** Whoever is nearer than this will be with them in a moment. */
  REACH = 24,
  BOSS = 30,
  /** Health on average, below which nobody new comes. */
  SPARED = 45,
  /** Five seconds. */
  TURN = 150;
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));

/** From three players on, in an act that asks for it. */
export function feeds(g: Game) {
  const set = g.s.players.length > 2 ? secondOf(g)?.feed : undefined;
  return set && (!set.when || set.when(g.runtime)) ? set : undefined;
}

/**
 * A square where nobody looks, 12 to 18 m from this player, from which he can be reached in a few steps. `apart`: a direction it has to be 90
 * degrees away from. -1: there is none just now.
 */
export function door(g: Game, p: PlayerState, apart?: number, far = FAR) {
  const { land } = g,
    from = land.near(p.position, 3);
  if (from < 0) return -1;
  const n = land.spread(from, Math.round(far * 1.45));
  let first = 0;
  while (first < n && land.cost(land.reached[first]) < NEAR) first++;
  if (first === n) return -1;
  const tries: [score: number, square: number][] = [];
  for (let t = 0; t < 48; t++) {
    const i = land.reached[first + Math.floor(chance(g) * (n - first))],
      x = land.x[i] - p.position[0],
      z = land.z[i] - p.position[2],
      d = Math.hypot(x, z);
    if (d < NEAR - 1 || d > far || !land.acts[i]) continue;
    const off = apart === undefined ? Math.PI : Math.abs(wrap(Math.atan2(x, z) - apart));
    if (off < Math.PI / 2) continue;
    // Round a corner rather than across the open behind him.
    const covered = g.world.covered(p.position[0], p.position[1] + 1.5, p.position[2], land.x[i], land.y[i] + 1.4, land.z[i]);
    tries.push([(covered ? 10 : 0) - Math.abs(land.cost(i) - 13) * 0.3 + chance(g), i]);
  }
  tries.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of tries) if (hidden(g, land.x[i], land.y[i], land.z[i])) return i;
  return -1;
}

/** Men on their feet who are close enough to come at somebody. Bowmen stay where they are and count for nothing here. */
function closeBy(g: Game) {
  const a = g.s.army,
    v = a.view;
  let n = 0;
  // On the march they still hold themselves like a patrol.
  const on = new Set<number>();
  for (const q of g.s.acts.squads) if (q.going === 'march' && !q.awake) for (let i = q.first; i < q.first + q.count; i++) on.add(i);
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || (v.pose[i] && !on.has(i)) || a.passive[i] || v.engine[i] || v.unit[i] === U.crossbowman || v.unit[i] === U.longbowman) continue;
    if (g.s.players.some((p) => Math.abs(v.y[i] - p.position[1]) < 5 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < REACH)) n++;
  }
  return n;
}

/** A friend who lies there comes first, nobody is hunted to death, and somebody with a name has them for himself. */
function able(g: Game) {
  const s = g.s,
    a = s.army,
    up = s.players.filter((p) => p.health > 0);
  if (up.length < s.players.length || up.reduce((t, p) => t + p.health, 0) < SPARED * up.length || s.kit.some((k) => k.rescue > 0) || s.acts.retries > 1) return false;
  for (let i = 0; i < a.view.count; i++) if (a.boss[i] && a.hp[i] > 0 && !a.passive[i] && up.some((p) => Math.abs(a.view.y[i] - p.position[1]) < 5 && Math.hypot(a.view.x[i] - p.position[0], a.view.z[i] - p.position[2]) < BOSS)) return false;
  return true;
}
/** Those the author sends come round the nearest corner as well, but only one group at a time. Else -1: where he said. */
export const nearDoor = (g: Game, p: PlayerState) => (feeds(g) && able(g) && closeBy(g) < 8 ? door(g, p) : -1);

/** After muster(). Whoever comes with a crossbow or a hook lets them turn round first: those with blades take as long to get there. And from behind a friend calls. */
export function arrived(g: Game, p: PlayerState, square: number) {
  const a = g.s.army,
    q = g.s.acts.squads.at(-1)!,
    [x, , z] = g.land.point(square);
  for (let i = q.first; i < q.first + q.count; i++) if (a.view.unit[i] === U.crossbowman || a.view.unit[i] === U.hookman) a.delay[i] = Math.max(a.delay[i], TURN);
  if ((p.position[0] - x) * Math.sin(p.yaw) + (p.position[2] - z) * Math.cos(p.yaw) < 0) call(g);
}

/** Once per tick, in missions made of acts. */
export function feedTick(g: Game) {
  const s = g.s,
    set = feeds(g),
    f = s.acts.fed;
  if (!set) return;
  if (f.step !== s.step) Object.assign(f, { step: s.step, sent: 0, row: 0, last: 0, at: -9000, kills: s.kills });
  if (s.kills > f.kills || g.events.some((e) => e.type === 'playerHurt')) f.at = s.time;
  f.kills = s.kills;
  for (const e of g.events) if (e.type === 'playerDowned') f.next = Math.max(f.next, s.time + AFTER_DOWN);
  if (s.time % 10 || s.time < f.next || s.time < s.acts.calmUntil || !pressed(g) || s.stroll || f.sent >= (set.most ?? 9)) return;
  // Too long ago, the rest not counted: whatever comes next is the mission's own.
  if (s.time - Math.max(f.at, f.next) > OVER) {
    f.row = 0;
    f.last = 0;
    return;
  }
  const on = s.players.filter((p) => p.health > 0 && p.vehicle === null && !p.swimming && !p.stunt);
  if (on.length < 3 || !able(g)) return;
  const after = hunters(g),
    size = Math.min(Math.round(((set.men ?? 8) * (s.players.length + 1)) / 5), Math.floor(limitOf(g) - after));
  if (size < 3 || closeBy(g) > Math.max(1, (f.last || 4) / 2)) return;
  // Whom nobody fights just now, or who has the least to do.
  let p = on[0],
    mark = -Infinity;
  for (const q of on) {
    const v = q.health * 0.3 + (frontOf(g, s.players.indexOf(q)) === null ? 12 : 0) + chance(g) * 25;
    if (v > mark) [p, mark] = [q, v];
  }
  const units = Array.from({ length: size }, (_, i) => set.units[(f.sent + i) % set.units.length]),
    ones = set.one ?? (['hookman', 'crossbowman'] as const),
    one = ones[f.sent % ones.length],
    a = s.army;
  let hook = !!s.hook;
  for (let i = 0; i < a.view.count && !hook; i++) hook = a.hp[i] > 0 && a.view.unit[i] === U.hookman;
  // Not the last: where there is little room those at the end stay away, or the second half of them.
  units[1] = one === 'hookman' && hook ? 'crossbowman' : one;
  const team = set.contingent ?? g.mission.contingent,
    together = s.players.every((q) => Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < TOGETHER),
    square = door(g, p);
  let came = 0;
  if (square >= 0) {
    const [x, , z] = g.land.point(square),
      other = (together && size > 3) || size > 5 ? door(g, p, Math.atan2(x - p.position[0], z - p.position[2])) : -1,
      half = other < 0 ? size : size >> 1;
    if (muster(g, units.slice(0, half), square, 'feed', team)) {
      came = half;
      arrived(g, p, square);
    }
    if (other >= 0 && muster(g, units.slice(half), other, 'feed', team)) {
      came += size - half;
      arrived(g, p, other);
      if (came === size) counter(s, 'feed/pairs');
    }
  }
  if (!came) {
    // Everything is being watched. A second later somebody has turned his head.
    f.next = s.time + 20;
    return;
  }
  counter(s, 'feed/sent');
  f.sent++;
  f.row++;
  f.last = came;
  f.at = s.time;
  f.next = s.time + (f.row >= (set.groups ?? 3) ? 30 * (set.rest ?? 24) : GAP);
  if (f.row >= (set.groups ?? 3)) f.row = 0;
}

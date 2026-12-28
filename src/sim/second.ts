import type { Game } from './index.ts';
import type { PlayerState, UnitId } from '../shared/types.ts';
import { UNITS } from '../shared/constants.ts';
import { anim as A, counter, unit as U } from './state.ts';
import { GONE, HAND, KNEE } from './body.ts';
import { spared } from './control.ts';
import { levelOf } from './difficulty.ts';
import { inTurns } from './director.ts';
import { pressed } from './drive.ts';
import { chance } from './population.ts';
import { guardOf, heading, warned } from './pressure.ts';

// Pressure from a second side: `second` of a mission, or Pressure.second of an act, which goes before it. While two men strike at a player or hold his eye, one aimed shot
// or throw comes from at least 60 degrees beside them. It asks for a decision and does no more damage than it always did:
// it is announced like every shot, and it goes where the player will be if he does not heed the call. A step aside, a
// stop, a turn: whatever he does differently from then on, the man aims at the wrong spot. Cover helps as well, and a
// friend who shoots him first. After it that player has a pause.
//
// From three players on a few men also leave the front and go round to such a place, towards him who stands alone or whom
// nobody covers. Friends within 8 m of each other are left in peace for longer. Nobody new comes for any of this.

export interface Second {
  /** Seconds between two such shots at one player, never under 6. Default 6. */
  pause?: number;
  /** Most men who go round at a time, from three players on. Default 3, 0 for none. */
  men?: number;
  /** Seconds between two such groups. Default 9. */
  every?: number;
  /** Of so many men who are sent one brings a crossbow instead of a blade, from three players on. Default 4, 0 for none. */
  bows?: number;
  /** So many times sooner than usual they lean in on somebody who loses no health: closer, more at once, with shorter breaks. Default 1. It fades as fast as ever once he
   * bleeds. See front.ts. */
  lean?: number;
  /** So many more of those who are there already press in at once, all players together, while three are on their feet. Default 0. See PRESS in drive.ts: 4 on three
   * players, 5 on four. Never more than two blows at one of them. */
  press?: number;
  /** Groups that keep a fight going, from three players on. Default none. See feed.ts. */
  feed?: import('./feed.ts').Feed;
  /** Nothing of all this with fewer players than so many. Default 3. */
  from?: number;
}
/** 0.93 s on normal. */
const TELL = 28,
  /** The last 0.37 s: he aims at one spot, wherever the player goes. */
  LOCK = 11,
  /** Nobody answers a call sooner than this. Until then what he does is what he was doing anyway. */
  HEARD = 4,
  /** He wants to go somewhere else than before, or nowhere: the difference between two directions of length 1 or 0. */
  OTHER = 0.9,
  /** For so many ticks in a row. A twitch is no answer. */
  HELD = 5,
  /** Metres within which somebody holds his eye, and ticks after a shot in which he looks at nothing else. */
  EYE = 28,
  BUSY = 45,
  SIXTY = Math.PI / 3,
  /** How far round they go, in radians from the front. */
  ROUND = 1.85,
  /** Ticks a group has for it. */
  LASTS = 300,
  TOGETHER = 8,
  CALLS = ['They’re going round us!', 'Watch the side!', 'Somebody’s coming round the other way!'];
const throwers = new Set<number>([U.levy, U.manAtArms, U.spearman, U.knight, U.sergeant, U.penitent]);
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
const stands = (p: PlayerState) => p.health > 0 && p.vehicle === null && !p.swimming && !p.stunt;

/** What the act asks for, or else the mission. Nothing with one or two players, who have enough to do. */
export function secondOf(g: Game): Second | undefined {
  const set = g.mission.acts?.[g.s.step]?.pressure?.second ?? g.mission.second;
  return set && g.s.players.length >= (set.from ?? 3) ? set : undefined;
}

/** Can he leave what he is doing? */
function free(g: Game, i: number) {
  const a = g.s.army,
    b = a.view;
  return !(
    !a.hp[i] || a.passive[i] || a.boss[i] || a.delay[i] > 40 || a.band[i] || a.wind[i] || a.press[i] || a.special[i] || a.stun[i] || a.flinch[i] || a.panic[i] || a.hold[i] || a.dazed[i] || a.thrown[i] ||
    a.climb[i] || a.deck[i] || a.rail[i] || a.cling[i] || a.call[i] || a.orders[i] || a.maimed[i] & (KNEE | GONE | HAND) || a.deaf[i] > g.s.time || b.engine[i] || b.pose[i] || b.flags[i] & 8
  );
}
const shoots = (u: number) => u === U.crossbowman || u === U.firePot;
/** The direction in which two of them strike at him or have his eye, or nothing. Whoever is shooting has eyes for the one he shoots at. */
export function frontOf(g: Game, k: number): number | null {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    p = s.players[k],
    q = p.position,
    { fireTick } = s.kit[k],
    fires = fireTick >= 0 && s.time - fireTick < BUSY;
  let strike = 0,
    sx = 0,
    sz = 0,
    seen = 0,
    vx = 0,
    vz = 0;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n];
    // Nearest first, but to anybody: whoever is further than that from all of them is so from him.
    if (c.distance[i] > EYE) break;
    if (!a.hp[i] || a.passive[i] || a.panic[i] || a.flank[i] > s.time) continue;
    const dx = b.x[i] - q[0],
      dz = b.z[i] - q[2],
      d = Math.max(0.1, Math.hypot(dx, dz)),
      x = dx / d,
      z = dz / d,
      his = c.near[i] === k;
    if (d > EYE || Math.abs(b.y[i] - q[1]) > 4) continue;
    if (!a.second[i] && ((a.wind[i] && a.target[i] === p.id) || (his && (a.press[i] || (d < 7 && a.cast[i]))))) {
      strike++;
      sx += x;
      sz += z;
    }
    if (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw) < 0.72 || (his ? a.glance[i] & 1 : g.world.covered(q[0], q[1] + 1.4, q[2], b.x[i], b.y[i] + 1.4, b.z[i]))) continue;
    seen++;
    vx += x;
    vz += z;
  }
  if (strike > 1 && Math.hypot(sx, sz) > 0.3) return Math.atan2(sx, sz);
  return seen > (fires ? 0 : 1) ? Math.atan2(vx, vz) : null;
}
/** Nobody within 8 m who covers him. */
function uncovered(g: Game, k: number) {
  const { players } = g.s,
    q = players[k].position;
  return players.every((o, j) => j === k || o.health <= 0 || Math.hypot(o.position[0] - q[0], o.position[2] - q[2]) > TOGETHER);
}

/** After driveTick. */
export function secondTick(g: Game) {
  const s = g.s,
    { flank, round } = s.army,
    set = secondOf(g);
  if (s.time % 15 === 0) for (let i = 0; i < s.army.view.count; i++) if (flank[i] && flank[i] <= s.time) flank[i] = round[i] = 0;
  if (!set || s.time % 3 || !pressed(g) || s.time < s.acts.calmUntil || (s.acts.retries && s.players.length === 1) || s.kit.some(k => k.rescue > 0)) return;
  let up = 0;
  for (const p of s.players) if (p.health > 0) up++;
  const mercy = inTurns(g) && s.acts.mood === 'fade' ? levelOf(g).mercy : 0;
  if (up > 2 && s.time >= s.acts.flankNext) goRoundThem(g, set, mercy);
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      guard = guardOf(g, p);
    if (s.time < Math.max(guard.shot, guard.second ?? 0) || !stands(p) || p.health < mercy || g.crowd.arrows[k]) continue;
    const front = frontOf(g, k);
    if (front !== null) shoot(g, k, front, set);
  }
}
function shoot(g: Game, k: number, front: number, set: Second) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    p = s.players[k],
    q = p.position;
  let best = -1,
    cost = Infinity;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      bow = shoots(b.unit[i]);
    if (c.distance[i] > 34) break;
    // It may be somebody who has to do with a friend of his, but not one who stands right before that friend.
    const d = Math.hypot(b.x[i] - q[0], b.z[i] - q[2], b.y[i] - q[1]);
    if (c.distance[i] < 4 || d < 6 || d > 34 || a.delay[i] || !free(g, i) || !(bow ? b.unit[i] === U.crossbowman || d < 21 : throwers.has(b.unit[i]) && d < 19)) continue;
    if (Math.abs(wrap(Math.atan2(b.x[i] - q[0], b.z[i] - q[2]) - front)) < SIXTY || spared(g, p, i)) continue;
    const v = d * 0.3 - (bow ? 12 : 0) - (a.flank[i] > s.time ? 6 : 0);
    if (v >= cost || g.world.covered(b.x[i], b.y[i] + 1.5, b.z[i], q[0], q[1] + 1.1, q[2])) continue;
    cost = v;
    best = i;
  }
  if (best < 0) return;
  const i = best,
    guard = guardOf(g, p),
    bow = shoots(b.unit[i]);
  c.arrows[k]++;
  a.second[i] = 1;
  a.hurl[i] = bow ? 0 : 1;
  a.wind[i] = a.windup[i] = warned(g, TELL);
  a.target[i] = p.id;
  b.anim[i] = b.unit[i] === U.crossbowman ? A.shoot : A.throw;
  b.phase[i] = 0;
  follow(g, i, p);
  guard.second = s.time + a.wind[i] + Math.round(30 * Math.max(6, set.pause ?? 6) * (s.players.length > 1 && !uncovered(g, k) ? 1.5 : 1) + 45 * chance(g));
  // No ordinary shot on top of it.
  guard.shot = Math.max(guard.shot, s.time + a.wind[i] + 60);
  g.events.push({ type: 'rangedWarning', soldier: b.id[i], player: p.id, unit: UNITS[b.unit[i]], position: [b.x[i], b.y[i] + 1.4, b.z[i]], ticks: a.wind[i] });
  if (bow) warnLine(g, i, p);
  counter(s, bow ? 'second/shot' : 'second/thrown');
}
/**
 * A bolt hits the first who is in its way, and that is often a friend who stands nearer. Only the one it was meant for had been told, so four players
 * together had wounds from thirty metres which nobody had called. Whoever stands in the line, or a step beside it, now hears and sees the same warning.
 */
export function warnLine(g: Game, i: number, p: PlayerState) {
  const { army: a, players } = g.s,
    b = a.view;
  if (players.length < 2) return;
  const x = b.x[i],
    z = b.z[i],
    dx = p.position[0] - x,
    dz = p.position[2] - z,
    d = Math.hypot(dx, dz);
  if (d < 1) return;
  for (const q of players) {
    if (q === p || q.id === p.id || q.health <= 0 || q.vehicle !== null) continue;
    const u = q.position[0] - x,
      v = q.position[2] - z,
      on = (u * dx + v * dz) / d;
    // Behind the one it is meant for as well: he steps aside.
    if (on < 2 || on > d + 6 || Math.abs(u * dz - v * dx) / d > 1.1) continue;
    g.events.push({ type: 'rangedWarning', soldier: b.id[i], player: q.id, unit: UNITS[b.unit[i]], position: [x, b.y[i] + 1.4, z], ticks: a.wind[i] });
  }
}
/** For a man whom a mission lets shoot by itself: glint, edge line and sound for the one he means, for as long as he aims. Without it the wound was the first one heard of him. */
export function callShot(g: Game, i: number, p: PlayerState, ticks: number) {
  const b = g.s.army.view;
  g.events.push({ type: 'rangedWarning', soldier: b.id[i], player: p.id, unit: UNITS[b.unit[i]], position: [b.x[i], b.y[i] + 1.4, b.z[i]], ticks });
}
/** The men of a group that is sent, some of them with a crossbow: from the second side that is worth more than a thrown stone. */
export function armed(g: Game, units: readonly UnitId[]): readonly UnitId[] {
  const set = secondOf(g),
    one = set?.bows ?? 4;
  if (!set || !one || g.s.players.length < 3 || units.some((u) => u === 'crossbowman' || u === 'longbowman' || u === 'firePot')) return units;
  let foot = 0;
  return units.map((u) => ((u === 'levy' || u === 'manAtArms' || u === 'spearman') && foot++ % one === one >> 1 ? 'crossbowman' : u));
}
/** He keeps him in his sights as long as the player goes on as he did when the call came, and not in the last moment. `mark`: the shot from the side, or an
 * ordinary bolt (army.ahead). */
export function follow(g: Game, i: number, p: PlayerState, mark = g.s.army.second) {
  const a = g.s.army,
    b = a.view,
    q = p.position,
    [wx, wz] = heading(g.playerIndex(p.id)),
    guard = guardOf(g, p);
  if (mark[i] > 1 || a.wind[i] < LOCK) return;
  if (a.windup[i] - a.wind[i] <= HEARD) {
    guard.going = [wx, wz];
    guard.other = 0;
  } else guard.other = Math.hypot(wx - guard.going![0], wz - guard.going![1]) > OTHER ? guard.other! + 1 : 0;
  if (guard.other! >= HELD || (p.motion?.ticks ?? 0) > 0) {
    mark[i] = 2;
    // Wrong-footed. Also for somebody in a crowd, whose step is a short one.
    a.aimX[i] += (guard.going![0] - wx) * 0.5;
    a.aimZ[i] += (guard.going![1] - wz) * 0.5;
    counter(g.s, mark === a.second ? 'second/heeded' : 'sim/heeded');
    return;
  }
  if (guard.other) return;
  // Where his own feet take him. A push from somebody else is soon over.
  const [x, , z] = wx || wz ? p.velocity : [0, 0, 0],
    d = Math.hypot(q[0] - b.x[i], q[2] - b.z[i]),
    t = a.wind[i] / 30 + (a.hurl[i] ? Math.max(0.3, d / 17) : b.unit[i] === U.firePot ? Math.max(0.95, d / 23) : Math.max(0.12, d / 47));
  a.aimX[i] = q[0] + x * t;
  a.aimY[i] = q[1] + 1;
  a.aimZ[i] = q[2] + z * t;
  b.yaw[i] = Math.atan2(b.x[i] - a.aimX[i], b.z[i] - a.aimZ[i]);
}

/** A few who only stand there leave the front. */
function goRoundThem(g: Game, set: Second, mercy: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    most = set.men ?? 3;
  if (!most) return;
  // Whom nobody covers comes first, and of those whoever has waited longest.
  let k = -1,
    mark = -Infinity,
    front = 0;
  for (let j = 0; j < s.players.length; j++) {
    const p = s.players[j];
    if (!stands(p) || p.health < mercy) continue;
    const to = frontOf(g, j);
    if (to === null) continue;
    const v = (uncovered(g, j) ? 600 : 0) - (guardOf(g, p).flanked ?? 0);
    if (v > mark) [k, mark, front] = [j, v, to];
  }
  if (k < 0) {
    s.acts.flankNext = s.time + 15;
    return;
  }
  const p = s.players[k],
    q = p.position,
    men: number[] = [];
  let there = 0;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i],
      u = b.unit[i];
    if (d > 34) break;
    if (c.near[i] !== k || !a.hp[i] || a.passive[i] || !(throwers.has(u) || shoots(u))) continue;
    there++;
    // The shields stay where they are and hold the front.
    if (d < 7 || a.cast[i] || a.flank[i] > s.time || a.tired[i] > s.time || a.skyward[i] || a.wary[i] > s.time || Math.abs(b.y[i] - q[1]) > 3 || !free(g, i) || (b.shield[i] && !shoots(u))) continue;
    men.push(i);
  }
  // Two at least stay in front.
  const n = Math.min(most, men.length, there - 2);
  if (n < 1) {
    s.acts.flankNext = s.time + 30;
    return;
  }
  // Bows first, then whoever has the shortest way.
  const off = (i: number) => wrap(Math.atan2(b.x[i] - q[0], b.z[i] - q[2]) - front),
    sum = men.reduce((t, i) => t + Math.sign(off(i)), 0);
  let turn = sum ? Math.sign(sum) : chance(g) < 0.5 ? 1 : -1,
    radius = room(g, k, front + turn * ROUND);
  if (radius < 7) {
    const other = room(g, k, front - turn * ROUND);
    if (other > radius) [turn, radius] = [-turn, other];
  }
  men.sort((x, y) => (shoots(b.unit[y]) ? 9 : 0) + off(y) * turn - (shoots(b.unit[x]) ? 9 : 0) - off(x) * turn || x - y);
  for (let j = 0; j < n; j++) {
    const i = men[j];
    a.flank[i] = s.time + LASTS;
    // Where there is no such ground they only take another way in. See ways.ts.
    a.flankR[i] = radius < 7 ? 0 : radius;
    a.round[i] = 1;
    a.sent[i] = 0;
    a.bearing[i] = wrap(front + turn * (ROUND + (j - (n - 1) / 2) * 0.22));
    a.coverUntil[i] = a.slotUntil[i] = 0;
  }
  guardOf(g, p).flanked = s.time;
  s.acts.flankNext = s.time + Math.round(30 * (set.every ?? 9) * (uncovered(g, k) ? 1 : 1.6));
  counter(s, 'second/round');
  call(g);
}
/** Metres of open, level ground in this direction, at most 13. */
function room(g: Game, k: number, bearing: number) {
  const q = g.s.players[k].position,
    x = Math.sin(bearing),
    z = Math.cos(bearing);
  let y = q[1],
    r = 0;
  for (let m = 1.5; m <= 13; m += 1.5) {
    const X = q[0] + x * m,
      Z = q[2] + z * m,
      to = g.world.groundHeight(X, Z, y + 0.6);
    if (Math.abs(to - y) > 0.8 || g.world.waterHeight(X, Z) > to + 0.5 || g.world.covered(q[0], q[1] + 1.4, q[2], X, to + 1.4, Z)) break;
    if (!g.world.blocked(X, to, Z, 0.3, 1.66)) r = m;
    y = to;
  }
  return r;
}
/** Friends tell each other. */
export function call(g: Game) {
  const s = g.s,
    { crew } = s.acts;
  if (s.time - crew.spoke < 90 || s.time < (s.counters['second/calls'] ?? 0)) return;
  s.counters['second/calls'] = s.time + 1050;
  crew.spoke = s.time;
  g.runtime.act({ line: CALLS[Math.floor(chance(g) * CALLS.length)], speaker: 'player' });
}
const place = { x: 0, z: 0, pace: 0, yaw: undefined as number | undefined, anim: undefined as number | undefined };
/** Where one of them goes while he can see the player: round him in a wide circle, and there he stands and keeps him busy. */
export function flankPlace(g: Game, i: number, p: PlayerState, d: number) {
  const a = g.s.army,
    b = a.view,
    q = p.position;
  if (a.cast[i] || a.jam[i] > 12 || p.health <= 0 || p.vehicle !== null) a.flank[i] = 0;
  if (a.flank[i] <= g.s.time || !a.flankR[i]) return null;
  const now = Math.atan2(b.x[i] - q[0], b.z[i] - q[2]),
    off = wrap(a.bearing[i] - now),
    to = now + Math.sign(off) * Math.min(0.6, Math.abs(off)),
    // Out of his arm's reach on the way, and not through him.
    far = Math.abs(off) > 0.6 ? Math.max(8, Math.min(15, d)) : a.flankR[i];
  place.x = q[0] + Math.sin(to) * far;
  place.z = q[2] + Math.cos(to) * far;
  const left = Math.hypot(place.x - b.x[i], place.z - b.z[i]);
  place.pace = left < 0.7 ? 0 : 5;
  place.yaw = left > 2.5 ? Math.atan2(b.x[i] - place.x, b.z[i] - place.z) : undefined;
  place.anim = left < 0.7 ? A.brace : undefined;
  return place;
}

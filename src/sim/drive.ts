import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import { counter, unit as U } from './state.ts';
import { runsFrom } from './chase.ts';
import { levelOf } from './difficulty.ts';
import { inTurns } from './director.ts';
import { attacksOnFoot } from './front.ts';
import { calledFrom, hostOf, mannered, teamOf } from './manner.ts';
import { behind } from './pressure.ts';
import { GONE, KNEE } from './body.ts';

// While there is danger and men are near, so many of them press in at once: two for one player, three for two, four
// for three, five for four. It is no ceiling and brings nobody new: front.ts and squad.ts may send more. It only fills
// up what is missing, with men who are here and free, a little apart, from at least two sides, and rather to him who
// stands alone or behind. Those of a contingent soon come from as far as anybody (manner.ts lets them start at 9 to 16 m only,
// and so for most of the time nobody did); the rest of them go on in their own way. How many may strike at one player at once
// stays the matter of RULES in pressure.ts.
//
// Not in a truce, a duel, a big moment, or while the director lets them rest. Not men in a pose, in a plan, under orders.

/** By players on their feet. */
export const PRESS = [0, 2, 3, 4, 5];
const NEAR = 24,
  /** Between two men who set off, in ticks. */
  STEP = 8,
  /** Whoever has not got to him by then gives it up, and for so long he is not asked again. */
  LATE = 270,
  TIRED = 150,
  /** Five seconds. */
  MOMENT = 150,
  /** Most who are sent to one player. */
  MOST = 3;
/** So far from the others, in radians. */
const SIDE = 1.9,
  wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
const have = [0, 0, 0, 0],
  lonely = [0, 0, 0, 0],
  done = [false, false, false, false],
  sumX = [0, 0, 0, 0],
  sumZ = [0, 0, 0, 0],
  /** 1 as soon as two of them come from directions more than a right angle apart. */
  sides = [0, 0, 0, 0];

/** Is there a fight in which they press in? */
export function pressed(g: Game) {
  const s = g.s,
    big = s.acts.big;
  return !s.weaponsLowered && !s.duel?.accepted && !(big && big.step >= 0 && !big.over) && !(g.mission.acts && inTurns(g) && s.acts.mood === 'rest');
}
/** How alone he is, and how far behind the first of them: metres, more is worse for him. */
function alone(g: Game, k: number) {
  const { players, objective } = g.s,
    p = players[k].position,
    to = objective?.target;
  let nearest = 30,
    first = 0;
  const left = to ? Math.hypot(p[0] - to[0], p[2] - to[2]) : 0;
  for (let j = 0; j < players.length; j++) {
    const o = players[j];
    if (j === k || o.health <= 0) continue;
    nearest = Math.min(nearest, Math.hypot(o.position[0] - p[0], o.position[2] - p[2]));
    if (to) first = Math.max(first, left - Math.hypot(o.position[0] - to[0], o.position[2] - to[2]));
  }
  return nearest + 0.7 * Math.min(20, first);
}
const stands = (p: PlayerState) => p.health > 0 && p.vehicle === null && !p.swimming;

/** After frontTick: who else goes in now. */
export function driveTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    t = s.time;
  if (t % STEP) return;
  const on = pressed(g),
    { players } = s,
    // A weak man is let go while the director lets the fight die down. The same as spareTheWeak() there.
    mercy = g.mission.acts && inTurns(g) && s.acts.mood === 'fade' ? levelOf(g).mercy : 0;
  let up = 0;
  for (let k = 0; k < players.length; k++) {
    have[k] = sumX[k] = sumZ[k] = sides[k] = 0;
    done[k] = !stands(players[k]) || players[k].health < mercy;
    if (stands(players[k])) up++;
  }
  let total = 0;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i];
    if (a.sent[i] && (!a.cast[i] || !on)) a.sent[i] = a.round[i] = 0;
    if (!on || d > 45 || !a.hp[i] || a.passive[i] || b.engine[i]) continue;
    const k = c.near[i];
    // He runs from this one: that is a chase, with its own rules.
    if (a.sent[i] && runsFrom(g, i, players[k])) a.sent[i] = a.round[i] = 0;
    if (a.sent[i]) {
      if (a.wind[i] || a.press[i]) a.sent[i] = t;
      else if (t - a.sent[i] > LATE) {
        a.cast[i] = a.sent[i] = a.round[i] = 0;
        a.tired[i] = t + TIRED;
        continue;
      }
    }
    if (d > NEAR || !(a.wind[i] || a.press[i] || (a.cast[i] && able(g, i) && comes(g, i, d)))) continue;
    count(g, i, k, d);
    total++;
  }
  for (const p of players) if (s.squads[p.id]) s.squads[p.id].short = false;
  if (!on) return;
  const want = Math.max(0, PRESS[Math.min(4, up)] - (s.difficulty === 'easy' ? 1 : 0));
  if (total >= want) return;
  for (let k = 0; k < players.length; k++) lonely[k] = done[k] ? 0 : alone(g, k);
  for (let k = 0; k < players.length; k++) {
    // A few men have a plan together (squad.ts). One by one they would only be shot: they go in sooner instead, all at once.
    const squad = s.squads[players[k].id];
    if (!squad || squad.rush) continue;
    squad.short = !done[k];
    done[k] = true;
  }
  // Whoever has fewest of them, and of those the one who is most alone. He has one more coming than the others.
  let most = 0;
  for (let k = 1; k < players.length; k++) if (lonely[k] > lonely[most]) most = k;
  for (let tries = 0; tries < players.length; tries++) {
    let k = -1;
    for (let j = 0; j < players.length; j++) {
      if (done[j] || have[j] >= MOST) continue;
      const cost = (o: number) => have[o] - (o === most ? 1 : 0) - lonely[o] * 0.01;
      if (k < 0 || cost(j) < cost(k)) k = j;
    }
    if (k < 0) return;
    const i = choose(g, k);
    if (i < 0) {
      done[k] = true;
      continue;
    }
    a.cast[i] = players[k].id + 1;
    a.sent[i] = t;
    // Out of the shield wall, if he stood in one. While that only shows its shields, nobody attacks.
    a.coverUntil[i] = a.slotUntil[i] = 0;
    // All of them on one side so far, and he as well: then he goes round, if there is a way.
    const x = b.x[i] - players[k].position[0],
      z = b.z[i] - players[k].position[2];
    a.round[i] = 0;
    if (have[k] && !sides[k] && sumX[k] * x + sumZ[k] * z > 0) {
      const them = Math.atan2(sumX[k], sumZ[k]),
        off = wrap(Math.atan2(x, z) - them),
        way = Math.abs(off) < 0.1 ? (i & 1 ? 1 : -1) : Math.sign(off);
      a.round[i] = 1;
      a.bearing[i] = wrap(them + way * SIDE);
    }
    counter(s, a.round[i] ? 'drive/round' : 'drive/sent');
    return;
  }
}
/** The way round of somebody sent to the other side: along a circle about the player, and in as soon as he is there. False when he is. */
export function goRound(g: Game, i: number, p: PlayerState, d: number, out: { x: number; z: number }) {
  const a = g.s.army,
    b = a.view,
    x = b.x[i] - p.position[0],
    z = b.z[i] - p.position[2],
    now = Math.atan2(x, z),
    off = wrap(a.bearing[i] - now);
  if (Math.abs(off) < 0.35 || d < 2.4) {
    a.round[i] = 0;
    return false;
  }
  const to = now + Math.sign(off) * Math.min(0.7, Math.abs(off)),
    far = Math.max(4.2, Math.min(9, d * 0.8));
  out.x = Math.sin(to) * far - x;
  out.z = Math.cos(to) * far - z;
  return true;
}
/** Is he out there to attack, and not standing in a wall of shields, behind a corner or on the wrong floor? */
function comes(g: Game, i: number, d: number) {
  const a = g.s.army;
  if (d < 3) return true;
  if (a.glance[i] & 1 && a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i] < 0.6) return false;
  return a.sent[i] > 0 || (d < 16 && a.slotUntil[i] < g.s.time);
}
/** Can he do anything just now? */
function able(g: Game, i: number) {
  const a = g.s.army;
  return !(a.panic[i] || a.hold[i] || a.stun[i] || a.flinch[i] || a.dazed[i] || a.thrown[i] || a.deaf[i] > g.s.time || a.maimed[i] & (KNEE | GONE));
}
function count(g: Game, i: number, k: number, d: number) {
  const { view: b } = g.s.army,
    q = g.s.players[k].position,
    x = (b.x[i] - q[0]) / Math.max(0.1, d),
    z = (b.z[i] - q[2]) / Math.max(0.1, d);
  if (have[k] && sumX[k] * x + sumZ[k] * z < 0) sides[k] = 1;
  have[k]++;
  sumX[k] += x;
  sumZ[k] += z;
}
function choose(g: Game, k: number) {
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
      d = c.distance[i],
      u = b.unit[i];
    if (d > NEAR || d > cost + 16) break;
    if (c.near[i] !== k || !a.hp[i] || a.cast[i] || a.passive[i] || !able(g, i) || a.tired[i] > s.time || a.blown[i] > s.time) continue;
    if (!attacksOnFoot(u) || b.engine[i] || b.pose[i] || a.band[i] || a.boss[i] || a.orders[i] || a.deck[i] || a.rail[i] || a.cling[i] || a.call[i] || a.climb[i] || a.apart[i] || a.skyward[i] || a.wary[i] > s.time) continue;
    // At first sight, and when half of them are down, a contingent does for a moment what only it does (MANNERS.md).
    const host = mannered(g, i) ? hostOf(g, k, teamOf(g, i)) : undefined;
    if (host && ((host.half && s.time - host.half < MOMENT) || (s.time - host.first < MOMENT && d > calledFrom(g, i)))) continue;
    // After somebody who runs away they go as chase.ts has it, and get out of breath.
    if (Math.abs(b.y[i] - q[1]) > 3 || runsFrom(g, i, p)) continue;
    // Rather a spear from behind than a shield: shields make the wall, and it stays closed.
    const x = (b.x[i] - q[0]) / Math.max(1, d),
      z = (b.z[i] - q[2]) / Math.max(1, d),
      v = d + (b.look[i] % 4) + (sides[k] ? 0 : (sumX[k] * x + sumZ[k] * z) * 5) + (a.slotUntil[i] > s.time ? 6 : 0) + (b.shield[i] ? 8 : 0) + (a.glance[i] & 1 ? 5 : 0) - (u === U.penitent || u === U.dog ? 5 : 0) - (behind(p, b.x[i], b.z[i]) ? 6 : 0);
    if (v < cost) {
      cost = v;
      best = i;
    }
  }
  return best;
}

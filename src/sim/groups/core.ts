import type { Game } from '../index.ts';
import type { State, Army } from '../state.ts';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import { UNITS } from '../../shared/constants.ts';
import { anim as A, counter, unit as U, LIMIT } from '../state.ts';
import { hurt, launch } from '../combat.ts';
import { hold, HOLD, run } from '../nerve.ts';
import { guardOf, knock, rules } from '../pressure.ts';
import type { Band, GroupId, GroupState, Why } from './types.ts';

// What all groups share: who belongs to one, how it moves over the ground, how it loses its nerve,
// and what its men do when it breaks. A man in a group has no mind of his own. Each tick his group
// writes down where he has to be and what he does there, and army.ts asks banded() to do it.
// Whatever is not written down for him he does as he always would.

export const TICK = 1 / 30;
interface More {
  bands?: Band[];
  bandSerial?: number;
  /** By player id: the last tick at which something had hold of him, and what. See control.ts. */
  grips?: Record<number, { at: number; by: string }>;
}
export const state = (g: Game) => g.s as State & More;
export const bands = (g: Game) => (state(g).bands ??= []);
/** 0, or the number of the group he belongs to. */
export function bandOf(g: Game) {
  const a = g.s.army as Army & { band?: Uint16Array };
  return (a.band ??= new Uint16Array(a.view.id.length));
}
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A number that is the same for him every time, from his looks. */
export const hash = (g: Game, i: number, salt: number) => {
  let h = Math.imul(g.s.army.view.look[i] + 1, 0x9e3779b1) ^ Math.imul(g.s.army.view.id[i] + salt * 977, 0x85ebca6b);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 12)) >>> 0;
};

/** What the group wants of each man in this very tick. Written anew every tick, so nothing here has to be saved. */
const goalX = new Float32Array(LIMIT),
  goalZ = new Float32Array(LIMIT),
  goalYaw = new Float32Array(LIMIT),
  goalPace = new Float32Array(LIMIT),
  goalAnim = new Uint8Array(LIMIT),
  ordered = new Uint8Array(LIMIT);
/** Stand there, look there, and look like this while standing. pace in metres per second. */
export function send(i: number, x: number, z: number, yaw: number, pace: number, anim: number) {
  goalX[i] = x;
  goalZ[i] = z;
  goalYaw[i] = yaw;
  goalPace[i] = pace;
  goalAnim[i] = anim;
  ordered[i] = 1;
}

/** Everything a group needs to know about whom it is after. */
export interface Quarry {
  p: PlayerState;
  k: number;
  /** From the middle of its front to him. */
  dx: number;
  dz: number;
  d: number;
  /** Angle between where the front looks and where he is, 0 to pi. */
  off: number;
}
export function quarry(g: Game, b: Band): Quarry | null {
  const s = g.s;
  let k = g.playerIndex(b.target);
  if (k < 0 || s.players[k].health <= 0 || (s.time + b.id * 7) % 45 === 0) {
    // Whoever is closest, but not somebody else at every step.
    let best = Infinity,
      chosen = -1;
    s.players.forEach((p, j) => {
      if (p.health <= 0) return;
      const d = Math.hypot(p.position[0] - b.x, p.position[2] - b.z) + 3 * Math.abs(p.position[1] - b.y) - (j === k ? 4 : 0);
      if (d < best) {
        best = d;
        chosen = j;
      }
    });
    k = chosen;
    if (k < 0) return null;
    b.target = s.players[k].id;
  }
  const p = s.players[k],
    dx = p.position[0] - b.x,
    dz = p.position[2] - b.z;
  return { p, k, dx, dz, d: Math.hypot(dx, dz), off: Math.abs(wrap(Math.atan2(-dx, -dz) - b.yaw)) };
}

export function say(g: Game, b: Band, what: string, y = 1.2) {
  g.events.push({ type: 'mission', id: g.mission.id, phase: what, at: [b.x, b.y + y, b.z] });
}
export function become(g: Game, b: Band, to: GroupState) {
  if (b.state === to) return;
  b.state = to;
  b.since = g.s.time;
  counter(g.s, `group/${b.kind}/${to}`);
  if (to === 'striking') b.strikes++;
  if (to !== 'broken') say(g, b, `group/${b.kind}/${to}`);
}
export const age = (g: Game, b: Band) => g.s.time - b.since;

/** Drops a man from the list. He is his own master again. */
export function release(g: Game, b: Band, n: number) {
  const i = b.men[n];
  if (g.s.army.view.id[i] === b.ids[n]) bandOf(g)[i] = 0;
  b.men.splice(n, 1);
  b.ids.splice(n, 1);
  b.parts.splice(n, 1);
}
/** Fear from one cause. The cause that takes the last of it is why they broke. */
export function shake(g: Game, b: Band, amount: number, why: Why) {
  if (b.state === 'broken' || b.nerve <= 0) return;
  b.nerve -= amount;
  if (b.nerve <= 0) b.why = why;
}
/**
 * Over. All of them see it at once: most turn, throw away their shields and run, some of them past the player,
 * a few stand and look about, and the rest come at him alone. `run` and `stand` are shares of a hundred.
 */
export function shatter(g: Game, b: Band, why: Why, flee = 62, stand = 22) {
  const s = g.s,
    a = s.army,
    v = a.view,
    q = quarry(g, b),
    own = bandOf(g);
  b.why = why;
  become(g, b, 'broken');
  counter(s, `group/${b.kind}/broken/${why}`);
  say(g, b, `group/${b.kind}/broken/${why}`);
  // Nobody has been beaten. They only stop walking in step.
  const quiet = why === 'ground' || why === 'spent' || why === 'alone';
  if (!quiet) say(g, b, 'crowd/scatter/group');
  let past = 0;
  for (let n = 0; n < b.men.length; n++) {
    const i = b.men[n];
    if (v.id[i] !== b.ids[n]) continue;
    own[i] = 0;
    if (!(a.hp[i] > 0)) continue;
    a.steady[i] = 0;
    a.slotUntil[i] = 0;
    a.morale[i] = Math.max(a.morale[i], 45);
    if (quiet) continue;
    const roll = hash(g, i, 41 + b.id) % 100;
    if (q) {
      a.sourceX[i] = q.p.position[0];
      a.sourceZ[i] = q.p.position[2];
    }
    a.roused[i] = 1;
    if (v.flags[i] & 8 || v.unit[i] === U.dog) {
      a.morale[i] = 4;
      a.panic[i] = 210 + (roll % 60);
      a.wind[i] = 0;
    } else if (roll < flee) {
      a.morale[i] = 4;
      run(g, i, 220 + ((roll * 7) % 110));
      // One in four has lost his head so far that he runs past him, close enough to touch.
      if (q && q.d < 24 && past * 4 <= n) {
        const side = (n & 1 ? 1 : -1) * (2.2 + (roll % 3) * 0.7),
          x = q.p.position[0] + (q.dx / Math.max(1, q.d)) * 13 + (q.dz / Math.max(1, q.d)) * side,
          z = q.p.position[2] + (q.dz / Math.max(1, q.d)) * 13 - (q.dx / Math.max(1, q.d)) * side;
        if (!g.world.covered(v.x[i], v.y[i] + 1, v.z[i], x, v.y[i] + 1, z)) {
          a.fleeX[i] = x;
          a.fleeZ[i] = z;
          a.detour[i] = 0;
          past++;
        }
      }
    } else if (roll < flee + stand) {
      a.morale[i] = 24;
      hold(g, i, v.shield[i] ? HOLD.shield : HOLD.pray, 50 + (roll % 40));
    } else {
      a.morale[i] = 95;
      a.rage[i] = 150;
    }
  }
}

/** Who has fallen, been kicked out or gone his own way since the last tick, and what that did to the others. */
export function muster(g: Game, b: Band, worth: (n: number) => number) {
  const s = g.s,
    a = s.army,
    v = a.view,
    own = bandOf(g),
    f = [-Math.sin(b.yaw), -Math.cos(b.yaw)];
  // Half of them down breaks any group, wherever the shots came from.
  const one = 100 / Math.max(2, 0.55 * b.of);
  // What fell on them at the very end of the last tick has left no word. Two at once is a blast.
  let gone = 0;
  for (let n = 0; n < b.men.length; n++) if (v.id[b.men[n]] === b.ids[n] && a.hp[b.men[n]] <= 0) gone++;
  for (let n = b.men.length - 1; n >= 0; n--) {
    const i = b.men[n];
    if (v.id[i] === b.ids[n] && a.hp[i] > 0 && !a.thrown[i]) {
      if (a.burn[i] && s.time % 15 === 0) shake(g, b, 5, 'fire');
      // Stars before his eyes, a phone ringing, somebody holding on to him: out for now, not for good.
      if (a.call[i] || a.climb[i] > 0 || v.pose[i] || a.deck[i]) {
        if (b.state !== 'forming') release(g, b, n);
        continue;
      }
      // Alone each of them would jump at every shot. Together they do not.
      a.steady[i] = s.time + 3;
      a.startle[i] = a.shaken[i] = a.hold[i] = a.cast[i] = a.press[i] = a.pressKind[i] = a.rage[i] = 0;
      a.flinch[i] = a.coast[i] = 0;
      if (a.panic[i]) a.panic[i] = 0;
      if (a.morale[i] < 40) a.morale[i] = 40;
      continue;
    }
    const same = v.id[i] === b.ids[n];
    let cost = one * worth(n),
      why: Why = 'losses';
    if (same && a.thrown[i]) {
      why = 'kick';
      cost = Math.max(cost, 30);
    } else {
      const e = g.events.find((e) => e.type === 'soldierDeath' && e.soldier === b.ids[n]);
      if (e?.type === 'soldierDeath') {
        const from = e.impulse[0] * f[0] + e.impulse[2] * f[1],
          far = Math.hypot(e.impulse[0], e.impulse[2]);
        if (e.cause === 'blast') {
          why = 'blast';
          cost = Math.max(cost * 1.7, 34);
        } else if (e.cause === 'vehicle') {
          why = 'car';
          cost = Math.max(cost * 1.7, 34);
        } else if (e.cause === 'fire') {
          why = 'fire';
          cost *= 1.3;
        } else if (far > 0.1 && from > -0.3 * far) {
          // Struck from the side or from behind.
          why = 'flank';
          cost *= 1.4;
        }
      } else if (gone > 1) {
        why = 'blast';
        cost = Math.max(cost * 1.7, 34);
      }
    }
    if (b.state === 'open') cost *= 1.35;
    if (same) own[i] = 0;
    b.men.splice(n, 1);
    b.ids.splice(n, 1);
    b.parts.splice(n, 1);
    if (b.state !== 'forming' || cost > 40) shake(g, b, cost, why);
  }
  for (const e of g.events)
    if (e.type === 'explosion') {
      const d = Math.hypot(e.position[0] - b.x, e.position[2] - b.z);
      if (d < e.radius + 3) shake(g, b, 22, 'blast');
    }
}

/** One step of the whole front towards somebody, by the way a man on foot would take. False when there is none. */
export function march(g: Game, b: Band, q: Quarry, step: number) {
  const w = g.world,
    [x, y, z] = q.p.position;
  let dx = q.dx,
    dz = q.dz;
  if ((w.boxes.length || w.lot) && (Math.abs(y - b.y) > 0.9 || w.covered(b.x, b.y + 0.5, b.z, x, y + 0.5, z))) {
    const flow = g.crowd.flows[q.k];
    let to = -1;
    if (q.d < 31) {
      flow.update(w, x, y, z);
      to = flow.next(b.x, b.z, w, b.y);
      if (to >= 0) {
        dx = flow.tx(to) - b.x;
        dz = flow.tz(to) - b.z;
      }
    }
    if (to < 0 && g.land) {
      const from = g.land.near([b.x, b.y, b.z], 2),
        field = g.crowd.far(g.land, q.k, g.s.acts.wide[q.k] ?? -1);
      if (from >= 0 && field.cost[from] > 0) {
        to = field.parent[from];
        dx = g.land.x[to] - b.x;
        dz = g.land.z[to] - b.z;
      }
    }
    if (to < 0) return false;
  }
  const far = Math.max(0.01, Math.hypot(dx, dz)),
    X = b.x + (dx / far) * Math.min(step, far),
    Z = b.z + (dz / far) * Math.min(step, far);
  return shift(g, b, X, Z);
}
/** Ticks for which it has got nowhere. Shuffling to and fro in front of a corner is nowhere. */
export function idle(g: Game, b: Band) {
  if (b.state !== 'coming' || Math.hypot(b.x - b.wasX, b.z - b.wasZ) > 1.3) {
    b.wasX = b.x;
    b.wasZ = b.z;
    b.moved = g.s.time;
  }
  return g.s.time - b.moved;
}
/** Moves the middle of the front if a man could stand there. */
export function shift(g: Game, b: Band, X: number, Z: number) {
  const w = g.world,
    Y = w.groundHeight(X, Z, b.y + 0.5);
  if (Math.abs(Y - b.y) > 0.6 || w.blocked(X, Y, Z, 0.28, 1.6)) return false;
  b.x = X;
  b.y = Y;
  b.z = Z;
  return true;
}
/** Level ground to the left and right of the middle, at most `best` metres together. Narrow places push the middle aside. */
export function measure(g: Game, b: Band, best: number) {
  const w = g.world;
  if (!w.boxes.length && !w.ground && !w.lot) return (b.room = best);
  const rx = Math.cos(b.yaw),
    rz = -Math.sin(b.yaw),
    free = (side: number) => {
      let y = b.y;
      for (let r = 0.4; r <= best; r += 0.4) {
        const x = b.x + rx * r * side,
          z = b.z + rz * r * side,
          Y = w.groundHeight(x, z, y + 0.45);
        if (Math.abs(Y - y) > 0.4 || w.blocked(x, Y, z, 0.22, 1.5) || w.waterHeight(x, z) > Y + 0.5) return r - 0.4;
        y = Y;
      }
      return best;
    };
  const left = free(-1),
    right = free(1),
    half = best / 2;
  b.room = Math.min(best, left + right);
  const lean = left < half && right > left ? Math.min(right - left, half - left) / 2 : right < half && left > right ? -Math.min(left - right, half - right) / 2 : 0;
  if (Math.abs(lean) > 0.15) shift(g, b, b.x + rx * lean * 0.5, b.z + rz * lean * 0.5);
  return b.room;
}
/** Steps between it and him: nobody carries a wall up a staircase. */
export function stairs(g: Game, b: Band, ahead = 1.6) {
  const w = g.world;
  if (!w.boxes.length && !w.ground) return false;
  const f = [-Math.sin(b.yaw), -Math.cos(b.yaw)];
  let y = b.y;
  for (let r = 0.4; r <= ahead; r += 0.4) {
    const Y = w.groundHeight(b.x + f[0] * r, b.z + f[1] * r, y + 0.5);
    if (Math.abs(Y - y) > 0.55) return true;
    y = Y;
  }
  return Math.abs(y - b.y) > ahead * 0.42;
}
export function turn(b: Band, q: Quarry, most: number) {
  b.yaw = wrap(b.yaw + Math.max(-most, Math.min(most, wrap(Math.atan2(-q.dx, -q.dz) - b.yaw))));
}
/** Somewhere in front of the middle (`ahead`) and to its right. */
export const spot = (b: Band, right: number, ahead: number): [number, number] => [
  b.x + Math.cos(b.yaw) * right - Math.sin(b.yaw) * ahead,
  b.z - Math.sin(b.yaw) * right - Math.cos(b.yaw) * ahead,
];
/** Men by their part, sorted from the left of the front to its right, so that nobody has to cross the line. */
export function line(g: Game, b: Band, part: number) {
  const v = g.s.army.view,
    c = Math.cos(b.yaw),
    s = Math.sin(b.yaw),
    out: number[] = [];
  for (let n = 0; n < b.men.length; n++) if (b.parts[n] === part) out.push(b.men[n]);
  const at = (i: number) => (v.x[i] - b.x) * c - (v.z[i] - b.z) * s;
  // Neighbours less than half a pace apart keep their order, or they would swap places for ever.
  return out.sort((i, j) => (Math.abs(at(i) - at(j)) < 0.3 ? i - j : at(i) - at(j)));
}

const ASIDE = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9];
/** One step towards a place. False when nothing in that direction lets him through. */
function walk(g: Game, i: number, X: number, Z: number, pace: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    c = g.crowd,
    rider = (b.flags[i] & 8) > 0,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  let dx = X - x,
    dz = Z - z;
  const far = Math.hypot(dx, dz),
    step = Math.min(far, pace * TICK * (b.water[i] && b.water[i] !== 4 ? 0.52 : 1));
  if (step < 0.004) return true;
  dx /= far;
  dz /= far;
  // A little air between shoulders, unless he is almost where he belongs.
  if (far > 0.9) {
    c.avoid(a, i, x, z, rider ? 1.5 : 0.62);
    dx += Math.max(-0.8, Math.min(0.8, c.dx * 1.6));
    dz += Math.max(-0.8, Math.min(0.8, c.dz * 1.6));
    const l = Math.max(0.2, Math.hypot(dx, dz));
    dx /= l;
    dz /= l;
  }
  const flat = !w.boxes.length && !w.ground && !w.lot && !g.s.vehicles.length && !w.course,
    wide = rider ? 0.42 : 0.28,
    tall = rider ? 2.5 : 1.66;
  for (const turn of ASIDE) {
    const s = Math.sin(turn),
      q = Math.cos(turn),
      u = x + (dx * q - dz * s) * step,
      v = z + (dx * s + dz * q) * step,
      floor = flat ? 0 : w.groundHeight(u, v, y + 0.42);
    if (!flat && (floor > y + 0.42 || w.blocked(u, Math.max(y, floor), v, wide, tall))) continue;
    b.x[i] = u;
    b.z[i] = v;
    if (floor < y - 0.42) {
      a.vy[i] -= 0.6;
      b.y[i] = Math.max(floor, y + a.vy[i] * TICK);
    } else {
      b.y[i] = floor;
      a.vy[i] = 0;
    }
    a.jam[i] = 0;
    return true;
  }
  a.jam[i]++;
  return false;
}

/** He draws back his arm. He strikes where the player stands now, so a step aside is enough. */
export function stab(g: Game, i: number, p: PlayerState, ticks: number, warn = false) {
  const a = g.s.army,
    b = a.view,
    [x, y, z] = p.position;
  a.wind[i] = a.windup[i] = ticks;
  a.target[i] = p.id;
  a.aimX[i] = x;
  a.aimY[i] = y + 1;
  a.aimZ[i] = z;
  a.hurl[i] = 0;
  b.phase[i] = 0;
  if (warn)
    g.events.push({ type: 'rangedWarning', soldier: b.id[i], player: p.id, unit: UNITS[b.unit[i]], position: [b.x[i], b.y[i] + 1.4, b.z[i]], ticks });
}
const reach: Record<number, [metres: number, damage: number, push: number]> = {
  [U.spearman]: [3.3, 25, 9],
  [U.manAtArms]: [1.9, 21, 9],
  [U.sergeant]: [1.8, 20, 7],
};
/** Blades of a line that the player has walked into. Not more of them at a time than anywhere else in the game. */
export function fence(g: Game, b: Band, men: readonly number[]) {
  const s = g.s,
    a = s.army,
    v = a.view,
    rule = rules(g);
  for (const p of s.players) {
    if (p.health <= 0 || p.vehicle !== null) continue;
    const guard = guardOf(g, p);
    if (s.time < guard.strike) continue;
    let busy = 0,
      best = -1,
      near = Infinity;
    for (const i of men) {
      if (a.wind[i]) busy++;
      if (a.wind[i] || a.delay[i] || a.stun[i]) continue;
      const dx = p.position[0] - v.x[i],
        dz = p.position[2] - v.z[i],
        d = Math.hypot(dx, dz);
      if (d > (reach[v.unit[i]]?.[0] ?? 1.7) || d >= near || Math.abs(p.position[1] - v.y[i]) > 1.2) continue;
      // Only what is in front of the line. Its back is its weak side.
      if (-dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw) < 0.25 * d) continue;
      near = d;
      best = i;
    }
    if (best < 0 || busy >= rule.melee) continue;
    guard.strike = s.time + rule.gap;
    stab(g, best, p, v.unit[best] === U.spearman ? 20 : 22);
  }
}

/** army.ts, for every man who belongs to a group, after everything that can happen to a body and before he thinks for himself. */
export function banded(g: Game, i: number) {
  if (!ordered[i]) return false;
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.flags[i] & 8 ? U.cavalry : b.unit[i];
  // Too far out of the way: he finds back to them by himself.
  if (a.jam[i] > 24 || a.detour[i]) return false;
  const x = b.x[i],
    z = b.z[i];
  if (a.wind[i]) {
    a.wind[i]--;
    b.phase[i] = 1 - a.wind[i] / Math.max(1, a.windup[i]);
    const ranged = u === U.crossbowman || u === U.longbowman;
    b.anim[i] = ranged ? A.shoot : u === U.spearman || u === U.hookman || u === U.cavalry ? A.thrust : A.attackHigh;
    const p = s.players[g.playerIndex(a.target[i])];
    if (!p) a.wind[i] = 0;
    else if (!a.wind[i]) {
      if (!ranged) blow(g, i, p);
      else {
        const arrow = u === U.longbowman;
        loose(g, i, [a.aimX[i], a.aimY[i], a.aimZ[i]], arrow ? 'arrow' : 'bolt', arrow ? 21 : 34);
        a.delay[i] = arrow ? 67 : 93;
      }
    }
    if (goalPace[i]) walk(g, i, goalX[i], goalZ[i], Math.min(goalPace[i], 1.2));
    b.yaw[i] += wrap(goalYaw[i] - b.yaw[i]) * 0.35;
    return true;
  }
  const far = Math.hypot(goalX[i] - x, goalZ[i] - z);
  if (far > 2.5 && (g.world.boxes.length || g.world.lot) && g.world.covered(x, b.y[i] + 0.5, z, goalX[i], b.y[i] + 0.5, goalZ[i])) return false;
  if (goalPace[i] && far > 0.05) walk(g, i, goalX[i], goalZ[i], goalPace[i]);
  const went = Math.hypot(b.x[i] - x, b.z[i] - z) / TICK,
    // Walking some way he looks where he goes. Otherwise his face stays with the front.
    yaw = far > 1.4 && went > 2.2 ? Math.atan2(x - b.x[i], z - b.z[i]) : goalYaw[i];
  b.yaw[i] += wrap(yaw - b.yaw[i]) * (u === U.cavalry ? 0.14 : 0.3);
  b.anim[i] =
    went < 0.25
      ? goalAnim[i]
      : u === U.cavalry
        ? went > 7
          ? A.mountedCharge
          : A.mounted
        : b.shield[i] && went < 2.6
          ? A.shieldWall
          : went > 3
            ? A.run
            : A.walk;
  b.phase[i] = (b.phase[i] + TICK * (went > 0.25 ? 0.65 + went * 0.22 : 0.8)) % 1;
  return true;
}
function blow(g: Game, i: number, p: PlayerState) {
  const a = g.s.army,
    b = a.view,
    [far, damage, push] = reach[b.unit[i]] ?? [1.7, 17, 6],
    [x, y, z] = [b.x[i], b.y[i], b.z[i]],
    q = p.position,
    px = q[0] - x,
    pz = q[2] - z,
    d = Math.hypot(px, pz),
    ax = a.aimX[i] - x,
    az = a.aimZ[i] - z,
    al = Math.max(0.05, Math.hypot(ax, az));
  a.delay[i] = 29 + (b.look[i] % 14);
  if (d > far + 0.22 || Math.abs(y - q[1]) > 1.8) return;
  if (d > 0.6 && (px * ax + pz * az < 0 || Math.abs(px * az - pz * ax) / al > 0.85)) return;
  if (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) return;
  if (g.world.covered(x, y + 1.42, z, q[0], q[1] + 1, q[2])) return;
  hurt(g, p, damage, [x, y + 1.42, z], false, true);
  knock(p, px, pz, push);
}
/** A bolt or an arrow on its way. lift: seconds in the air for an arrow that comes from above. */
export function loose(g: Game, i: number, at: Vec3, kind: 'bolt' | 'arrow', damage: number, lift = 0) {
  const b = g.s.army.view,
    o: Vec3 = [b.x[i], b.y[i] + 1.42, b.z[i]],
    dx = at[0] - o[0],
    dz = at[2] - o[2],
    d = Math.hypot(dx, dz),
    t = kind === 'arrow' ? Math.max(0.95, lift || d / 23) : Math.max(0.12, d / 47);
  launch(g, kind, o, [dx / t, (at[1] - o[1]) / t + 4.905 * t, dz / t], true, damage, 9.81, undefined, 0, 210, b.id[i]);
}
export function clearOrders(b: Band) {
  for (const i of b.men) ordered[i] = 0;
}
export type Kind = {
  id: GroupId;
  /** Gives everybody his part. */
  start(g: Game, b: Band): void;
  tick(g: Game, b: Band, q: Quarry): void;
  /** How much one man counts for the others. 1 by default. */
  worth?(g: Game, b: Band, n: number): number;
  /** Of a hundred, how many run and how many stand when it is over. */
  after?: [flee: number, stand: number];
};

import { strike } from '../shared/movement.ts';
import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { anim as A, unit as U, counter } from './state.ts';
import { standoff } from './space.ts';
import { contact, reel, shoved } from './body.ts';
import { hurt } from './combat.ts';
import { herdBodies } from './herd.ts';
import { mayControl, reach, spared } from './control.ts';
import { gait } from '../shared/gait.ts';
import { heed, LEAN, nudge } from '../shared/stride.ts';

// Being surrounded is frightening because of what the others do, not because
// of how fast health disappears. A few men strike. The rest close the ring, take
// the way out, shove, grab and shout.

/** melee and ranged: men winding up at one player at once. gap and shots: ticks between two starts.
 * tell: how long every warning lasts. The same wounds on every level: hard asks for better decisions, it does not hit harder. */
export const RULES = {
  easy: { melee: 1, ranged: 1, perSecond: 45, gap: 38, shots: 110, tell: 1.4 },
  regular: { melee: 2, ranged: 1, perSecond: 45, gap: 27, shots: 70, tell: 1 },
  hard: { melee: 3, ranged: 1, perSecond: 45, gap: 16, shots: 42, tell: 0.7 },
} as const;
export type Difficulty = keyof typeof RULES;
export const rules = (g: Game) => RULES[g.s.difficulty];
/** A warning of this many ticks on this level. Never under 0.35 s. */
export const warned = (g: Game, ticks: number) => Math.max(11, Math.round(ticks * rules(g).tell)) + heed();

/** Trial: the number of men who may raise a weapon at one player at once grows with the time nobody has touched him in a fight. */
const OPENS = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.KOM_PRESS === '1';
/** Ticks in a fight without a scratch until a third man may strike, and until a second archer may shoot. */
const THIRD = 1800, SECOND = 2700;
/** The rules for one player. The warnings and the wounds stay what they are. Two blows may begin closer together, or a third man would never get his turn. */
export function rulesFor(g: Game, p: PlayerState) {
  const r = rules(g), m = g.s.guards[p.id], c = g.s.controls[p.id], open = m?.open ?? 0;
  // Held, or with a net or a hook on its way to him: nothing on top of that.
  return open && !m.held && !(c && g.s.time < c.until) ? { ...r, melee: r.melee + 1, gap: Math.round(r.gap * 0.67), ...(open > 1 && { ranged: r.ranged + 1, shots: Math.round(r.shots * 0.5) }) } : r;
}
/** Two blows at an opened player never begin closer together than this, however much is taken off elsewhere. */
export const FLOOR = 16, NEXT_SHOT = 20;
export const isOpen = (g: Game, p: PlayerState) => (g.s.guards[p.id]?.open ?? 0) > 0;
/** The second archer stands in front of him too, and at least 50 degrees away from the first. */
export function crossfire(g: Game, p: PlayerState, i: number) {
  const { army: a } = g.s, b = a.view, [px, , pz] = p.position;
  if (behind(p, b.x[i], b.z[i])) return false;
  const mine = Math.atan2(b.x[i] - px, b.z[i] - pz);
  for (let n = 0; n < g.crowd.count; n++) {
    const j = g.crowd.index[n];
    if (j === i || !(a.hp[j] > 0) || !a.wind[j] || a.target[j] !== p.id || g.crowd.distance[j] < 3) continue;
    const other = Math.atan2(b.x[j] - px, b.z[j] - pz) - mine;
    if (behind(p, b.x[j], b.z[j]) || Math.cos(other) > 0.643) return false;
  }
  return true;
}
/** Every sixth tick, for a player with men around him who are after him. */
export function clean(g: Game, p: PlayerState, engaged: boolean) {
  if (!OPENS) return;
  const m = guardOf(g, p);
  if (p.health < 50 || g.s.acts.retries || g.s.difficulty === 'easy') m.open = m.clean = 0;
  else if (engaged) {
    m.clean = (m.clean ?? 0) + 6;
    if (m.clean >= THIRD) m.open = Math.max(m.open ?? 0, m.clean >= SECOND ? 2 : 1);
  }
}
export interface Guard {
  /** Ticks without a scratch in a fight, and what that has opened: 1 a third man, 2 a second archer too. */
  clean?: number;
  open?: number;
  /** Tick and amount of every counted wound of the last second. */
  log: number[];
  /** No melee start, shove or grab before these ticks. */
  strike: number;
  shot: number;
  shove: number;
  grab: number;
  /** Soldier index + 1 of the man who has hold of the player. */
  held: number;
  until: number;
  /** No new shield wall against him before this tick. */
  wall: number;
  /** The last tick at which something frightened those around him, and by how many metres it drives them back. See space.ts. */
  scared?: number;
  fear?: number;
  /** How many stand packed in front of him, the way he wants to go. */
  mass?: number;
}
export function guardOf(g: Game, p: PlayerState): Guard {
  return (g.s.guards[p.id] ??= { log: [], strike: 0, shot: 0, shove: 0, grab: 0, held: 0, until: 0, wall: 0 });
}
const SHOVE = 1,
  GRAB = 2,
  TELL = 14,
  // The cry of a man behind you, before his ordinary wind-up starts.
  CRY = 11;
export { CRY };

/** How much of a wound counts. The rest was a glancing blow. Falls, blasts and vehicles do not ask. */
export function spare(g: Game, p: PlayerState, amount: number) {
  const log = guardOf(g, p).log,
    now = g.s.time;
  let sum = 0;
  while (log.length && log[0] <= now - 30) log.splice(0, 2);
  for (let i = 1; i < log.length; i += 2) sum += log[i];
  amount = Math.max(0, Math.min(amount, rules(g).perSecond - sum));
  if (amount) log.push(now, amount);
  return amount;
}

/** Throws a player's body about. Walls still stop it. */
export function knock(p: PlayerState, dx: number, dz: number, speed: number, lift = 0) {
  if (p.vehicle !== null || p.health <= 0) return;
  const d = Math.max(0.01, Math.hypot(dx, dz));
  strike(p, p.velocity[0] + (dx / d) * speed, p.velocity[2] + (dz / d) * speed);
  if (lift && !p.swimming) p.velocity[1] = Math.max(p.velocity[1], lift);
}

/** Is this place outside what the player can see? */
export function behind(p: PlayerState, x: number, z: number) {
  const dx = x - p.position[0],
    dz = z - p.position[2];
  return -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < 0.2 * Math.hypot(dx, dz);
}

// How many bodies it takes until he hardly gets on. A gap is open for a moment. Somebody who needs half a second to get going would never be
// through it, so now more of them are needed, and as many as before get out by running: 9 of 14 (tests/sim/fights.ts, breakout).
const TIGHT = () => (gait.on ? 2.6 : 1.7),
  DEEP = () => (gait.on ? 13 : 6);
const SECTORS = 12,
  WEDGE = (Math.PI * 2) / SECTORS;
const ring = new Uint8Array(4 * SECTORS),
  rank = new Uint8Array(4),
  exit = new Int8Array(4),
  // Where a player's feet want to take him, or zero.
  goalX = new Float32Array(4),
  goalZ = new Float32Array(4);
const sectorOf = (x: number, z: number) => Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 1) * SECTORS) % SECTORS;
const press = new Float32Array(4 * 8),
  pushX = new Float32Array(4),
  pushZ = new Float32Array(4);
const at = (k: number, s: number) => ring[k * SECTORS + ((s + SECTORS) % SECTORS)];

/** The way his feet want to take him, or nothing. */
export const heading = (k: number) => [goalX[k], goalZ[k]] as const;
/** After select: who stands where around each player, and what their bodies do to him. */
export function crowdTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd;
  ring.fill(0);
  rank.fill(0);
  press.fill(0);
  pushX.fill(0);
  pushZ.fill(0);
  for (let k = 0; k < s.players.length; k++) {
    const f = s.kit[k].frame,
      yaw = s.players[k].yaw,
      x = f.moveX * Math.cos(yaw) - f.moveY * Math.sin(yaw),
      z = -f.moveX * Math.sin(yaw) - f.moveY * Math.cos(yaw),
      l = Math.hypot(x, z);
    goalX[k] = l > 0.2 ? x / l : 0;
    goalZ[k] = l > 0.2 ? z / l : 0;
  }
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i];
    // Nearest first, in half-metre bins.
    if (d > 6.5) break;
    if (!a.hp[i] || a.passive[i] || a.panic[i] || b.engine[i]) continue;
    const k = c.near[i],
      p = s.players[k],
      dx = b.x[i] - p.position[0],
      dz = b.z[i] - p.position[2];
    if (Math.abs(b.y[i] - p.position[1]) > 1.2) continue;
    if (d < 4.5) ring[k * SECTORS + sectorOf(dx, dz)]++;
    const v = p.velocity,
      speed = Math.hypot(v[0], v[2]);
    if (d > 1.15 || p.vehicle !== null) continue;
    const action = p.motion?.action;
    if ((action === 'dive' || action === 'slide') && speed > 5) {
      if (dx * v[0] + dz * v[2] < 0.25 * d * speed) continue;
      // Throwing yourself at them is the answer to being closed in.
      if (a.stun[i] || b.unit[i] === U.porter || b.unit[i] === U.boss || b.flags[i] & 8) continue;
      a.stun[i] = 13;
      a.wind[i] = a.press[i] = 0;
      a.vx[i] = v[0] * 0.55;
      a.vz[i] = v[2] * 0.55;
      contact(g, i, { what: 'shove', cause: 'body', push: [a.vx[i], 0, a.vz[i]], ticks: 13, metres: reel(speed * 0.55, 13) });
      counter(s, 'press/bowled');
    } else if (!a.stun[i] && b.unit[i] !== U.dog) {
      // His body closes the direction he stands in, and half of those beside it.
      const heavy = b.unit[i] === U.porter || b.unit[i] === U.knight || b.shield[i] ? 1.4 : 1,
        o = Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) & 7;
      press[k * 8 + o] += heavy;
      press[k * 8 + ((o + 1) & 7)] += heavy * 0.5;
      press[k * 8 + ((o + 7) & 7)] += heavy * 0.5;
      pushX[k] -= dx / Math.max(0.3, d);
      pushZ[k] -= dz / Math.max(0.3, d);
    }
  }
  herdBodies(g, (k, dx, dz, d) => {
    const o = Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) & 7;
    press[k * 8 + o] += 1;
    press[k * 8 + ((o + 1) & 7)] += 0.5;
    press[k * 8 + ((o + 7) & 7)] += 0.5;
    pushX[k] -= dx / Math.max(0.3, d);
    pushZ[k] -= dz / Math.max(0.3, d);
  });
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      m = guardOf(g, p),
      v = p.velocity;
    let crush = 0,
      bodies = 0;
    for (let o = 0; o < 8; o++) {
      const n = press[k * 8 + o];
      if (n >= 0.9) bodies++;
      // Bodies slow him down to a crawl, and never stop him. Only arms round his neck do that.
      // Against people in flight nobody gets on at all.
      crush |= (n < 0.9 ? 0 : p.swept ? (n < 1.9 ? 1 : n < 2.8 ? 2 : 3) : n < TIGHT() ? 1 : 2) << (o * 2);
    }
    if ((m.mass ?? 0) > 3 && (goalX[k] || goalZ[k])) {
      const to = Math.round(Math.atan2(goalX[k], goalZ[k]) / (Math.PI / 4)) & 7,
        slow = m.mass! > DEEP() ? 2 : 1;
      for (const o of [to, (to + 1) & 7, (to + 7) & 7]) if (((crush >> (o * 2)) & 3) < slow) crush = (crush & ~(3 << (o * 2))) | (slow << (o * 2));
    }
    if (m.held) {
      const i = m.held - 1,
        action = p.motion?.action;
      const free =
        s.time >= m.until ||
        !a.hp[i] ||
        a.stun[i] ||
        a.panic[i] ||
        p.health <= 0 ||
        p.vehicle !== null ||
        action === 'dive' ||
        Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]) > 1.7;
      if (free) {
        m.held = 0;
        m.grab = s.time + 165;
        a.delay[i] = Math.max(a.delay[i], 30);
      } else {
        // An arm round his neck: hardly a step in any direction.
        for (let o = 0; o < 8; o++) if (((crush >> (o * 2)) & 3) < 2) crush = (crush & ~(3 << (o * 2))) | (2 << (o * 2));
      }
    }
    const free = p.vehicle !== null || p.health <= 0 || p.swimming || p.motion?.action === 'ladder';
    if (crush && !free) p.crush = crush;
    else delete p.crush;
    // Wedged between six or more, he goes where the crowd goes. It leans to and fro.
    if (bodies >= 5 && !free && !p.motion?.ticks) {
      const lean = s.time * 0.045 + p.id * 2;
      const hard = LEAN();
      v[0] += (Math.max(-1, Math.min(1, pushX[k] * 0.4)) * 0.45 + Math.sin(lean) * 0.55) * hard;
      v[2] += (Math.max(-1, Math.min(1, pushZ[k] * 0.4)) * 0.45 + Math.cos(lean * 0.8) * 0.55) * hard;
    }
    // The way he is going, or else the widest gap.
    exit[k] = 0;
    if (goalX[k] || goalZ[k]) exit[k] = sectorOf(goalX[k], goalZ[k]);
    else {
      let least = 99;
      for (let j = 0; j < SECTORS; j++) {
        const sum = at(k, j - 1) + at(k, j) * 2 + at(k, j + 1);
        if (sum < least) {
          least = sum;
          exit[k] = j;
        }
      }
    }
  }
}

/** Where a man without his turn stands: in the ring, moving to where it is thinnest. */
export function station(g: Game, i: number, k: number, q: Vec3, out: { x: number; z: number; pace: number }) {
  const s = g.s,
    a = s.army,
    b = a.view,
    x = b.x[i] - q[0],
    z = b.z[i] - q[2],
    look = b.look[i],
    here = sectorOf(x, z),
    place = rank[k]++,
    long = b.unit[i] === U.spearman;
  // Shortest way round to the gap, in sectors.
  let way = ((exit[k] - here + SECTORS + SECTORS / 2) % SECTORS) - SECTORS / 2,
    turn = 0;
  if (at(k, exit[k]) < 3 && way && at(k, here) > 1 && (look + i) % 3) turn = Math.sign(way);
  else if (at(k, here) > 1) {
    const l = at(k, here - 1),
      r = at(k, here + 1);
    if (Math.min(l, r) + 1 < at(k, here)) turn = l < r ? -1 : r < l ? 1 : i & 1 ? 1 : -1;
  }
  // He makes a run for it. Those in front step into his way, shoulder to shoulder.
  const gx = goalX[k],
    gz = goalZ[k],
    far = Math.hypot(x, z);
  if ((gx || gz) && x * gx + z * gz > far * 0.3 && far < 4.2) {
    const across = -x * gz + z * gx,
      width = Math.max(-1.1, Math.min(1.1, across * 0.45)),
      depth = 1.7 + (place >> 3) * 0.55;
    out.x = gx * depth - gz * width - x;
    out.z = gz * depth + gx * width - z;
    out.pace = Math.min(5.2, 1 + Math.hypot(out.x, out.z) * 4);
    return;
  }
  // As close as they dare. See space.ts.
  const radius = Math.max(standoff(g, k, i, x, z), long ? 2.6 : 0) + 0.05 + (place >> 3) * 0.8;
  const angle = Math.atan2(x, z) + (turn * WEDGE * 0.8);
  out.x = Math.sin(angle) * radius - x;
  out.z = Math.cos(angle) * radius - z;
  const off = Math.hypot(out.x, out.z);
  out.pace = off < 0.2 ? 0 : turn ? 3.5 : Math.min(3.4, 1.3 + off * 1.6);
}

/** Starts a shove or a grab if the moment is right. */
export function crowdIn(g: Game, i: number, p: PlayerState, d: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.unit[i];
  if (d > 1.95 || a.delay[i] || p.vehicle !== null || p.health <= 0 || u === U.dog || u === U.cavalry || b.flags[i] & 8 || a.boss[i]) return false;
  const m = guardOf(g, p);
  let kind = 0;
  if (s.time >= m.grab && !m.held && mayControl(g, p, i) && !b.shield[i] && u !== U.spearman && d < 1.7 && (goalX[g.playerIndex(p.id)] || goalZ[g.playerIndex(p.id)] || behind(p, b.x[i], b.z[i]))) {
    kind = GRAB;
    m.grab = s.time + 120;
  } else if (s.time >= m.shove && !spared(g, p, i) && (b.shield[i] || b.look[i] % 3 === 0)) {
    kind = SHOVE;
    m.shove = s.time + 48;
  }
  if (!kind || g.world.covered(b.x[i], b.y[i] + 1, b.z[i], p.position[0], p.position[1] + 1, p.position[2])) return false;
  a.press[i] = warned(g, TELL);
  if (kind === GRAB) reach(g, p, i, a.press[i]);
  a.pressKind[i] = kind;
  a.target[i] = p.id;
  return true;
}
/** Runs a shove or grab. True while that is all he does. */
export function pressing(g: Game, i: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    k = g.playerIndex(a.target[i]),
    p = s.players[k];
  if (!p || p.health <= 0) {
    a.press[i] = 0;
    return false;
  }
  const dx = p.position[0] - b.x[i],
    dz = p.position[2] - b.z[i],
    d = Math.hypot(dx, dz),
    grab = a.pressKind[i] === GRAB,
    m = guardOf(g, p);
  b.yaw[i] = Math.atan2(-dx, -dz);
  if (m.held === i + 1) {
    // He hangs on, half a step behind.
    const step = Math.min(0.26, Math.max(0, d - 0.72)) / Math.max(0.01, d),
      x = b.x[i] + dx * step,
      z = b.z[i] + dz * step,
      y = g.world.groundHeight(x, z, b.y[i] + 0.4);
    if (Math.abs(y - b.y[i]) < 0.5 && !g.world.blocked(x, y, z, 0.28, 1.66)) {
      b.x[i] = x;
      b.y[i] = y;
      b.z[i] = z;
    }
    b.anim[i] = A.carry;
    return true;
  }
  if (!a.press[i]) return false;
  b.anim[i] = grab ? A.grab : A.shove;
  b.phase[i] = 1 - a.press[i] / warned(g, TELL);
  if (--a.press[i]) return true;
  a.delay[i] = 26 + (b.look[i] % 20);
  if (d > (grab ? 1.6 : 2.15) || p.stance === 'dive' || Math.abs(b.y[i] - p.position[1]) > 1) {
    counter(s, 'press/missed');
    return true;
  }
  if (grab) {
    m.held = i + 1;
    m.until = s.time + 42;
    counter(s, 'press/grab');
  } else {
    knock(p, dx, dz, nudge(b.shield[i] ? 12 : 9));
    // With his back to a flight of stairs this throws him.
    shoved(g, p, i, dx, dz, b.shield[i] ? 12 : 9, true);
    hurt(g, p, 3, [b.x[i], b.y[i] + 1.4, b.z[i]], false, true);
    counter(s, 'press/shove');
  }
  return true;
}

const ROOM = 0.46,
  APART = [0, 1.2, -1.2];
/** Two men never share one place, whatever they are doing. Eases them apart, never through a wall. */
export function unstack(g: Game) {
  const a = g.s.army,
    b = a.view,
    c = g.crowd,
    w = g.world;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n];
    if (c.distance[i] > 45) break;
    if (c.distance[i] > 14 && (g.s.time + n) % 4) continue;
    if (!a.hp[i] || a.climb[i] || b.engine[i] || a.deck[i] || a.rail[i]) continue;
    const u = Math.floor(b.x[i]),
      v = Math.floor(b.z[i]);
    for (let m = u - 1; m <= u + 1; m++)
      for (let o = v - 1; o <= v + 1; o++) {
        let limit = 10;
        for (let j = c.buckets[c.hash(m, o)]; j >= 0 && limit--; j = c.links[j]) {
          if (j <= i || !a.hp[j] || a.climb[j] || b.engine[j] || a.rail[j] || Math.abs(b.y[i] - b.y[j]) > 1.2) continue;
          let dx = b.x[i] - b.x[j],
            dz = b.z[i] - b.z[j];
          const wide = ROOM + (b.flags[i] & 8 ? 0.35 : 0) + (b.flags[j] & 8 ? 0.35 : 0),
            d2 = dx * dx + dz * dz;
          if (d2 >= wide * wide) continue;
          const d = Math.sqrt(d2);
          if (d < 0.01) {
            // Exactly the same spot. Any direction will do, as long as it is always the same.
            dx = Math.sin(i * 2.4);
            dz = Math.cos(i * 2.4);
          }
          const step = Math.min(0.06, (wide - d) * 0.35) / Math.max(0.01, Math.hypot(dx, dz));
          for (const [k, s] of [[i, step], [j, -step]]) {
            // Straight apart, or past whatever is in the way there. Two horses in a place too tight for one: any way out.
            const tight = b.flags[k] & 8 && d < 0.3 && w.blocked(b.x[k], b.y[k], b.z[k], 0.42, 2.5);
            for (const turn of APART) {
              const x = b.x[k] + (dx * Math.cos(turn) + dz * Math.sin(turn)) * s,
                z = b.z[k] + (dz * Math.cos(turn) - dx * Math.sin(turn)) * s;
              if (w.boxes.length || w.ground || w.lot) {
                const y = w.groundHeight(x, z, b.y[k] + 0.4);
                if (Math.abs(y - b.y[k]) > 0.4 || (b.flags[k] & 8 && !tight ? w.blocked(x, y, z, 0.42, 2.5) : w.blocked(x, y, z, 0.28, 1.66))) continue;
                b.y[k] = y;
              }
              b.x[k] = x;
              b.z[k] = z;
              break;
            }
          }
        }
      }
  }
}

const cells = new Map<number, number>();
const TURNS = [0, 1.3, -1.3, 2.4, -2.4, Math.PI];
/** The next man in the same square, or -1. */
let chain = new Int32Array(0);
/** The same for men in poses: fleeing, walking somewhere, or stopped inside another patrol. Those who sit or work were placed with care. */
export function unstackPosed(g: Game) {
  if (g.s.time % 6) return;
  const a = g.s.army,
    b = a.view,
    w = g.world;
  if (chain.length < b.count) chain = new Int32Array(b.id.length);
  cells.clear();
  for (let i = 0; i < b.count; i++) {
    // A mass that presses mostly keeps itself apart (herd.ts, space.ts).
    if (!a.hp[i] || (a.herd[i] && b.anim[i] !== A.idle && g.s.time % 24) || a.boss[i] || a.deck[i] || b.engine[i] || (a.rail[i] && !b.pose[i] && b.anim[i] === A.walk) || a.climb[i]) continue;
    const u = Math.floor(b.x[i] / 0.7),
      v = Math.floor(b.z[i] / 0.7),
      // Not the stands, where they sit by the thousand and nobody moves.
      // Who walks or runs along a way has a lane of his own (lanes.ts). A herd in flight has not.
      room = b.pose[i] >= 6 ? (a.herd[i] ? 0.55 : 0) : 0.3;
    if (room)
      for (let m = u - 1; m <= u + 1; m++)
        for (let o = v - 1; o <= v + 1; o++)
          for (let j = cells.get(m * 65536 + o) ?? -1, n = 6; j >= 0 && n--; j = chain[j]) {
            if (Math.abs(b.y[i] - b.y[j]) > 1.2) continue;
            const dx = b.x[i] - b.x[j],
              dz = b.z[i] - b.z[j],
              d = Math.hypot(dx, dz);
            if (d >= room) continue;
            const away = d < 0.05 ? i * 2.4 : Math.atan2(dx, dz);
            // Straight apart, or in a corner or a doorway to one side, or past him. From the top of a rail also down.
            for (const turn of TURNS) {
              const x = b.x[i] + Math.sin(away + turn) * 0.2,
                z = b.z[i] + Math.cos(away + turn) * 0.2,
                y = w.groundHeight(x, z, b.y[i] + 0.4);
              if (y - b.y[i] > 0.4 || y - b.y[i] < -2 || (b.flags[i] & 8 ? w.blocked(x, y, z, 0.42, 2.5) : w.blocked(x, y, z, 0.28, 1.6))) continue;
              b.x[i] = x;
              // A man without a pose falls by himself.
              if (b.pose[i] || y > b.y[i] - 0.4) b.y[i] = y;
              b.z[i] = z;
              break;
            }
          }
    const key = u * 65536 + v;
    chain[i] = cells.get(key) ?? -1;
    cells.set(key, i);
  }
}

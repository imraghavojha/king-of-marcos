import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import { anim as A, counter, unit as U } from './state.ts';
import { EAGER, guardOf, heading, rules } from './pressure.ts';
import { contact, GONE, HAND, KNEE, reel } from './body.ts';

// Room round a player. A crowd is afraid of his gun: it closes in, but it stops at about 1.8 metres. Inside are
// only those who strike, grab or carry out an order right now, three or four at once. The others stand at the
// edge, shout, raise what they carry, step in and jump back. The edge is uneven and breathes. A shot or a blast
// makes it wider for two or three seconds, reloading pulls it in. Behind him, where the lens is, at most two men
// come closer than three and a half metres. Whoever runs into the edge makes them stumble out of his way.
//
// Not for riders, dogs, commanders, men in a plan (bands.ts), a shield wall that pushes, or a crowd in flight.

/** Ticks that a feint takes. */
const FEINT = 18;
const EDGE = 1.85,
  BEHIND = 3.65,
  REACH = 5,
  /** How close somebody comes who is about to strike. */
  CLOSE = 1.1,
  WIDTH = 0.44;
const who = new Int32Array(512),
  far = new Float64Array(512),
  order: number[] = [];

/** How far from this player the edge is in this direction. `x`, `z`: from the player to the man. */
export function edgeOf(g: Game, k: number, i: number, x: number, z: number) {
  const s = g.s,
    p = s.players[k],
    m = guardOf(g, p),
    look = s.army.view.look[i],
    angle = Math.atan2(x, z),
    t = s.time;
  let r = EDGE + 0.2 * Math.sin(angle * 3 + t * 0.021 + p.id * 2) + 0.13 * Math.sin(angle * 7 - t * 0.013) + 0.1 * Math.sin(t * 0.07) + ((look % 5) - 2) * 0.06;
  // He dares a step, and thinks better of it.
  if ((t + look * 31) % 230 < 15) r -= 0.5;
  const since = t - (m.scared ?? -999);
  if (since < 78) r += (m.fear ?? 0) * (1 - since / 78);
  else if (p.reloading) r -= 0.3;
  return r;
}
/** 1 straight behind him, -1 before his eyes. */
export const behindBy = (p: PlayerState, x: number, z: number) => (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / Math.max(0.05, Math.hypot(x, z));
/** Two back to back share one ring, so there is no back to leave open. */
function covered(g: Game, k: number) {
  const { players } = g.s,
    p = players[k];
  return players.some((o, j) => j !== k && o.health > 0 && o.vehicle === null && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 2.4 && behindBy(p, o.position[0] - p.position[0], o.position[2] - p.position[2]) > 0);
}
/** The same with the open side towards the lens. For men who decide where to stand. */
export function standoff(g: Game, k: number, i: number, x: number, z: number) {
  const r = edgeOf(g, k, i, x, z);
  return behindBy(g.s.players[k], x, z) > 0.35 && g.s.army.view.look[i] % 11 && !covered(g, k) ? Math.max(r, BEHIND + (g.s.army.view.look[i] % 4) * 0.12) : r;
}

export function shift(g: Game, i: number, x: number, z: number) {
  const b = g.s.army.view,
    w = g.world,
    X = b.x[i] + x,
    Z = b.z[i] + z;
  if (w.boxes.length || w.ground || w.lot || w.course) {
    const y = w.groundHeight(X, Z, b.y[i] + 0.41);
    if (Math.abs(y - b.y[i]) > 0.4 || w.blocked(X, y, Z, 0.28, 1.66)) return false;
    b.y[i] = y;
  }
  b.x[i] = X;
  b.z[i] = Z;
  return true;
}
const quiet = new Set<number>([A.idle, A.walk, A.run, A.brace, A.shieldWall, A.cheer, A.shout]);
/** What somebody does who would like to and does not dare. */
function menace(g: Game, i: number, x: number, z: number) {
  const b = g.s.army.view;
  // Whose ears still ring threatens nobody.
  if (!quiet.has(b.anim[i]) || g.s.army.deaf[i] > g.s.time) return;
  b.yaw[i] = Math.atan2(x, z);
  // The Lantern Brothers make no sound and no gesture.
  if (b.flags[i] >> 5 === 5) {
    b.anim[i] = A.idle;
    return;
  }
  const beat = (g.s.time + b.look[i] * 37) % 250,
    a = g.s.army,
    near = Math.hypot(x, z);
  // At arm's length while somebody else has his turn: he makes as if to strike, half a step in with his weapon up, and out again. No blow comes of it,
  // and it is over before one could: the weapon never leaves the upper half of its way.
  const feint = (g.s.time + b.look[i] * 53) % 96;
  if (near < 2.7 && feint < FEINT && b.unit[i] < U.pavise && !a.wind[i] && !a.press[i] && !(a.maimed[i] & HAND)) {
    const up = Math.sin((feint / FEINT) * Math.PI),
      step = feint < FEINT / 2 ? (near > 1.3 ? -0.03 : 0) : 0.03;
    b.anim[i] = b.shield[i] ? A.shove : b.unit[i] === U.spearman ? A.thrust : A.attackHigh;
    b.phase[i] = up * 0.3;
    shift(g, i, (x / near) * step, (z / near) * step);
    return;
  }
  b.anim[i] = beat < 46 ? A.shout : beat < 80 ? A.cheer : b.shield[i] ? A.shieldWall : A.brace;
}

/** After everybody has moved. */
export function spaceTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view;
  if (s.weaponsLowered || s.duel?.accepted) return;
  for (const e of g.events) {
    if (e.type !== 'shot' && e.type !== 'explosion') continue;
    for (const p of s.players) {
      const fear = e.type === 'shot' ? (e.shooter === p.id ? 0.75 : 0) : Math.hypot(e.position[0] - p.position[0], e.position[2] - p.position[2]) < 12 ? 1.6 : 0;
      if (!fear) continue;
      const m = guardOf(g, p);
      m.fear = s.time - (m.scared ?? -999) < 40 ? Math.max(fear, m.fear ?? 0) : fear;
      m.scared = s.time;
    }
  }
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      [px, py, pz] = p.position;
    if (p.health <= 0 || p.vehicle !== null || p.swimming) continue;
    let n = 0;
    for (let i = 0; i < b.count && n < 512; i++) {
      const x = b.x[i] - px,
        z = b.z[i] - pz;
      if (x > REACH || x < -REACH || z > REACH || z < -REACH || !(a.hp[i] > 0) || Math.abs(b.y[i] - py) > 1.3) continue;
      if (b.engine[i] || a.boss[i] || a.passive[i] || a.climb[i] || a.deck[i] || a.thrown[i] || a.rail[i] || a.cling[i] || b.flags[i] & 8 || b.unit[i] === U.dog) continue;
      // Of those in poses only a mass that presses.
      if (b.pose[i] && !(a.herd[i] && b.pose[i] === 3)) continue;
      const d = Math.hypot(x, z);
      if (d > REACH) continue;
      who[n] = i;
      far[n++] = d;
    }
    if (!n) continue;
    order.length = 0;
    for (let j = 0; j < n; j++) order.push(j);
    order.sort((u, v) => far[u] - far[v] || who[u] - who[v]);
    const m = guardOf(g, p),
      back = !covered(g, k),
      speed = Math.hypot(p.velocity[0], p.velocity[2]),
      [gx, gz] = heading(k),
      moves = gx !== 0 || gz !== 0;
    let inside = 0,
      mass = 0;
    for (const j of order) {
      const i = who[j];
      if (far[j] < 2.8 && moves && (b.x[i] - px) * gx + (b.z[i] - pz) * gz > 0.5 * far[j]) mass++;
      if (far[j] < 4 && (a.wind[i] || a.press[i] || m.held === i + 1)) inside++;
    }
    // In a packed mass he gets on step by step. pressure.ts makes that of it.
    m.mass = mass;
    // Whose turn is next may come closer, but not before it is.
    let next = s.time >= m.strike - 22 ? rules(g).melee + 1 - inside : 0,
      rear = 0;
    for (const j of order) {
      const i = who[j],
        d = far[j],
        x = b.x[i] - px,
        z = b.z[i] - pz,
        ux = d > 0.02 ? x / d : Math.sin(i * 2.4),
        uz = d > 0.02 ? z / d : Math.cos(i * 2.4),
        behind = back && behindBy(p, x, z) > 0.35;
      if (behind) rear++;
      if (a.wind[i] || a.press[i] || a.special[i] || a.maimed[i] & (KNEE | GONE) || m.held === i + 1 || a.band[i] || a.orders[i] || a.rage[i] || a.panic[i] || (a.slotUntil[i] > s.time && s.time % 780 > 400)) continue;
      const ahead = moves ? ux * gx + uz * gz : 0;
      let r = edgeOf(g, k, i, x, z),
        pace = 0.085;
      if (a.eager[i] >= EAGER && inside === 0 && d < 3 && !a.delay[i] && !a.stun[i] && !a.flinch[i]) r = CLOSE;
      else if (!a.herd[i] && next > 0 && !a.delay[i] && d < 3.6 && !a.stun[i] && !a.flinch[i] && a.deaf[i] <= s.time) {
        next--;
        r = CLOSE;
      }
      if (behind && rear > 2) {
        r = Math.max(r, BEHIND + (b.look[i] % 4) * 0.12);
        // Whom he has just run past hangs back, instead of being at his heels.
        if (moves) pace = 0.15;
      }
      if (ahead > 0.4) {
        // He comes at them. A few get out of his way as fast as he runs. Where they stand packed there is nowhere to go,
        // and he has to shoulder his way through: slowly, but he is never shut in.
        r = mass > 4 ? 0.95 : Math.max(r, EDGE + 0.35);
        // Iron and shields take their time.
        const heavy = b.unit[i] === U.knight || b.unit[i] === U.porter || b.shield[i] > 0;
        pace = mass > 4 ? 0.045 : heavy ? 0.055 : Math.min(0.2, Math.max(3, speed) / 34);
        if (speed > 1 && d < 1.2 && (s.time + i) % 5 === 0 && !a.stun[i] && !heavy) {
          if (a.herd[i]) {
            b.anim[i] = A.stagger;
            contact(g, i, { what: 'shove', cause: 'body', push: [p.velocity[0] * 0.5, 0, p.velocity[2] * 0.5] });
          }
          else {
            a.stun[i] = 7;
            a.vx[i] = p.velocity[0] * 0.35 + ux * 2;
            a.vz[i] = p.velocity[2] * 0.35 + uz * 2;
            contact(g, i, { what: 'shove', cause: 'body', push: [a.vx[i], 0, a.vz[i]], ticks: 7, metres: reel(Math.hypot(a.vx[i], a.vz[i]), 7) });
          }
          counter(s, 'space/shouldered');
        }
      }
      if (d < r) {
        const step = Math.min(pace, (r - d) * 0.3);
        let ox = ux,
          oz = uz;
        if (ahead > 0.4) {
          // To whichever side of his way he already stands on.
          const side = gx * uz - gz * ux > 0 ? 1 : -1;
          ox = ux * 0.45 - side * gz * 0.9;
          oz = uz * 0.45 + side * gx * 0.9;
          const l = Math.hypot(ox, oz) || 1;
          ox /= l;
          oz /= l;
        }
        if (!shift(g, i, ox * step, oz * step)) shift(g, i, uz * step * (i & 1 ? 1 : -1), -ux * step * (i & 1 ? 1 : -1));
        a.coast[i] = 0;
      }
      if (d < r + 0.5 && d < 4.4) menace(g, i, x, z);
    }
    // Those further out make room for those who had to step back.
    if ((s.time + k) % 3) continue;
    for (let u = 0; u < order.length; u++) {
      const i = who[order[u]];
      for (let v = u + 1; v < order.length; v++) {
        const j = who[order[v]];
        if (far[order[v]] - far[order[u]] > WIDTH + 0.12) break;
        const x = b.x[j] - b.x[i],
          z = b.z[j] - b.z[i],
          d2 = x * x + z * z;
        if (d2 >= WIDTH * WIDTH || a.wind[j]) continue;
        const d = Math.sqrt(d2),
          step = Math.min(0.18, (WIDTH - d) * 0.9),
          out = Math.max(0.1, far[order[v]]);
        // Apart, and a little outwards.
        const ox = (d > 0.01 ? x / d : Math.sin(j)) + ((b.x[j] - px) / out) * 0.6,
          oz = (d > 0.01 ? z / d : Math.cos(j)) + ((b.z[j] - pz) / out) * 0.6,
          l = Math.hypot(ox, oz) || 1;
        shift(g, j, (ox / l) * step, (oz / l) * step);
      }
    }
  }
}

import type { Game } from '../index.ts';
import type { State } from '../state.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../shared/types.ts';
import { UNITS } from '../../shared/constants.ts';
import { anim as A, counter, unit as U, LIMIT } from '../state.ts';
import { hurt, launch } from '../combat.ts';
import { hold, HOLD, run } from '../nerve.ts';
import { guardOf, knock, rules } from '../pressure.ts';
import { controlOf, helpless, spared } from '../control.ts';
import type { Group, GroupId, GroupState, Why } from './types.ts';

// What all groups share: how one moves over the ground, how it loses its nerve, and what its men do when it breaks.
// Every group is a plan of ../bands.ts, which says who belongs to one. A man in a formation has no mind of his own. Each
// tick his group writes down where he has to be and what he does there, and army.ts asks banded() to do it.
// Whatever is not written down for him he does as he always would.

export const TICK = 1 / 30;
interface More {
  /** What engineers have built. See engineers.ts. */
  works?: Work[];
  /** What happened after the groups had their turn in the last tick. */
  heard?: SimEvent[];
}
export interface Work {
  /** It is a mantlet of the army: slot and id. */
  slot: number;
  id: number;
  band: number;
  x: number;
  z: number;
  yaw: number;
  /** Tick at which it falls to pieces, once those who built it are gone. */
  until: number;
}
export const state = (g: Game) => g.s as State & More;
/** How much of this tick's news they knew when it was their turn. */
let known = 0,
  asked: Game | null = null,
  when = -1;
/** Before the first group of a tick has its turn. */
export function begin(g: Game) {
  if (asked === g && when === g.s.time) return;
  asked = g;
  when = g.s.time;
  known = g.events.length;
}
/** At the end of a tick: a blast from a script, or whoever has fallen since. They hear of it in the next one. */
export function hear(g: Game) {
  const s = state(g);
  if (asked !== g || when !== s.time) delete s.heard;
  else s.heard = g.events.slice(known).filter((e) => e.type === 'explosion' || e.type === 'unhook' || e.type === 'soldierDeath').map((e) => structuredClone(e));
}
export function* news(g: Game): Generator<SimEvent> {
  const s = state(g);
  if (s.heard) yield* s.heard;
  for (let n = 0; n < known; n++) yield g.events[n];
}
/** Nothing has had hold of him for twenty seconds, and nobody is trying. */
export const rested = (g: Game, p: PlayerState) => !helpless(g, p) && g.s.time >= controlOf(g, p).next && g.s.time >= controlOf(g, p).until;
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

/** Before his group gives orders, none is left: not from the last tick, and not from a game that has been put back. */
export function dismiss(i: number) {
  ordered[i] = 0;
}
/** Has he been told what to do in this tick? */
export const commanded = (i: number) => ordered[i] > 0;
/** Is he far from where he should be? */
export const away = (g: Game, i: number) => ordered[i] > 0 && Math.hypot(goalX[i] - g.s.army.view.x[i], goalZ[i] - g.s.army.view.z[i]) > 5;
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
export function quarry(g: Game, b: Group): Quarry | null {
  const s = g.s;
  let k = g.playerIndex(b.target);
  // Once they have shown whom it is for, it stays for him.
  if (k < 0 || s.players[k].health <= 0 || (b.state !== 'striking' && (s.time + b.id * 7) % 45 === 0)) {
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

export function say(g: Game, b: Group, what: string, y = 1.2) {
  g.events.push({ type: 'mission', id: g.mission.id, phase: what, at: [b.x, b.y + y, b.z] });
}
export function become(g: Game, b: Group, to: GroupState) {
  if (b.state === to) return;
  b.state = to;
  b.since = g.s.time;
  const band = g.s.bands.find((o) => o.id === b.id);
  if (band) {
    band.phase = to;
    band.since = g.s.time;
  }
  counter(g.s, `band/${b.kind}/${to}`);
  if (to === 'striking') b.strikes++;
  // Open means open: no arm that is already up comes down.
  if (to === 'open') for (const i of b.men) g.s.army.wind[i] = 0;
  if (to !== 'broken') say(g, b, `band/${b.kind}/${to}`);
}
export const age = (g: Game, b: Group) => g.s.time - b.since;

/** Drops a man from the list. He is his own master again. */
export function release(g: Game, b: Group, n: number) {
  const i = b.men[n];
  if (g.s.army.view.id[i] === b.ids[n]) g.s.army.band[i] = 0;
  b.men.splice(n, 1);
  b.ids.splice(n, 1);
  b.parts.splice(n, 1);
}
/** Fear from one cause. The cause that takes the last of it is why they broke. */
export function shake(g: Game, b: Group, amount: number, why: Why) {
  if (b.state === 'broken' || b.nerve <= 0) return;
  b.nerve -= amount;
  if (b.nerve <= 0) b.why = why;
}
/**
 * Over. All of them see it at once: most turn, throw away their shields and run, some of them past the player,
 * a few stand and look about, and the rest come at him alone. `run` and `stand` are shares of a hundred.
 */
export function shatter(g: Game, b: Group, why: Why, flee = 62, stand = 22) {
  const s = g.s,
    a = s.army,
    v = a.view,
    q = quarry(g, b),
    own = a.band;
  b.why = why;
  become(g, b, 'broken');
  counter(s, `band/${b.kind}/broken/${why}`);
  say(g, b, `band/${b.kind}/broken/${why}`);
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
export function muster(g: Game, b: Group, worth: (n: number) => number, front: boolean) {
  const s = g.s,
    a = s.army,
    v = a.view,
    own = a.band,
    f = [-Math.sin(b.yaw), -Math.cos(b.yaw)];
  // Half of them down breaks any group, wherever the shots came from.
  const one = 100 / Math.max(2, 0.55 * b.of);
  const told = [...news(g)];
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
      const e = told.find((e) => e.type === 'soldierDeath' && e.soldier === b.ids[n]);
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
        } else if (front && far > 0.1 && from > -0.3 * far) {
          // Struck from the side or from behind.
          why = 'flank';
          cost *= 1.4;
        }
      }
    }
    if (b.state === 'open') cost *= 1.35;
    if (same) own[i] = 0;
    b.men.splice(n, 1);
    b.ids.splice(n, 1);
    b.parts.splice(n, 1);
    if (b.state !== 'forming' || cost > 40) shake(g, b, cost, why);
  }
  for (const e of told)
    if (e.type === 'explosion') {
      const d = Math.hypot(e.position[0] - b.x, e.position[2] - b.z);
      if (d < e.radius + 3) shake(g, b, 22, 'blast');
    }
}

/** Can somebody who stands there see him? */
export const sees = (g: Game, x: number, y: number, z: number, p: PlayerState) =>
  !g.world.covered(x, y + 1.5, z, p.position[0], p.position[1] + 1.1, p.position[2]);
export const clear = (g: Game, b: Group, q: Quarry) => sees(g, b.x, b.y, b.z, q.p);
/** The men with this part, in their order. */
export const part = (b: Group, k: number) => b.men.filter((_, n) => b.parts[n] === k);
/** Free ground for something fast: no step, no wall, no deep water. Metres of it, from there in this direction. */
export function runway(g: Game, x: number, y: number, z: number, dx: number, dz: number, far: number, r = 0.42, h = 2.3, end?: { y: number }) {
  const w = g.world;
  if (end) end.y = y;
  if (!w.boxes.length && !w.ground && !w.lot) return far;
  for (let t = 0; t <= far; t += 0.8) {
    const X = x + dx * t,
      Z = z + dz * t,
      Y = w.groundHeight(X, Z, y + 0.45);
    if (Math.abs(Y - y) > 0.42 || w.blocked(X, Y, Z, r, h) || w.waterHeight(X, Z) > Y + 0.5) return Math.max(0, t - 0.8);
    y = Y;
    if (end) end.y = y;
  }
  return far;
}
/** The nearest place he cannot see, within `far` metres. For people who do not need to see him. Up to 48 looks: ask seldom. */
export function hideout(g: Game, x: number, y: number, z: number, p: PlayerState, far = 9): Vec3 | null {
  const w = g.world;
  if (!w.boxes.length && !w.lot) return null;
  for (let r = 0; r <= far; r += r ? 2.25 : 1.5)
    for (let n = 0; n < (r ? 10 : 1); n++) {
      const X = x + Math.sin((n * Math.PI) / 5) * r,
        Z = z + Math.cos((n * Math.PI) / 5) * r,
        Y = w.groundHeight(X, Z, y + 0.8);
      if (Math.abs(Y - y) > 1.2 || w.blocked(X, Y, Z, 0.35, 1.7) || w.sheltered(X, Y + 1.9, Z, Y + 40)) continue;
      if (!w.covered(X, Y + 1.2, Z, p.position[0], p.position[1] + 1.5, p.position[2])) continue;
      if (r && w.covered(x, y + 0.6, z, X, Y + 0.6, Z)) continue;
      return [X, Y, Z];
    }
  return null;
}
/** Big shields go up and stay up: they are carried, not planted. */
export function bear(g: Game, b: Group) {
  const { army: a } = g.s;
  for (const i of b.men)
    if (a.view.unit[i] === U.pavise) {
      a.view.shield[i] = 15;
      a.view.flags[i] |= 1;
      a.deployed[i] = 1;
    }
}
/** They take aim, all of them at once, and say so. */
export function draw(g: Game, b: Group, men: readonly number[], p: PlayerState, ticks: number) {
  const { army: a } = g.s,
    v = a.view;
  guardOf(g, p).shot = g.s.time + rules(g).shots;
  let first = true;
  for (const i of men) {
    if (a.stun[i]) continue;
    // Now and then one of them is not ready. Never all of them.
    if (!first && hash(g, i, 300 + b.strikes * 7) % 1000 < b.clumsy * 1000) {
      a.delay[i] = ticks + 20;
      continue;
    }
    first = false;
    stab(g, i, p, ticks, true);
    a.delay[i] = 0;
  }
}
/**
 * Everybody they can see gets his share. The first shot goes where he stands, the others beside him: behind somebody
 * who is moving, never in his way, so a step aside is enough. Fixed for the last eight ticks.
 */
export function track(g: Game, b: Group, men: readonly number[], cone = 0.7, far = 30) {
  const { army: a, players } = g.s,
    v = a.view,
    seen = players.filter((p) => {
      const dx = p.position[0] - b.x,
        dz = p.position[2] - b.z,
        d = Math.hypot(dx, dz);
      return p.health > 0 && d < far && -dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw) > cone * d;
    });
  if (seen.length)
    men.forEach((i, n) => {
      if (a.wind[i] < 8) return;
      const p = seen[n % seen.length],
        row = Math.floor(n / seen.length),
        d = Math.max(0.5, Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i])),
        rx = (p.position[2] - v.z[i]) / d,
        rz = -(p.position[0] - v.x[i]) / d,
        runs = p.velocity[0] * rx + p.velocity[2] * rz,
        off = row * 1.1 * (Math.abs(runs) > 0.8 ? -Math.sign(runs) : row & 1 ? 1 : -1);
      a.target[i] = p.id;
      a.aimX[i] = p.position[0] + rx * off;
      a.aimY[i] = p.position[1] + 1;
      a.aimZ[i] = p.position[2] + rz * off;
    });
}
/** One step of the whole front towards somebody, by the way a man on foot would take. False when there is none. */
export function march(g: Game, b: Group, q: Quarry, step: number) {
  const w = g.world,
    [x, y, z] = q.p.position;
  if (b.post) {
    // It has a place to be. Straight there: whoever sends it says from where it can be reached.
    const [px, , pz] = b.post,
      off = Math.hypot(px - b.x, pz - b.z),
      go = Math.min(step, off);
    return off < 0.8 || shift(g, b, b.x + ((px - b.x) / off) * go, b.z + ((pz - b.z) / off) * go);
  }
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
    // No way known: straight on, as far as it goes.
  }
  const far = Math.max(0.01, Math.hypot(dx, dz)),
    X = b.x + (dx / far) * Math.min(step, far),
    Z = b.z + (dz / far) * Math.min(step, far);
  return shift(g, b, X, Z);
}
/** Ticks for which it has got nowhere. Shuffling to and fro in front of a corner is nowhere. */
export function idle(g: Game, b: Group) {
  if (b.state !== 'coming' || Math.hypot(b.x - b.wasX, b.z - b.wasZ) > 1.3) {
    b.wasX = b.x;
    b.wasZ = b.z;
    b.moved = g.s.time;
  }
  return g.s.time - b.moved;
}
/** Moves the middle of the front if a man could stand there. */
export function shift(g: Game, b: Group, X: number, Z: number) {
  const w = g.world,
    Y = w.groundHeight(X, Z, b.y + 0.5);
  if (Math.abs(Y - b.y) > 0.6 || w.blocked(X, Y, Z, 0.28, 1.6)) return false;
  b.x = X;
  b.y = Y;
  b.z = Z;
  return true;
}
/** Level ground to the left and right of the middle, at most `best` metres together. Narrow places push the middle aside. */
export function measure(g: Game, b: Group, best: number) {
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
export function stairs(g: Game, b: Group, ahead = 1.6) {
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
export function turn(b: Group, q: Quarry, most: number) {
  b.yaw = wrap(b.yaw + Math.max(-most, Math.min(most, wrap(Math.atan2(-q.dx, -q.dz) - b.yaw))));
}
/** Somewhere in front of the middle (`ahead`) and to its right. */
export const spot = (b: Group, right: number, ahead: number): [number, number] => [
  b.x + Math.cos(b.yaw) * right - Math.sin(b.yaw) * ahead,
  b.z - Math.sin(b.yaw) * right - Math.cos(b.yaw) * ahead,
];
/** Men by their part, sorted from the left of the front to its right, so that nobody has to cross the line. */
export function line(g: Game, b: Group, part: number) {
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
  [U.dog]: [1.5, 13, 0],
};
/** Blades of a line that the player has walked into. Not more of them at a time than anywhere else in the game. */
export function fence(g: Game, b: Group, men: readonly number[], round = false) {
  const s = g.s,
    a = s.army,
    v = a.view,
    rule = rules(g);
  for (const p of s.players) {
    if (p.health <= 0 || p.vehicle !== null) continue;
    const guard = guardOf(g, p);
    if (s.time < guard.strike || (men.length && spared(g, p, men[0]))) continue;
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
      if (!round && -dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw) < 0.25 * d) continue;
      near = d;
      best = i;
    }
    if (best < 0 || busy >= rule.melee) continue;
    guard.strike = s.time + rule.gap;
    // Out of a rush he cries first: he may well come from behind.
    stab(g, best, p, (v.unit[best] === U.spearman ? 20 : 22) + (round ? 8 : 0), round);
  }
}
/**
 * At him, all of them, each from his own side. Every one has his own place around him, so they close in instead of
 * queueing up, and no more of them strike at a time than anywhere else in the game.
 */
export function rush(g: Game, b: Group, men: readonly number[], p: PlayerState, pace = 5.4) {
  const v = g.s.army.view,
    [x, y, z] = p.position,
    n = men.length,
    base = n ? Math.atan2(v.x[men[0]] - x, v.z[men[0]] - z) : 0;
  men.forEach((i, m) => {
    const d = Math.hypot(v.x[i] - x, v.z[i] - z);
    // Upstairs, behind a wall: there he finds his way by himself.
    if (Math.abs(v.y[i] - y) > 1.4 || (d < 12 && !sees(g, v.x[i], v.y[i], v.z[i], p))) return;
    const far = Math.max(1.35, Math.min(2.6, 0.32 * n)),
      side = ((m + 1) >> 1) * (m & 1 ? 1 : -1) * Math.min(1, 5 / n),
      a = base + side,
      // Straight on at first, to his own place only when he is near.
      k = Math.max(0, Math.min(1, (9 - d) / 5)),
      gx = x + Math.sin(a) * far,
      gz = z + Math.cos(a) * far,
      sx = x + ((v.x[i] - x) / Math.max(1, d)) * far,
      sz = z + ((v.z[i] - z) / Math.max(1, d)) * far;
    send(i, sx + (gx - sx) * k, sz + (gz - sz) * k, Math.atan2(v.x[i] - x, v.z[i] - z), pace, A.brace);
  });
  fence(g, b, men, true);
}

/** army.ts, for every man who belongs to a group, after everything that can happen to a body and before he thinks for himself. */
export function banded(g: Game, i: number) {
  if (!ordered[i]) return false;
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.flags[i] & 8 ? U.cavalry : b.unit[i];
  // Too far out of the way: he finds back to them by himself.
  if (a.jam[i] > 24 || a.detour[i]) {
    // Until nothing stands between him and his place any more.
    if ((s.time + i) % 10 || a.climb[i]) return false;
    const dx = goalX[i] - b.x[i],
      dz = goalZ[i] - b.z[i],
      far = Math.hypot(dx, dz);
    if (far > 0.5 && runway(g, b.x[i], b.y[i], b.z[i], dx / far, dz / far, Math.min(far, 14), u === U.cavalry ? 0.42 : 0.28, u === U.cavalry ? 2.3 : 1.6) < Math.min(far, 14) - 0.8) return false;
    a.jam[i] = a.detour[i] = 0;
    a.paths.delete(i);
  }
  const x = b.x[i],
    z = b.z[i];
  if (a.wind[i]) {
    a.wind[i]--;
    b.phase[i] = 1 - a.wind[i] / Math.max(1, a.windup[i]);
    const ranged = u === U.crossbowman || u === U.longbowman;
    b.anim[i] = ranged ? A.shoot : u === U.spearman || u === U.hookman || u === U.cavalry ? A.thrust : u === U.dog ? A.attackLow : A.attackHigh;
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
export type Kind = {
  id: GroupId;
  /** Gives everybody his part. */
  start(g: Game, b: Group): void;
  tick(g: Game, b: Group, q: Quarry): void;
  /** They stand shoulder to shoulder and look one way, so a shot from the side counts more. */
  front?: boolean;
  /** How much one man counts for the others. 1 by default. */
  worth?(g: Game, b: Group, n: number): number;
  /** Of a hundred, how many run and how many stand when it is over. */
  after?: [flee: number, stand: number];
};

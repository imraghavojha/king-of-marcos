import type { Vec3 } from '../shared/types.ts';
import { contact } from './body.ts';
import { dreads } from './dread.ts';
import type { Game } from './index.ts';
import { anim as A, counter, unit as U, type State } from './state.ts';

// Something big strikes in the middle of men who were sitting, standing or eating: a roof comes in, a wall falls. For three seconds
// nobody is a soldier. The nearest is thrown over, two cover their heads, one pulls his captain down, one draws and does not know at
// whom, and the others jump up, step back and stare. Then each goes back to what he was doing, or fights.
//
// The mission calls shock() in the tick in which it strikes. It works in a truce as well, when nerve.ts is silent. Like the ranks it
// lies over whatever the mission does with them: leaveShock() takes it off before anything moves them, takeShock() puts it on again,
// and in between everybody sees and hits them where they are seen. Nobody is hurt by it and nobody joins a fight because of it.

export interface Strike {
  /** On the floor, under the middle of it. */
  at: Vec3;
  /** Metres within which they answer. */
  reach?: number;
  /** Whom one of them pulls down: a group. Without it the highest rank, else whoever has somebody beside him. */
  captain?: string;
  /** Groups that take no part, 'life/*' for all that begin like that. */
  not?: readonly string[];
  /** Groups that start and turn to it like everybody, but keep their place and get no part: whoever sits where a player has to look or walk. */
  still?: readonly string[];
}
type What = 'thrown' | 'covers' | 'captain' | 'pulls' | 'draws' | 'starts';
interface Man {
  id: number;
  slot: number;
  what: What;
  /** Ticks at which he understands it, and at which he has himself in hand again. */
  from: number;
  to: number;
  /** Where it struck. */
  sx: number;
  sz: number;
  /** How far beside his place he is, and where he wants to be. */
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  turn: number;
  /** His pose when it struck. */
  pose: number;
  mate?: number;
  /** Struck once more: what he was doing until he understands that too. */
  still?: number;
  /** What the mission wanted of him in this tick. Only between takeShock and leaveShock. */
  on?: { anim: number; phase: number; yaw: number; pose: number; shown: number };
}
const of = (g: Game) => (g.s as State & { shock?: Man[] }).shock;

const SPECTATES = 6,
  FLEES = 7,
  GUARD = 3,
  /** Ticks of confusion, for the one who is thrown over a few more. */
  LASTS = 88,
  FLOORED = 58,
  UP = 28,
  /** The captain stands and stares until somebody has him by the arm. */
  HELD = 22,
  /** Struck again so soon after, nobody is given a new part. */
  AGAIN = 300,
  WALK = 1.35 / 30,
  RUSH = 4.2 / 30;
/** Own to the man and the moment, without the shared dice. */
function hash(id: number, salt: number) {
  let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(salt + 13, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const rank = (u: number) => (u === U.sergeant ? 3 : u === U.knight ? 2 : u === U.bearer ? 1 : 0);

export function shock(g: Game, { at: [x, y, z], reach = 12, captain, not = [], still = [] }: Strike) {
  const s = g.s,
    a = s.army,
    v = a.view,
    w = g.world,
    list = ((s as State & { shock?: Man[] }).shock ??= []),
    named = (names: readonly string[], i: number) => { const name = a.groups[a.group[i]] ?? ''; return names.some((n) => (n.endsWith('*') ? name.startsWith(n.slice(0, -1)) : n === name)); },
    laid = s as State & { glances?: { id: number; slot: number; x: number; y: number; z: number; turn: number }[] };
  const near: { i: number; d: number; sees: boolean; still: boolean }[] = [];
  for (let i = 0; i < v.count; i++) {
    const d = Math.hypot(v.x[i] - x, v.z[i] - z);
    if (d > reach || !(a.hp[i] > 0) || Math.abs(v.y[i] - y) > 2 || v.pose[i] === FLEES || v.pose[i] === SPECTATES) continue;
    if (a.boss[i] || v.unit[i] === U.boss || v.engine[i] || v.flags[i] & 8 || v.unit[i] === U.dog || v.water[i] || a.climb[i] || a.thrown[i] || a.dazed[i] || a.stun[i]) continue;
    if (named(not, i) || dreads(g, i)) continue;
    near.push({ i, d, sees: !w.covered(x, y + 1.4, z, v.x[i], v.y[i] + 1.4, v.z[i]), still: named(still, i) });
  }
  if (!near.length) return;
  near.sort((p, q) => p.d - q.d || p.i - q.i);
  counter(s, 'shock');
  const again = list.some((m) => s.time - m.from < AGAIN && Math.hypot(m.sx - x, m.sz - z) < reach),
    parts = new Map<number, { what: What; mate?: number }>(),
    free = () => near.filter((n) => n.sees && !n.still && !parts.has(n.i));
  if (!again) {
    if (near.length > 3) {
      // Two who sit close together, so that the hand is there before the roof is.
      const pairs = free().flatMap((n) => {
        const [friend] = near.flatMap((o) => { const far = Math.hypot(v.x[o.i] - v.x[n.i], v.z[o.i] - v.z[n.i]); return o.i !== n.i && !o.still && far < 3.2 ? [{ i: o.i, far }] : []; }).sort((p, q) => p.far - q.far || p.i - q.i);
        return friend && (n.d > 1.5 || near.length < 6) ? [{ i: n.i, friend: friend.i, cost: friend.far * 2 + Math.abs(n.d - 4), first: captain ? +(a.groups[a.group[n.i]] === captain) : 0, rank: rank(v.unit[n.i]) }] : [];
      });
      const chief = pairs.sort((p, q) => q.first - p.first || q.rank - p.rank || p.cost - q.cost || p.i - q.i)[0];
      if (chief) {
        parts.set(chief.i, { what: 'captain', mate: v.id[chief.friend] });
        parts.set(chief.friend, { what: 'pulls', mate: v.id[chief.i] });
      }
    }
    // Whoever is thrown needs a floor to land on: between tables that is not always one of the nearest.
    const over = free().find(({ i, d }) => d < 6 && lands(g, i, x, z, 0.9));
    if (over) parts.set(over.i, { what: 'thrown' });
    for (const { i } of free().slice(0, near.length > 4 ? 2 : 1)) parts.set(i, { what: 'covers' });
    const drawn = free().filter((n) => n.d < 9)[0];
    if (drawn) parts.set(drawn.i, { what: 'draws' });
  }
  for (const { i, d, still: stays } of near) {
    const was = list.find((m) => m.slot === i && m.id === v.id[i]),
      h = hash(v.id[i], s.time);
    // On the floor, or with somebody's hand on his neck: he stays down a little longer.
    if (again && was && s.time < was.to && (was.what === 'thrown' || was.what === 'captain' || was.what === 'pulls')) {
      was.to = Math.max(was.to, s.time + 50 + (h % 14));
      a.steady[i] = Math.max(a.steady[i], was.to);
      continue;
    }
    // A glance (glance.ts) had him already: he goes on from where he is seen, and only one of the two has him.
    const seen = was ?? laid.glances?.find((m) => m.slot === i && m.id === v.id[i]);
    if (seen !== was) laid.glances = laid.glances!.filter((m) => m !== seen);
    const part = parts.get(i) ?? { what: !stays && again && h % 5 > 1 && d < 7 ? ('covers' as const) : ('starts' as const) },
      late = part.what === 'thrown' ? 1 : 2 + Math.round(d * 0.7) + (h % 5),
      m: Man = {
        id: v.id[i], slot: i, from: s.time + late, to: s.time + late + LASTS + (h % 13), sx: x, sz: z,
        x: seen?.x ?? 0, y: seen?.y ?? 0, z: seen?.z ?? 0, tx: seen?.x ?? 0, tz: seen?.z ?? 0, turn: seen?.turn ?? 0, pose: v.pose[i], still: was && s.time < was.to ? last(was, s.time) : undefined, ...part,
      };
    if (was) list.splice(list.indexOf(was), 1);
    list.push(m);
    const dx = v.x[i] - x, dz = v.z[i] - z, l = Math.max(0.3, Math.hypot(dx, dz));
    if (m.what === 'thrown') {
      const far = [1.7, 1.3, 0.9].find((n) => lands(g, i, x, z, n)) ?? 0.9;
      m.tx += (dx / l) * far;
      m.tz += (dz / l) * far;
      contact(g, i, { what: 'fall', cause: 'blast', at: [x, y, z], push: [(dx / l) * 4, 1.4, (dz / l) * 4], ticks: FLOORED, metres: far });
    } else if (m.what === 'starts' && !stays && d < 5) {
      m.tx += (dx / l) * 0.7;
      m.tz += (dz / l) * 0.7;
    }
    // Until then a shot or a dead man beside him tells him nothing new. A wound does.
    a.steady[i] = Math.max(a.steady[i], m.to);
    // Who is up and fighting has forgotten it for as long, and whoever sits in a pose does nothing by himself anyway.
    if (!v.pose[i]) {
      a.deaf[i] = Math.max(a.deaf[i], m.to);
      a.wind[i] = a.special[i] = a.press[i] = a.cast[i] = a.coast[i] = a.call[i] = 0;
    }
  }
}
/** How he stood in the moment before. */
const last = (m: Man, now: number) => (now - m.from > 9 && m.what === 'covers' ? A.cower : A.brace);
function lands(g: Game, i: number, sx: number, sz: number, far: number) {
  const v = g.s.army.view, dx = v.x[i] - sx, dz = v.z[i] - sz, l = Math.max(0.3, Math.hypot(dx, dz));
  for (let n = 0.3; n <= far + 0.01; n += 0.2) if (!clear(g, i, v.x[i] + (dx / l) * n, v.y[i], v.z[i] + (dz / l) * n, 0.3)) return false;
  return true;
}
/** A floor at the same height, no wall and nobody. */
function clear(g: Game, i: number, x: number, y: number, z: number, room: number) {
  const { world: w, s } = g, v = s.army.view, h = w.groundHeight(x, z, y + 0.42);
  if (Math.abs(h - y) > 0.42 || w.blocked(x, h + 0.05, z, 0.28, 1.6)) return false;
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(s.army.hp[j] > 0) || Math.abs(v.y[j] - y) > 1) continue;
    const d = Math.hypot(v.x[j] - x, v.z[j] - z);
    // Whoever stands too close already may go away from him, not nearer.
    if (d < room && d < Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i])) return false;
  }
  return s.players.every((p) => Math.hypot(p.position[0] - x, p.position[2] - z) > 0.55 || Math.abs(p.position[1] - y) > 1.5);
}

/** Before anything moves the men: back to where the mission has them. */
export function leaveShock(g: Game) {
  const list = of(g);
  if (!list?.length) return;
  const a = g.s.army, v = a.view;
  (g.s as State & { shock?: Man[] }).shock = list.filter((m) => {
    const i = m.slot;
    // Dead, thrown by something else, or his mission has already called him: he stays where he is seen.
    if (v.id[i] !== m.id || !(a.hp[i] > 0) || a.thrown[i] || (m.on && v.pose[i] !== m.on.shown)) return false;
    if (m.on) {
      v.x[i] -= m.x;
      v.y[i] -= m.y;
      v.z[i] -= m.z;
      v.anim[i] = m.on.anim;
      v.phase[i] = m.on.phase;
      v.yaw[i] = m.on.yaw;
      v.pose[i] = m.on.pose;
      m.on = undefined;
    }
    return true;
  });
}
/** At the end of the tick, when the mission has said what it wants of them. */
export function takeShock(g: Game) {
  const list = of(g);
  if (!list?.length) return;
  (g.s as State & { shock?: Man[] }).shock = list.filter((m) => step(g, m, list));
}

function step(g: Game, m: Man, list: readonly Man[]): boolean {
  const s = g.s, a = s.army, v = a.view, i = m.slot, t = s.time - m.from, left = m.to - s.time;
  if (v.id[i] !== m.id || !(a.hp[i] > 0)) return false;
  // He runs, or his mission wants him on his feet now. Then he does it from where he is.
  if (v.pose[i] === FLEES || a.thrown[i] || (!v.pose[i] && m.pose)) {
    v.x[i] += m.x;
    v.y[i] += m.y;
    v.z[i] += m.z;
    return false;
  }
  if (t < 0 && !m.x && !m.z && m.still === undefined) return true;
  const was = { anim: v.anim[i], phase: v.phase[i], yaw: v.yaw[i], pose: v.pose[i], shown: GUARD },
    X = v.x[i], Y = v.y[i], Z = v.z[i],
    act = (anim: number, phase: number) => { v.anim[i] = anim; v.phase[i] = Math.max(0, Math.min(0.99, phase)); },
    towards = (x: number, z: number) => angle(Math.atan2(X + m.x - x, Z + m.z - z) - was.yaw);
  let want = towards(m.sx, m.sz), share = 0.25;
  const mate = m.mate === undefined ? undefined : list.find((o) => o.id === m.mate);
  if (t < 0) act(m.still ?? A.brace, 0.5);
  else if (left > 0) {
    // The first moment is the same for all of them.
    if (m.what !== 'thrown' && t < 9) act(A.flinch, t / 9);
    if (m.what === 'thrown') {
      share = t < 6 ? 0.4 : 0;
      if (t < 10) go(g, m, X, Y, Z, 0.19 * (1 - t / 13));
      if (t < FLOORED) act(A.knockdown, t / 24);
      else if (t < FLOORED + UP) act(A.getUp, (t - FLOORED) / UP);
      else act(left > 12 && m.to - m.from > LASTS + 14 ? A.cower : A.brace, 0.5);
    } else if (m.what === 'covers') {
      if (t >= 9) act(left > 14 ? A.cower : A.brace, 0.5);
    } else if (m.what === 'captain') {
      if (t >= 9 && t < HELD) act(A.spot, 0.5);
      else if (t >= HELD) {
        if (mate) want = towards(v.x[mate.slot], v.z[mate.slot]);
        act(t < HELD + 9 ? A.stagger : left > 12 ? A.cower : A.brace, t < HELD + 9 ? (t - HELD) / 9 : 0.5);
      }
    } else if (m.what === 'pulls' && mate) {
      const cx = v.x[mate.slot], cz = v.z[mate.slot], dx = cx - X - m.x, dz = cz - Z - m.z, d = Math.hypot(dx, dz);
      want = towards(cx, cz);
      share = 0.4;
      if (t === 6 && d > 0.85) {
        m.tx = m.x + (dx / d) * (d - 0.8);
        m.tz = m.z + (dz / d) * (d - 0.8);
      }
      if (t >= 6 && t < HELD && go(g, m, X, Y, Z, RUSH)) stride(g, m, A.run, 0.055);
      else if (t >= 9 && t < HELD + 12) act(A.grab, (t - HELD + 6) / 18);
      else if (t >= HELD + 12) act(left > 12 ? A.cower : A.brace, 0.5);
    } else if (m.what === 'draws') {
      // There, or there? Behind him? Nobody tells him.
      const n = Math.floor(Math.max(0, t - 12) / 17), side = m.id % 2 ? 1 : -1;
      if (t >= 9) {
        want = angle(want + [0, 1.7 * side, -1.2 * side, 2.7 * side, 0.4 * side, 0][Math.min(5, n)]);
        share = 0.3;
        act(left > 12 ? A.brace : A.idle, 0.5);
      }
    } else if (t >= 9) {
      if (go(g, m, X, Y, Z, WALK)) act(A.stagger, 0.3 + (((t - 9) / 30) % 0.6));
      else act((m.id + m.from) % 3 ? A.spot : A.brace, 0.5);
    }
  } else {
    // Back to where he sat, and to what he did.
    m.tx = m.tz = 0;
    if (left < -240 || !go(g, m, X, Y, Z, WALK)) {
      if (Math.hypot(m.x, m.z) > 0.12) {
        // Something lies there now. He stays, for as long as his mission leaves him alone.
        v.x[i] = X + m.x;
        v.y[i] = Y + m.y;
        v.z[i] = Z + m.z;
        return false;
      }
      want = 0;
      // He sits down where he sat, and turns the rest of the way sitting.
      was.shown = was.pose;
    } else {
      want = towards(X, Z);
      stride(g, m, A.walk, 0.036);
    }
  }
  m.turn = angle(m.turn + angle(want - m.turn) * share);
  if (left <= 0 && !want && Math.abs(m.turn) < 0.05) return false;
  m.on = was;
  v.x[i] = X + m.x;
  v.y[i] = Y + m.y;
  v.z[i] = Z + m.z;
  v.yaw[i] = angle(was.yaw + m.turn);
  v.pose[i] = was.shown;
  return true;
}
function stride(g: Game, m: Man, anim: number, pace: number) {
  const v = g.s.army.view;
  v.anim[m.slot] = anim;
  v.phase[m.slot] = (g.s.time * pace + m.id * 0.37) % 1;
}
/** One step towards where he wants to be. False when he is there or cannot. */
function go(g: Game, m: Man, X: number, Y: number, Z: number, pace: number) {
  const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz);
  if (d < 0.04) return false;
  const k = Math.min(1, pace / d), x = X + m.x + dx * k, z = Z + m.z + dz * k;
  if (!clear(g, m.slot, x, Y + m.y, z, 0.42)) return false;
  m.x += dx * k;
  m.z += dz * k;
  m.y = g.world.groundHeight(x, z, Y + m.y + 0.42) - Y;
  return true;
}

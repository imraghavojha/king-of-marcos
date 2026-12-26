import type { Vec3 } from '../shared/types.ts';
import { toWorld } from '../shared/course.ts';
import { contact } from './body.ts';
import { gesture, shownAs, show } from './gesture.ts';
import type { Game } from './index.ts';
import { anim as A, counter, unit as U, type State } from './state.ts';

// What soldiers do around a set piece, before it breaks, while it breaks and after it. shock.ts answers one blow and glance.ts a look from
// afar; both end after three seconds and put everybody back. A house that goes down a hill takes half a minute, and nobody goes back to
// his prayer in it. So a mission says three times what is going on, with { dread: ... }:
//
//   heed    this is about to break: heads come up one after the other, they look there, some get to their feet, some back away
//   breaks  a third runs to a way out, a third falls and gets up again, a third takes hold of a rail, a table or a friend
//   hold    whoever is on his feet takes hold of the nearest thing now, or goes down on his knees
//   over    nobody is led any more
//
// In water they swim, struggle or drift by themselves, whatever was said last. While somebody slides or is thrown, heave.ts and body.ts have
// him, and afterwards he is here again. Everything follows from who he is and the tick, so every machine and every replay agree.

/** A place, in the world or on a piece, in the metres of the piece. */
export type Spot = Vec3 | { on: string; at: Vec3 };
export interface Dread {
  dread: 'heed' | 'breaks' | 'hold' | 'over';
  /** Where it breaks, or is about to. */
  at: Spot;
  /** Metres within which they notice. Default 20. */
  reach?: number;
  /** Only these groups. Default: everybody with a pose, whoever fights has his own nerves. */
  groups?: string[];
  /** Ways out, for those who run. Without them they run away from `at`. */
  to?: Spot[];
  /** What one can take hold of. Without it, or too far from it, they take hold of each other. */
  holds?: Spot[];
}
type Part = 'runs' | 'falls' | 'holds' | 'back' | 'stares';
interface Soul {
  id: number;
  slot: number;
  part: Part;
  /** Tick in which he understands it. */
  from: number;
  /** Which of the ways or holds is his, or -1. */
  goal: number;
  /** The friend he holds, by id. */
  mate?: number;
  /** When he fell, or got there. */
  since?: number;
  /** He was at the way out and found it shut. */
  shut?: true;
}
interface Dreading { say: Dread; at: number; souls: Soul[] }
const of = (g: Game) => (g.s as State & { dreading?: Dreading }).dreading;
/** Whether a set piece has this man. Then no glance and no single blow makes anything else of him. */
export const dreads = (g: Game, i: number) => !!of(g)?.souls.some((o) => o.slot === i && o.id === g.s.army.view.id[i]);

const GUARD = 3, FLEES = 7, REACH = 20,
  RUN = 4.6 / 30, WALK = 1.1 / 30,
  /** Ticks on the floor, and to get up. */
  DOWN = 34, UP = 26;

function hash(id: number, salt: number) {
  let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(salt + 41, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}
const where = (g: Game, s: Spot): Vec3 => {
  if (Array.isArray(s)) return s;
  const c = g.world.course!;
  return toWorld(c.pose(c.piece(s.on), g.s.time), s.at);
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The mission's word. */
export function dread(g: Game, say: Dread) {
  const s = g.s as State & { dreading?: Dreading }, a = s.army, v = a.view, was = of(g), at = where(g, say.at), reach = say.reach ?? REACH;
  if (say.dread === 'over') { release(g); return; }
  const near: { i: number; d: number }[] = [];
  for (let i = 0; i < v.count; i++) {
    const d = Math.hypot(v.x[i] - at[0], v.z[i] - at[2]);
    if (!(a.hp[i] > 0) || d > reach || Math.abs(v.y[i] - at[1]) > 5 || a.boss[i] || v.engine[i] || v.flags[i] & 8 || v.unit[i] === U.dog) continue;
    if (say.groups ? !say.groups.includes(a.groups[a.group[i]]) : !v.pose[i] && !was?.souls.some((o) => o.slot === i && o.id === v.id[i])) continue;
    near.push({ i, d });
  }
  near.sort((p, q) => p.d - q.d || p.i - q.i);
  const souls = near.map(({ i, d }, n): Soul => {
    const id = v.id[i], h = hash(id, say.dread === 'heed' ? 1 : 2), old = was?.souls.find((o) => o.id === id), late = say.dread === 'heed' ? Math.round(d * 1.6) + (h % 26) : Math.round(d * 0.5) + (h % 9);
    // One after the other in the order in which it reaches them: so there is one of each kind everywhere, and never a third of the room at a command.
    const part: Part = say.dread === 'heed' ? (['stares', 'back', 'stares'] as const)[(n + (h % 2)) % 3] : say.dread === 'hold' ? 'holds' : (['falls', 'runs', 'holds'] as const)[n % 3];
    const soul: Soul = { id, slot: i, part, from: s.time + late, goal: -1 };
    if (old?.since !== undefined && old.part === 'falls' && part !== 'falls') soul.from = Math.max(soul.from, old.since + DOWN + UP);
    const spots = part === 'runs' ? say.to : part === 'holds' ? say.holds : undefined;
    if (spots?.length) {
      const far = spots.map((o, k) => ({ k, d: Math.hypot(where(g, o)[0] - v.x[i], where(g, o)[2] - v.z[i]) })).sort((p, q) => p.d - q.d || p.k - q.k);
      if (part === 'runs' || far[0].d < 4.5) soul.goal = far[0].k;
    }
    return soul;
  });
  // Who holds nothing holds whoever is next to him, and that one is held.
  if (say.dread !== 'heed') for (const o of souls) if (o.part === 'holds' && o.goal < 0 && o.mate === undefined) {
    let best: Soul | undefined, least = 2.6;
    for (const q of souls) { const d = Math.hypot(v.x[q.slot] - v.x[o.slot], v.z[q.slot] - v.z[o.slot]); if (q !== o && q.mate === undefined && q.part !== 'runs' && d < least) [best, least] = [q, d]; }
    if (best) { o.mate = best.id; best.mate = o.id; best.part = 'holds'; best.goal = -1; }
  }
  s.dreading = { say, at: s.time, souls };
  counter(s, 'dread/' + say.dread);
}
function release(g: Game) {
  const s = g.s as State & { dreading?: Dreading };
  for (const o of s.dreading?.souls ?? []) if (s.army.view.id[o.slot] === o.id) show(g, o.slot, 0);
  delete s.dreading;
}

/** In every tick, after the mission has spoken. */
export function dreadTick(g: Game) {
  const now = of(g);
  if (!now) return;
  const a = g.s.army, v = a.view;
  now.souls = now.souls.filter((o) => v.id[o.slot] === o.id && a.hp[o.slot] > 0);
  for (const o of now.souls) step(g, now, o);
}
function step(g: Game, { say, souls }: Dreading, o: Soul) {
  const { time, army: a } = g.s, v = a.view, i = o.slot, act = (anim: number, phase?: number) => { v.anim[i] = anim; v.phase[i] = phase === undefined ? (v.phase[i] + 0.012 + (o.id % 5) * 0.001) % 1 : Math.max(0, Math.min(0.99, phase)); };
  if (v.water[i] === 1 || v.water[i] === 3) { swims(g, o); return; }
  // On his way down the slope, or in the air. When he is his own master again he is here again, on the floor.
  if (a.thrown[i] || a.slid[i]) { o.part = 'falls'; o.since = time; o.mate = undefined; return; }
  if (v.pose[i] === FLEES || time < o.from) return;
  // He has understood it: whatever his hands were doing is over, and nobody else leads him.
  if (!gesture(g, i, null) && say.dread === 'heed') return;
  if ((v as { gesture?: Uint8Array }).gesture?.[i]) show(g, i, 0);
  v.pose[i] = GUARD;
  a.passive[i] = 1;
  a.wind[i] = a.panic[i] = 0;
  const t = time - o.from, at = where(g, say.at), looks = (x: number, z: number, k = 0.2) => { v.yaw[i] = wrap(v.yaw[i] + wrap(Math.atan2(v.x[i] - x, v.z[i] - z) - v.yaw[i]) * k); };
  // A blow goes through his knees. heave.ts has told his body already.
  if (a.stun[i]) { a.stun[i]--; act(A.stagger, 0.2 + (time % 12) / 15); return; }
  if (o.part === 'stares' || o.part === 'back') {
    looks(at[0], at[2], 0.12);
    // One step after another, away from the crack, while he looks at it.
    if (o.part === 'back' && (t > 14 && t < 42 || t > 104 && t < 128)) { const d = Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) || 1; if (goes(g, i, v.x[i] + (v.x[i] - at[0]) / d, v.z[i] + (v.z[i] - at[2]) / d, WALK)) { act(A.stagger, 0.3 + (t % 18) / 30); return; } }
    // The longer it creaks, the less he stands still.
    const mood = (o.id + Math.floor((t + o.id * 13) / 58)) % 4;
    act(t < 9 ? A.flinch : mood === 0 ? A.point : mood === 1 ? A.spot : mood === 2 ? A.brace : A.shout, t < 9 ? t / 9 : undefined);
    return;
  }
  if (o.part === 'falls') {
    if (o.since === undefined) {
      o.since = time;
      const push = 1.4 + (o.id % 5) * 0.3, way = hash(o.id, 5) % 628 / 100;
      contact(g, i, { what: 'fall', cause: 'floor', push: [Math.sin(way) * push, 0.6, Math.cos(way) * push], ticks: DOWN });
    }
    const lies = time - o.since, down = DOWN + (o.id % 4) * 8;
    if (lies < down) act(A.knockdown, lies / 22);
    else if (lies < down + UP) act(A.getUp, (lies - down) / UP);
    // Up again he does what the others do: he looks for something to hold.
    else { o.part = 'holds'; o.since = undefined; o.goal = nearest(g, say.holds, i, 6); }
    return;
  }
  if (o.part === 'runs') {
    const goal = o.goal >= 0 ? where(g, say.to![o.goal]) : ([2 * v.x[i] - at[0], v.y[i], 2 * v.z[i] - at[2]] as Vec3), d = Math.hypot(goal[0] - v.x[i], goal[2] - v.z[i]);
    if (!o.shut && d > 1.1 && t < 240) {
      looks(goal[0], goal[2], 0.35);
      if (goes(g, i, goal[0], goal[2], Math.min(RUN, 0.05 + t * 0.012))) { act(A.flee, (time * 0.052 + o.id * 0.37) % 1); return; }
    }
    // Shut. With his shoulder, with both hands, and then he looks round.
    o.shut = true;
    o.since ??= time;
    const n = time - o.since;
    if (n > 110 + (o.id % 5) * 10) { o.part = 'holds'; o.since = undefined; o.goal = nearest(g, say.holds, i, 5); return; }
    looks(goal[0], goal[2]);
    act(n % 34 < 17 ? A.shove : A.brace, n % 34 < 17 ? (n % 34) / 17 : 0.5);
    return;
  }
  const mate = o.mate === undefined ? undefined : souls.find((q) => q.id === o.mate), to: Vec3 | undefined = o.goal >= 0 ? where(g, say.holds![o.goal]) : mate ? [v.x[mate.slot], v.y[mate.slot], v.z[mate.slot]] : undefined;
  if (to) {
    looks(to[0], to[2], 0.3);
    if (o.since === undefined && t < 90 && Math.hypot(to[0] - v.x[i], to[2] - v.z[i]) > (mate ? 0.62 : 0.75) && goes(g, i, to[0], to[2], RUN * 0.7)) { act(A.run, (time * 0.05 + o.id * 0.37) % 1); return; }
  }
  o.since ??= time;
  act(to && (o.id % 3 || mate) ? A.grab : A.cower, to && (o.id % 3 || mate) ? 0.42 + 0.06 * Math.sin(time * 0.2 + o.id) : undefined);
}
function nearest(g: Game, spots: Spot[] | undefined, i: number, reach: number) {
  const v = g.s.army.view;
  let best = -1, least = reach;
  spots?.forEach((o, k) => { const p = where(g, o), d = Math.hypot(p[0] - v.x[i], p[2] - v.z[i]); if (d < least) [best, least] = [k, d]; });
  return best;
}
/** One step on, round whoever stands there. False: he cannot. */
function goes(g: Game, i: number, x: number, z: number, pace: number) {
  const v = g.s.army.view, w = g.world, way = Math.atan2(x - v.x[i], z - v.z[i]);
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const X = v.x[i] + Math.sin(way + turn) * pace, Z = v.z[i] + Math.cos(way + turn) * pace, Y = w.groundHeight(X, Z, v.y[i] + 0.42);
    if (Math.abs(Y - v.y[i]) > 0.5 || w.blocked(X, Y + 0.05, Z, 0.26, 1.6) || taken(g, i, X, Z)) continue;
    v.x[i] = X; v.y[i] = Y; v.z[i] = Z;
    return true;
  }
  return false;
}
function taken(g: Game, i: number, x: number, z: number) {
  const { army: a, players } = g.s, v = a.view;
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(a.hp[j] > 0) || Math.abs(v.y[j] - v.y[i]) > 1) continue;
    const d = Math.hypot(v.x[j] - x, v.z[j] - z);
    if (d < 0.48 && d < Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i])) return true;
  }
  return players.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 0.6 && Math.abs(p.position[1] - v.y[i]) < 1.5);
}
/** Two in three keep their heads up and make for a hold or the light, the others struggle on the spot, and later they drift. */
function swims(g: Game, o: Soul) {
  const { time, army: a } = g.s, v = a.view, i = o.slot, now = of(g)!;
  if (o.part !== 'stares' || o.since === undefined || !o.shut) { o.part = 'stares'; o.shut = true; o.since = time; o.mate = undefined; }
  a.passive[i] = 1;
  v.pose[i] = GUARD;
  a.stun[i] = a.panic[i] = 0;
  const t = time - o.since, drifts = o.id % 5 === 0 && t > 150;
  show(g, i, shownAs(drifts ? 'float' : 'swim'));
  if (drifts) return;
  const to = now.say.to?.length ? where(g, now.say.to[now.say.to.length - 1]) : undefined, r = 0.5 + (o.id % 4) * 0.5;
  // Never all to one point, and those who struggle turn round and round.
  if (o.id % 3 === 0 || !to) { v.yaw[i] = wrap(v.yaw[i] + 0.05 * Math.sin(time * 0.05 + o.id)); return; }
  const x = to[0] + Math.sin(o.id * 2.4) * r, z = to[2] + Math.cos(o.id * 2.4) * r;
  v.yaw[i] = wrap(v.yaw[i] + wrap(Math.atan2(v.x[i] - x, v.z[i] - z) - v.yaw[i]) * 0.06);
  if (Math.hypot(x - v.x[i], z - v.z[i]) > 0.6) { const X = v.x[i] - Math.sin(v.yaw[i]) * 0.022, Z = v.z[i] - Math.cos(v.yaw[i]) * 0.022; if (!g.world.blocked(X, v.y[i], Z, 0.26, 1.5) && !taken(g, i, X, Z)) { v.x[i] = X; v.z[i] = Z; } }
}

import { inside } from './region.ts';
import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { approachFrom, ARRIVAL, clearance, outside, DEPARTURE } from './continuity.ts';
import { DOT, hidden } from './director.ts';
import { pose } from './roles.ts';
import { anim, type State } from './state.ts';

// Nobody comes out of nothing or goes into nothing before a player's eyes. Whoever a mission or the director brings in to
// fight starts on the nearest ground no picture shows and comes from there. Whoever is taken away runs off, and is gone when
// nobody sees him any more. Everybody passes here: Runtime.act({ spawn }) and Runtime.retire(). docs/CONTACT.md, rule 6.

/** Steps of a metre to the place he comes from or goes to. More, and the fight would wait for him. */
const REACH = 48;
/** Never closer to a player than this, seen or not: he would hear him come out of the wall. */
const NEAR = 13;
/** Places looked at for one search, spread over the whole reach, the nearest first, and searches in one tick: a look costs 5 to 10 microseconds. */
const TRIES = 110,
  SEARCHES = 3;
const FLEEING = 7;
const PACE = 4.6;

interface Leaving {
  /** Index in army.groups. */
  group: number;
  /** Last possible sighting per man, then the last progress check for the group. */
  last: number[];
  since: number;
  /** Where the first of them was then. */
  x: number;
  z: number;
  ids: number[];
  /** The group each of them belonged to. */
  was: number[];
  /** Where each of them stood when he last got on, and when that was. Only the first of them was asked: behind him one ran against the frame of a door for good. */
  still?: [x: number, z: number, at: number][];
  /** There was no time left to look for their way in that tick. It is looked for in the next round. */
  again?: true;
}
/** Made when the first one leaves. Plain data in g.s, so it is saved and restored with everything else. */
const leaving = (g: Game): Leaving[] => ((g.s as State & { leaving?: Leaving[] }).leaving ??= []);

/** Could a player see him come or go here? */
export function watched(g: Game, x: number, y: number, z: number) {
  return g.s.players.some((p) => p.stance !== 'dead' && (p.position[0] - x) ** 2 + (p.position[2] - z) ** 2 < DOT * DOT) && !hidden(g, x, y, z);
}
// Each restored state begins a new search budget, even when the tick number repeats.
const searches = new WeakMap<State, { at: number; n: number; found: { key: string; to: number }[] }>();
/** Not looked for: enough for this tick. That is another answer than "there is none". */
const LATER = -2;
/** The nearest square on foot from here that no player sees, or less than 0. The way there is land.route() of it, until the next spread. */
function cover(g: Game, x: number, y: number, z: number, exit = false, /** A horse needs more room, and between two places of the land there are two metres and perhaps a thin leaf. */ wide = false, allows?: (i: number) => boolean): number {
  const { land, s } = g;
  let last = searches.get(s);
  if (!last || last.at !== s.time) {
    last = { at: s.time, n: 0, found: [] };
    searches.set(s, last);
  }
  const start = land.near([x, y, z], 3);
  if (start < 0) return -1;
  // A whole company in one tick asks for the same corner.
  const key = `${exit}/${wide}/${Math.round(x / 4)}/${Math.round(y / 3)}/${Math.round(z / 4)}`,
    known = !allows && last.found.find((f) => f.key === key);
  if (known) {
    if (known.to >= 0) land.spread(start, REACH + 8, known.to, wide);
    return known.to >= 0 && land.cost(known.to) >= 0 ? known.to : -1;
  }
  if (last.n++ >= SEARCHES) return LATER;
  const n = land.spread(start, REACH, -1, wide),
    every = Math.ceil(n / TRIES),
    // The land does not know what moves: a gate that has come down, a board across a tunnel. Where he stands himself does not count.
    { course } = g.world,
    ways = new Map([[start, true]]),
    shut = (i: number) => course!.overlap(land.x[i], land.y[i], land.z[i], wide ? 1 : 0.3, 1.6) > 0.03;
  let best = clearance(g, x, z), to = -1,
    px = Infinity,
    pz = Infinity;
  for (let k = 1; k < n; k += every) {
    const i = land.reached[k],
      X = land.x[i],
      Z = land.z[i];
    // Not two places of one corner, one after the other.
    if ((X - px) ** 2 + (Z - pz) ** 2 < 9 || s.players.some((p) => p.health > 0 && (p.position[0] - X) ** 2 + (p.position[2] - Z) ** 2 < NEAR * NEAR)) continue;
    [px, pz] = [X, Z];
    if (allows && !allows(i)) continue;
    if (course && !land.passable(i, shut, ways)) continue;
    if (exit) {
      // Prefer a street leading away from everyone, even when the whole
      // street is visible. Look for the next stretch when they reach it.
      const d = clearance(g, X, Z);
      if (d > best) { to = i; best = d; }
      continue;
    }
    if (watched(g, X, land.y[i], Z)) continue;
    to = i;
    break;
  }
  if (!allows) last.found.push({ key, to });
  return to;
}
/** The nearest place from here that no player sees and from which one can walk here: for a mission that brings somebody in itself. */
export function unseenNear(g: Game, at: Vec3): Vec3 | undefined {
  if (!watched(g, ...at)) return at;
  const to = cover(g, ...at);
  return to < 0 ? undefined : g.land.point(to);
}
/** Straight on first, then more and more to the side: round the corner of a gate or a house nobody sees him, however long the street behind it is. */
const FANS = [0, 0.6, -0.6, 1.1, -1.1, 1.57, -1.57];
/** On the line from `from` over `at` and on, as far as a man can walk it: the first place there that no player sees. If the whole line is open to view, one to the side from which
 * he comes to `at` as straight. Else the last place of the first line. For somebody a mission walks in straight. */
export function fromAfar(g: Game, at: Vec3, from: Vec3): Vec3 {
  if (!watched(g, ...at)) return at;
  const dx = at[0] - from[0], dz = at[2] - from[2], d = Math.hypot(dx, dz) || 1;
  let first: Vec3 | undefined;
  for (const turn of FANS) {
    const sin = Math.sin(turn), cos = Math.cos(turn), ux = (dx * cos + dz * sin) / d, uz = (dz * cos - dx * sin) / d;
    let [x, y, z] = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.8), at[2]], best: Vec3 = at;
    for (let k = 1; k < 60; k++) {
      const X = x + ux, Z = z + uz, Y = g.world.groundHeight(X, Z, y + 0.5);
      if (Math.abs(Y - y) > 0.45 || g.world.blocked(X, Y, Z, 0.6, 1.9)) break;
      best = [([x, y, z] = [X, Y, Z])[0], y, z];
      if (!watched(g, x, y, z) && !g.s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - x, p.position[2] - z) < NEAR)) return best;
    }
    first ??= best;
  }
  return first ?? at;
}
/** They were just put down, `first` to the last. Those who are there to fight, and whom somebody would see appear, start behind the next corner. */
export function comeIn(g: Game, first: number) {
  const s = g.s,
    a = s.army,
    v = a.view;
  if (!g.mission.acts || !s.time) return;
  const boundary = g.mission.acts[s.step]?.entranceBoundary;
  let n = 0, to = -1, corner = false, allows: ((i: number) => boolean) | undefined;
  for (let i = first; i < v.count; i++) {
    if (v.pose[i] || a.passive[i] || a.boss[i] || v.engine[i] || a.deck[i] || a.diver[i] || a.aboard[i] || !(a.hp[i] > 0) || carried(g, v.x[i], v.y[i], v.z[i]) || outside(g, v.x[i], v.y[i], v.z[i])) continue;
    if (to < 0) {
      // A lawn patrol behind a hall wall would wake up inside the house.
      if (boundary) {
        const within = inside(boundary, v.x[i], v.y[i], v.z[i]);
        allows = j => inside(boundary, g.land.x[j], g.land.y[j], g.land.z[j]) === within;
      }
      to = approachFrom(g, g.land.near([v.x[i], v.y[i], v.z[i]], 3), false, allows);
      // Shut in, or open country on all sides: then round the nearest corner, and not in the middle of the picture.
      if (to < 0) corner = (to = cover(g, v.x[i], v.y[i], v.z[i], false, false, allows)) >= 0;
      // Not from below a stage or off a roof: whoever walks in a formation does not find the stairs.
      if (corner && Math.abs(g.land.y[to] - v.y[i]) > 0.9) corner = !(to = -1);
    }
    if (to < 0) continue;
    // One behind the other around that place, on squares that hang together with it.
    const { land } = g,
      room = land.spread(to, 7);
    for (let k = Math.min(room - 1, n * 2); k < room; k++) {
      const j = land.reached[k];
      if (allows && !allows(j)) continue;
      if ((corner ? watched(g, land.x[j], land.y[j], land.z[j]) : !outside(g, land.x[j], land.y[j], land.z[j], ARRIVAL)) || taken(g, i, land.x[j], land.y[j], land.z[j])) continue;
      const [x, z] = [v.x[i], v.z[i]];
      [v.x[i], v.y[i], v.z[i]] = land.point(j);
      v.yaw[i] = Math.atan2(v.x[i] - x, v.z[i] - z);
      n++;
      break;
    }
  }
}
/** Does he stand on something that moves, or on nothing? A tower's crew belongs on the tower, and who hangs at an edge or drops from it has his way. */
function carried(g: Game, x: number, y: number, z: number) {
  const ground = g.world.groundHeight(x, z, y + 0.41);
  return Math.abs(ground - y) > 0.5 || ground - g.world.groundHeight(x, z, y + 0.4, true) > 0.3;
}
function taken(g: Game, i: number, x: number, y: number, z: number) {
  const { hp, view: v } = g.s.army;
  for (let j = 0; j < v.count; j++) if (j !== i && hp[j] > 0 && (v.x[j] - x) ** 2 + (v.z[j] - z) ** 2 < 0.4 && Math.abs(v.y[j] - y) < 1.2) return true;
  return false;
}
/** Is he led out? Then he is not taken away now. */
export function leads(g: Game, i: number): boolean {
  const s = g.s,
    a = s.army,
    v = a.view;
  if (!g.mission.acts || !s.time) return false;
  // Asked again with every tick, he is on his way already.
  if (a.exiting[i]) return true;
  // Actors attached to a set piece are handed back to that set piece.
  // Riders, people out of view, and people with no exit still have to stay.
  if (a.boss[i] || v.engine[i] || a.deck[i] || a.diver[i] || a.aboard[i] || v.anim[i] === anim.death) return false;
  return goes(g, i);
}
/** `from`: the group he has just left because he got no further in it, and when he could last be seen there. He does not join that one again. */
function goes(g: Game, i: number, from?: Leaving, seen = g.s.time): boolean {
  const s = g.s,
    a = s.army,
    v = a.view,
    list = leaving(g);
  // Whoever leaves the same place at the same time takes the same way.
  let l = list.find((o) => {
    if (o === from) return false;
    const k = v.id.indexOf(o.ids[0]);
    return s.time - o.since < 20 && k >= 0 && a.hp[k] > 0 && Math.hypot(v.x[k] - v.x[i], v.z[k] - v.z[i]) < 6 && Math.abs(v.y[k] - v.y[i]) < 1.5;
  });
  if (!l) {
    const to = cover(g, v.x[i], v.y[i], v.z[i], true, (v.flags[i] & 8) > 0),
      way = to < 0 ? undefined : g.land.route(to);
    l = { group: free(g), last: [], since: s.time, x: v.x[i], z: v.z[i], ids: [], was: [], ...(to === LATER && { again: true as const }) };
    list.push(l);
    if (way) s.herds.push({ group: l.group, press: false, pace: PACE, width: 1.6, way: way.filter((_, k) => k % 3 !== 1) });
  }
  l.last.push(seen);
  l.ids.push(v.id[i]);
  l.was.push(a.group[i]);
  // The more there are the wider they run, or they would run in each other.
  const { group } = l,
    herd = s.herds.find((h) => h.group === group);
  if (herd) herd.width = Math.min(3.6, 1.3 + 0.3 * l.ids.length);
  a.exiting[i] = 1;
  a.group[i] = l.group;
  a.herd[i] = herd ? 1 : 0;
  a.coast[i] = a.passive[i] = a.wind[i] = a.hold[i] = a.cast[i] = a.special[i] = 0;
  v.pose[i] = FLEEING;
  s.lures = s.lures.filter((o) => o.slot !== i);
  if (s.duel?.soldier === v.id[i]) s.duel = null;
  return true;
}
/** The group a squad belongs to. While its first man runs off under a name of his own, that of the next one. */
export function groupOf(g: Game, q: { first: number; count: number }): number {
  const { group, exiting } = g.s.army;
  for (let i = q.first; i < q.first + q.count; i++) if (!exiting[i]) return group[i];
  return group[q.first];
}
/** A name nobody leaves under any more, or a new one. */
function free(g: Game): number {
  const { groups } = g.s.army;
  for (let k = 0; ; k++) {
    const j = groups.indexOf(`sim/leaves${k}`);
    if (j < 0) return groups.push(`sim/leaves${k}`) - 1;
    if (!leaving(g).some((l) => l.group === j)) return j;
  }
}
/** Dormant men keep their original slot. That row already carries ID,
 * position, appearance, wounds and equipment and survives checkpoints. No
 * second copy, simulated death, or new ID on coming round the corner. */
function rest(g: Game, i: number) {
  const a = g.s.army;
  let group = a.groups.indexOf('sim/away');
  if (group < 0) group = a.groups.push('sim/away') - 1;
  a.group[i] = group;
  a.herd[i] = a.coast[i] = 0;
  pose(g, i, 'guard');
  a.exiting[i] = 2;
  a.calm[i] = 1;
  a.away.push(i);
}

/** Keep the original actor and equipment all the way out. A player
 * following the retreat, even at a distance, postpones retirement. */
export function leaveTick(g: Game) {
  const s = g.s as State & { leaving?: Leaving[] };
  if (s.time % 6) return;
  const a = s.army, v = a.view;
  // Even while waiting he is a real, hittable man. Resume the retreat
  // before any player can reach the street where he stopped.
  for (let k = a.away.length - 1; k >= 0; k--) {
    const i = a.away[k];
    if (a.hp[i] > 0 && a.exiting[i] === 2 && clearance(g,v.x[i],v.z[i]) > DEPARTURE ** 2) continue;
    a.away.splice(k, 1);
    if (a.exiting[i] !== 2) continue;
    a.exiting[i] = 0;
    if (a.hp[i] > 0) goes(g, i);
  }
  if (!s.leaving?.length) return;
  const astray: { i: number; id: number; from: Leaving; seen: number }[] = [];
  s.leaving = s.leaving.filter((l) => {
    const herd = s.herds.find((h) => h.group === l.group);
    let left = 0,
      there = false,
      first = -1;
    for (const [k, id] of l.ids.entries()) {
      const i = v.id.indexOf(id);
      if (i < 0) continue;
      if (a.group[i] !== l.group) { a.exiting[i] = 0; continue; }
      if (!(a.hp[i] > 0)) {
        a.exiting[i] = 0;
        a.group[i] = l.was[k];
        continue;
      }
      if (!outside(g, v.x[i], v.y[i], v.z[i], DEPARTURE)) l.last[k] = s.time;
      else if (s.time - l.last[k] >= 30 * 30) {
        rest(g, i);
        continue;
      }
      const still = (l.still ??= [])[k];
      if (!still || Math.hypot(v.x[i] - still[0], v.z[i] - still[1]) > 1 || a.stun[i] || a.thrown[i]) l.still[k] = [v.x[i], v.z[i], s.time];
      else if (first >= 0 && herd && !(a.herd[i] >= herd.way.length / 2 - 1 && v.anim[i] === anim.idle) && s.time - still[2] > 45) {
        // The others are on their way and he is not: he gets one of his own, from where he stands. Whoever has come to the end of the way only waits there.
        astray.push({ i, id, from: l, seen: l.last[k] });
        a.group[i] = l.was[k];
        a.exiting[i] = a.herd[i] = 0;
        continue;
      }
      left++;
      // A second and a half and not a step farther: something stands in his way.
      if (first < 0) {
        first = i;
        if (s.time - l.since > 45) {
          there = Math.hypot(v.x[i] - l.x, v.z[i] - l.z) < 1;
          if (!there) [l.since, l.x, l.z] = [s.time, v.x[i], v.z[i]];
        }
      }
      // Hurt or roused on the way: he goes on all the same.
      if (!a.herd[i] && !a.thrown[i] && !a.stun[i]) {
        v.pose[i] = FLEEING;
        if (herd) a.herd[i] = 1;
      }
      if (herd && a.herd[i] >= herd.way.length / 2 - 1 && v.anim[i] === anim.idle) there = true;
      if (there && herd && s.time - l.since > 45) {
        const to = cover(g, v.x[i], v.y[i], v.z[i], true, (v.flags[i] & 8) > 0),
          way = to < 0 ? undefined : g.land.route(to);
        [l.since, l.x, l.z] = [s.time, v.x[i], v.z[i]];
        if (way) {
          herd.way = way.filter((_, n) => n % 3 !== 1);
          for (const other of l.ids) {
            const j = v.id.indexOf(other);
            if (j >= 0 && a.group[j] === l.group && a.herd[j]) a.herd[j] = 1;
          }
        }
        there = false;
      }
    }
    // Nobody has found them a way yet. A company that left in one tick stood where it was, all but three of them, with the order to run.
    if (left && !herd && (l.again || s.time - l.since > 45)) {
      const to = cover(g, v.x[first], v.y[first], v.z[first], true, (v.flags[first] & 8) > 0), way = to < 0 ? undefined : g.land.route(to);
      if (to !== LATER) { delete l.again; [l.since, l.x, l.z] = [s.time, v.x[first], v.z[first]]; }
      if (way) {
        s.herds.push({ group: l.group, press: false, pace: PACE, width: Math.min(3.6, 1.3 + 0.3 * l.ids.length), way: way.filter((_, k) => k % 3 !== 1) });
        for (const id of l.ids) { const j = v.id.indexOf(id); if (j >= 0 && a.group[j] === l.group && a.exiting[j] === 1) a.herd[j] = 1; }
      }
    }
    if (!left) s.herds = s.herds.filter((h) => h.group !== l.group);
    return left > 0;
  });
  for (const { i, id, from, seen } of astray) {
    // Out of the old list first. He stood in it once more with every new way, and the lists grew until the memory was full.
    const k = from.ids.indexOf(id);
    for (const row of [from.ids, from.was, from.last, from.still!]) row.splice(k, 1);
    goes(g, i, from, seen);
  }
}

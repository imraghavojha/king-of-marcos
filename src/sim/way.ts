import type { PlayerState, Vec3 } from '../shared/types.ts';
import { Field, type Land } from './land.ts';
import type { Game } from './index.ts';

// Where the marker stands. The mission names a place, and that place is often behind a wall: whoever runs at it ends up in front of bare bricks, or over the
// edge of a roof. So the marker stands at the next door, corner or stair of the way there, on the same map the soldiers walk by, and at the place itself as
// soon as he can simply go up to it. The mission never notices: its own target stays what it is.

/** Every so many ticks for each player, and never two of them in one tick. */
const EVERY = 10;
/** So many squares of the map a tick. All of a large town is a hundred thousand: ten milliseconds in one piece, more on a slow machine. */
const PORTION = 5000;
/** Metres. A target that goes less far in one step is somebody walking: the way to where he just was serves until the new one is known. */
const MOVED = 6;
/** Metres round a place in which it may have its ground. A sign hangs high, a bar lies across a door. */
const GROUND = 5;
/** Metres. So near he has reached a corner. So many squares of the way are looked at for the next one. */
const REACHED = 2.5, LEFT = 6, FAR = 45, NEAR = 25, WALL = 9, /** Free for so far before a corner gives way to the far place again, or the two take turns with every step. */ WHOLE = 60;
/** How many more squares the way to a place may have than an open field would, if he is to run straight at it. The map goes along its lines, not across. */
const DETOUR = 1.2, STEP = 2, SHOULDER = 0.28, KNEE = 0.6;
/** Far off in the open the place itself is shown, as long as the walk is no more than so many times the straight line. A corner once shown stays until it is less than the first. */
const ABOUT = 1.07, ROUND = 1.15;
/** The map is for soldiers' feet. It ends where the water comes over the knee, at the edge of a bank and at a low wall. He swims, drops and climbs: a metre in the water
 *  is worth so many on foot, a climb as well, and only a way round that is a good deal longer than that sends him across. */
const WET = 0.7, SWIM = 2.5, DROP = 3, CLIMB = 1.15, CLIMBS = 8, LONGER = 1.3, ACROSS = 90;
/** So many metres of his next steps are tried with a body so wide. */
const BODY = 3, SLIM = 0.31, TALL = 1.75, /** He steps 41 cm up, his shins begin at 40: with exactly that he hung at the edge every tenth time. */ FOOT = 0.4, HIP = 0.8;
/** Metres he rather walks round than jumps up a step that is too high for his foot (14, the trench of the first act: he stood in it). */
const HOPS = 20;
/** Steps within which he looks for the nearest place, where no way leads to the place itself. */
const FARTHEST = 1200;

/** The way to one square from everywhere, as far as it has been worked out. */
interface Reach { aim: number; revision: number; cuts: number; field: Field; done: boolean; /** Metres from a square, once asked. */ rest: Map<number, number> }
/** The ways to one place. `old` serves whoever `now` has not reached yet. `waits`: those players. `doors`: as if the shut ones were open. `end`: the place before a shut door, which may lie beside the goal and must not answer for it. */
interface Place { doors: boolean; end: boolean; now: Reach; old: Reach | null; waits: Set<number>; used: number }
/** Only a store: it can be worked out again. Friends may be on their way to different places. `near`: where somebody without a way comes nearest to his. */
interface Ways { land: Land; places: Place[]; near: Map<number, { key: string; square: number }> }
const known = new WeakMap<Game, Ways>();
/** So many places at once: one for each of four, the same with the doors open, and the door he waits at. */
const PLACES = 12;

/** The square beside this one under a place, by the links alone. */
function beside(land: Land, i: number, u: number, v: number) {
  for (let d = 0; d < 4; d++) { const j = land.links[i * 8 + d]; if (j >= 0 && land.x[j] === u && land.z[j] === v) return j; }
  return -1;
}
/** Can he walk straight from one square to the other? From link to link, so that what no ray sees counts too: the side of a stair, half a step too high. */
function open(land: Land, a: number, b: number) {
  const dx = land.x[b] - land.x[a], dz = land.z[b] - land.z[a], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 6));
  let i = a;
  for (let k = 1; k <= n; k++) {
    const u = Math.floor(land.x[a] + (dx * k) / n) + 0.5, v = Math.floor(land.z[a] + (dz * k) / n) + 0.5;
    if (u === land.x[i] && v === land.z[i]) continue;
    if (u !== land.x[i] && v !== land.z[i]) {
      // Across a corner: round it on both sides.
      const p = beside(land, i, u, land.z[i]), q = beside(land, i, land.x[i], v);
      i = p < 0 || q < 0 || beside(land, q, u, v) < 0 ? -1 : beside(land, p, u, v);
    } else i = beside(land, i, u, v);
    if (i < 0) return false;
  }
  return Math.abs(land.y[i] - land.y[b]) < 0.5;
}
/** A wall stands in this direction, a few steps on. */
const walled = (g: Game, { position: [x, y, z] }: PlayerState, u: number, v: number) => g.world.covered(x, y + 1, z, x + u * WALL, y + 1, z + v * WALL);

/** Does his body get along this step, where an edge too high for his foot stands at his shoulder? The boxes of the town let shoulders pass over a slab, the engine does not: he ran on the spot in
 *  half a metre between two slabs (14), and beside one. Asked only there: it costs far more than a look at the ground. */
function squeezes({ world: w }: Game, p: PlayerState, x: number, y: number, z: number) {
  const high = (u: number, v: number) => w.groundHeight(x + u, z + v, y + HIP) > y + FOOT;
  for (let d = 0; d < 8; d++) { const k = d < 4 ? SLIM : SLIM * Math.SQRT1_2; if (high(SIDES[d * 2] * k, SIDES[d * 2 + 1] * k)) break; if (d === 7) return true; }
  return !w.walk?.(p).blocked?.(x, y, z, SLIM, TALL);
}
/** Do his shoulders and his feet get through the first metres of it, from where he really stands? The map knows only the middle of each square, and he may stand half a metre beside it: before a post, not before the gap. */
function fits(g: Game, p: PlayerState, to: Vec3, far = BODY) {
  const w = g.world, [x, y, z] = p.position, d = Math.hypot(to[0] - x, to[2] - z), n = Math.ceil(Math.min(d, far) / 0.2);
  // Somebody who leans on a wall stands nearer to it than anybody would be sent.
  const r = w.blocked(x, y, z, SLIM, TALL) ? 0.2 : SLIM;
  for (let k = 1, floor = y; k <= n; k++) {
    const t = Math.min(k * 0.2, d) / d, u = x + (to[0] - x) * t, v = z + (to[2] - z) * t, h = w.groundHeight(u, v, floor + FOOT);
    // Soldiers climb half a metre, a player does not without a jump: 30 cm further on the same planks are often low enough.
    if (floor - h > 1 || w.groundHeight(u, v, floor + HIP) > floor + FOOT || w.blocked(u, h, v, r, TALL) || (k * 0.2 <= BODY && !squeezes(g, p, u, h, v))) return false;
    floor = h;
  }
  return true;
}
/** So many squares of a quarter of a metre to each side of him. */
const FINE = 14, GRAIN = 0.25, WIDE = FINE * 2 + 1;
const from = new Int16Array(WIDE * WIDE), level = new Float32Array(WIDE * WIDE), line = new Int16Array(WIDE * WIDE);
/** The next metres once more with his own body on a finer net: the last of these places that he gets to, and how far towards it he can go straight. */
function finely(g: Game, p: PlayerState, places: Vec3[]): { at: Vec3; step: number; straight: boolean } | null {
  const w = g.world, [x, y, z] = p.position, start = FINE * WIDE + FINE, place = (i: number): Vec3 => [x + ((i % WIDE) - FINE) * GRAIN, level[i], z + (Math.floor(i / WIDE) - FINE) * GRAIN];
  from.fill(-1);
  from[start] = start; level[start] = y; line[0] = start;
  let best = -1, step = -1;
  for (let h = 0, n = 1; h < n && step < places.length - 1; h++) {
    const i = line[h], [X, Y, Z] = place(i);
    for (let k = places.length - 1; k > step; k--) if (Math.abs(X - places[k][0]) < 0.3 && Math.abs(Z - places[k][2]) < 0.3 && Math.abs(Y - places[k][1]) < 0.5) { best = i; step = k; }
    for (let d = 0; d < 8; d++) {
      const a = (i % WIDE) + SIDES[d * 2], b = Math.floor(i / WIDE) + SIDES[d * 2 + 1], j = b * WIDE + a;
      if (a < 0 || b < 0 || a >= WIDE || b >= WIDE || from[j] >= 0) continue;
      const u = x + (a - FINE) * GRAIN, v = z + (b - FINE) * GRAIN, floor = w.groundHeight(u, v, Y + FOOT);
      if (Y - floor > 1 || w.groundHeight(u, v, Y + HIP) > Y + FOOT || w.blocked(u, floor, v, SLIM, TALL) || !squeezes(g, p, u, floor, v)) continue;
      from[j] = i; level[j] = floor; line[n++] = j;
    }
  }
  if (best < 0 || best === start) return null;
  let to = best;
  while (from[to] !== start && !fits(g, p, place(to))) to = from[to];
  return { at: place(to), step, straight: to === best };
}
const SIDES = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, -1, 1, 1, -1, -1, -1];
const apart = (land: Land, a: number, b: number) => Math.max(Math.abs(land.x[a] - land.x[b]), Math.abs(land.y[a] - land.y[b]), Math.abs(land.z[a] - land.z[b]));
const waysOf = (g: Game) => { let w = known.get(g); if (!w || w.land !== g.land) known.set(g, (w = { land: g.land, places: [], near: new Map() })); return w; };
/** What is known of the way from here to there. Null: not yet. 'none': nobody gets there on foot. */
function reach(g: Game, aim: number, here: number, id: number, doors = false, end = false): Reach | 'none' | null {
  const { land } = g, { places } = waysOf(g), from = (field: Field): Reach => {
    field.doors = doors;
    field.hops = HOPS;
    field.fill(land, aim, land.x[aim], land.z[aim], 0, 0, 0, 5000, 0);
    return { aim, revision: land.revision, cuts: land.cuts, field, done: false, rest: new Map() };
  };
  let w = places.find((p) => p.doors === doors && p.end === end && apart(land, p.now.aim, aim) <= MOVED);
  if (!w) {
    // His last place, if nobody else goes there. Else the one that was asked for longest ago makes room.
    for (const p of places) p.waits.delete(id);
    if (places.length < PLACES) places.push((w = { doors, end, now: from(new Field()), old: null, waits: new Set(), used: 0 }));
    else { w = places.reduce((a, b) => (b.used < a.used ? b : a)); Object.assign(w, { doors, end, now: from(w.now.field), old: null }); w.waits.clear(); }
  } else {
    const { now, old } = w;
    // A new one while the last is still on its way to somebody would never arrive with a target that keeps walking.
    if ((now.aim !== aim || now.revision !== land.revision || now.cuts !== land.cuts) && (now.done || !w.waits.size)) {
      w.now = from(old?.field ?? new Field()); w.old = now; w.waits.clear();
    }
  }
  w.used = g.s.time;
  const to = [w.now, w.old].find((f) => f && f.field.cost[here] >= 0 && apart(land, f.aim, aim) <= MOVED) ?? null;
  if (to === w.now || w.now.done) w.waits.delete(id); else w.waits.add(id);
  return to ?? (w.now.done ? 'none' : null);
}
/** Where he comes nearest to a place to which there is no way. Asked again when the map has changed, or when he is somewhere from where one does not get to that either. */
function nearest(g: Game, here: number, [x, y, z]: Vec3, id: number): number {
  const { land } = g, { near } = waysOf(g), key = `${Math.round(x / 2)} ${Math.round(y / 2)} ${Math.round(z / 2)} ${land.revision} ${land.cuts}`, last = near.get(id);
  if (last?.key === key) return last.square;
  const n = land.spread(here, FARTHEST), off = (i: number) => (land.x[i] - x) ** 2 + (land.z[i] - z) ** 2 + 4 * (land.y[i] - y) ** 2;
  let square = here, best = off(here);
  for (let k = 1; k < n; k++) { const i = land.reached[k], d = off(i); if (d < best) { best = d; square = i; } }
  near.set(id, { key, square });
  return square;
}
/** Metres to walk from this square, corners cut as people cut them. */
function rest(land: Land, { field, rest: known }: Reach, from: number) {
  let sum = known.get(from);
  if (sum === undefined) {
    const c = land.corners(field.way(from, 1 << 14));
    sum = 0;
    for (let k = 3; k < c.length; k += 3) sum += Math.hypot(c[k] - c[k - 3], c[k + 1] - c[k - 2], c[k + 2] - c[k - 1]);
    known.set(from, sum);
  }
  return sum;
}

/** Metres straight at the target, with what they cost him, or Infinity: a wall, a climb too high or a fall too deep. */
function across({ world: w }: Game, [x, y, z]: Vec3, [X, Y, Z]: Vec3, flat: number) {
  if (flat > ACROSS) return Infinity;
  const n = Math.ceil(flat), a = (X - x) / n, c = (Z - z) / n;
  let cost = flat, floor = y, head = y + 1.3;
  for (let k = 1; k <= n; k++) {
    const u = x + a * k, v = z + c * k, ground = w.groundHeight(u, v, floor + CLIMB), water = w.waterHeight(u, v), wet = water - ground > WET, next = Math.max(ground, wet ? water - 0.5 : -Infinity);
    if (next < floor - DROP) return Infinity;
    if (wet) cost += SWIM - 1; else if (next > floor + 0.5) cost += CLIMBS;
    if (w.covered(u - a, Math.max(head, next + 1.3), v - c, u, next + 1.3, v)) return Infinity;
    floor = next; head = next + 1.3;
  }
  return Math.abs(floor - Y) < 3 ? cost : Infinity;
}
/** The next place on his way to the target and how many metres are left. Without a place he can go straight at the target. Null: there is no way that is known. */
export function wayFrom(g: Game, p: PlayerState, target: Vec3): { at?: Vec3; far: number } | null {
  const { land } = g, [x, y, z] = p.position;
  if (!land || p.stance === 'dead' || p.vehicle !== null || p.swimming || p.deck !== undefined || p.stunt) return null;
  let here = land.near(p.position, 2);
  if (here < 0) return null;
  const part = land.part[here], dx = target[0] - x, dz = target[2] - z, flat = Math.sqrt(dx * dx + dz * dz);
  let aim = land.near(target, GROUND, part);
  if (aim < 0) aim = land.near([target[0], g.world.groundHeight(target[0], target[2], target[1]), target[2]], GROUND, part);
  const straight = { far: Math.hypot(dx, target[1] - y, dz) };
  if (aim === here) return straight;
  let all: Reach | 'none' | null = aim < 0 ? 'none' : reach(g, aim, here, p.id);
  if (!all) return null;
  // Close to a post or between two seats the square under him may be one from where nobody gets anywhere, and the free one is the next.
  if (all === 'none' && aim >= 0) for (let n = 0; n < 9 && all === 'none'; n++) {
    const next = land.at(Math.floor(x) + (n % 3) - 0.5, y, Math.floor(z) + Math.floor(n / 3) - 0.5, 0.6);
    if (next < 0 || next === here || !fits(g, p, land.point(next))) continue;
    const there = reach(g, aim, next, p.id);
    if (there && there !== 'none') { all = there; here = next; }
  }
  let steps: number[] = [];
  /** Before the door that is shut, or as near as he can get: there the way is over, and only from there he is shown the place itself. */
  let end = false;
  if (all === 'none') {
    // No soldier gets there, but he climbs, swims and drops.
    if (across(g, p.position, target, flat) < Infinity) return straight;
    let stop = -1;
    if (aim >= 0 && land.gates.size) {
      const open = reach(g, aim, here, p.id, true);
      if (!open) return null;
      if (open !== 'none') { const way = open.field.way(here, 1 << 14), shut = way.findIndex((i, k) => k + 1 < way.length && !land.linked(i, way[k + 1])); if (shut >= 0) stop = way[shut]; }
    }
    if (stop < 0) stop = nearest(g, here, target, p.id);
    // Once he has been there the place stays until he has left: at the door it was shown, two steps on he was called back, and so to and fro (15, the lift of `ride`).
    const left = !p.way && p.far !== undefined ? LEFT : REACHED;
    if (stop === here || (land.x[stop] - x) ** 2 + (land.z[stop] - z) ** 2 < left * left) return straight;
    all = reach(g, stop, here, p.id, false, true);
    if (!all || all === 'none') return null;
    end = true;
    target = land.point(stop);
  }
  const way = all;
  aim = way.aim;
  const { field } = way;
  steps = field.way(here, 1 << 14);
  /** He sees it, at the height of a chest, and gets there by running at it, with his shoulders and over nothing. It takes all of it: there are windows and railings, and stairs seen from below or from their side. */
  const plain = (to: Vec3, at: number) => {
    const X = to[0] - x, Z = to[2] - z, d = Math.hypot(X, Z), u = d ? (Z / d) * SHOULDER : 0, v = d ? (-X / d) * SHOULDER : 0;
    return field.cost[here] - field.cost[at] <= DETOUR * (Math.abs(X) + Math.abs(Z)) + STEP && open(land, here, at) && fits(g, p, to) && !g.world.covered(x, y + 1.5, z, to[0], to[1] + 1.2, to[2])
      && [1, -1].every((side) => !g.world.covered(x + side * u, y + KNEE, z + side * v, to[0] + side * u, to[1] + KNEE, to[2] + side * v));
  };
  const ahead = (at: Vec3, square: number) => ({ at, far: Math.hypot(at[0] - x, at[1] - y, at[2] - z) + rest(land, way, square) });
  /** What he has been shown stays while the walk to it is as good as straight: a trunk that passes before it for a moment takes nothing away. */
  const still = (to: Vec3, at: number) => { const d = Math.hypot(to[0] - x, to[2] - z), walk = rest(land, way, here) - rest(land, way, at); return walk < d * 1.08 + 0.5 && walk > d * 0.9 - 1 && fits(g, p, to); };
  if (!end && steps.length <= FAR && (plain(target, aim) || (!p.way && p.far !== undefined && still(target, aim)))) return straight;
  const round = rest(land, way, here), longer = !p.way && p.far !== undefined ? 1 : LONGER;
  if (!end && round > flat * longer + 5 && round > across(g, p.position, target, flat) * longer + 5) return straight;
  // Under a roof there is no open country: there he was shown the place through three walls, as long as none of them stood within nine metres (6, from the locker room to the gym).
  if (!end && flat > NEAR && land.kind(here) !== 'room' && round < flat * (p.way ? ABOUT : ROUND) + 2 && !walled(g, p, dx / flat, dz / flat) && fits(g, p, target, p.way ? WHOLE : WALL)) return { far: round };
  // The one he is going to stays until he is there, or has lost sight of it.
  if (p.way && (p.way[0] - x) ** 2 + (p.way[2] - z) ** 2 > REACHED * REACHED) {
    const at = land.near(p.way, 1, part);
    if (at >= 0 && field.cost[at] >= 0 && field.cost[at] < field.cost[here] && (plain(p.way, at) || still(p.way, at))) return ahead(p.way, at);
  }
  let k = Math.min(FAR, steps.length - 1);
  while (k > 1 && !plain(land.point(steps[k]), steps[k])) k--;
  // Broken away a moment ago, and the new way is not there yet.
  if (land.gone(steps[k])) return null;
  const at = land.point(steps[k]);
  // Right before something narrow, a stair at a slant or the end of a wall: there a metre is too coarse. Whoever is led by the finer net stays on it
  // until his next steps lie straight before him, or the map calls him back halfway (10, in the yard at [-203, 674] and below the court at [-176, 696]).
  const finer = !!p.way && (Math.abs(p.way[0] % 1) !== 0.5 || Math.abs(p.way[2] % 1) !== 0.5);
  if (finer || (k === 1 && !fits(g, p, at))) { const fine = finely(g, p, steps.slice(1, 6).map((i) => land.point(i))); if (fine && (k === 1 || !fine.straight)) return ahead(fine.at, steps[fine.step + 1]); }
  return ahead(at, steps[k]);
}

/** What this player is led to: a place of his own, or the one of all. */
function goalOf(g: Game, p: PlayerState): { at: Vec3; own: boolean } {
  let own: Vec3 | undefined;
  const asks = g.mission.acts?.[g.s.step]?.mark;
  if (asks) g.safe('mark', () => { const at = asks(g.runtime, p); if (at) own = g.point(at); });
  return own ? { at: own, own: true } : { at: g.s.objective!.target!, own: false };
}

export function tellWay(g: Game) {
  const { s } = g, { players } = s, w = known.get(g);
  if (!s.objective?.target) { for (const p of players) { delete p.way; delete p.far; } return; }
  // One after the other, the one that was begun first.
  const open = w?.places.find((q) => q.waits.size && !q.now.done);
  if (open) {
    const { field } = open.now;
    field.go(w!.land, PORTION);
    open.now.done = field.over;
  }
  // Whoever waits for his way is asked between the others.
  const turn = s.time % EVERY, waits = w ? [...new Set(w.places.flatMap((q) => [...q.waits]))] : [], p = players[turn] ?? players.find((q) => q.id === waits[turn % waits.length]), goal = p && goalOf(g, p);
  if (!p || !goal) return;
  const way = wayFrom(g, p, goal.at);
  // The screen knows only the place of all: one of his own it is told, even if he can go straight at it.
  if (way?.at ?? goal.own) p.way = [...(way?.at ?? goal.at)]; else delete p.way;
  if (way) p.far = Math.min(4000, Math.round(way.far)); else delete p.far;
}

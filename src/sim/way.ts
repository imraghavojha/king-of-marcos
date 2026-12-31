import type { PlayerState, Vec3 } from '../shared/types.ts';
import { Field, type Land } from './land.ts';
import type { Game } from './index.ts';

// Where the marker stands. The mission names a place, and that place is often behind a wall: whoever runs at it ends up in front of bare bricks, or over the
// edge of a roof. So the marker stands at the next door, corner or stair of the way there, on the same map the soldiers walk by, and at the place itself as
// soon as he can simply go up to it. The mission never notices: its own target stays what it is.

/** Every so many ticks, for all players at once. */
const EVERY = 10;
/** Metres round a place in which it may have its ground. A sign hangs high, a bar lies across a door. */
const GROUND = 5;
/** Metres. So near he has reached a corner. So many squares of the way are looked at for the next one. Beyond NEAR, in the open, only a real way round counts. */
const REACHED = 2.5, FAR = 45, NEAR = 25, WALL = 9;
/** How many more squares the way to a place may have than an open field would, if he is to run straight at it. The map goes along its lines, not across. */
const DETOUR = 1.2, STEP = 2, SHOULDER = 0.28, KNEE = 0.6;
/** Radians between the place and the next corner of the way. Below that the place itself is shown, and a corner once shown stays until it is half of it. */
const AWAY = 0.7;

/** The way to the target from everywhere, for as long as the target and the town stay the same. Only a store: it holds nothing that could not be worked out again. */
interface Ways { land: Land; aim: number; revision: number; cuts: number; field: Field; done: boolean; /** Metres from a square, once asked. */ rest: Map<number, number> }
const known = new WeakMap<Game, Ways>();

const turned = (a: number) => Math.abs(a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI);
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

function ways(g: Game, aim: number, here: number): Ways {
  const { land } = g;
  let w = known.get(g);
  if (!w || w.land !== land || w.aim !== aim || w.revision !== land.revision || w.cuts !== land.cuts) {
    w = { land, aim, revision: land.revision, cuts: land.cuts, field: w?.field ?? new Field(), done: false, rest: new Map() };
    known.set(g, w);
    w.field.fill(land, aim, land.x[aim], land.z[aim], 0, 0, 0, 5000, 0);
  }
  // Only as far as it takes to get to him. Stopped here or later, the ways it has found are the same.
  while (!w.done && !(w.field.cost[here] >= 0)) {
    const had = w.field.count;
    w.field.go(land, 2000);
    w.done = w.field.count === had;
  }
  return w;
}
/** Metres to walk from this square, corners cut as people cut them. */
function rest({ land, field, rest: known }: Ways, from: number) {
  let sum = known.get(from);
  if (sum === undefined) {
    const c = land.corners(field.way(from, 1 << 14));
    sum = 0;
    for (let k = 3; k < c.length; k += 3) sum += Math.hypot(c[k] - c[k - 3], c[k + 1] - c[k - 2], c[k + 2] - c[k - 1]);
    known.set(from, sum);
  }
  return sum;
}

/** The next place on his way to the target and how many metres are left. Without a place he can go straight at the target. Null: there is no way that is known. */
export function wayFrom(g: Game, p: PlayerState, target: Vec3): { at?: Vec3; far: number } | null {
  const { land } = g, [x, y, z] = p.position;
  if (!land || p.stance === 'dead' || p.vehicle !== null || p.swimming || p.deck !== undefined || p.stunt) return null;
  const here = land.near(p.position, 2);
  if (here < 0) return null;
  const part = land.part[here], dx = target[0] - x, dz = target[2] - z, flat = Math.sqrt(dx * dx + dz * dz);
  let aim = land.near(target, GROUND, part);
  if (aim < 0) aim = land.near([target[0], g.world.groundHeight(target[0], target[2], target[1]), target[2]], GROUND, part);
  if (aim < 0) return null;
  const straight = { far: Math.hypot(dx, target[1] - y, dz) };
  if (aim === here) return straight;
  const all = ways(g, aim, here), { field } = all, steps = field.way(here, 1 << 14);
  if (!steps.length) return null;
  const least = flat < NEAR || walled(g, p, dx / flat, dz / flat) ? 0 : AWAY * (p.way ? 0.5 : 1);
  /** He sees it, at the height of a chest, and gets there by running at it, with his shoulders and over nothing. It takes all of it: there are windows and railings, and stairs seen from below or from their side. */
  const plain = (to: Vec3, at: number) => {
    const X = to[0] - x, Z = to[2] - z, d = Math.hypot(X, Z), u = d ? (Z / d) * SHOULDER : 0, v = d ? (-X / d) * SHOULDER : 0;
    return field.cost[here] - field.cost[at] <= DETOUR * (Math.abs(X) + Math.abs(Z)) + STEP && open(land, here, at) && !g.world.covered(x, y + 1.5, z, to[0], to[1] + 1.2, to[2])
      && [1, -1].every((side) => !g.world.covered(x + side * u, y + KNEE, z + side * v, to[0] + side * u, to[1] + KNEE, to[2] + side * v));
  };
  const ahead = (at: Vec3, square: number) => ({ at, far: Math.hypot(at[0] - x, at[1] - y, at[2] - z) + rest(all, square) });
  const shows = (to: Vec3) => turned(Math.atan2(to[0] - x, to[2] - z) - Math.atan2(dx, dz)) >= least;
  /** What he has been shown stays while the walk to it is as good as straight: a trunk that passes before it for a moment takes nothing away. */
  const still = (to: Vec3, at: number) => { const d = Math.hypot(to[0] - x, to[2] - z), walk = rest(all, here) - rest(all, at); return walk < d * 1.08 + 0.5 && walk > d * 0.9 - 1; };
  if (steps.length <= FAR && (plain(target, aim) || (!p.way && p.far !== undefined && still(target, aim)))) return straight;
  // The one he is going to stays until he is there, or has lost sight of it.
  if (p.way && (p.way[0] - x) ** 2 + (p.way[2] - z) ** 2 > REACHED * REACHED) {
    const at = land.near(p.way, 1, part);
    if (at >= 0 && field.cost[at] >= 0 && field.cost[at] < field.cost[here] && (plain(p.way, at) || still(p.way, at)) && shows(p.way)) return ahead(p.way, at);
  }
  let k = Math.min(FAR, steps.length - 1);
  while (k > 1 && !plain(land.point(steps[k]), steps[k])) k--;
  const at = land.point(steps[k]);
  return shows(at) ? ahead(at, steps[k]) : straight;
}

export function tellWay(g: Game) {
  const { s } = g, target = s.objective?.target;
  if (target && s.time % EVERY) return;
  for (const p of s.players) {
    const way = target ? wayFrom(g, p, target) : null;
    if (way?.at) p.way = [...way.at]; else delete p.way;
    if (way) p.far = Math.min(4000, Math.round(way.far)); else delete p.far;
  }
}

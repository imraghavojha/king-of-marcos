import type { Vec3, VehicleState } from '../../src/shared/types.ts';
import { vehicleHeight, withinVehicle } from '../../src/shared/vehicle.ts';
import type { World } from '../../src/sim/world.ts';
import { airAt, lungs, PACE, waysHere } from './under.ts';

// Half-metre search over the floors a player can stand on, with everything a player can do: steps, ledges, any drop, ladders and swimming.
// Began as tests/missions/b-path.ts, which only knows authored routes.
interface Node { p: Vec3; cost: number; rank: number; from?: Node; /** Seconds since his last air, in a mission with `under`. */ held?: number }
export interface Route {
  points: Vec3[];
  reached: boolean;
  /** Every place that can be reached was looked at. Only then does "not reached" mean "cannot be reached". */
  exhausted: boolean;
  /** How many places were looked at. */
  size: number;
}
/** As low as somebody gets without being asked to, and a little more. */
const LOW = 1.33;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Where one can go from each spot. The same for every plan until something changes, so it is worked out once and forgotten now and then. */
class Grid {
  revision = -1;
  course = '';
  plans = 0;
  readonly moves = new Map<number, number[]>();
}
const grids = new WeakMap<World, Grid>();
/**
 * What the pieces of the course are doing: waiting, moving, at rest or gone. None of it changes world.revision.
 * A piece that has started, landed or gone is a wall more or less, and nobody who sees it plans through it.
 * With `often` it also changes twice a second while something moves.
 */
export function courseState(w: World, often = false): string {
  const c = w.course;
  return c ? c.state.starts.map((_, i) => (c.state.gone.includes(i) ? 'g' : !c.begun(i) ? '' : c.moving(i) ? `m${often ? Math.floor(c.now / 15) : ''}` : 'r')).join() : '';
}
const spot = (x: number, y: number, z: number) => (Math.round(x * 2) + 16384) * 67108864 + (Math.round(z * 2) + 16384) * 1024 + (Math.round(y * 2) & 1023);

/** A car of the mission that stands. The world does not know it, and he planned his way straight through a bus and stood behind it for a minute and a half. */
type Cars = readonly Pick<VehicleState, 'kind' | 'position' | 'rotation'>[];
const inCar = (cars: Cars, x: number, y: number, z: number, r: number, h: number) => cars.some((v) => y + h > v.position[1] && y < v.position[1] + vehicleHeight[v.kind] - 0.01 && withinVehicle(v, x, z, r));
/** Steps, climbs and drops from a spot, as x, y, z and cost. */
function moves(w: World, x: number, y: number, z: number, cars: Cars): number[] {
  const out: number[] = [], shut = (X: number, Y: number, Z: number) => w.blocked(X, Y, Z, 0.32, 1.72) || (cars.length > 0 && inCar(cars, X, Y, Z, 0.32, 1.72));
  for (const [a, b] of DIRS) {
    let bent = 1;
    let foot = y, open = true;
    for (const k of [0.25, 0.5]) {
      const h = w.groundHeight(x + a * k, z + b * k, foot + 0.39);
      if (h < foot - 0.65) { open = false; break; }
      // Where only the head is in the way the legs duck by themselves (shared/movement.ts). Slower, but a way.
      if (shut(x + a * k, h, z + b * k)) { if (w.blocked(x + a * k, h, z + b * k, 0.32, LOW) || (cars.length && inCar(cars, x + a * k, h, z + b * k, 0.32, LOW))) { open = false; break; } bent = 2; }
      foot = h;
    }
    // Between two flights of a stair there can be a gap narrower than that, and somebody who cuts the corner falls through all floors.
    if (open && Math.abs(foot - y) > 0.15) for (const k of [0.125, 0.375]) if (w.groundHeight(x + a * k, z + b * k, Math.max(y, foot) + 0.39) < Math.min(y, foot) - 0.65) open = false;
    if (open) {
      const X = x + a / 2, Z = z + b / 2, depth = w.waterHeight(X, Z) - foot;
      // Swimming is slow but it is a way.
      out.push(X, foot, Z, (a && b ? 0.707 : 0.5) * (depth > 1.05 ? 4 : 1 + Math.max(0, depth) * 2) * bent);
      continue;
    }
    const X = x + a, Z = z + b, up = w.groundHeight(X, Z, y + 1.85);
    // A rail or a low wall in between has to be vaulted, and that needs standing room on top of it.
    let rail = y;
    for (const k of [0.3, 0.5, 0.7]) rail = Math.max(rail, w.groundHeight(x + a * k, z + b * k, y + 1.94));
    if (rail > y + 0.39 && (rail > y + 1.9 || shut(x + a * 0.6, rail, z + b * 0.6) || shut(x, rail, z))) continue;
    if (rail < y + 0.39 && shut(x + a / 2, y, z + b / 2)) continue;
    if (up > y + 0.39) { if (![0, 0.25, 0.5, 0.75, 1].some((k) => shut(x + a * k, up, z + b * k))) out.push(X, up, Z, 8 + (up - y) * 2); }
    else if (up < y - 0.6 && !shut(X, y, Z) && !shut(X, up, Z)) out.push(X, up, Z, 4 + Math.min(8, y - up));
  }
  return out;
}

export function route(w: World, from: Vec3, to: Vec3, near = 1.2, limit = 60_000, greed = 1.6, fresh = false, shunned?: (x: number, z: number, y: number, rise: number) => boolean, held = 0, parked: Cars = []): Route {
  let grid = grids.get(w);
  // Cars move and walls fall. Legs that run into something new find another way, so a plan may be a little out of date. A verdict may not.
  // What he wants to get into, or stands in or on, is not in his way.
  const cars = parked.filter((v) => !withinVehicle(v, to[0], to[2], near) && !withinVehicle(v, from[0], from[2], 0.1));
  const course = courseState(w, true) + cars.map((v) => v.position.map((q) => Math.round(q * 2))).join(';');
  if (!grid || fresh || grid.course !== course || (grid.revision !== w.revision && ++grid.plans > 10) || grid.plans > 60) { grid = new Grid(); grid.revision = w.revision; grid.course = course; grids.set(w, grid); }
  grid.plans++;
  const heap: Node[] = [], seen = new Set<number>(), dry = w.under ? new Map<number, number>() : null, wet = !!dry && !airAt(w, from);
  const left = (p: Vec3) => Math.hypot(p[0] - to[0], p[2] - to[2], (p[1] - to[1]) * 1.5);
  const push = (p: Vec3, cost: number, before?: Node) => {
    if (!Number.isFinite(p[1])) return;
    const n: Node = { p, cost, rank: cost + left(p) * greed, from: before };
    if (dry) { n.held = airAt(w, p) ? 0 : before ? before.held! + Math.hypot(p[0] - before.p[0], p[1] - before.p[1], p[2] - before.p[2]) / PACE : held; if (before && n.held > lungs(w)) return; }
    let k = heap.length;
    for (; k && heap[(k - 1) >> 1].rank > n.rank; k = (k - 1) >> 1) heap[k] = heap[(k - 1) >> 1];
    heap[k] = n;
  };
  const pop = () => {
    const top = heap[0], tail = heap.pop()!;
    if (heap.length) {
      let k = 0;
      for (let j = 1; j < heap.length; j = k * 2 + 1) { if (j + 1 < heap.length && heap[j + 1].rank < heap[j].rank) j++; if (heap[j].rank >= tail.rank) break; heap[k] = heap[j]; k = j; }
      heap[k] = tail;
    }
    return top;
  };
  // Somebody who is already under something low starts from there.
  const shut = (x: number, y: number, z: number) => w.blocked(x, y, z, 0.32, LOW) || (cars.length > 0 && inCar(cars, x, y, z, 0.32, LOW));
  // Pressed against a rail, the search would start inside its margin. Step clear of it first.
  if (!wet && shut(...from)) search: for (const r of [0.2, 0.4, 0.6, 0.9]) for (let k = 0; k < 12; k++) {
    const x = from[0] + Math.cos(k * 0.524) * r, z = from[2] + Math.sin(k * 0.524) * r, y = w.groundHeight(x, z, from[1] + 0.5);
    if (Math.abs(y - from[1]) < 0.9 && !shut(x, y, z)) { from = [x, y, z]; break search; }
  }
  // On the lattice, or no two plans would share a spot.
  const near0: Vec3 = [Math.round(from[0] * 2) / 2, from[1], Math.round(from[2] * 2) / 2];
  near0[1] = w.groundHeight(near0[0], near0[2], from[1] + 0.5);
  // Whoever swims in shallow water floats above its bed, and from the bed there would not be one step.
  if (dry && !wet && w.waterHeight(near0[0], near0[2]) - near0[1] > w.swimDepth(near0[0], near0[2])) near0[1] = Math.max(near0[1], from[1]);
  if (Math.abs(near0[1] - from[1]) < 0.6 && !shut(...near0)) from = near0;
  // In the middle of a jump there is no floor within reach, and a search beside the lattice would leave its shifted moves behind
  // for everybody after it: narrow doors were shut from then on. He starts from the spot he comes down on, or keeps his moves to himself.
  else {
    const down = [0, 0.5, -0.5].flatMap((a) => [0, 0.5, -0.5].map((b): Vec3 => [near0[0] + a, w.groundHeight(near0[0] + a, near0[2] + b, from[1] + 0.5), near0[2] + b])).find((q) => from[1] - q[1] < 1.6 && q[1] - from[1] < 0.6 && !shut(...q));
    const float: Vec3 = [near0[0], Math.round(from[1] * 2) / 2, near0[2]];
    if (wet && !shut(...float)) from = float;
    else if (down && !wet) from = down;
    else grid = new Grid();
  }
  push([...from], 0);
  let best: Node = heap[0], reached = false;
  while (heap.length && seen.size < limit) {
    const n = pop(), [x, y, z] = n.p, key = spot(x, y, z);
    // Under water a longer way with more air left is another way.
    if (dry ? (dry.get(key) ?? Infinity) <= n.held! + 1.5 : seen.has(key)) continue;
    seen.add(key);
    dry?.set(key, n.held!);
    if (left(n.p) < left(best.p)) best = n;
    if (Math.hypot(x - to[0], z - to[2]) < near && Math.abs(y - to[1]) < 1.7) { best = n; reached = true; break; }
    for (const [k, l] of (w.ladders ?? []).entries()) {
      if (w.ladderState[k]) continue;
      const top = l.foot[1] + l.height, side = Math.hypot(x - l.foot[0], z - l.foot[2]);
      if (side < 1.6 && Math.abs(y - top) < 1.7 && y > l.foot[1] + 1) push([...l.foot], n.cost + l.height * 1.5, n);
      if (side > 0.6 || Math.abs(y - l.foot[1]) > 0.6) continue;
      for (const r of [0.9, 1.4, 1.7]) for (let j = 0; j < 12; j++) { const X = l.foot[0] + Math.cos(j * 0.524) * r, Z = l.foot[2] + Math.sin(j * 0.524) * r, h = w.groundHeight(X, Z, top + 0.5); if (h > top - 1.6 && !shut(X, h, Z)) push([X, h, Z], n.cost + l.height * 1.5, n); }
    }
    let ways = grid.moves.get(key);
    if (!ways) grid.moves.set(key, (ways = dry ? waysHere(w, x, y, z, () => moves(w, x, y, z, cars)) : moves(w, x, y, z, cars)));
    for (let k = 0; k < ways.length; k += 4) if (!shunned?.(ways[k], ways[k + 2], ways[k + 1], ways[k + 1] - y)) push([ways[k], ways[k + 1], ways[k + 2]], n.cost + ways[k + 3], n);
  }
  const points: Vec3[] = [];
  for (let n: Node | undefined = best; n; n = n.from) points.push(n.p);
  return { points: points.reverse(), reached, exhausted: !reached && !heap.length, size: seen.size };
}

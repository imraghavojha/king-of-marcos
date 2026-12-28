import type { VehicleState } from '../shared/types.ts';
import type { Game } from './index.ts';

// Whoever is dead and has nothing under him falls until something holds him: at his death, wherever a script, a ladder or a throw
// had him just then, and again when what he lies on goes. Nothing here touches a man who lives.

/** `army.aboard` of a dead man. RIDES: heave.ts has moved him with his piece in this tick. LOOSE: he falls, or nobody has looked yet. Otherwise he lies. */
export const RIDES = 254, LOOSE = 255;
/** One dead man in so many is asked per tick whether his ground is still there: half a second at the latest after it went. */
export const ASKS = 15;
/** Metres of air under him that are no fall: a step, a sill, the edge of a slab. */
const STEP = 0.15,
  /** Nobody dead flies faster sideways than this, m/s. */
  FAST = 8,
  /** How deep somebody without breath lies in deep water, as those who swim there when they die. See water.ts. */
  FLOATS = 1.24,
  /** The world ends here, below, and above: a square that is gone has a height of its own (land.ts). */
  GONE = -800, SKY = 1e5;
/** Whoever is out of the world is nobody a mission waits for. */
export const inWorld = (v: { y: ArrayLike<number> }, i: number) => v.y[i] >= GONE && v.y[i] <= SKY;

/** The height at which something holds him who is at this place now. */
export function heldAt(g: Game, x: number, y: number, z: number) {
  const w = g.world, floor = w.groundHeight(x, z, y + 0.3), water = w.waterHeight(x, z);
  return water - floor > w.swimDepth(x, z) ? Math.max(floor, water - FLOATS) : floor;
}
const afloat = (v?: VehicleState) => v?.kind === 'glassBoat' && v.health > 0;
/** Metres of air under a thing to take that nobody means: places are written down up to so far above their floor. */
const HANGS = 0.9;
const falling = new WeakMap<object, number>();
/** What lies there to be taken comes down with the floor it lay on. Rifles and boxes hung in the air of the tower where a storey had been. */
function thingsFall(g: Game) {
  const { pickups, time } = g.s;
  for (let i = 0; i < pickups.length; i++) {
    const q = pickups[i], fast = falling.get(q);
    if (fast === undefined && (time + i) % ASKS) continue;
    const [x, y, z] = q.position;
    if (y < GONE || y > SKY) continue;
    const floor = Math.max(g.world.groundHeight(x, z, y + 0.3), g.world.waterHeight(x, z));
    if (fast === undefined && y - floor < HANGS) continue;
    const now = (fast ?? 0) + 9.81 / 30, to = y - now / 30;
    // A place of its own: `at` of the action that put it there is still that of the mission.
    q.position = [x, Math.max(floor, to), z];
    if (to <= floor) falling.delete(q); else falling.set(q, now);
  }
}
/** Metres from the middle of him to where his weight ends, how much lower it has to be there, and m/s sideways while he slides off. */
const HALF = 0.35, DROP = 0.5, SLIDES = 1.37;
/** Nobody lies across the top of a fence, a wall or a post: the way he comes off it, or nothing if it carries him. The way he was going first, then the shorter fall. */
function off(g: Game, i: number, y: number): [number, number] | undefined {
  const a = g.s.army, { x: X, z: Z } = a.view, x = X[i], z = Z[i];
  let best: [number, number] | undefined, most = -Infinity;
  for (let k = 0; k < 4; k++) {
    const c = Math.cos((k * Math.PI) / 4), s = Math.sin((k * Math.PI) / 4), one = heldAt(g, x + c * HALF, y, z + s * HALF), two = heldAt(g, x - c * HALF, y, z - s * HALF);
    if (one > y - DROP || two > y - DROP) continue;
    for (const [n, floor] of [[1, one], [-1, two]]) {
      const good = floor + 100 * Math.sign(Math.round((a.vx[i] * c + a.vz[i] * s) * n));
      if (good > most && floor > GONE && !g.world.blocked(x + c * n * 0.5, y - DROP, z + s * n * 0.5, 0.28, 0.6)) (most = good), (best = [c * n, s * n]);
    }
  }
  return best;
}
/** He is on his way off a narrow top, and until the last of him is over the edge he stays at its height. */
function slides(g: Game, i: number) {
  const a = g.s.army, b = a.view, x = b.x[i], y = b.y[i], z = b.z[i], fast = Math.hypot(a.vx[i], a.vz[i]);
  if (a.vy[i] || Math.abs(fast - SLIDES) > 0.001) return false;
  const u = a.vx[i] / fast, w = a.vz[i] / fast, at = (m: number) => heldAt(g, x + u * m, y, z + w * m);
  if (at(HALF) > y - DROP || ![0, 0.1, 0.2, 0.3, 0.4].some((m) => at(-m) >= y - STEP)) return false;
  (b.x[i] = x + a.vx[i] / 30), (b.z[i] = z + a.vz[i] / 30);
  return true;
}
/** Something is under him. Does it hold him? */
function rests(g: Game, i: number) {
  const a = g.s.army, way = off(g, i, a.view.y[i]);
  a.aboard[i] = way ? LOOSE : 0;
  a.vy[i] = 0;
  (a.vx[i] = way ? way[0] * SLIDES : 0), (a.vz[i] = way ? way[1] * SLIDES : 0);
}
/** Right after heaveTick. */
export function restTick(g: Game) {
  thingsFall(g);
  const s = g.s, a = s.army, b = a.view;
  for (let i = 0; i < b.count; i++) {
    if (a.hp[i] > 0) {
      // A surgeon has had him up again before he was down.
      if (a.aboard[i] === LOOSE) a.aboard[i] = 0;
      continue;
    }
    if (a.aboard[i] === RIDES || b.engine[i] || !inWorld(b, i)) continue;
    if (a.aboard[i] !== LOOSE && (s.time + i) % ASKS) continue;
    // A car pushes him along, or he lies in a boat that still floats.
    if (a.drag[i] || afloat(s.vehicles[a.deck[i] - 1])) continue;
    if (a.aboard[i] === LOOSE && slides(g, i)) continue;
    const y = b.y[i], floor = heldAt(g, b.x[i], y, b.z[i]);
    if (a.aboard[i] !== LOOSE) {
      if (y - floor <= STEP) continue;
      a.vx[i] = a.vy[i] = a.vz[i] = 0;
    } else if (y - floor <= (a.vy[i] < 0 ? 0 : STEP)) {
      rests(g, i);
      continue;
    }
    a.aboard[i] = LOOSE;
    a.vy[i] = Math.min(0, a.vy[i]) - 9.81 / 30;
    // He falls on the way he was going when he died, until something is in that way.
    const fast = Math.hypot(a.vx[i], a.vz[i]), k = Math.min(1, FAST / Math.max(fast, 1e-6)) / 30, X = b.x[i] + a.vx[i] * k, Z = b.z[i] + a.vz[i] * k;
    if (fast > 0.05 && !g.world.blocked(X, y, Z, 0.28, 0.6)) (b.x[i] = X), (b.z[i] = Z);
    else a.vx[i] = a.vz[i] = 0;
    const under = fast > 0.05 ? heldAt(g, b.x[i], y, b.z[i]) : floor, to = y + a.vy[i] / 30;
    b.y[i] = Math.max(under, to);
    if (to <= under) rests(g, i);
  }
}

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
/** Right after heaveTick. */
export function restTick(g: Game) {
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
    const y = b.y[i], floor = heldAt(g, b.x[i], y, b.z[i]);
    if (a.aboard[i] !== LOOSE) {
      if (y - floor <= STEP) continue;
      a.vx[i] = a.vy[i] = a.vz[i] = 0;
    } else if (y - floor <= (a.vy[i] < 0 ? 0 : STEP)) {
      a.aboard[i] = a.vx[i] = a.vy[i] = a.vz[i] = 0;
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
    if (to <= under) a.aboard[i] = a.vx[i] = a.vy[i] = a.vz[i] = 0;
  }
}

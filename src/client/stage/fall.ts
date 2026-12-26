import type { Vec3 } from '../../shared/types.ts';
import type { WorldQuery } from '../core/context.ts';

// What has gone over an edge ends on the ground or against a wall: never in it, never through it, and it stays where it came down.
// Worked out once, in the moment it leaves, for the whole way. In the pictures after that it costs nothing.

export type Ways = Pick<WorldQuery, 'floorBelow' | 'raycast'>;
export interface Way {
  /** Seconds until it lies. Infinity: below it there is nothing. */
  t: number;
  at: Vec3;
  /** From this second on it goes straight down, because a wall was in its way. */
  wall?: { t: number; at: Vec3 };
}
const LONGEST = 9;
/** `go`: where it would be after t seconds if nothing were in its way. `step`: seconds between two looks. `lift`: from its lowest point to where its place is measured. */
export function way(go: (t: number) => Vec3, world: Ways, step = 0.1, lift = 0): Way {
  let a = go(0), wall: Way['wall'];
  for (let t = step; t <= LONGEST; t += step) {
    let b = go(t);
    if (wall) b = [wall.at[0], b[1], wall.at[2]];
    const dx = b[0] - a[0], dz = b[2] - a[2], flat = Math.hypot(dx, dz);
    // Only houses. What moves is somewhere else by the time it gets there.
    if (flat > 0.02) {
      const hit = world.raycast([a[0], a[1] + 0.05, a[2]], [dx / flat, 0, dz / flat], flat + 0.05);
      if (hit && hit.building >= 0 && Math.abs(hit.normal[1]) < 0.6) {
        const back = Math.max(0, hit.distance - 0.08) / flat;
        wall = { t: t - step + step * Math.min(1, back), at: [a[0] + dx * Math.min(1, back), 0, a[2] + dz * Math.min(1, back)] };
        b = [wall.at[0], b[1], wall.at[2]];
      }
    }
    const floor = world.floorBelow?.(b[0], b[2], a[1] - lift + 0.1, true) ?? -Infinity;
    if (b[1] - lift <= floor) {
      const k = Math.max(0, Math.min(1, (a[1] - lift - floor) / Math.max(1e-6, a[1] - b[1])));
      return { t: t - step + step * k, at: [a[0] + (b[0] - a[0]) * k, floor + lift, a[2] + (b[2] - a[2]) * k], ...(wall && { wall }) };
    }
    a = b;
  }
  return { t: Infinity, at: a, ...(wall && { wall }) };
}
/** Where it is after t seconds. */
export function on(w: Way, go: (t: number) => Vec3, t: number): Vec3 {
  if (t >= w.t) return w.at;
  const p = go(t);
  return w.wall && t > w.wall.t ? [w.wall.at[0], p[1], w.wall.at[2]] : p;
}
/** Is there still something under what lies there? A floor may break later. */
export const holds = (w: Way, world: Ways, lift = 0) => (world.floorBelow?.(w.at[0], w.at[2], w.at[1] - lift + 0.1, true) ?? -Infinity) > w.at[1] - lift - 0.15;
/** An angle that turned until it touched the ground, `since` seconds ago: it lies down flat within a sixth of a second. `half`: also upside down. */
export function rests(angle: number, since: number, half: boolean) {
  const turn = half ? Math.PI : 2 * Math.PI, to = Math.round(angle / turn) * turn;
  return angle + (to - angle) * Math.min(1, Math.max(0, since) * 6);
}

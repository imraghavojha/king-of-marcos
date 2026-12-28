import { handling, vehicleHeight } from '../shared/vehicle.ts';
import type { Game } from './index.ts';
import { fits } from './horse.ts';
import { before } from './jostle.ts';

type Car = Game['s']['vehicles'][number];
// Same nose and croup as the led horse. Project the whole animal onto both
// axes of the chassis, including the turn of the neck when the rider veers.
const HALF = 1.22, CENTER = 0.10, RADIUS = 0.34, PACING = 2 * HALF;
const groundCar = (v: Car, y: number) => v.kind !== 'glassBoat' && v.kind !== 'horse' &&
  y > v.position[1] - 1.2 && y < v.position[1] + vehicleHeight[v.kind] - 0.35;

function hull(v: Car, x: number, z: number, yaw: number, t = 0) {
  const h = handling[v.kind], c = Math.cos(v.yaw), s = Math.sin(v.yaw),
    dx = x - v.position[0] - v.velocity[0] * t, dz = z - v.position[2] - v.velocity[2] * t,
    across = Math.sin(v.yaw - yaw), forward = Math.cos(v.yaw - yaw),
    side = dx * c - dz * s + CENTER * across, along = -dx * s - dz * c + CENTER * forward,
    flank = h.width + HALF * Math.abs(across) + RADIUS - Math.abs(side),
    end = h.length + HALF * Math.abs(forward) + RADIUS - Math.abs(along);
  return { c, s, side, along, flank, end, forward, across };
}

/** A moving car will not be where the rider sees it now. Try the next lane
 * while there is still space to turn. When riding level, leave a horse length. */
export function crossesCar(g: Game, x: number, y: number, z: number, yaw: number, seconds: number) {
  for (const v of g.s.vehicles) {
    if (!groundCar(v, y) || v.velocity[0] ** 2 + v.velocity[2] ** 2 < 0.25) continue;
    const h = handling[v.kind], reach = h.length + PACING + 1;
    if (Math.abs(x - v.position[0] - v.velocity[0] * seconds) > reach ||
        Math.abs(z - v.position[2] - v.velocity[2] * seconds) > reach) continue;
    const { side, end, flank, forward } = hull(v, x, z, yaw, seconds);
    if (end > 0 && (flank > 0 || (forward > 0.7 && Math.abs(side) < h.width + PACING))) return true;
  }
  return false;
}

/** A lance can reach over a door, not through the bonnet or tailgate. */
export function besideCar(v: Car, x: number, y: number, z: number, yaw: number) {
  if (!groundCar(v, y)) return v.kind === 'horse' || v.kind === 'glassBoat';
  const { flank, along } = hull(v, x, z, yaw);
  return flank <= 0 && Math.abs(along) <= handling[v.kind].length;
}

/** Last contact after the driver, the scripted rides and the foot soldiers
 * have all moved. A turn of a moving bonnet can reach a stationary horse.
 * Resolve on the near face only, keeping its feet on the same floor. */
export function horseCars(g: Game) {
  const { army: a, vehicles, counters } = g.s, b = a.view, w = g.world;
  for (let i = 0; i < b.count; i++) {
    if (!(b.flags[i] & 8) || !(a.hp[i] > 0) || a.aboard[i] || a.deck[i] || a.drag[i]) continue;
    for (const v of vehicles) {
      const x = b.x[i], y = b.y[i], z = b.z[i], yaw = b.yaw[i], h = handling[v.kind];
      if (!groundCar(v, y) || Math.abs(x - v.position[0]) > h.length + 4 || Math.abs(z - v.position[2]) > h.length + 4) continue;
      const { side, along, flank, end, forward, across: cross, c, s } = hull(v, x, z, yaw);
      if (end <= 0) continue;
      const pacing = forward > 0.7 && v.speed > 2 && Math.abs(side) > h.width,
        room = pacing ? Math.min(0.10, h.width + PACING - Math.abs(side)) : 0;
      if (flank <= 0 && room <= 0) continue;
      const across = (side < 0 ? -1 : 1) * (Math.max(room, flank) + 0.015),
        ahead = (along < 0 ? -1 : 1) * (end + 0.015);
      const move = (dx: number, dz: number, angle = yaw) => {
        const X = x + dx, Z = z + dz, Y = w.groundHeight(X, Z, y + 0.42);
        if (Math.abs(Y - y) > 0.85 || !fits(w, X, Y, Z, angle, true)) return false;
        b.x[i] = X;
        b.yaw[i] = angle;
        b.z[i] = Z;
        if (!a.thrown[i]) b.y[i] = Y;
        if (a.rein[i]) { a.reinX[i] = X; a.reinZ[i] = Z; a.rein[i] = angle; }
        if (b.pose[i]) counters['horse/shift/' + b.id[i]] = g.s.time;
        return true;
      };
      // At a corner the projections onto the two car axes can overlap
      // while the bumper is clear of the entire horse. Also test the
      // normal to its spine, and use the shortest separating direction.
      if (flank > 0) {
        const offset = side * forward - along * cross;
        const corner = h.width * Math.abs(forward) + h.length * Math.abs(cross) + RADIUS - Math.abs(offset);
        if (corner <= 0) continue;
        if (corner < Math.min(flank, end)) {
          const step = Math.sign(offset || 1) * (corner + 0.015);
          if (move(Math.cos(yaw) * step, -Math.sin(yaw) * step)) continue;
        }
      }
      const slide = () => move(c * across, -s * across);
      const stop = () => flank > 0 && end < 1.6 && move(-s * ahead, -c * ahead);
      if (end < flank ? stop() || slide() : slide() || stop()) continue;
      if (flank <= 0) continue;
      // A parked car against a wall can leave no room along either normal.
      // Keep the previous step, including its heading, before trying to pivot.
      const was = before(g);
      if (was && i < was.count && was.id[i] === b.id[i] &&
          (was.x[i] - x) ** 2 + (was.z[i] - z) ** 2 < 1 &&
          move(was.x[i] - x, was.z[i] - z, was.yaw[i])) continue;
      // A moving car may also have taken the last foothold. Give ground
      // diagonally with the shortest safe turn instead of changing sides.
      for (const turn of [0, 0.1, -0.1, 0.2, -0.2]) {
        if (move(0, 0, yaw + turn)) break;
        const f = Math.min(0.55, Math.abs(across)) * Math.sign(across);
        const l = Math.min(0.55, Math.abs(ahead)) * Math.sign(ahead);
        if (move(c * f - s * l, -s * f - c * l, yaw + turn)) break;
      }
    }
  }
}

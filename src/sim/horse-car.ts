import { outline, reach, vehicleHeight } from '../shared/vehicle.ts';
import type { Game } from './index.ts';

type Car = Game['s']['vehicles'][number];
// Same nose and croup as the led horse. Project the whole animal onto both
// axes of the chassis, including the turn of the neck when the rider veers.
const HALF = 1.22, CENTER = 0.10, RADIUS = 0.34, PACING = 2 * HALF;
const groundCar = (v: Car, y: number) => v.kind !== 'glassBoat' && v.kind !== 'horse' &&
  y > v.position[1] - 1.2 && y < v.position[1] + vehicleHeight[v.kind] - 0.35;

function hull(v: Car, x: number, z: number, yaw: number, t = 0) {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw),
    dx = x - v.position[0] - v.velocity[0] * t, dz = z - v.position[2] - v.velocity[2] * t,
    across = Math.sin(v.yaw - yaw), forward = Math.cos(v.yaw - yaw),
    side = dx * c - dz * s + CENTER * across, along = -dx * s - dz * c + CENTER * forward,
    flank = outline[v.kind].wide + HALF * Math.abs(across) + RADIUS - Math.abs(side),
    end = reach(v.kind, along) + HALF * Math.abs(forward) + RADIUS - Math.abs(along);
  return { c, s, side, along, flank, end, forward, across };
}

/** A moving car will not be where the rider sees it now. Try the next lane
 * while there is still space to turn. When riding level, leave a horse length. */
export function crossesCar(g: Game, x: number, y: number, z: number, yaw: number, seconds: number) {
  for (const v of g.s.vehicles) {
    if (!groundCar(v, y) || v.velocity[0] ** 2 + v.velocity[2] ** 2 < 0.25) continue;
    const { wide, front, back } = outline[v.kind], far = Math.max(front, back) + PACING + 1;
    if (Math.abs(x - v.position[0] - v.velocity[0] * seconds) > far ||
        Math.abs(z - v.position[2] - v.velocity[2] * seconds) > far) continue;
    const { side, end, flank, forward } = hull(v, x, z, yaw, seconds);
    if (end > 0 && (flank > 0 || (forward > 0.7 && Math.abs(side) < wide + PACING))) return true;
  }
  return false;
}

/** A lance can reach over a door, not through the bonnet or tailgate. */
export function besideCar(v: Car, x: number, y: number, z: number, yaw: number) {
  if (!groundCar(v, y)) return v.kind === 'horse' || v.kind === 'glassBoat';
  const { flank, along } = hull(v, x, z, yaw);
  return flank <= 0 && Math.abs(along) <= reach(v.kind, along);
}

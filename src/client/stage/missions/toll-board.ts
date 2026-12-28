import type { Vec3 } from '../../../shared/types.ts';
import { clamp, face, mix, type Frame } from '../score.ts';

// The chairs, the aisle between the counter and the windows, then the narrow
// opening in the sloping wall. Clear the last window before turning to the cars.
const waiting: Vec3[] = [
  [2379.55, -28.1, -361.15], [2378.6, -28.1, -361.9], [2377.65, -28.1, -362.3], [2376.65, -28.1, -362.8],
  [2375.5, -28.1, -362.55], [2375, -28.1, -363.35], [2373.8, -28.1, -363.7], [2374.25, -28.1, -364.9],
];
const door: Vec3[] = [[2381, -28.1, -360.95], [2386.1, -28.2, -359.55], [2387.4, -28.2, -358.55]];
// Leave the apron clear for the pickup. Switching paths when it moves
// would shift everyone already running across the lot.
const lot: Vec3[] = [[2387.85, -28.2, -356.8], [2394.1, -28.45, -356.8], [2395.5, -28.5, -364.5], [2398.3, -28.65, -374.4]];
const distance = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
type Axes = (x: number, y: number, z: number) => Vec3;
/** `full`: players sit in it. */
export interface Ride { at: Axes; full: boolean; near: boolean }

/**
 * Eight at the tables, and from there into the two cars. They stay in them, with their heads down, for as long as the cars are on their way: before, whoever stood
 * beside the door saw them get in and be gone, and later others get out of the empty car to push it. `out`: seconds since they ran, `busy`: who of them is outside pushing.
 */
export function board(f: Frame, roles: string[], out: number, cars: (Ride | undefined)[], busy: ReadonlySet<number> = new Set()) {
  waiting.forEach((start, i) => {
    const key = 'held' + i, role = roles[i], time = out - i * 0.36, ride = cars[i >> 2], car = ride?.at;
    if (busy.has(i)) return;
    // Their car has burned, or is far away.
    if (out > 18 && !ride?.near) return;
    if (time <= 0 || !car) {
      f.actor(key, role, start, i % 3 === 0 ? 'hide' : i % 3 === 1 ? 'sit' : 'wait', 2.7 + i * 0.52, { ground: true });
      return;
    }
    const side = i % 2 ? 1 : -1, row = i % 4 < 2 ? 0 : 1.05;
    const corner = car(side * 1.55, 0, 3.35), step = car(side * 1.55, 0, row);
    // The door on their side they reach straight across the lot. To the other
    // one they go round the tail, wide enough for the post that stands there.
    const end = lot[lot.length - 1], near = distance(end, step) < distance(end, car(-side * 1.55, 0, row));
    let p = start, remaining = time * 4.65;
    for (const q of [...door, ...lot, ...(near ? [] : [car(side * 0.3, 0, 4.3), corner]), step]) {
      const d = distance(p, q);
      // Start the swing a quarter-second before he gets to the sill. Close
      // behind his feet, without leaving it open while he ducks out of sight.
      if (q === step && remaining >= d - 1.2 && remaining < d + 0.62 * 4.65) {
        f.holdDoor?.(f.s.vehicles[1 + (i >> 2)].id, (row ? 'doorR' : 'doorF') + (side < 0 ? 'L' : 'R'));
      }
      if (remaining < d) {
        f.actor(key, role, mix(p, q, remaining / d), 'run', face(p, q), { ground: true });
        return;
      }
      remaining -= d;
      p = q;
    }
    const s = remaining / 4.65;
    // With players on the seats there is room for them on the floor only.
    const seat = car(side * 0.46, ride!.full ? -0.33 : 0.02, row);
    f.actor(key, role, mix(step, seat, clamp(s / 0.55)), s < 0.4 ? 'hide' : 'sitDuck', face(car(0, 0, 0), car(0, 0, -1)));
  });
}

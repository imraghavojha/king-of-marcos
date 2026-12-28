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

export function board(f: Frame, roles: string[], out: number, cars: Axes[]) {
  waiting.forEach((start, i) => {
    const key = 'held' + i, role = roles[i], time = out - i * 0.36, car = cars[i >> 2];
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
    if (s >= 1.4) return;
    const seat = car(side * 0.46, 0.02 - 0.35 * clamp((s - 0.7) / 0.6), row);
    f.actor(key, role, mix(step, seat, clamp(s / 0.55)), s < 0.4 ? 'hide' : 'sitDuck', face(car(0, 0, 0), car(0, 0, -1)));
  });
}

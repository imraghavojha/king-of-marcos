import type { Vec3 } from '../../../shared/types.ts';
import { face, mix, type Frame } from '../score.ts';

// A door, the outside of the rear wing, then the bumper. Distances are local to
// the suburban so the same footsteps work while it rolls and on either side.
type Step = [seconds: number, side: number, back: number];
const walt: Step[] = [[0, 0.48, -0.88], [0.24, 0.48, -0.88], [0.69, 1.49, -0.88], [1.87, 1.49, 2.55], [2.06, 1.34, 3.08], [2.5, 0, 3.08]];
const rear: Step[] = [[0, 0.48, 1.08], [0.24, 0.48, 1.08], [0.69, 1.49, 1.08], [1.25, 1.49, 2.55], [1.45, 1.34, 3.08], [1.65, 0.75, 3.08]];
const side: Step[] = [[0, 0.48, 0.08], [0.24, 0.48, 0.08], [0.69, 1.49, 0.08], [0.92, 1.49, 0.61]];

type Axes = (x: number, y: number, z: number) => Vec3;
/** Which of the eight in the cars (toll-board.ts) push: the two behind get out first, then the two before them. */
const WHO = [2, 3, 0, 1];
/** Gives back who of them is outside. Whoever is not sits in the car. */
export function pushers(f: Frame, at: Axes, roles: string[]) {
  const busy = new Set<number>();
  const all = f.age('stall/all'), w = f.age('stall/walt'), goes = f.age('stall/starts');
  // If the passengers got there first, Walt stays at the wheel. Otherwise
  // they wait for him to pass, and board ahead of him on the way back.
  const wheel = all >= 0 && (w < 0 || w < all);
  for (let i = -1; i < 4; i++) {
    const driver = i === -1, path = driver ? walt : i < 2 ? rear : side, sign = driver || !(i % 2) ? -1 : 1;
    if (driver && wheel) continue;
    const elapsed = driver ? w : (wheel ? all : Math.min(all, w - 1.65)) - i * 0.35;
    // The engine can catch halfway out of a door. Retrace only the steps
    // already taken, including ducking back onto the seat.
    const end = path[path.length - 1][0];
    const back = driver && all >= 0 ? Math.max(0, goes - 0.32) * 1.15 : goes;
    const t = goes < 0 ? Math.min(elapsed, end) : Math.min(elapsed - goes, end) - back;
    if (t < 0) continue;
    if (t <= 0.79 || (goes >= 0 && back > 0 && t < 1)) {
      f.holdDoor?.(f.s.vehicles[1].id, (path === rear ? 'doorR' : 'doorF') + (sign < 0 ? 'L' : 'R'));
    }
    let k = 1;
    while (path[k][0] < t) k++;
    const [a, x, z] = path[k - 1], [b, X, Z] = path[k], h = 0.02;
    const from = at(sign * x, h, z), to = at(sign * X, h, Z), place = mix(from, to, (t - a) / (b - a));
    const pushing = t === end, seated = t <= 0.24, outside = t >= 0.69;
    const yaw = seated || pushing ? face(at(0, 0, 0), at(pushing && path === side ? -sign * 0.45 : 0, 0, -1)) : goes < 0 ? face(from, to) : face(to, from);
    if (!driver) busy.add(WHO[i]);
    f.actor(driver ? 'person:walt' : 'held' + WHO[i], driver ? 'neighbour' : roles[WHO[i]], place,
      seated ? 'sitDuck' : !outside ? 'hide' : pushing ? 'push' : driver && goes < 0 ? 'walk' : 'run', yaw, { ground: outside });
  }
  return busy;
}

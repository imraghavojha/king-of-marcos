import type { Vec3 } from '../../../shared/types.ts';
import { face, mix, type Frame } from '../score.ts';
import { SUBURBAN } from './toll-board.ts';

// A door, the outside of the rear wing, then the bumper. Distances are local to
// the suburban so the same footsteps work while it rolls and on either side.
type Step = [seconds: number, side: number, back: number];
const rear: Step[] = [[0, 0.48, 1.08], [0.24, 0.48, 1.08], [0.69, 1.49, 1.08], [1.25, 1.49, 2.55], [1.45, 1.34, 3.08], [1.65, 0.75, 3.08]];
const side: Step[] = [[0, 0.48, 0.08], [0.24, 0.48, 0.08], [0.69, 1.49, 0.08], [0.92, 1.49, 0.61]];

type Axes = (x: number, y: number, z: number) => Vec3;
/** Which of the eight in the cars (toll-board.ts) push: the two behind get out first, then whoever sits beside Walt. He stays at the wheel, that is held0. */
const WHO = [2, 3, 1];
/** Gives back who of them is outside. Whoever is not sits in the car. */
export function pushers(f: Frame, at: Axes, roles: string[]) {
  const busy = new Set<number>(), all = f.age('stall/all'), goes = f.age('stall/starts');
  WHO.forEach((who, i) => {
    const path = i < 2 ? rear : side, sign = who % 2 ? 1 : -1, elapsed = all - i * 0.35;
    // The engine can catch halfway out of a door. Retrace only the steps
    // already taken, including ducking back onto the seat.
    const end = path[path.length - 1][0], t = goes < 0 ? Math.min(elapsed, end) : Math.min(elapsed - goes, end) - goes;
    if (all < 0 || t < 0) return;
    if (t <= 0.79 || (goes > 0 && t < 1)) f.holdDoor?.(f.s.vehicles[1].id, (path === rear ? 'doorR' : 'doorF') + (sign < 0 ? 'L' : 'R'));
    let k = 1;
    while (path[k][0] < t) k++;
    const [a, x, z] = path[k - 1], [b, X, Z] = path[k], h = (to: number) => (to < 0.5 ? SUBURBAN.floor : 0.02);
    const from = at(sign * x, h(x), z), to = at(sign * X, h(X), Z), place = mix(from, to, (t - a) / (b - a));
    const pushing = t === end, seated = t <= 0.24, outside = t >= 0.69;
    const yaw = seated || pushing ? face(at(0, 0, 0), at(pushing && path === side ? -sign * 0.45 : 0, 0, -1)) : goes < 0 ? face(from, to) : face(to, from);
    busy.add(who);
    f.actor('held' + who, roles[who], place, seated ? 'sitDuck' : !outside ? 'hide' : pushing ? 'push' : 'run', yaw, { ground: outside });
  });
  return busy;
}

import type { Vec3, VehicleState } from '../../../shared/types.ts';
import { aboard } from '../aboard.ts';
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
/** `full`: players sit in it. `lost`: seconds since it became a wreck. `ways`: where they run from it, one after the other, and how many seconds ago each was free. */
export interface Ride { at: Axes; /** The car itself, as it lies: whoever sits in it tips with it. */ car?: VehicleState; full: boolean; near: boolean; lost?: number; ways?: readonly { since: number; way: readonly Vec3[] }[] }
/** The seats of the two cars: the first four sit in the suburban, the others in the sedan. The places of the players' seats, in their order, are in vehicles/specs.ts. The carpet of the suburban is at 0.52, its underside at 0.36 and its roof at 1.84; of the sedan 0.33, 0.20 and 1.32, and who sits upright in it needs 1.16. `floor`: metres over the road at which the shoes of whoever sits in it are, behind its sills. `spare`: where those go whose seat a player has, to the right and back. */
export const SUBURBAN = { floor: 0.52, spare: [[-0.42, 1.5], [0.42, 1.5], [0, 1.05], [0, 0.1]] }, SEDAN = { floor: 0.18, spare: [[0, 1.05], [0, 0.1], [0, 0.6], [0, 0.35]] };
/** Metres at which nobody can tell whether somebody sits in a car. At sixty, as it was, whoever left one of the two behind saw it empty itself. */
export const TELL = 95;
/** Metres a second, and seconds to climb out. */
const RUN = 4.65, OUT = 0.6;

/**
 * Eight at the tables, and from there into the two cars. They stay in them, with their heads down, for as long as the cars are on their way: before, whoever stood
 * beside the door saw them get in and be gone, and later others get out of the empty car to push it. `out`: seconds since they ran, `busy`: who of them is outside pushing.
 */
export function board(f: Frame, roles: string[], out: number, cars: (Ride | undefined)[], busy: ReadonlySet<number> = new Set()) {
  waiting.forEach((start, i) => {
    const key = 'held' + i, role = roles[i], time = out - i * 0.36, ride = cars[i >> 2], car = ride?.at;
    if (busy.has(i)) return;
    // Their car is far away.
    if (out > 18 && !ride?.near && ride?.lost === undefined) return;
    if (time <= 0 || !car) {
      f.actor(key, role, start, i % 3 === 0 ? 'hide' : i % 3 === 1 ? 'sit' : 'wait', 2.7 + i * 0.52, { ground: true });
      return;
    }
    const side = i % 2 ? 1 : -1, row = i % 4 < 2 ? 0 : 1.05;
    const corner = car(side * 1.55, 0, 3.35), step = car(side * 1.55, 0, row);
    // The door on their side they reach straight across the lot. To the other
    // one they go round the tail, wide enough for the post that stands there.
    const end = lot[lot.length - 1], near = distance(end, step) < distance(end, car(-side * 1.55, 0, row));
    let p = start, remaining = time * RUN;
    for (const q of [...door, ...lot, ...(near ? [] : [car(side * 0.3, 0, 4.3), corner]), step]) {
      const d = distance(p, q);
      // Start the swing a quarter-second before he gets to the sill. Close
      // behind his feet, without leaving it open while he ducks out of sight.
      if (q === step && remaining >= d - 1.2 && remaining < d + 0.62 * RUN) {
        f.holdDoor?.(f.s.vehicles[1 + (i >> 2)].id, (row ? 'doorR' : 'doorF') + (side < 0 ? 'L' : 'R'));
      }
      if (remaining < d) {
        f.actor(key, role, mix(p, q, remaining / d), 'run', face(p, q), { ground: true });
        return;
      }
      remaining -= d;
      p = q;
    }
    const s = remaining / RUN;
    // Whoever had not got in yet turns round at its door.
    if (ride!.lost !== undefined) { flees(f, key, role, i, ride!, Math.min(ride!.lost, s), s - ride!.lost > 0.55, side, row); return; }
    const [seat, lies] = sits(ride!, i);
    f.actor(key, role, mix(step, seat, clamp(s / 0.55)), s < 0.4 ? 'hide' : 'sitDuck', face(car(0, 0, 0), car(0, 0, -1)), s < 0.55 ? {} : lies);
  });
}

/** Where the one of the eight sits, and how he is turned there. They sat as high over the road as on a chair, with their shoes under the car, or a foot lower yet when players were in it. */
export function sits(ride: Pick<Ride, 'at' | 'car'>, i: number): [at: Vec3, lies: { tips?: true; yaw?: number; pitch?: number; roll?: number }] {
  const { car } = ride, { floor, spare } = i < 4 ? SUBURBAN : SEDAN, seat = i % 4, on = car && aboard(car);
  const [x, z] = seat < (car?.occupants.length ?? 0) ? spare[seat] : [seat % 2 ? 0.46 : -0.46, seat < 2 ? 0 : 1.05];
  return [(on ? on.at : ride.at)(x, floor, z), on ? on.turned() : {}];
}

/** Out of the wreck on his own side, and away from it, one after the other. Where his way ends he keeps his head down, until there is another one. */
function flees(f: Frame, key: string, role: string, i: number, ride: Ride, lost: number, sat: boolean, side: number, row: number) {
  const { at } = ride, step = at(side * 1.55, 0, row), seat = sat ? sits(ride, i)[0] : step, late = (i % 4) * 0.35, t = lost - late;
  if (t < OUT) { f.actor(key, role, mix(seat, step, clamp(t / OUT)), sat && t < 0.1 ? 'sitDuck' : 'hide', t < 0.1 ? face(at(0, 0, 0), at(0, 0, -1)) : face(at(0, 0, 0), at(side, 0, 0)), { ground: !sat || t > OUT / 2 }); return; }
  let p = step, yaw = face(at(0, 0, 0), at(side, 0, 0));
  for (const { since, way } of ride.ways ?? []) {
    let left = (Math.min(since, lost) - late - OUT) * RUN;
    if (left <= 0) break;
    for (const [n, w] of way.entries()) {
      // Not in single file, and at its end not in each other.
      const to = way[n + 1] ?? w, from = way[n + 1] ? w : way[n - 1] ?? p, yawed = face(from, to), aside = (i % 4 - 1.5) * 0.8, q: Vec3 = [w[0] + Math.cos(yawed) * aside, w[1], w[2] - Math.sin(yawed) * aside], d = distance(p, q);
      if (d > 0.01) yaw = face(p, q);
      if (left < d) { f.actor(key, role, mix(p, q, left / d), 'run', yaw, { ground: true }); return; }
      left -= d;
      p = q;
    }
  }
  f.actor(key, role, p, 'hide', yaw, { ground: true });
}

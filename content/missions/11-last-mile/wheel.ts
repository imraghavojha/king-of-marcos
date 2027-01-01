import type { Game } from '../../../src/sim/index.ts';
import type { ParkedBody, Parking } from '../../../src/sim/parking.ts';

// Somebody who is not a player at a wheel. He looks a few metres ahead along his road, slows down for what comes, and
// drives as fast as he is told. The car is an ordinary one: it can be rammed, shot, overtaken and stopped.
type Car = Game['s']['vehicles'][number];
/** The one at the wheel is nobody of yours, and the engine only knows ids: nobody has this one. */
export const THIEF = 6;
export type Road = readonly (readonly [number, number])[];

/** Metres per second, per second, to the side: what the tyres of a pickup hold (CAR.md). Faster he slides off his line, and is slower for it. */
const HOLDS = 8;
/** How far to the other side he aims for each metre he is beside his line, and for each metre per second he goes sideways, and at most how far. Without the
 *  second he swung wider and wider on a straight, and turned round at 25 m/s; with a third of it he swung to 3.5 m where he wanted 1.9, into the cars at the kerb. */
const BACK = 1.4, CALMS = 1.2, MOST = 2.5;
export interface Track { x: Float32Array; z: Float32Array; /** How fast a corner may be taken. */ fast: Float32Array; length: number }
const laid = new Map<Road, Track>();
/** The road as points two metres apart, corners cut the way a driver cuts them. */
export function track(road: Road): Track {
  let t = laid.get(road);
  if (t) return t;
  let p = road.map(([x, z]) => [x, z]);
  for (let k = 0; k < 3; k++) {
    const q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) for (const f of [0.25, 0.75]) q.push([p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]);
    q.push(p[p.length - 1]);
    p = q;
  }
  const x: number[] = [p[0][0]], z: number[] = [p[0][1]];
  let left = 2;
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let at = left;
    for (; at <= d; at += 2) (x.push(a[0] + ((b[0] - a[0]) * at) / d), z.push(a[1] + ((b[1] - a[1]) * at) / d));
    left = at - d;
  }
  const n = x.length, fast = new Float32Array(n).fill(40);
  for (let i = 3; i + 3 < n; i++) {
    const a = Math.atan2(x[i] - x[i - 3], z[i] - z[i - 3]), b = Math.atan2(x[i + 3] - x[i], z[i + 3] - z[i]), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / 6;
    fast[i] = Math.min(40, Math.max(4.5, Math.sqrt(HOLDS / Math.max(0.0005, turn))));
  }
  // Whoever has to be slow there has to start slowing here.
  for (let i = n - 2; i >= 0; i--) fast[i] = Math.min(fast[i], Math.sqrt(fast[i + 1] ** 2 + 2 * 5 * 2));
  t = { x: Float32Array.from(x), z: Float32Array.from(z), fast, length: (n - 1) * 2 };
  laid.set(road, t);
  return t;
}
/** The point of the road nearest to a place, looked for around `from`, or everywhere. */
export function nearest(t: Track, x: number, z: number, from = -1, back = 6, ahead = 40): number {
  let best = Math.max(0, from), far = Infinity;
  for (let i = from < 0 ? 0 : Math.max(0, from - back), to = from < 0 ? t.x.length : Math.min(t.x.length, from + ahead); i < to; i++) {
    const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2;
    if (d < far) (far = d), (best = i);
  }
  return best;
}
/** Metres right of the middle: everywhere the same, or by the point of the road. */
export type Lane = number | ((at: number) => number);
/** Which way is right at a point of the road, length one. */
function across(t: Track, at: number): [x: number, z: number] {
  const a = Math.max(0, at - 1), b = Math.min(t.x.length - 1, at + 1), dx = t.x[b] - t.x[a], dz = t.z[b] - t.z[a], d = Math.hypot(dx, dz) || 1;
  return [-dz / d, dx / d];
}
/** Half the width of what drives here and a hand's breadth, and how far from the middle the street still carries it. */
const ROOM = 1.3, KERB = 3.2;
const lots = new WeakMap<Parking, Map<Road, { at: number; car: ParkedBody }[]>>();
/** Metres right of the middle, as near to where he wants to be as the parked cars there let him: some were left standing in the lane. They were drawn and had no body, and he drove through them;
 * with one he rammed them. */
export function free(lot: Parking | undefined | null, road: Road, at: number, wants: number): number {
  if (!lot) return wants;
  const t = track(road); let roads = lots.get(lot); if (!roads) lots.set(lot, (roads = new Map()));
  let list = roads.get(road);
  if (!list) {
    list = [];
    for (const car of lot.bodies.values()) { const { x, z } = car.home, n = nearest(t, x, z); if (Math.hypot(t.x[n] - x, t.z[n] - z) < 7) list.push({ at: n, car }); }
    roads.set(road, list);
  }
  // What stands there and how far it reaches over, the nearest first.
  const shut: { off: number; a: number; b: number }[] = [];
  for (const { at: n, car } of list) {
    if (at < n - 16 || at > n + 4) continue;
    const [ax, az] = across(t, n), { x, z } = car.state, dx = x - t.x[n], dz = z - t.z[n], side = dx * ax + dz * az, hull = car.hulls[0];
    if (Math.abs(dz * ax - dx * az) > 8) continue;
    // Its own right is (c, -s), its nose (-s, -c).
    const wide = Math.abs(car.c * ax - car.s * az) * hull.width + Math.abs(car.s * ax + car.c * az) * Math.max(-hull.front, hull.back);
    shut.push({ off: Math.abs(at - n), a: side - wide - ROOM, b: side + wide + ROOM });
  }
  shut.sort((p, q) => p.off - q.off);
  // One after the other, staggered, they may leave no straight way past all. Then the nearest count.
  for (let n = shut.length; n > 0; n--) {
    let best: number | undefined, from = -KERB;
    const take = (a: number, b: number) => { const to = Math.max(a, Math.min(b, wants)); if (a <= b && (best === undefined || Math.abs(to - wants) < Math.abs(best - wants))) best = to; };
    for (const { a, b } of shut.slice(0, n).sort((p, q) => p.a - q.a)) { take(from, Math.min(a, KERB)); from = Math.max(from, b); }
    take(from, KERB);
    if (best !== undefined) return best;
  }
  return wants;
}
/** One tick at the wheel. `lane`: metres right of the middle. `nerve`: how much of what the tyres hold he uses in a corner, 1 is all of it. Returns where on the road he is, in points. */
export function steer(car: Car, road: Road, at: number, cruise: number, lane: Lane = 0, nerve = 1): number {
  const t = track(road), here = nearest(t, car.position[0], car.position[2], at), n = t.x.length - 1, wants = typeof lane === 'number' ? () => lane : lane;
  const look = Math.min(n, here + Math.round((5 + Math.abs(car.speed) * 0.5) / 2)), [hx, hz] = across(t, here), [x, z] = across(t, look);
  // On tyres a car comes to its line late and drifts off it in a bend. He sees that, and steers against it.
  const off = (car.position[0] - t.x[here]) * hx + (car.position[2] - t.z[here]) * hz - wants(here), drifts = car.velocity[0] * hx + car.velocity[2] * hz;
  const side = wants(look) - Math.max(-MOST, Math.min(MOST, off * BACK + drifts * CALMS));
  // `patrol` in the engine turns round at a point six metres away. This one runs ahead of him all the time.
  car.route = [[t.x[look] + x * side, car.position[1], t.z[look] + z * side]];
  car.waypoint = 0;
  car.cruise = here >= n - 1 ? 0 : Math.min(cruise, t.fast[here] * nerve);
  // As hard as a foot brakes on tyres.
  if (car.speed > car.cruise + 0.5) car.speed = Math.max(car.cruise, car.speed - 0.25);
  return here;
}

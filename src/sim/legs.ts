import { gait } from '../shared/gait.ts';
import { arrive, build, climbs, fit, gearOf, HURT, LIMP, stride, swing, type Gear } from '../shared/stride.ts';
import type { Game } from './index.ts';
import { unit as U, type Army } from './state.ts';

// How a soldier gets from one speed to the next. Whoever moves one asks here, so that nobody starts, stops or turns within a tick.
// What he can do with his weight stands in src/shared/stride.ts. Without `gait` everything here gives back what it was given.

const dt = 1 / 30,
  v: [number, number] = [0, 0];

export const gear = (a: Army, i: number): Gear => gearOf[a.view.flags[i] & 8 ? U.cavalry : a.view.unit[i]];
const left = (a: Army, i: number) => (a.boss[i] || a.hp[i] > a.max[i] * HURT ? 1 : LIMP);

/** The velocity he still has. Whatever else he has done since, he has lost some of it with every tick. Returns the ticks since then. */
function recall(g: Game, i: number): number {
  const a = g.s.army,
    since = g.s.time - a.goAt[i];
  v[0] = a.goX[i];
  v[1] = a.goZ[i];
  if (since >= 0 && since <= 1 + a.goFor[i]) return Math.max(1, since);
  if (since < 0 || since > 60) v[0] = v[1] = 0;
  else stride(v, 0, 0, gear(a, i), 1, (since - 1 - a.goFor[i]) * dt);
  return 1;
}
export const went = { x: 0, z: 0 };
/** He wants to go like this, in metres per second. `went` is how he goes. */
export function legs(g: Game, i: number, x: number, z: number) {
  went.x = x;
  went.z = z;
  if (!gait.on) return;
  const a = g.s.army,
    ticks = recall(g, i);
  stride(v, x, z, gear(a, i), left(a, i), ticks * dt);
  went.x = v[0];
  went.z = v[1];
}
/** So he really went, after walls and others. `ticks`: for so long he goes on like this without thinking. */
export function keep(g: Game, i: number, x: number, z: number, ticks = 0) {
  if (!gait.on) return;
  const a = g.s.army;
  a.goX[i] = x;
  a.goZ[i] = z;
  a.goAt[i] = g.s.time;
  a.goFor[i] = ticks;
}
/**
 * For everybody who is moved by somebody else, bosses and actors: the speed he has this tick on the way to `pace`, going dx, dz.
 * In the numbers of today's player, so nobody has to `fit` it again. Once a tick.
 * `left`: metres to where he stops, if dx, dz is only the next bend of his way. Else every bend would stop him.
 */
export function gather(g: Game, i: number, dx: number, dz: number, pace: number, left = Math.sqrt(dx * dx + dz * dz)): number {
  if (!gait.on) return pace;
  const a = g.s.army,
    want = fit(pace),
    since = g.s.time - a.ledAt[i],
    // What the story asks for he does, however heavy he is. He only needs his time to get there. Whoever is taken over keeps his run.
    now = build(since >= 0 && since <= 2 ? a.ledV[i] : since > 2 && g.s.time - a.goAt[i] <= 2 ? Math.sqrt(a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i]) : 0, want, gear(a, i), dt);
  a.ledV[i] = Math.min(now, left / dt);
  a.ledAt[i] = g.s.time;
  return now;
}
/** A way of straight pieces, x, y, z one after another, and how far the order says he has come. `at` and `v`: how far he really is, and how fast. */
export interface Walk {
  way: number[];
  done: number;
  at?: number;
  v?: number;
  /** Ticks for which the way has waited for him. */
  held?: number;
}
/** Metres he may be away from where the way has him before it waits, and ticks for which it does. */
const APART = 1.2, HELD = 240;
/**
 * One tick on a way that is fixed. The order goes on at an even `pace` (as it stands in the code), his legs come after it: they get going, and they
 * slow down before the end or when the order waits for somebody. `him`: where he really is. Whoever is held up at a door, by others or by a car, is waited
 * for: the way is not over because the time for it is, and at its end he has come within `last` metres. Returns the metres he has gone, or null if the way is over. The caller asks `along` where that is.
 */
export function onWay(c: Walk, pace: number, kind: Gear = gearOf[U.levy], him?: { x: number; z: number }, last = APART): number | null {
  const now = gait.on ? c.at : c.done;
  if (him && now !== undefined && (c.held ?? 0) < HELD) {
    let left = now, k = 3;
    for (; k + 3 < c.way.length; k += 3) { const d = Math.hypot(c.way[k] - c.way[k - 3], c.way[k + 2] - c.way[k - 1]); if (left <= d) break; left -= d; }
    const dx = c.way[k] - c.way[k - 3], dz = c.way[k + 2] - c.way[k - 1], t = Math.min(1, left / (Math.hypot(dx, dz) || 1));
    let rest = Math.hypot(dx, dz) - left;
    for (let n = k + 3; n < c.way.length; n += 3) rest += Math.hypot(c.way[n] - c.way[n - 3], c.way[n + 2] - c.way[n - 1]);
    // Whoever has been led round something and is ahead of the way is not waited for: only how far he is to the side of it counts.
    const u = him.x - c.way[k - 3] - dx * t, v = him.z - c.way[k - 1] - dz * t, ahead = Math.max(0, Math.min((u * dx + v * dz) / (Math.hypot(dx, dz) || 1), 3));
    if (Math.sqrt(Math.max(0, u * u + v * v - ahead * ahead)) > Math.min(APART, last + Math.max(0, rest))) { c.held = (c.held ?? 0) + 1; c.v = 0; return now; }
    delete c.held;
  }
  c.done += fit(pace) / 30;
  if (!gait.on) return c.done;
  let far = 0;
  for (let k = 3; k < c.way.length; k += 3) far += Math.hypot(c.way[k] - c.way[k - 3], c.way[k + 2] - c.way[k - 1]);
  const to = Math.min(c.done, far),
    at = c.at ?? 0;
  if (to >= far && far - at < 0.05) return null;
  c.v = Math.min(build(c.v ?? 0, fit(pace) * 1.1, kind, dt), arrive(to - at, kind, 1));
  return (c.at = Math.min(to, at + Math.max(to >= far ? 0.3 : 0, c.v) * dt));
}
/** Turns him from the yaw he had towards the one he wants. */
export function face(g: Game, i: number, from: number, to: number) {
  if (!gait.on) return to;
  const a = g.s.army,
    most = swing(Math.sqrt(a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i]), gear(a, i), dt * Math.max(1, Math.min(8, g.s.time - a.goAt[i]))),
    off = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return Math.abs(off) <= most ? to : from + (off > 0 ? most : -most);
}
/** He has begun to strike, and what he still has of his run carries him on, but not closer than `near` to the one he strikes at. */
export function carryOn(g: Game, i: number, at: ArrayLike<number>, near: number, gallop = 0, goes?: ArrayLike<number>) {
  const a = g.s.army,
    b = a.view;
  if (!gait.on) return;
  // A lance is used from the gallop. The horse goes on at full speed, a good metre and a half beside him.
  const now0 = Math.sqrt(a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i]);
  if (gallop && now0 > 3 && g.s.time - a.goAt[i] <= 2) {
    // Beside the spot where he will be when the horse is there.
    const far = Math.sqrt((at[0] - b.x[i]) ** 2 + (at[2] - b.z[i]) ** 2),
      soon = Math.min(0.5, far / (gallop + 1)),
      x = at[0] + (goes ? goes[0] * soon : 0) - b.x[i],
      z = at[2] + (goes ? goes[2] * soon : 0) - b.z[i],
      d = Math.max(0.01, Math.sqrt(x * x + z * z)),
      side = x * a.goZ[i] - z * a.goX[i] > 0 ? 1.6 : -1.6,
      ahead = x * a.goX[i] + z * a.goZ[i] > 0,
      u = ahead ? x + (z / d) * -side : a.goX[i],
      v = ahead ? z + (x / d) * side : a.goZ[i],
      k = gallop / Math.max(0.01, Math.sqrt(u * u + v * v));
    legs(g, i, u * k, v * k);
    near = 1.1;
  } else legs(g, i, 0, 0);
  if (went.x * went.x + went.z * went.z < 0.01) return;
  let X = b.x[i] + went.x * dt,
    Z = b.z[i] + went.z * dt;
  const [r, tall] = b.flags[i] & 8 || b.unit[i] === U.cavalry ? [0.42, 2.5] : [0.28, 1.66],
    now = (b.x[i] - at[0]) ** 2 + (b.z[i] - at[2]) ** 2;
  let then = (X - at[0]) ** 2 + (Z - at[2]) ** 2;
  if (near === 1.1 && then < near * near && then < now && then > 1e-4) {
    // A horse at a gallop does not stop dead in front of somebody. It brushes past him.
    const k = near / Math.sqrt(then);
    X = at[0] + (X - at[0]) * k;
    Z = at[2] + (Z - at[2]) * k;
    then = near * near;
  }
  const Y = g.world.groundHeight(X, Z, b.y[i] + 0.42);
  if ((then < near * near && then < now) || Math.abs(Y - b.y[i]) > 0.42 || g.world.blocked(X, Y, Z, r, tall)) return keep(g, i, 0, 0);
  b.x[i] = X;
  b.y[i] = Y;
  b.z[i] = Z;
  keep(g, i, went.x, went.z);
}
/** What stairs and slopes leave of the speed `v` in the direction ux, uz (length 1). Measured where movement.ts measures it for the player: whoever flees upstairs is slower by as much as those behind him. */
export function uphill(g: Game, i: number, ux: number, uz: number, v: number) {
  if (!gait.on || v < 1) return v;
  const b = g.s.army.view,
    y = b.y[i],
    ahead = g.world.groundHeight(b.x[i] + ux * 0.6, b.z[i] + uz * 0.6, y + 0.6),
    behind = g.world.groundHeight(b.x[i] - ux * 0.3, b.z[i] - uz * 0.3, y + 0.41);
  return ahead < y - 0.8 || behind < y - 0.8 || Math.abs(ahead - behind) < 0.03 ? v : v * climbs((ahead - behind) / 0.9, v, gear(g.s.army, i));
}
/** How fast he may be with so many metres to go to the spot where he wants to stand. */
export const nearing = (g: Game, i: number, pace: number, metres: number) => (gait.on ? Math.min(pace, arrive(metres, gear(g.s.army, i))) : pace);

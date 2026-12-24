import { gait } from '../shared/gait.ts';
import { arrive, build, fit, gearOf, HURT, LIMP, stride, swing, type Gear } from '../shared/stride.ts';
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
 */
export function gather(g: Game, i: number, dx: number, dz: number, pace: number): number {
  if (!gait.on) return pace;
  const a = g.s.army,
    want = fit(pace),
    since = g.s.time - a.ledAt[i],
    // What the story asks for he does, however heavy he is. He only needs his time to get there. Whoever is taken over keeps his run.
    now = build(since >= 0 && since <= 2 ? a.ledV[i] : since > 2 && g.s.time - a.goAt[i] <= 2 ? Math.sqrt(a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i]) : 0, want, gear(a, i), dt);
  a.ledV[i] = Math.min(now, Math.sqrt(dx * dx + dz * dz) / dt);
  a.ledAt[i] = g.s.time;
  return now;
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
export function carryOn(g: Game, i: number, at: ArrayLike<number>, near: number, gallop = 0) {
  const a = g.s.army,
    b = a.view;
  if (!gait.on) return;
  // A lance is used from the gallop. The horse goes on at full speed, a good metre and a half beside him.
  const now0 = Math.sqrt(a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i]);
  if (gallop && now0 > 3 && g.s.time - a.goAt[i] <= 2) {
    const x = at[0] - b.x[i],
      z = at[2] - b.z[i],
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
  const X = b.x[i] + went.x * dt,
    Z = b.z[i] + went.z * dt,
    [r, tall] = b.flags[i] & 8 || b.unit[i] === U.cavalry ? [0.42, 2.5] : [0.28, 1.66],
    Y = g.world.groundHeight(X, Z, b.y[i] + 0.42),
    now = (b.x[i] - at[0]) ** 2 + (b.z[i] - at[2]) ** 2,
    then = (X - at[0]) ** 2 + (Z - at[2]) ** 2;
  if ((then < near * near && then < now) || Math.abs(Y - b.y[i]) > 0.42 || g.world.blocked(X, Y, Z, r, tall)) return keep(g, i, 0, 0);
  b.x[i] = X;
  b.y[i] = Y;
  b.z[i] = Z;
  keep(g, i, went.x, went.z);
}
/** How fast he may be with so many metres to go to the spot where he wants to stand. */
export const nearing = (g: Game, i: number, pace: number, metres: number) => (gait.on ? Math.min(pace, arrive(metres, gear(g.s.army, i))) : pace);

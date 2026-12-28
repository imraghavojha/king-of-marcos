import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import { gait } from '../shared/gait.ts';
import { fit, stretch, WAS } from '../shared/stride.ts';
import { keep, legs, went } from './legs.ts';
import { counter, unit as U } from './state.ts';
import { GONE, LEGS } from './body.ts';
import { TEAM, teamOf } from './manner.ts';

// Somebody runs away from them. A walk is lost, a jog is not safe, a sprint is. Whoever has come out to strike runs
// faster than a jog for about five seconds, then he is out of breath, falls back, and the next one tries. He strikes
// while he runs, and only a turn, a jump or a sprint gets the player out of it. Dogs outrun everybody for a while.
// Speeds are in the numbers of this code: a player jogs at 4.8 and sprints at 7.65 (see src/shared/stride.ts).

const FLEES = 2.2,
  /** Cosine. Closer than 75 degrees to where he looks, he has them in view. */
  FACES = 0.26,
  FAR = 26,
  LIGHT = 5.9,
  MAIL = 5.4,
  PLATE = 4.6,
  DOG = 8.2,
  /** Ticks he can run like that, and how long he then walks. */
  BREATH = 160,
  BLOWN = 130,
  /** From here on the blow goes where it was aimed. */
  FIXED = 9;
const burst = (u: number) => (u === U.dog ? DOG : u === U.knight ? PLATE : u === U.manAtArms || u === U.spearman || u === U.sergeant ? MAIL : LIGHT);
const runs = new Set<number>([U.levy, U.manAtArms, U.spearman, U.sergeant, U.knight, U.penitent, U.dog]);

/** Metres per second at which he gets away from this man. */
export function fleeing(g: Game, i: number, p: PlayerState) {
  const b = g.s.army.view,
    x = p.position[0] - b.x[i],
    z = p.position[2] - b.z[i],
    f = g.s.kit[g.playerIndex(p.id)].frame;
  // Whoever is pushed about does not run away.
  if (Math.abs(f.moveX) + Math.abs(f.moveY) < 0.2) return 0;
  // Nor does he who steps back and keeps his eyes on them. That is a fight, and they come as they always do.
  if (x * Math.sin(p.yaw) + z * Math.cos(p.yaw) > FACES * Math.hypot(x, z)) return 0;
  return (x * p.velocity[0] + z * p.velocity[2]) / Math.max(0.3, Math.hypot(x, z));
}
/** Does he run away from this man, so that it is a chase and no fight? */
export const runsFrom = (g: Game, i: number, p: PlayerState) => fleeing(g, i, p) > fit(FLEES);
/** His pace, given the one he would have. */
export function chase(g: Game, i: number, p: PlayerState, d: number, pace: number) {
  const s = g.s,
    a = s.army,
    u = a.view.unit[i];
  // Catching his breath is a walk even if the next rush calls him back.
  if (s.time < a.blown[i]) return u === U.dog ? pace * 0.75 : Math.min(WAS.walk, pace * 0.75);
  const after =
    runs.has(u) && p.vehicle === null && p.health > 0 && !p.swimming && d < FAR && (a.cast[i] > 0 || u === U.dog || !!s.squads[p.id]) && !a.band[i] && !(a.maimed[i] & (LEGS | GONE)) &&
    // The Red Boar do not run after anybody, and a line stays a line.
    (teamOf(g, i) !== TEAM.redBoar || a.cast[i] > 0);
  const away = after ? fleeing(g, i, p) : 0;
  if (away <= fit(FLEES)) {
    if (a.breath[i]) a.breath[i]--;
    return pace;
  }
  // When a sprinter is pulling away, give up after five seconds. Keep the
  // full pursuit distance against a jogger he can catch.
  const losing = u !== U.dog && away > fit(burst(u));
  if (++a.breath[i] >= (losing ? BREATH : stretch(BREATH))) {
    a.breath[i] = 0;
    a.blown[i] = s.time + stretch(BLOWN);
    a.cast[i] = 0;
    counter(s, 'chase/blown');
  }
  return Math.max(pace, burst(u));
}
/** He has drawn back his arm, and the other one runs. So does he. False if he does not, and only what he still has of his run carries him on. */
export function strikeOnTheRun(g: Game, i: number, p: PlayerState): boolean {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world,
    u = b.unit[i];
  if (!runs.has(u) || a.maimed[i] & LEGS || a.hurl[i] || p.vehicle !== null || s.time < a.blown[i] || fleeing(g, i, p) < fit(FLEES)) return false;
  const x = p.position[0] - b.x[i],
    z = p.position[2] - b.z[i],
    d = Math.max(0.05, Math.hypot(x, z));
  if (a.wind[i] > FIXED) {
    a.aimX[i] = p.position[0] + p.velocity[0] * 0.25;
    a.aimZ[i] = p.position[2] + p.velocity[2] * 0.25;
    b.yaw[i] = Math.atan2(-x, -z);
  }
  const most = Math.max(0, d - 0.95) * 30;
  let step = Math.min(burst(u) / 30, Math.max(0, d - 0.95)),
    X = b.x[i] + (x / d) * step,
    Z = b.z[i] + (z / d) * step;
  if (gait.on) {
    // With the legs he has: he does not jump to his speed because his arm goes up.
    const now = Math.min(fit(burst(u)), most);
    legs(g, i, (x / d) * now, (z / d) * now);
    X = b.x[i] + went.x / 30;
    Z = b.z[i] + went.z / 30;
    step = Math.hypot(went.x, went.z) / 30;
  }
  if (step < 0.01) return true;
  const Y = w.groundHeight(X, Z, b.y[i] + 0.42);
  if (Math.abs(Y - b.y[i]) > 0.42 || w.blocked(X, Y, Z, 0.28, 1.66)) {
    keep(g, i, 0, 0);
    return true;
  }
  b.x[i] = X;
  b.y[i] = Y;
  b.z[i] = Z;
  keep(g, i, went.x, went.z);
  return true;
}

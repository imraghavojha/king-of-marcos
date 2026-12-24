import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import { counter, unit as U } from './state.ts';
import { GONE, LEGS } from './body.ts';
import { TEAM, teamOf } from './manner.ts';

// Somebody runs away from them. A walk is lost, a jog is not safe, a sprint is. Whoever has come out to strike runs
// faster than a jog for about five seconds, then he is out of breath, falls back, and the next one tries. He strikes
// while he runs, and only a turn, a jump or a sprint gets the player out of it. Dogs outrun everybody for a while.
// Speeds are in the numbers of this code: a player jogs at 4.8 and sprints at 7.65 (see src/shared/stride.ts).

const FLEES = 2.2,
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
  return (x * p.velocity[0] + z * p.velocity[2]) / Math.max(0.3, Math.hypot(x, z));
}
/** His pace, given the one he would have. */
export function chase(g: Game, i: number, p: PlayerState, d: number, pace: number) {
  const s = g.s,
    a = s.army,
    u = a.view.unit[i];
  if (s.time < a.blown[i]) return pace * 0.75;
  const after =
    runs.has(u) && p.vehicle === null && p.health > 0 && !p.swimming && d < FAR && (a.cast[i] > 0 || u === U.dog || !!s.squads[p.id]) && !a.band[i] && !(a.maimed[i] & (LEGS | GONE)) &&
    // The Red Boar do not run after anybody, and a line stays a line.
    (teamOf(g, i) !== TEAM.redBoar || a.cast[i] > 0) && fleeing(g, i, p) > FLEES;
  if (!after) {
    if (a.breath[i]) a.breath[i]--;
    return pace;
  }
  if (++a.breath[i] >= BREATH) {
    a.breath[i] = 0;
    a.blown[i] = s.time + BLOWN;
    a.cast[i] = 0;
    counter(s, 'chase/blown');
  }
  return Math.max(pace, burst(u));
}
/** He has drawn back his arm, and the other one runs. So does he. */
export function strikeOnTheRun(g: Game, i: number, p: PlayerState) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world,
    u = b.unit[i];
  if (!runs.has(u) || a.maimed[i] & LEGS || a.hurl[i] || p.vehicle !== null || s.time < a.blown[i] || fleeing(g, i, p) < FLEES) return;
  const x = p.position[0] - b.x[i],
    z = p.position[2] - b.z[i],
    d = Math.max(0.05, Math.hypot(x, z));
  if (a.wind[i] > FIXED) {
    a.aimX[i] = p.position[0] + p.velocity[0] * 0.25;
    a.aimZ[i] = p.position[2] + p.velocity[2] * 0.25;
    b.yaw[i] = Math.atan2(-x, -z);
  }
  const step = Math.min(burst(u) / 30, Math.max(0, d - 0.95));
  if (step < 0.01) return;
  const X = b.x[i] + (x / d) * step,
    Z = b.z[i] + (z / d) * step,
    Y = w.groundHeight(X, Z, b.y[i] + 0.42);
  if (Math.abs(Y - b.y[i]) > 0.42 || w.blocked(X, Y, Z, 0.28, 1.66)) return;
  b.x[i] = X;
  b.y[i] = Y;
  b.z[i] = Z;
}

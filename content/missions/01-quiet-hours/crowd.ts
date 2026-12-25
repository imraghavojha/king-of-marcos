import type { Vec3 } from '../../../src/shared/types.ts';
import { court, front4 } from './places.ts';

// The ones who flee. Model: the street in The Last of Us, where nobody stands. Between the passage and the shutter eight to twelve
// of them are always in the picture. They are drawn only, and where they are follows from the seconds since a step began, so
// everybody in a crew sees the same. Whoever has a name and a part in the story (runner0 to 7, mate) is a person of the simulation.
const Y = -32.2;
type Spot = [x: number, z: number];
/** Ways that stay clear of the abandoned cars. The first is the way of the players, and goes on past the shutter to the next light. */
export const WAYS = {
  main: [[3589.4, -321.5], [3588.4, -328.5], [3584.6, -335.2], [3584.2, -341.4], [3587.6, -347.8], [3589.4, -353], [3591, -360.4], [3598, -365.6], [3609, -367.6], [3624, -369]],
  /** Out of the dark on the right, close before the players, to the pool. */
  across: [[3613, -364.6], [3602, -363.2], [3593.6, -360.8], [3584.6, -357], [3576, -351.6], [3568, -345], [3560, -341]],
  /** Along the carports, away from the fire. */
  right: [[3607.4, -345.6], [3607.9, -350], [3608.4, -354], [3609, -361], [3614.5, -367.4], [3626, -370]],
  /** Along the house that burns, from the left. */
  left: [[3575.6, -332], [3577.8, -337], [3578.2, -345], [3580.4, -355], [3589.4, -363], [3599, -366.8], [3610, -367.8], [3624, -369]],
} satisfies Record<string, Spot[]>;
export interface Runner {
  way: keyof typeof WAYS;
  /** Seconds after the step begins, metres a second, metres right of the way. */
  from: number;
  speed: number;
  lane: number;
  step: 'lot' | 'wing';
  /** Falls after so many metres. The one named in `help` stops for them. */
  falls?: number;
  help?: number;
  /** One old person, who hurries as well as they can. All others are under fifty: nobody of seventy sprints. */
  old?: true;
}
const run = (step: Runner['step'], way: Runner['way'], from: number, speed: number, lane: number, rest: Partial<Runner> = {}): Runner => ({ step, way, from, speed, lane, ...rest });
export const RUNNERS: Runner[] = [
  run('lot', 'main', -2.6, 5.7, 1.1),
  run('lot', 'main', -1.4, 5.9, -1.2),
  // Two who are faster than the players, one on each side.
  run('lot', 'main', 0.9, 7.4, 1.6),
  run('lot', 'main', 1.9, 7.3, -1.6),
  // Falls just ahead of the players, and somebody stops.
  run('lot', 'main', -0.4, 5.3, 1.3, { falls: 16 }),
  run('lot', 'main', 0.2, 5.5, 2.4, { help: 4 }),
  run('lot', 'across', 0.3, 5.6, 0),
  run('lot', 'across', 1.4, 5.9, 1.3),
  run('lot', 'left', 0, 5.4, 0.4),
  run('lot', 'left', -4, 3.2, -0.5, { old: true }),
  run('lot', 'left', 2.2, 5.8, 0.6),
  run('lot', 'right', 0.6, 5.6, 0),
  run('lot', 'right', 3.4, 6, 1.2),
  run('lot', 'across', 4.6, 5.7, -0.6),
  run('lot', 'main', 4.9, 6.6, 1.9),
  run('lot', 'left', 6, 5.7, 1),
  run('lot', 'across', 7.8, 6, 0.8),
  run('lot', 'main', 8.4, 6.1, -2),
  run('lot', 'right', 8.8, 5.8, 0.4),
  run('lot', 'left', 8.2, 5.9, -0.4),
  run('lot', 'across', 10, 5.8, -0.8),
  run('lot', 'main', 10.4, 6.4, 1),
  // The house comes down, and whoever was still under it runs for it.
  run('wing', 'main', 0.4, 6.6, 1.4),
  run('wing', 'left', 0.7, 6.4, 0),
  run('wing', 'across', 0.9, 6.1, 0.4),
  run('wing', 'main', 1.3, 6.9, -1.8),
  run('wing', 'right', 1.5, 6.2, 0.7),
  run('wing', 'left', 2, 6.8, 1.4),
  run('wing', 'main', 2.4, 6.5, 0.3),
  run('wing', 'across', 3.3, 6.3, -1),
];
/** Seconds of a fall: down, on the ground, being pulled up. */
export const FALL = { down: 0.7, lies: 1, up: 1.6 }; // up: FRIGHT.haul in src/client/stage/folk/mind.ts
/** So far they slide on while they go down. */
const SLIDES = 1.5;
const HELD = FALL.down + FALL.lies + FALL.up;
export type Doing = 'flee' | 'falls' | 'down' | 'up' | 'pulls';
/** Where one of them is, so many seconds after its step began. Undefined: not yet there, or gone. */
export function runner(n: number, t: number): { at: Vec3; yaw: number; doing: Doing } | undefined {
  const me = RUNNERS[n],
    way: readonly (readonly number[])[] = WAYS[me.way];
  let time = t - me.from,
    doing: Doing = 'flee';
  if (time < 0) return;
  // Whoever helps runs until they are beside the other one, and waits there as long as it takes.
  const other = me.help === undefined ? undefined : RUNNERS[me.help],
    stop = me.falls ?? other?.falls;
  if (stop !== undefined) {
    const mine = (stop + (other ? SLIDES : 0)) / me.speed,
      begins = other ? other.from + stop / other.speed - me.from : mine,
      ends = begins + HELD;
    if (time > mine) {
      if (time < Math.max(mine, ends)) {
        const s = time - begins;
        doing = other ? 'pulls' : s < FALL.down ? 'falls' : s < FALL.down + FALL.lies ? 'down' : 'up';
        // Slower and slower over the ground, and then no further.
        const k = Math.min(1, Math.max(0, s / FALL.down));
        time = other ? mine : mine + ((1 - (1 - k) ** 2) * SLIDES) / me.speed;
      } else time -= Math.max(mine, ends) - mine - (other ? 0 : SLIDES / me.speed);
    }
  }
  let left = time * me.speed;
  for (let i = 0; i + 1 < way.length; i++) {
    const [x0, z0] = way[i],
      [x1, z1] = way[i + 1],
      d = Math.hypot(x1 - x0, z1 - z0);
    if (left <= d) {
      const dx = (x1 - x0) / d,
        dz = (z1 - z0) / d,
        k = left / d,
        // Round a corner, not on a spot.
        next = way[i + 2],
        bend = next && k > 0.75 ? (k - 0.75) * 2 : 0,
        ex = next ? (next[0] - x1) / Math.hypot(next[0] - x1, next[1] - z1) : dx,
        ez = next ? (next[1] - z1) / Math.hypot(next[0] - x1, next[1] - z1) : dz,
        fx = dx + (ex - dx) * bend,
        fz = dz + (ez - dz) * bend;
      return { at: [x0 + dx * left - fz * me.lane, Y, z0 + dz * left + fx * me.lane], yaw: Math.atan2(-fx, -fz), doing };
    }
    left -= d;
  }
  return;
}
/** Where the one who runs ahead ends up: in the middle of the shutter, under the lamp. */
export const GUIDE: Vec3 = front4(-0.5, -2.1);
/** Where the nine go when the wall opens: past the shutter and round the corner. They come back when the house falls. */
export const AROUND: Vec3[] = [front4(1.6, -16), front4(2.6, -17.4), front4(1.4, -18.6), front4(3, -20), front4(1.8, -21.4), front4(3.2, -15), front4(4, -18.4), front4(4.4, -21)];
/** Pushes a place out of the picture between somebody and the lens behind them, which is up to 3.2 m away. */
export function clear(at: Vec3, players: readonly { position: readonly number[]; yaw: number }[], room = 2.6): Vec3 {
  let [x, , z] = at;
  for (const p of players) {
    const bx = Math.sin(p.yaw),
      bz = Math.cos(p.yaw),
      dx = x - p.position[0],
      dz = z - p.position[2],
      u = Math.max(-0.6, Math.min(3.4, dx * bx + dz * bz)),
      ox = dx - bx * u,
      oz = dz - bz * u,
      d = Math.hypot(ox, oz);
    if (d >= room) continue;
    // In front of somebody nobody is pushed aside further than an arm's length: there they are meant to be seen.
    const want = u <= 0 ? Math.min(room, 1.3) : room;
    if (d >= want) continue;
    const kx = d > 0.05 ? ox / d : bz,
      kz = d > 0.05 ? oz / d : -bx;
    x += kx * (want - d);
    z += kz * (want - d);
  }
  return [x, at[1], z];
}
/** At the first crack: away from the corner, along the wall, in front of everybody's eyes. The fifth stands rooted and only runs when the wall opens. */
export const SCATTER: Vec3[] = [court(-1.7, 1.1), court(-4.4, 2.6), court(-3.5, 1), court(-3.4, 2.2), court(3.1, 2.2), court(-4.7, 5.2), court(-2.5, 0.9), court(-2.3, 2)];
export const ROOTED = 4;
/** The first line, left and right of the house that has come down, with the fire behind them. They stand there when the dust clears. */
export const LINE = {
  /** Two who do not wait for the others. They run out of the dust while the shutter is still going up. Every place here is free and has a way to the shutter: between the cars and the rubble most have not, and whoever stood there never took a step. */
  charge: [[3600, -330], [3598, -334]],
  left: [[3576, -334], [3576, -338], [3574, -336], [3572, -338]],
  right: [[3604, -328], [3608, -330], [3602, -334], [3610, -334]],
} satisfies Record<string, Spot[]>;

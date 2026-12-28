import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cos, court, front4, LANE, MOUTH, O, sin } from './places.ts';


// The ones who flee. Model: the street in The Last of Us, where nobody stands. Between the passage and the shutter eight to twelve
// of them are always in the picture. They are drawn only, and where they are follows from the seconds since a step began, so
// everybody in a crew sees the same. Whoever has a name and a part in the story (runner0 to 7, mate) is a person of the simulation.
const Y = -32.2;
/** `room`: how far beside this point the middle of somebody may be before a wall, a rail or a car is there. Without it there is plenty. */
type Spot = [x: number, z: number, room?: number];
/** Past the last row of cars and onto the grass. The turn at the pickup is still in full view of the shutter. */
const EAST = [[3632, -368], [3638, -364], [3642, -359], [3659, -348], [3680, -346]] satisfies Spot[];
// Funnel into single file at the computer room, pass the cables and leave
// through the street doors. The last turn carries them away past the gate.
const STREET: Spot[] = [
  [3535.5, -366, 0.21], [3527, -369, 0.2], [3522, -368.5, 0.2],
  [3517.5, -364, 0.18], [3506.5, -369, 0.18], [3489, -400.5, 0.22],
  [3472.5, -411.5, 0.2], [3440, -420, 0.35],
];
/** Ways that stay clear of the abandoned cars, of the corner of the clubhouse and of the rail behind it. Those with a third number were found and measured in the built mission. The first is the way of the players, and goes on past the shutter to the next light. */
export const WAYS = {
  main: [[3589.4, -321.5], [3588.4, -328.5], [3584.6, -335.2], [3584.2, -341.4], [3587.6, -347.8], [3589.4, -353], [3591, -360.4], [3598, -365.6], [3609, -367.6, 1.4], [3624, -369], ...EAST],
  /** Out of the dark on the right, close before the players, to the pool. */
  across: [[3613, -364.6], [3602, -363.2], [3593.6, -360.8], [3584.6, -357], [3576, -351.6, 0.8], [3568, -345, 0.8], [3560, -341, 1], [3558.45, -341.3, 1], [3552.9, -348.9, 0.9], [3542.5, -362, 0.7], ...STREET],
  /** Along the carports, away from the fire. */
  right: [[3607.5, -345.5, 0.5], [3610, -358.5, 0.5], [3620.5, -367.5, 1.3], [3626, -370], ...EAST],
  /** Along the house that burns, from the left. */
  /** The shutter is locked: from there past the players, along the house to the pool. */
  pool: [[3597, -368, 0.85], [3584, -353], [3569.5, -342.1, 1.3], [3558.6, -341.6, 1], [3555.5, -343.5, 0.7], [3554.5, -347, 0.6], [3549, -352.5, 0.9], [3547.5, -355.3, 1.3], [3542, -362.5, 0.7], ...STREET],
  /** From the shutter and pool through the clubhouse. Each starts where the preceding group has reached. */
  yard: [[3604, -366.5], [3591.8, -351.5], [3579.5, -344.3], [3569, -342.7, 1.3], [3558.45, -341.3, 1], [3552.9, -348.9, 0.9], [3542.5, -362, 0.7], ...STREET],
  corner: [[3584, -345], [3569, -342.7, 1.3], [3558.45, -341.3, 1], [3552.9, -348.9, 0.9], [3542.5, -362, 0.7], ...STREET],
  club: [[3560, -342.5, 0.5], [3557.8, -342.8, 0.5], [3549, -352.5, 0.9], [3547.5, -355.3, 1.3], [3542, -362.5, 0.7], ...STREET],
  /** The other way out of building 4, by the back, as people walk it. */
  garden: [[3579, -379, 0.6], [3580, -380.5, 0.3], [3574.3, -386.6, 0.4], [3573.3, -386.6, 0.4], [3561.3, -375.5, 0.7], [3559.3, -372.8, 0.4], [3558, -372, 0.3], [3552, -377.8, 0.3], [3551.2, -377.9, 0.3], [3541.5, -368.5, 0.4], [3537.5, -365.3, 0.6], [3536.5, -365.3, 0.6], [3528.3, -372.3, 0.7], [3529, -387.3, 1.5], [3527, -392]],
  /** Along the corridor of building 4 and out by its west door: ahead of whoever goes through the hall. */
  four: [[3571.5, -372, 0.6], [3557.8, -357.3, 0.6], [3554.3, -353.8, 0.3], [3539.8, -364.3, 0.7], ...STREET],
  // The last four by the pool take the west corner. Running back across
  // the open shutter drew people east to the grass, away from both exits.
  back: [[3562, -341.6, 1.1], [3558.45, -341.3, 1], [3552.9, -348.9, 0.9], [3542.5, -362, 0.7], ...STREET],
  left: [[3575.8, -332.3, 0.6], [3579.3, -347.3, 0.6], [3589, -362.3], [3596, -367.6, 1.2], [3603.8, -366.1], [3618.8, -367.1], [3624, -369], ...EAST],
} satisfies Record<string, Spot[]>;
export interface Runner {
  way: keyof typeof WAYS;
  /** Seconds after the step begins, metres a second, metres right of the way. */
  from: number;
  speed: number;
  lane: number;
  step: 'lot' | 'wing' | 'quiet' | 'flow/four' | 'flow/back' | 'flow/yard' | 'flow/pool' | 'flow/club';
  /** Falls after so many metres. The one named in `help` stops for them. */
  falls?: number;
  help?: number;
  /** One old person, who hurries as well as they can. All others are under fifty: nobody of seventy sprints. */
  old?: true;
  /** Wait along the wall or the cars where the line behind the start is blocked. */
  wait?: [x: number, z: number];
}
const run = (step: Runner['step'], way: Runner['way'], from: number, speed: number, lane: number, rest: Partial<Runner> = {}): Runner => ({ step, way, from, speed, lane, ...rest });
/** Where the ones with the players begin in the list: whoever helps names the other by number. */
const RUNNERS_YARD = 36;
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
  run('lot', 'left', 2.2, 5.8, 0.6, { wait: [3577.2, -332.1] }),
  run('lot', 'right', 0.6, 5.6, 0),
  run('lot', 'right', 3.4, 6, 1.2),
  run('lot', 'across', 4.6, 5.7, -0.6),
  run('lot', 'main', 4.9, 6.6, 1.9),
  run('lot', 'left', 6, 5.7, 1, { wait: [3578.1, -331.6] }),
  run('lot', 'across', 7.8, 6, 0.8),
  run('lot', 'main', 8.4, 6.1, -2),
  run('lot', 'right', 8.8, 5.8, 0.4),
  run('lot', 'left', 8.2, 5.9, -0.4, { wait: [3579, -331.1] }),
  run('lot', 'across', 10, 5.8, -0.8, { wait: [3615.55, -364.2] }),
  run('lot', 'main', 10.4, 6.4, 1),
  // The house comes down, and whoever was still under it runs for it.
  run('wing', 'main', 0.2, 6.6, 1.4),
  run('wing', 'left', 0.5, 6.4, 0, { wait: [3579.9, -330.6] }),
  run('wing', 'main', 0.9, 6.9, -1.8),
  run('wing', 'right', 1.1, 6.2, 0.7),
  // All others have turned with the players, and run ahead of them and past them to the pool.
  run('wing', 'pool', -1.6, 6.2, 1.5),
  run('wing', 'pool', -1.1, 6.5, -1.7),
  run('wing', 'pool', -0.5, 6.8, 2.2),
  run('wing', 'pool', 0.2, 6.6, -1.2),
  run('wing', 'across', -0.8, 6.1, 0.4),
  run('wing', 'across', 0.6, 6.3, -1, { wait: [3614.2, -362.95] }),
  // A few strides between them as they file past the pool fence.
  run('quiet', 'back', 0.1, 6.4, 0.55),
  run('quiet', 'back', 0.7, 6.4, 0.55),
  run('quiet', 'back', 1.2, 6.4, 0.55),
  run('quiet', 'back', 1.7, 6.4, 0.55),
  // The estate empties, and all of it runs the same way: flow.ts.
  run('flow/yard', 'yard', -2.2, 6.6, 1.6),
  run('flow/yard', 'yard', -1.5, 6.6, -1.8),
  run('flow/yard', 'yard', -0.6, 6.4, 2.4, { falls: 34 }),
  run('flow/yard', 'yard', 0.2, 6.4, 0.45, { help: RUNNERS_YARD + 2 }),
  run('flow/yard', 'yard', 1.4, 6.5, -1.5),
  run('flow/yard', 'yard', 3.8, 6.4, 2, { wait: [3603.7, -368.3] }),
  run('flow/yard', 'yard', 5.2, 6.4, -1.9, { wait: [3606.2, -368.55] }),
  run('flow/yard', 'yard', 7.6, 6.4, 1.5, { wait: [3602.4, -368.35] }),
  run('flow/pool', 'corner', -1.4, 6.7, 1.7),
  run('flow/pool', 'corner', -0.4, 6.7, -1.6),
  run('flow/pool', 'corner', 1.2, 6.6, 1.4, { wait: [3583.7, -346.2] }),
  run('flow/pool', 'corner', 3, 6.5, -1.3, { wait: [3584.1, -343.7] }),
  run('flow/pool', 'corner', 5.4, 6.4, 1.8, { wait: [3584.8, -346.9] }),
  run('flow/club', 'club', -1, 6.6, 1.5),
  run('flow/club', 'club', 0.6, 6.4, -1.4),
  run('flow/club', 'club', 2.8, 6.8, 1.2),
  run('flow/club', 'club', 5, 6.5, -1.6),
  // Round the corner of the corridor, before he is there.
  run('flow/four', 'four', 0, 5.9, 0.4),
  run('flow/four', 'four', 0.8, 5.9, -0.4),
  run('flow/four', 'four', 2, 5.7, 0.2),
  run('flow/four', 'four', 3.4, 5.7, -0.3),
  run('flow/four', 'four', 5.2, 5.7, 0.3),
  // Out of the back of building 4, past whoever has come that way.
  run('flow/back', 'garden', 0, 6.5, 1.3),
  run('flow/back', 'garden', 0.8, 6.8, -1.4),
  run('flow/back', 'garden', 2.2, 6.3, 1.6),
  run('flow/back', 'garden', 4.4, 6.7, -1.2),
  run('flow/back', 'garden', 7, 6.5, 1.4),
];
/** Since when those of a step are already there, low behind the cars, in the corridor or beside the shutter, before they get up and run (nothing: since the running begins). Whoever begins in the open would come out of nothing. */
const LOW: Partial<Record<`${Runner['step']} ${Runner['way']}`, string>> = { 'lot left': '', 'wing left': '', 'lot across': '', 'lot right': '', 'wing right': '', 'wing pool': 'big/lot', 'wing across': '', 'quiet back': 'big/lot', 'flow/yard yard': '', 'flow/pool corner': '', 'flow/four four': 'big/wing' };
/** In the corridor of building 4 that line leads into the wall: there they sit along the middle of it. */
const FOUR: [number, number][] = [[3572.3, -372.3], [3573, -373.1], [3573.7, -373.9], [3574.4, -374.7], [3575.1, -375.5]];
/** Where each of them waits, one behind the other on the line of their first steps, and the signal since when. */
const waits = new Map<number, { since: string; at: Vec3; yaw: number; off: [x: number, z: number] }>();
export function crouches(n: number) {
  let w = waits.get(n);
  if (w) return w;
  const me = RUNNERS[n], since = LOW[`${me.step} ${me.way}`];
  if (since === undefined) return;
  const starts = runner(n, Math.max(me.from, 0) + 0.01);
  if (!starts) return;
  const mates = RUNNERS.filter((r, k) => k < n && r.way === me.way && LOW[`${r.step} ${r.way}`] !== undefined).length, back = me.from < 0 ? 0 : 0.75 * mates,
    spot = me.wait ?? (me.way === 'four' ? FOUR[RUNNERS.filter((r, k) => k < n && r.way === 'four').length] : undefined),
    off: [number, number] = spot ? [spot[0] - starts.at[0], spot[1] - starts.at[2]] : [Math.sin(starts.yaw) * back, Math.cos(starts.yaw) * back];
  waits.set(n, (w = { since, at: [starts.at[0] + off[0], starts.at[1], starts.at[2] + off[1]], yaw: starts.yaw, off }));
  return w;
}
/** Seconds of a fall: down, on the ground, being pulled up. */
export const FALL = { down: 0.7, lies: 1, up: 1.6 }; // up: FRIGHT.haul in src/client/stage/folk/mind.ts
/** So far they slide on while they go down. */
const SLIDES = 1.5;
const HELD = FALL.down + FALL.lies + FALL.up;
export type Doing = 'flee' | 'falls' | 'down' | 'up' | 'pulls';
/** Metres of room beside a stretch of a way, from one point of it to the next. A little less than was measured, for the measure goes in quarters of a metre. */
const PLENTY = 2.3,
  beside = (a: Readonly<Spot>, b: Readonly<Spot>, k: number) => (a[2] ?? PLENTY) * (1 - k) + (b[2] ?? PLENTY) * k - 0.15;
/** How far somebody may step aside at this place without standing in a wall: as far as beside the narrow way he is on. Further from it, more and more. */
export function roomAt(x: number, z: number) {
  // The approach to the court and the broken passage are narrow. Fade out the step aside before the
  // runners reach either opening, or a turn of the camera can put a shoulder through the partition.
  const a = (x - O[0]) * cos - (z - O[2]) * sin, c = (x - O[0]) * sin + (z - O[2]) * cos,
    approach = Math.max(0, Math.abs(a + 6.8) - 0.8, 6 - c, c - 18),
    passage = Math.max(0, Math.abs(a - LANE) - 0.85, MOUTH - c, c + 2);
  let least = 0.1 + 0.6 * Math.min(approach, passage);
  for (const way of Object.values(WAYS))
    for (let i = 0; i + 1 < way.length; i++) {
      const a = way[i],
        b = way[i + 1];
      if (a[2] === undefined && b[2] === undefined) continue;
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))),
        off = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k);
      const past = off - beside(a, b, k);
      if (past < 1.5) least = Math.min(least, past < 0 ? -past : past * 1.8);
    }
  return least;
}
/** Check the stride going into a bend and push off again coming out. The feet
 * still reach the corner together with the original clock. The narrower the turn,
 * the more speed comes off. No change to a fall or the person catching it. */
function bendPace(way: readonly Spot[], i: number, left: number, length: number) {
  const entering = left > length / 2, j = entering ? i + 1 : i,
    gap = entering ? length - left : left, run = Math.min(2.7, length / 2);
  if (gap >= run || !way[j - 1] || !way[j + 1]) return left;
  const [x, z] = way[j], dx = x - way[j - 1][0], dz = z - way[j - 1][1],
    ex = way[j + 1][0] - x, ez = way[j + 1][1] - z,
    dot = (dx * ex + dz * ez) / (Math.hypot(dx, dz) * Math.hypot(ex, ez)),
    brake = Math.min(0.45, Math.max(0, (1 - dot) * 1.5));
  return left + (entering ? 1 : -1) * gap * brake * (1 - gap / run) ** 2;
}
function stride(me: Runner, t: number) {
  let time = t - me.from,
    doing: Doing = 'flee';
  if (time < 0) return;
  // Whoever helps runs until they are beside the other one, and waits there as long as it takes.
  const other = me.help === undefined ? undefined : RUNNERS[me.help],
    stop = me.falls ?? other?.falls;
  if (stop !== undefined) {
    const mine = (stop + (other ? SLIDES : 0)) / me.speed,
      begins = other ? other.from + stop / other.speed - me.from : mine,
      // By the pool the two have to leave in single file. The helper follows one stride later.
      ends = begins + HELD + (other && me.way === 'yard' ? 0.24 : 0);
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
  return { metres: time * me.speed, doing, helping: stop !== undefined };
}

// The yard, hall and pool all feed the same narrow doors. Work out when each
// runner would reach the first door, including time spent picking someone up.
const approaches = RUNNERS.flatMap((r, n) => {
  const way: readonly Spot[] = WAYS[r.way], door = way.indexOf(STREET[0]);
  if (door < 0) return [];
  let distance = 0;
  for (let i = 1; i <= door; i++) distance += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
  // Both members of the pair are back on their feet before the approach.
  const running = r.from + distance / r.speed, arrives = running + (distance - stride(r, running)!.metres) / r.speed;
  return [{ n, distance, arrives, cue: r.step.startsWith('flow/') ? r.step : 'big/' + r.step }];
});
/** A single file through the doors. Ease into the queue on the way in, then
 * keep the same pace to the street so nobody overtakes in the passage. */
export function filePastClub(age: (cue: string) => number) {
  const line = [];
  for (const approach of approaches) {
    const t = age(approach.cue);
    if (t >= 0) line.push({ ...approach, due: approach.arrives - t });
  }
  line.sort((a, b) => a.due - b.due || a.n - b.n);
  const places: number[] = [];
  let next = -Infinity;
  for (const { n, distance, due } of line) {
    const slot = Math.max(due, next);
    next = slot + 0.18; // A little over a metre at 6.4 m/s.
    if (due >= 2) continue;
    // Take the extra time over the last two seconds of the approach.
    const remaining = slot <= 0 ? slot * 6.4 : (2 * RUNNERS[n].speed * slot) / (2 + slot - due);
    places[n] = distance - remaining;
  }
  return places;
}
/** Where one of them is, so many seconds after its step began. Undefined: not yet there, or gone. */
export function runner(n: number, t: number, place?: number): { at: Vec3; yaw: number; doing: Doing } | undefined {
  const me = RUNNERS[n], way: readonly Spot[] = WAYS[me.way], step = stride(me, t);
  if (!step) return;
  const { doing, helping } = step;
  let left = place ?? step.metres;
  for (let i = 0; i + 1 < way.length; i++) {
    const [x0, z0] = way[i],
      [x1, z1] = way[i + 1],
      d = Math.hypot(x1 - x0, z1 - z0);
    if (left <= d) {
      if (place === undefined && !helping && (me.step === 'lot' || me.step === 'wing')) left = bendPace(way, i, left, d);
      const dx = (x1 - x0) / d,
        dz = (z1 - z0) / d,
        k = left / d,
        // Round a corner, not on a spot.
        next = way[i + 2],
        // And on from it the same way he came to it: half the turn before the corner, half behind. Else whoever runs beside the middle jumps there.
        last = k < 0.25 ? way[i - 1] : undefined,
        bend = next && k > 0.75 ? (k - 0.75) * 2 : last ? (0.25 - k) * 2 : 0,
        [ax, az, bx, bz] = last ? [last[0], last[1], x0, z0] : next ? [x1, z1, next[0], next[1]] : [x0, z0, x1, z1],
        ex = (bx - ax) / Math.hypot(bx - ax, bz - az),
        ez = (bz - az) / Math.hypot(bx - ax, bz - az),
        fx = dx + (ex - dx) * bend,
        fz = dz + (ez - dz) * bend;
      // Beside the middle only as far as there is room.
      const wide = beside(way[i], way[i + 1], k),
        lane = Math.max(-wide, Math.min(wide, me.lane));
      return { at: [x0 + dx * left - fz * lane, Y, z0 + dz * left + fx * lane], yaw: Math.atan2(-fx, -fz), doing };
    }
    left -= d;
  }
  return;
}
/** Where the one who runs ahead ends up: in the middle of the shutter, under the lamp. */
export const GUIDE: Vec3 = front4(-0.5, -2.1);
/** Where they turn to when the shutter is locked: a few steps out into the open. From there they have the wing before their eyes, and the door full in view behind them, seventeen metres away. Along the house one saw it edge on. */
export const TURN: Vec3 = [3588.8, Y, -348.4];
/** Behind the shutter, at the far wall of the hall, where the way goes on. */
export const INSIDE: Vec3 = front4(-12.4, 1.5);
/** The neighbours who have a name turn round with them. */
export const ROUND: Vec3[] = [[3577, Y, -345.4], [3574.6, Y, -343], [3575.4, Y, -347], [3572, Y, -341.4], [3570, Y, -344.6], [3568, Y, -341.6], [3566, Y, -343.6], [3564, Y, -341.8], [3573, Y, -345.8]];
/** And do not come back: on past the pool and the clubhouse, before the first shot can fall. */
export const AWAY: Vec3[] = [[3536, Y, -366], [3534.4, Y, -367.4], [3533, Y, -369], [3530, Y, -370.3], [3529, Y, -372.2], [3529.6, Y, -374], [3529, Y, -376], [3528.4, Y, -378], [3528.6, Y, -380]];
/** Where the nine go when the wall opens: past the shutter, behind the pickup that stands across the lane. They come back when the house falls. The lane itself, along building 4 and round its corner, is where the riders go. */
export const AROUND: Vec3[] = [front4(9.4, -15.6), front4(9, -17), front4(8.6, -18.4), front4(8, -19.6), front4(7.4, -20.8), front4(10.6, -16.6), front4(10.2, -18), front4(6.6, -20)];
/** Pushes a place out of the picture between somebody and the lens behind them, which is up to 3.2 m away. */
export function clear(at: Vec3, players: readonly { position: readonly number[]; yaw: number }[], room = 2.6): Vec3 {
  let [x, , z] = at;
  for (const p of players) {
    // Whoever is a flight of stairs higher or lower stands in nobody's way.
    if (Math.abs(p.position[1] - at[1]) > 1.5) continue;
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
  right: [[3594, -347], [3597.5, -345.6], [3604.6, -346.8], [3606.4, -343.4], [3608.4, -347]],
} satisfies Record<string, Spot[]>;

/** Before the first shot nobody of theirs is between the door and the line. A few run in, through the hall and round the corner of the corridor behind it. */
export const IN: Record<string, Vec3> = { bang0: front4(-11.9, -6.4), bang1: front4(-13, -7.4), runner0: front4(-12.6, 5), runner1: front4(-13.1, -9.6), runner5: front4(-11.9, -8.5), pullsUp: front4(-11.9, -10.6) };
/** All others along the front, away from the line, and round the corner of the house. */
export const OUT: Record<string, Vec3> = { runner2: AROUND[2], runner3: AROUND[3], runner4: AROUND[4], runner6: AROUND[5], runner7: AROUND[0], cross0: AROUND[1], cross1: AROUND[6], parent: AROUND[7], drags: [3550, -32.04, -359], starter: AWAY[0] };
/** Where the friend waits while they fight: inside, round the other corner, where the way goes on. */
export const NOOK: Vec3 = front4(-11.6, 5);
/** The mechanic stands behind whoever has the rifle, never before him. */
export const BEHIND: Vec3 = front4(-12.4, -4.9);
/** Seconds into the quiet until the way out of the door is free, and until the first of them goes. */
const FREE = 6.2,
  FIRST = 0.7,
  /** Metres a second, with the corners in it. */
  PACE = 3.6;
/** Each of them goes as late as they can and still be gone in time. So those who are near have a moment to hold on to each other. Then they stay low where they are. */
export function gone(c: MissionContext) {
  // A crew stands further out and is at the door sooner, and one of them always sees the first of the men a second earlier.
  const t = since(c, 'run/quiet') + (c.players.length > 1 ? 1.4 : 0);
  if (t < FIRST || c.tick % 3) return;
  for (const [id, to] of [...Object.entries(IN), ...Object.entries(OUT)]) {
    const p = c.person(id);
    if (!p || p.mode === 'hide' || p.mode === 'carry') continue;
    if (c.counters['away/' + id] !== undefined) {
      if (AWAY.some((q) => Math.hypot(p.position[0] - q[0], p.position[2] - q[2]) < 1.6)) c.act({ person: id, mode: 'hide' });
      continue;
    }
    const inside = id in IN,
      door = front4(0.6, -1.4),
      flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]),
      // To the corner of the house or through the door. Whoever goes in waits until one fits under the shutter.
      far = inside ? flat(p.position, door) + 13 : Math.max(0, flat(p.position, front4(2, -7))),
      key = 'gone/' + id;
    // The one with the car stands right where the men come from: he goes first.
    if (t >= (id === 'starter' ? FIRST : id === 'pullsUp' ? (c.players.length > 1 ? 3.6 : 2.8) : Math.max(inside ? 1.6 : FIRST, FREE - far / PACE)) && mark(c, key)) {
      c.act({ person: id, to, pace: 'run' });
      const e = host(c).s.errands[id];
      // Whoever has pulled him up runs on ahead of him, and is out of the door before the first man is in sight.
      if (e && id === 'pullsUp') e.pace = 6.4;
    }
    // The way of a person has squares: near enough is there. With friends the first of them still has to lead.
    if (c.counters[key] !== undefined && flat(p.position, to) < (id === 'pullsUp' ? 4 : 1.3) && !(id === 'runner0' && c.players.length > 1)) c.act({ person: id, mode: 'hide' });
  }
}

import { gait, PACE, PUSH } from './gait.ts';
import { UNITS } from './constants.ts';

// How fast soldiers and people of the town go, beside a player who goes as gait.ts says.
//
// THE RULE. Every speed in the simulation and in the missions was written for a player who jogs at 4.8 m/s and sprints at 7.65. `fit` turns
// such a number into what means the same beside today's player: whoever was just behind a sprinter still is, whoever kept up with somebody
// who jogs still does, and a walk stays a walk. It holds for what somebody does (`pace: 5.4`) and for what is asked of a player
// (`speed > 6`: he runs). Nobody copies a number of gait.ts.
//
// Only + - * / and Math.sqrt here: server, client and replays get the same last digit.

/** What the numbers in the code were written for. */
export const WAS = { walk: 1.6, jog: 4.8, sprint: 7.65 } as const;

/** Metres per second as they stand in the code to metres per second as they are gone. */
export function fit(v: number): number {
  if (!gait.on) return v;
  if (v < 0) return -fit(-v);
  if (v <= WAS.walk) return (v * PACE.walk) / WAS.walk;
  if (v <= WAS.jog) return PACE.walk + ((v - WAS.walk) * (PACE.jog - PACE.walk)) / (WAS.jog - WAS.walk);
  if (v <= WAS.sprint) return PACE.jog + ((v - WAS.jog) * (PACE.sprint - PACE.jog)) / (WAS.sprint - WAS.jog);
  return (v * PACE.sprint) / WAS.sprint;
}
/** What has to stand in the code so that somebody goes at `v` as it is. For whoever gets out of the way of a car: cars are as fast as ever. */
export function unfit(v: number): number {
  if (!gait.on) return v;
  if (v <= PACE.walk) return (v * WAS.walk) / PACE.walk;
  if (v <= PACE.jog) return WAS.walk + ((v - PACE.walk) * (WAS.jog - WAS.walk)) / (PACE.jog - PACE.walk);
  if (v <= PACE.sprint) return WAS.jog + ((v - PACE.jog) * (WAS.sprint - WAS.jog)) / (PACE.sprint - PACE.jog);
  return (v * WAS.sprint) / PACE.sprint;
}
/**
 * A push on a player who stands on his feet. It used to be gone within a tenth of a second, 3.5 cm for every metre per second. Now he runs it
 * out like a run of his own, and 12 m/s would carry him fifteen metres. This is the push that costs him as many of his own steps as it did:
 * half of them by throwing him back, the other half by the time his legs need to get going again.
 */
/** `far`: metres for every metre per second. */
export const jolt = (speed: number, far = 0.018) => (gait.on ? Math.sqrt((2 * PUSH.brake * far * speed * PACE.sprint) / WAS.sprint) : speed);
/**
 * A push that comes again with every tick, up to 1 m/s each time: a crowd that leans on him. His legs take back PUSH.brake / 30 in a tick and
 * no more. Whatever is above that adds up, and the crowd throws him across the street. So it stays just below.
 */
export const LEAN = () => (gait.on ? (0.9 * PUSH.brake) / 30 : 1);
/**
 * THE SECOND RULE. Whoever sees a blow coming used to be a step and a half away in a third of a second. Now he has to get going first. So
 * every warning is longer by the time he needs for that, in ticks: as many as before then get out of reach by stepping aside, not only by a dive.
 */
const ROOM = 1.5, HEED = Math.round(30 * (Math.sqrt((2 * ROOM) / (0.85 * PUSH.start)) - ROOM / WAS.jog));
export const heed = () => (gait.on ? HEED : 0);

/**
 * What somebody carries decides how fast he gets going, how soon he stands and how tight he can turn, much more than how fast he runs in
 * the end. All as shares of the player, who has a rifle and a pack: `top` of his sprint, `start`, `brake` and `bend` of his PUSH.
 * `spin`: radians per second when he turns on the spot.
 *
 * Where the shares come from. Read as abstracts and search results only, the papers themselves could not be opened from here:
 * - Askew, Formenti, Minetti, Proc. R. Soc. B 279 (2012): four men in their own armour of 35 kg, 44 % of their weight, need 1.9 times the
 *   energy to run and 2.1 to 2.3 times to walk. Half of it is for swinging iron on arms and legs. So plate runs at a jog, for seconds.
 * - Treloar and Billing, Military Medicine 176 (2011): 30 m from a stand, 17 soldiers, 21.6 kg: 8.2 s instead of 6.2. Half of the loss
 *   lies in the first five metres. So weight shows in the start, and mail (12 to 15 kg) loses less of its speed than of its start.
 * - US cavalry manuals: walk 4 miles an hour (1.8 m/s), trot 8 (3.6), gallop 10 to 15 depending on the book (4.5 to 6.7). A canter is
 *   given as 4.5 to 7.5 m/s, a gallop above that.
 * - Tan and Wilson, Proc. R. Soc. B 278 (2011): on turf a turning horse is held by grip, about 0.6 of its weight: 5.9 m/s2.
 * The shares between these points are chosen, not measured.
 */
export interface Gear { top: number; start: number; brake: number; bend: number; spin: number }
export const GEARS = {
  light: { top: 0.92, start: 0.95, brake: 0.95, bend: 0.9, spin: 8 },
  mail: { top: 0.82, start: 0.72, brake: 0.8, bend: 0.76, spin: 7 },
  plate: { top: 0.7, start: 0.55, brake: 0.68, bend: 0.6, spin: 5.5 },
  /** Behind a shield as large as a door. */
  wall: { top: 0.55, start: 0.45, brake: 0.62, bend: 0.5, spin: 4 },
  dog: { top: 1.5, start: 1.3, brake: 1.1, bend: 1.15, spin: 9 },
  horse: { top: 1.6, start: 0.7, brake: 0.55, bend: 0.65, spin: 2.6 },
} satisfies Record<string, Gear>;
const HEAVY: Partial<Record<(typeof UNITS)[number], keyof typeof GEARS>> = {
  manAtArms: 'mail', spearman: 'mail', sergeant: 'mail', duelist: 'mail', siphoneer: 'mail', sapper: 'mail',
  knight: 'plate', boss: 'plate', porter: 'plate', pavise: 'wall', dog: 'dog', cavalry: 'horse',
};
/** By number of the unit. */
export const gearOf: readonly Gear[] = UNITS.map((u) => GEARS[HEAVY[u] ?? 'light']);
/** Below this share of his health it can be seen in his legs, and what is left of everything then. */
export const HURT = 0.4, LIMP = 0.72;

/**
 * THE THIRD RULE. `fit` is for a chase, where two run side by side. An assault is measured by the gun, and that shoots as fast as ever: men
 * who need a quarter longer across the open are dead before they arrive. So whoever comes at somebody who does not run from him runs as the
 * code says, as far as what he wears allows, and `more` of it if he goes by himself: he loses a quarter by starting, stopping and turning,
 * which used to cost nothing (measured: 60 to 79 % of what he wants). As soon as the other one runs, `fit` holds again. `flees`: how fast he gets away from him.
 */
export function storm(v: number, flees: number, gear: Gear, more = 1): number {
  const by = fit(v);
  return gait.on && flees <= PACE.walk ? Math.max(by, Math.min(v * more, PACE.sprint * gear.top)) : by;
}

/**
 * THE FOURTH RULE. A time in which somebody on foot has to have come from here to there, in ticks or in seconds, is longer by as much as he
 * is slower: a third, of which a quarter is the pace and the rest getting going.
 */
export const stretch = (time: number) => (gait.on ? time * STRETCH : time);
const STRETCH = (WAS.sprint / PACE.sprint) * 1.06;

/** What an eye gathers while he passes, for the same way and not for the same time: whoever crept past unseen still does. Standing about is standing about. */
export const glimpse = (speed: number, crouched: boolean) =>
  !gait.on || speed <= 1 ? 1 : crouched ? PACE.crouch / CREPT : speed > fit(6) ? PACE.sprint / WAS.sprint : speed > fit(3) ? PACE.jog / WAS.jog : 1;
/** How fast he was when he crept. */
const CREPT = 2.65;
/** `fit` for somebody who crouches: what used to be a number of metres a second for his careful steps. */
export const crept = (v: number) => (gait.on ? (v * PACE.crouch) / CREPT : v);

/** Pushes a player on his feet as far as this push always did. For whatever hits him outside src/sim/pressure.ts: scenery, a sword, a wave. */
export function shove(velocity: { [k: number]: number }, x: number, z: number) {
  const now = Math.sqrt(x * x + z * z),
    k = gait.on && now > 0.01 ? jolt(now) / now : 1;
  velocity[0] += x * k;
  velocity[2] += z * k;
}

/**
 * A horse has four ways of going and does not like the speeds between them, metres per second from and to. The first three from the manuals named
 * above, the last from what is left of PACE for a man in armour on its back.
 */
export const HORSE = { walk: [0, 2], trot: [2.8, 4.4], canter: [4.5, 6.6], gallop: [6.6, 99] } as const;
/** The speed a horse goes when its rider wants `v`: whoever wants something between a walk and a trot gets the one that is nearer. */
export const horsey = (v: number) => (gait.on && v > HORSE.walk[1] && v < HORSE.trot[0] ? (v < 2.4 ? HORSE.walk[1] : HORSE.trot[0]) : v);

/** From how far off somebody who goes at `v` has to slow down to stand still, and how fast he may still be with so many metres to go. */
export const runOut = (v: number, gear: Gear) => (v * v) / (2 * PUSH.brake * gear.brake);
export const arrive = (metres: number, gear: Gear) => (metres <= 0 ? 0 : Math.sqrt(2 * PUSH.brake * gear.brake * 0.8 * metres));

/**
 * One step of his legs from the velocity he has (v[0], v[1]: x and z) to the one he wants, as `drive` in gait.ts does it for the player.
 * `left` is what a wound has left him.
 */
export function stride(v: [number, number], wantX: number, wantZ: number, gear: Gear, left: number, dt: number) {
  const most = PACE.sprint * gear.top * left, asks = Math.sqrt(wantX * wantX + wantZ * wantZ), k = asks > most ? most / asks : 1;
  const x = wantX * k - v[0], z = wantZ * k - v[1], far = Math.sqrt(x * x + z * z), now = Math.sqrt(v[0] * v[0] + v[1] * v[1]);
  if (far < 0.02) { v[0] = wantX * k; v[1] = wantZ * k; return; }
  let push = PUSH.start * gear.start * left;
  if (now > 0.25) {
    const along = (x * v[0] + z * v[1]) / (far * now), bend = PUSH.bend * gear.bend,
      on = along > 0 ? push + (PUSH.late * gear.start * left - push) * Math.min(1, now / most) : PUSH.brake * gear.brake;
    push = 1 / Math.sqrt((along * along) / (on * on) + (1 - along * along) / (bend * bend));
  }
  const step = Math.min(push * dt, far) / far;
  v[0] += x * step; v[1] += z * step;
}
/** How far he can turn in one step: quickly on the spot, and at a run no faster than his legs take him round. */
export const swing = (speed: number, gear: Gear, dt: number) => dt * (speed < 0.5 ? gear.spin : Math.min(gear.spin, (2.2 * PUSH.bend * gear.bend) / speed));
/** Straight ahead only: the speed after one step from `now` on the way to `want`, whatever the most is that he could do by himself. */
export function build(now: number, want: number, gear: Gear, dt: number) {
  if (now >= want) return Math.max(want, now - PUSH.brake * gear.brake * dt);
  const late = Math.min(1, now / PACE.sprint);
  return Math.min(want, now + (PUSH.start + (PUSH.late - PUSH.start) * late) * gear.start * dt);
}

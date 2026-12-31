import { ANIMS, UNITS } from './constants.ts';
import { gait } from './gait.ts';
import type { PlayerState, Snapshot } from './types.ts';

// How tightly bodies press on a player: `crush` in PlayerState, two bits for each of eight directions. The room decides it (sim/pressure.ts), with
// what only it knows: arms round his neck, a crowd that runs. What follows from where men stand his own machine reckons by the same rule, or he
// would run at them freely at home and be pulled back.

/** Metres within which a body presses, and up or down. */
export const PRESSES = 1.15, LEVEL = 1.2;
/** So much weight on one side and he hardly moves that way. */
const TIGHT = () => (gait.on ? 2.6 : 1.7);
const PORTER = UNITS.indexOf('porter'), KNIGHT = UNITS.indexOf('knight'), DOG = UNITS.indexOf('dog');
export const weighs = (unit: number, shield: number | undefined) => (unit === PORTER || unit === KNIGHT || shield ? 1.4 : 1);
/** His body closes the direction he stands in, and half of those beside it. `at`: where the eight of this player begin. */
export function leans(press: Float32Array | number[], at: number, dx: number, dz: number, weight: number) {
  const o = Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) & 7;
  press[at + o] += weight;
  press[at + ((o + 1) & 7)] += weight * 0.5;
  press[at + ((o + 7) & 7)] += weight * 0.5;
}
/** Bodies slow him down to a crawl, and never stop him. Against people in flight nobody gets on at all. */
export const tightness = (n: number, swept: boolean) => (n < 0.9 ? 0 : swept ? (n < 1.9 ? 1 : n < 2.8 ? 2 : 3) : n < TIGHT() ? 1 : 2);

/** Whoever reels, lies or runs for his life presses on nobody. On the wire only his movement says so. */
const LIMP = new Set(['death', 'knockdown', 'getUp', 'stagger', 'climb', 'flee'].map((a) => ANIMS.indexOf(a as (typeof ANIMS)[number])));
const press = new Float32Array(8);
/** What the men in sight do to him where he is now. */
export function pressOf(p: PlayerState, men: NonNullable<Snapshot['soldiers']>, crew: readonly Pick<PlayerState, 'id' | 'position' | 'health' | 'vehicle'>[] = []) {
  if (p.vehicle !== null || p.health <= 0 || p.swimming || p.motion?.action === 'ladder') return 0;
  if ((p.motion?.action === 'dive' || p.motion?.action === 'slide') && Math.hypot(p.velocity[0], p.velocity[2]) > 5) return 0;
  press.fill(0);
  const [x, y, z] = p.position;
  for (let i = 0; i < men.count; i++) {
    const dx = men.x[i] - x, dz = men.z[i] - z, d = dx * dx + dz * dz;
    if (d > PRESSES * PRESSES || Math.abs(men.y[i] - y) > LEVEL || men.unit[i] === DOG || men.engine?.[i] || men.pose?.[i] || LIMP.has(men.anim[i])) continue;
    // Each of them has eyes for the nearest of us only.
    if (crew.some((o) => o.id !== p.id && o.health > 0 && (men.x[i] - o.position[0]) ** 2 + (men.z[i] - o.position[2]) ** 2 < d)) continue;
    leans(press, 0, dx, dz, weighs(men.unit[i], men.shield?.[i]));
  }
  let crush = 0;
  for (let o = 0; o < 8; o++) crush |= tightness(press[o], !!p.swept) << (o * 2);
  return crush;
}
/** What the room said, with what has changed since: `then` and `now` by the rule above. */
export function pressed(said: number, then: number, now: number) {
  if (then === now) return said;
  let crush = 0;
  for (let o = 0; o < 16; o += 2) crush |= Math.max(0, Math.min(3, ((said >> o) & 3) + ((now >> o) & 3) - ((then >> o) & 3))) << o;
  return crush;
}

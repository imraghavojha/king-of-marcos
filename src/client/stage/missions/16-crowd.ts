import type { Vec3 } from '../../../shared/types.ts';
import type { Frame } from '../score.ts';
import { ANIMS } from '../../../shared/constants.ts';

// Mission 16: how our own people get about in the yard behind the wall. They are only drawn, but they walk like everybody: from where they are to where they want to
// be, no faster than a man runs, on the ground there is, round each other and round the players. docs/CONTACT.md

/** The yard from the terrace in the west down to the foot of the wall: a ramp, a landing, stairs, the paving, and the slope in the gate. */
const PROFILE = [[-339.3, -3.7], [-328.6, -5.36], [-325.6, -5.42], [-322.8, -6.36], [-319.4, -6.42], [-316.4, -7.36]] as const;
export function floor(x: number): number {
  if (x <= PROFILE[0][0]) return PROFILE[0][1];
  for (let i = 1; i < PROFILE.length; i++) { const [x0, y0] = PROFILE[i - 1], [x1, y1] = PROFILE[i]; if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return PROFILE[PROFILE.length - 1][1];
}
/** Behind the corner of Derrick, where nobody in the yard sees them: from here they come. */
export const CORNER = { x: -337.4, z: 31 };
/** Between the houses and the low walls, and on the stairs on one side of a rail or the other. */
function room(q: { x: number; z: number }) {
  if (q.x < -333.6 && q.z < 40.2) { q.x = Math.min(q.x, -336.1); return; }
  const z0 = q.z, north = q.z < 40.3, south = q.x < -334 ? 47.4 : 45.7;
  q.z = Math.min(south, Math.max(40.3, q.z));
  if (q.x > -325.8 && q.x < -322.1) for (const rail of [41.7, 44.15]) if (Math.abs(q.z - rail) < 0.52) q.z = rail + (q.z < rail ? -0.52 : 0.52);
  // What is left of the gate lies along both sides.
  if (q.x > -321.8) q.z = Math.min(45, q.z);
  if (q.x > -317.4 && north) q.z = Math.max(38.9, z0);
  if (q.x > -315.1) q.x = -315.1;
}
interface One { x: number; z: number; vx: number; vz: number; going: boolean; /** How fast he really goes: whoever is held up by the others does not run on the spot. */ real: number; /** The step he was last moved in. */ tick: number }
export interface Goal { x: number; z: number; /** Metres in a second. */ pace?: number; /** Where he is when he is first seen. */ from?: { x: number; z: number } }
/** A place where somebody is already. */
interface Taken { x: number; z: number; near: number; foe?: boolean }
const NEAR = 0.56, RUN = 5.2, GAIN = 9;
const DEATH = ANIMS.indexOf('death');
class Crowd {
  readonly all = new Map<string, One>();
  /** Who has been seen up on the heap: from then on he is no longer in the yard. */
  readonly up = new Set<string>();
  /** Since which step each of them comes up the far side of it. */
  readonly climbs = new Map<string, number>();
  tick = -1;
  /** Seconds since the blast when the picture first saw them: after a restart or for somebody who joins they have long been where they are going. */
  late?: number;
  /** Who stands in their way, and in which step that was. */
  round?: Taken[]; at = -1;
  begin(tick: number) {
    if (tick < this.tick || tick - this.tick > 90) { this.all.clear(); if (tick < this.tick) { this.up.clear(); this.climbs.clear(); this.late = undefined; } }
    this.tick = tick;
  }
  /** One of them goes on towards his goal. Returns where he is and how fast he goes. */
  go(key: string, goal: Goal, others: readonly { x: number; z: number; near: number }[]): { x: number; z: number; speed: number; yaw: number } {
    let q = this.all.get(key);
    if (!q) { const { x, z } = goal.from ?? goal; q = { x, z, vx: 0, vz: 0, going: true, real: 0, tick: this.tick }; room(q); this.all.set(key, q); }
    for (; q.tick < this.tick; q.tick++) {
      // Out from behind the corner first, and only then into the yard.
      const round = q.x < -334 && q.z < 39.6 && goal.x > -334, tx = round ? -336.6 + 0.4 * Math.sin(q.z * 3) : goal.x, tz = round ? 41.2 : goal.z;
      const dx = tx - q.x, dz = tz - q.z, far = Math.hypot(dx, dz);
      // Whoever stands there stays until he has a step to go.
      if (far > 0.55) q.going = true; else if (far < 0.12) q.going = false;
      const want = q.going ? Math.min(goal.pace ?? RUN, round ? RUN : far * 2.6 + 0.3) : 0, ax = far > 0.01 ? (dx / far) * want - q.vx : -q.vx, az = far > 0.01 ? (dz / far) * want - q.vz : -q.vz, a = Math.hypot(ax, az), k = a > GAIN / 30 ? GAIN / 30 / a : 1;
      q.vx += ax * k; q.vz += az * k;
      let x = q.x + q.vx / 30, z = q.z + q.vz / 30;
      const apart = (o: { x: number; z: number }, near: number, most: number) => {
        const ox = x - o.x, oz = z - o.z, d = Math.hypot(ox, oz); if (d >= near) return;
        const push = Math.min(most, (near - d) * 0.5); if (d < 0.01) z += push; else { x += (ox / d) * push; z += (oz / d) * push; }
      };
      for (const [k2, o] of this.all) if (k2 !== key) apart(o, NEAR, 0.05);
      for (const o of others) apart(o, o.near, 0.11);
      const next = { x, z }; room(next);
      // Shoved by several at once, or out of a corner, he still goes no faster than that.
      const ox = next.x - q.x, oz = next.z - q.z, shove = Math.max(1, Math.hypot(ox, oz) / 0.24); next.x = q.x + ox / shove; next.z = q.z + oz / shove; q.real += (Math.hypot(next.x - q.x, next.z - q.z) * 30 - q.real) * 0.25; q.x = next.x; q.z = next.z;
    }
    return { x: q.x, z: q.z, speed: q.going ? Math.min(q.real, Math.hypot(q.vx, q.vz)) : 0, yaw: Math.atan2(-q.vx, -q.vz) };
  }
}
// One crowd for each time the mission is played: its cues are the same map from the first picture to the last.
const crowds = new WeakMap<object, Crowd>();
export function crowdOf(f: Frame): Crowd {
  let c = crowds.get(f.cues); if (!c) crowds.set(f.cues, (c = new Crowd()));
  if (c.tick !== f.s.tick) c.begin(f.s.tick);
  return c;
}
/** The heap from its far side: up its steps, and where it is as high as it gets. */
export const slope = (x: number) => x > -307.9 ? -7.8 : Math.min(-5.42, Math.max(-7.42, -7 + (-309.4 - x) * 0.667));
/** Where nobody of ours may be: at a player, and at his lens and between the two. */
export const lenses = (f: Frame) => f.s.players.filter((p) => p.health > 0).flatMap((p) => { const [x, , z] = p.position, bx = Math.sin(p.yaw), bz = Math.cos(p.yaw); return [{ x, z, near: 0.62 }, { x: x + 1.3 * bx + 0.25 * bz, z: z + 1.3 * bz - 0.25 * bx, near: 0.9 }, { x: x + 2.6 * bx + 0.25 * bz, z: z + 2.6 * bz - 0.25 * bx, near: 1.2 }]; });
/** The same, and round every one of the enemy who is down here with them. */
export function taken(f: Frame): Taken[] {
  const c = crowdOf(f); if (c.at === f.s.tick && c.round) return c.round;
  const a = f.s.soldiers, round: Taken[] = lenses(f);
  for (let i = 0; i < a.count; i++) if (a.anim[i] !== DEATH && a.x[i] > -340 && a.x[i] < -312 && a.z[i] > 37 && a.z[i] < 49 && Math.abs(a.y[i] - floor(a.x[i])) < 1.4) round.push({ x: a.x[i], z: a.z[i], near: 0.56, foe: true });
  c.at = f.s.tick; return (c.round = round);
}
/** Whether any player has this in his picture, walls aside: where the lens is, and half of what it shows, with a little to spare. */
export function pictured(f: Frame, [x, , z]: Vec3): boolean {
  return f.s.players.some((p) => {
    const bx = Math.sin(p.yaw), bz = Math.cos(p.yaw), dx = x - p.position[0] - 2.6 * bx, dz = z - p.position[2] - 2.6 * bz, d = Math.hypot(dx, dz);
    return d < 1.2 || (-dx * bx - dz * bz) / d > 0.5;
  });
}

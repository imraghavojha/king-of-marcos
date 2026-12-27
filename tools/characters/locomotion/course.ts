// The fixed course on which walking is judged, docs/LOCOMOTION.md. No three.js and no browser: film.mjs draws it, measure.ts counts on it.
// The player is steered by keys and mouse only, by the game's own movement code. A leg of the course ends at a place or after a time, so a
// slower man walks the same way, only longer.
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type CharacterId, type PlayerState, type Vec3, type WeaponId } from '../../../src/shared/types.ts';

/** Solid pieces: x from, x to, d from, d to, bottom, top. d is the way from the start, against z. */
export type Box = [number, number, number, number, number, number];
const STEP = 0.17, TREAD = 0.29, STEPS = 10, HIGH = STEP * STEPS;
/** Stairs up, a landing, stairs down; then a ramp of 1 in 4; a kerb; a wall with a door, a corridor with a corner, a long wall. */
export const S0 = 4, S1 = S0 + STEPS * TREAD, S2 = S1 + 3, S3 = S2 + STEPS * TREAD, R0 = S3 + 5, R1 = R0 + 6, R2 = R1 + 2.5, R3 = R2 + 6;
const LANE = 24;
export const STAIRS: Box[] = Array.from({ length: STEPS }, (_, i) => [[LANE - 1.6, LANE + 1.6, S0 + i * TREAD, S0 + (i + 1) * TREAD, 0, STEP * (i + 1)], [LANE - 1.6, LANE + 1.6, S2 + i * TREAD, S2 + (i + 1) * TREAD, 0, HIGH - STEP * i]] as Box[]).flat().concat([[LANE - 1.6, LANE + 1.6, S1, S2, 0, HIGH]]);
export const KERB: Box = [30, 34, 14, 20, 0, 0.15];
/** As high as a man steps without his hands: a loading ramp. */
export const BLOCK: Box = [36, 39, 20, 26, 0, 0.34];
/** Three centimetres too high for that. He stops in front of it with both feet on the ground. */
export const PLANTER: Box = [44, 47, 20, 22, 0, 0.42];
/** What he goes over with his hands, one behind the other, so that he runs from one to the next: a rail, a low wall, a crate, a wall to his chest and a high block. */
const VAULTX: [number, number] = [-19, -15];
export const VAULTS: Box[] = [[8, 8.1, 0.8], [17, 17.3, 1.05], [26, 28, 0.9], [38, 38.3, 1.4], [47, 50, 1.6], [58, 60, 0.42], [67, 67.4, 0.46]].map(([a, b, top]) => [...VAULTX, a, b, 0, top] as Box);
export const WALLS: Box[] = [
  [28, 31.5, 10, 10.25, 0, 2.6], [32.45, 36, 10, 10.25, 0, 2.6], [31.5, 32.45, 10, 10.25, 2.1, 2.6],
  [31.1, 31.3, 3.2, 10, 0, 2.6], [32.65, 32.85, 1.6, 10, 0, 2.6], [26, 31.3, 3.2, 3.4, 0, 2.6], [26, 32.85, 1.4, 1.6, 0, 2.6],
];
export const SIZE = { from: [-22, -10], to: [40, 60] };
const ramp = (d: number) => d < R0 || d > R3 ? 0 : d < R1 ? (d - R0) / 4 : d < R2 ? 1.5 : 1.5 - (d - R2) / 4;
const inside = (b: Box, x: number, d: number, r = 0) => x > b[0] - r && x < b[1] + r && d > b[2] - r && d < b[3] + r;
export function height(x: number, d: number, max: number) {
  let h = 0;
  for (const b of STAIRS) if (b[5] <= max && b[5] > h && inside(b, x, d)) h = b[5];
  if (inside(KERB, x, d) && KERB[5] <= max) h = Math.max(h, KERB[5]);
  for (const b of [BLOCK, PLANTER, ...VAULTS]) if (inside(b, x, d) && b[5] <= max) h = Math.max(h, b[5]);
  if (Math.abs(x - LANE) < 1.6) h = Math.max(h, Math.min(ramp(d), max));
  return h;
}
const solid = (x: number, y: number, d: number, r: number, h: number) =>
  WALLS.some((b) => y < b[5] && y + h > b[4] && Math.hypot(x - Math.max(b[0], Math.min(b[1], x)), d - Math.max(b[2], Math.min(b[3], d))) < r)
  || VAULTS.some((b) => y + 0.39 < b[5] && inside(b, x, d, r))
  || (y + 0.39 < PLANTER[5] && inside(PLANTER, x, d, r)) || STAIRS.some((b) => y + 0.39 < b[5] && y + h > 0 && inside(b, x, d, r)) || (y + 0.39 < 1.5 && Math.abs(x - LANE) < 1.6 + r && d > R0 && d < R3 && y + 0.39 < ramp(d));

export interface Leg {
  /** What is judged here. */
  name: string;
  /** Right and forward, and the buttons. */
  move?: [number, number]; keys?: number;
  /** The scene is a quiet one, so he walks. */
  calm?: boolean;
  /** Seconds, or a place to go to: x, d and how near counts. */
  time?: number; to?: [number, number, number?];
  /** The mouse: a turn by so many radians in so many seconds, or a steady turn in radians per second. */
  flick?: [number, number]; spin?: number;
  /** A shot is fired every so many seconds. */
  shots?: number;
  weapon?: WeaponId;
  /** Nothing in his hands, and somebody nine metres behind him who is after him. Until a leg says otherwise. */
  empty?: boolean; chased?: boolean;
}
const RUN = K.sprint, F: [number, number] = [0, 1];
export const COURSE: Leg[] = [
  { name: 'stand', time: 1.6, calm: true },
  { name: 'walk off', move: F, time: 3.4, calm: true },
  { name: 'walk stops', time: 1.3, calm: true },
  { name: 'jog off', move: F, time: 2.6 },
  { name: 'sprint', move: F, keys: RUN, time: 3 },
  { name: 'sprint stops', time: 1.8 },
  { name: 'turn on the spot', flick: [Math.PI / 2, 0.35], time: 1.1 },
  { name: 'turn on the spot', flick: [Math.PI / 2, 0.35], time: 1.1 },
  { name: 'jog', move: F, time: 1.9 },
  { name: 'jog turns back', move: F, flick: [Math.PI, 0.3], time: 1.9 },
  { name: 'jog stops', time: 1.2 },
  { name: 'key back', move: [0, -1], time: 1.6 },
  { name: 'key forward', move: F, time: 1.5 },
  { name: 'sprint', move: F, keys: RUN, time: 1.8 },
  { name: 'sprint turns back', move: F, keys: RUN, flick: [Math.PI, 0.35], time: 2.8 },
  { name: 'circle at a jog', move: F, spin: 1.7, time: 3.7 },
  { name: 'circle at a sprint', move: F, keys: RUN, spin: -1.25, time: 5 },
  { name: 'zigzag', move: [-0.7, 0.7], time: 0.6 }, { name: 'zigzag', move: [0.7, 0.7], time: 0.6 }, { name: 'zigzag', move: [-0.7, 0.7], time: 0.6 }, { name: 'zigzag', move: [0.7, 0.7], time: 0.6 },
  { name: 'to the stairs', move: F, to: [LANE, 0.6, 0.9] },
  { name: 'stairs', move: F, to: [LANE, S3 + 0.8] },
  { name: 'slope', move: F, to: [LANE, R1 + 1.2] }, { name: 'stop on the slope', move: F, to: [LANE, R2 + 3] }, { name: 'stop on the slope', time: 1.1 }, { name: 'slope', move: F, to: [LANE, R3 + 0.8] },
  { name: 'kerb', move: F, to: [32, 24.5, 1.4] }, { name: 'kerb', move: F, to: [32, 12.4] },
  { name: 'door', move: F, to: [32, 9] }, { name: 'corridor', move: F, to: [32, 2.7, 0.5] }, { name: 'corner', move: F, to: [27, 2.4] },
  { name: 'out', move: F, to: [19, 1] },
  { name: 'aimed walk', move: F, keys: K.aim, time: 1.8 }, { name: 'aimed side step', move: [1, 0], keys: K.aim, time: 1.5 }, { name: 'aimed side step', move: [-1, 0], keys: K.aim, time: 1.5 }, { name: 'aimed back', move: [0, -1], keys: K.aim, time: 1.4 },
  { name: 'side step', move: [1, 0], time: 1.1 }, { name: 'side step', move: [-1, 0], time: 1.3 },
  { name: 'shots at a jog', move: F, shots: 0.25, time: 1.6 },
  { name: 'crouched', move: F, keys: K.crouch, time: 2 },
  { name: 'stand', time: 1.6 },
];
/** Something in his way: straight at a wall, then along it. Only with --walls. */
export const AGAINST: Leg[] = [
  { name: 'stand', time: 0.6 }, { name: 'to the wall', move: F, to: [28, -2, 0.5] }, { name: 'at the wall', move: F, to: [28.4, 9, 0], time: 2.2 }, { name: 'stand', time: 0.6 },
  { name: 'back', move: F, to: [27, -1.4, 0.4] }, { name: 'along the wall', move: F, to: [36, 6, 0], time: 3.6 }, { name: 'stand', time: 0.6 },
  { name: 'to the block', move: F, to: [37.5, 15, 0.5] }, { name: 'up the block', move: F, to: [37.5, 29, 0.4] }, { name: 'stand', time: 0.6 },
  { name: 'to the planter', move: F, to: [45.5, 15, 0.5] }, { name: 'at the planter', move: F, to: [45.5, 30, 0], time: 2.4 }, { name: 'stand', time: 0.8 },
  { name: 'back again', move: F, to: [45.5, 14, 0.5] }, { name: 'brakes at the planter', move: F, to: [45.5, 19.05, 0.3] }, { name: 'before the planter', time: 1.2 },
];

/** Over the five of them at a run, a sprint or from standing. `VAULTS` has where they are. */
const lane = (keys: number, before: number, still = false): Leg[] => [{ name: 'to the lane', move: F, keys: RUN, to: [-17, -8, 1.6] }, ...VAULTS.flatMap((b): Leg[] => [
  { name: `to ${b[5]} m`, move: F, keys, to: [-17, b[2] - before, still ? 0.15 : 0.35] }, ...(still ? [{ name: `before ${b[5]} m`, time: 0.8 }] : []),
  { name: `over ${b[5]} m`, move: F, keys: keys | K.jump, time: 0.1 }, { name: `over ${b[5]} m`, move: F, keys, to: [-17, b[2] + 30, 0], time: 0.9 }]), { name: 'stand', time: 0.8 }];
export const OVER: Leg[] = lane(RUN, 1), OVERJOG: Leg[] = lane(0, 0.75), OVERSTILL: Leg[] = lane(0, 0.5, true);

/** What the long course leaves out, for a short film: --legs short. Pistol, empty hands, crouched, chased, a high step, a door frame. */
export const SHORT: Leg[] = [
  { name: 'pistol jog', move: F, weapon: 'pistol', time: 2.4 }, { name: 'pistol sprint', move: F, keys: RUN, time: 2.4 }, { name: 'pistol stops', time: 1.1 },
  { name: 'empty jog', move: F, empty: true, flick: [Math.PI, 0.35], time: 2.4 }, { name: 'empty sprint', move: F, keys: RUN, time: 2 }, { name: 'empty stops', time: 1 },
  { name: 'crouched', move: F, keys: K.crouch, empty: false, weapon: 'carbine', flick: [-Math.PI / 2, 0.5], time: 3 },
  { name: 'chased', move: F, keys: RUN, chased: true, to: [22, -5, 2] }, { name: 'chased', move: F, keys: RUN, to: [38, -3, 2.5] }, { name: 'chased', move: F, keys: RUN, to: [38, 15, 1] }, { name: 'up the block', move: F, chased: false, to: [37.5, 28, 0.6] },
  { name: 'to the door', move: F, to: [33, 27, 1] }, { name: 'to the door', move: F, to: [32, 13, 0.6] }, { name: 'door', move: F, to: [32, 9] }, { name: 'corridor', move: F, to: [32, 2.7, 0.5] }, { name: 'corner', move: F, to: [27, 2.4] }, { name: 'stand', time: 0.8 },
];

/** For the critic, one shot without a cut: --legs critic. Stand, walk, jog, sprint, hard stop, round on the spot, off the other way, along a wall with a hand on it, over a step and a kerb, through a door, up and down stairs and a slope. */
export const CRITIC: Leg[] = [
  { name: 'stand', time: 1.2, calm: true }, { name: 'walk', move: F, time: 3.4, calm: true }, { name: 'jog', move: F, time: 3.2 }, { name: 'sprint', move: F, keys: RUN, time: 3 }, { name: 'sprint stops', time: 2.4 },
  { name: 'turn on the spot', flick: [Math.PI, 0.7], time: 1.8 }, { name: 'off the other way', move: F, time: 2.4 }, { name: 'jog stops', time: 1.6 },
  { name: 'to the wall', move: F, keys: RUN, to: [20, -3, 2] }, { name: 'to the wall', move: F, to: [27, -1.4, 0.5] }, { name: 'along the wall', move: F, to: [36, 6, 0], time: 3.6 }, { name: 'round the wall', move: F, to: [36.5, 0, 1] },
  { name: 'to the block', move: F, to: [37.5, 15, 0.8] }, { name: 'over the block', move: F, to: [37.5, 29, 0.6] }, { name: 'to the kerb', move: F, to: [32, 25, 1] }, { name: 'over the kerb', move: F, to: [32, 12.6, 0.5] },
  { name: 'door', move: F, to: [32, 9, 0.5] }, { name: 'corridor', move: F, to: [32, 2.7, 0.5] }, { name: 'corner', move: F, to: [27, 2.4] }, { name: 'out', move: F, to: [LANE, 0.6, 0.9] },
  { name: 'stairs', move: F, to: [LANE, S3 + 0.8] }, { name: 'slope', move: F, to: [LANE, R3 + 0.8] }, { name: 'quiet stand', time: 14 },
];

/** Only the end of a run, again and again: out of a sprint at three moments of the stride, out of a jog, broken off by a new push, and three turns on the spot. */
export const STOPS: Leg[] = [
  { name: 'stand', time: 1 }, { name: 'sprint', move: F, keys: RUN, time: 2.2 }, { name: 'sprint stops', time: 3 }, { name: 'turn 180', flick: [Math.PI, 0.5], time: 2 }, { name: 'sprint back', move: F, keys: RUN, time: 2.38 }, { name: 'sprint stops 2', time: 3 },
  { name: 'turn 180 again', flick: [-Math.PI, 0.5], time: 2 }, { name: 'jog', move: F, time: 2 }, { name: 'jog stops', time: 2.4 }, { name: 'turn 90', flick: [Math.PI / 2, 0.35], time: 1.8 }, { name: 'turn back 90', flick: [-Math.PI / 2, 0.35], time: 1.8 },
  { name: 'sprint 3', move: F, keys: RUN, time: 2.1 }, { name: 'stops short', time: 0.95 }, { name: 'and goes on', move: F, time: 1.2 }, { name: 'stands long', time: 9 },
];

/** Ordinary play in a real place: from the flat of the first mission through its door, along the corridor, down two storeys and out into the yard. In the world, not on the course: --real. */
export const HOME: Vec3 = [3517.84, -25.36, -294.47];
const storey = (name: string): Leg[] => [{ name, move: F, to: [18.4, -25.5, 0.6] }, { name, move: F, to: [21.4, -28.5, 0.7] }, { name, move: F, to: [22.8, -27.2, 0.8] }, { name, move: F, to: [19.8, -24.3, 0.7] }];
export const REAL: Leg[] = [
  { name: 'home', time: 0.8, calm: true }, { name: 'home', flick: [-2.36, 0.9], time: 1.1, calm: true }, { name: 'the flat', move: F, calm: true, to: [1.2, -1.2, 0.35] }, { name: 'the flat', move: F, calm: true, to: [2.3, -1.15, 0.5] }, { name: 'the flat', move: F, calm: true, to: [4.7, 0.9, 0.5] }, { name: 'the door', move: F, to: [6.1, 0.9, 0.5] }, { name: 'the corridor', move: F, to: [8.9, -2, 0.6] }, { name: 'the corridor', move: F, to: [8.4, -4.2, 0.6] }, { name: 'the corridor', move: F, to: [6.2, -7.2, 0.8] },
  { name: 'the corridor', move: F, to: [16.6, -19.4, 0.9] }, { name: 'the corridor', move: F, to: [17.4, -23.6, 0.8] }, ...storey('down'), { name: 'down', move: F, to: [17.8, -24.4, 0.7] }, ...storey('down again'),
  { name: 'out', move: F, to: [18.4, -21.4, 0.8] }, { name: 'out', move: F, to: [23, -16.4, 0.8] }, { name: 'the yard', move: F, to: [29.4, -10, 0.7] }, { name: 'the yard', move: F, to: [28.2, -5.9, 1] }, { name: 'the yard', move: F, to: [23.8, -1.4, 0.8] }, { name: 'there', time: 5 },
];

export interface Seen { state: PlayerState; before: PlayerState; /** Between the last two steps, 0 to 1. */ alpha: number; position: Vec3; yaw: number; pitch: number; leg: Leg; index: number; shot: boolean; time: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Walks the course. `at` is the start in the world. */
export class Walker {
  readonly world: MovementWorld; readonly seen: Seen; done = false;
  /** Somebody else moves him, for trials. */
  mover: { step(dt: number, wantX: number, wantZ: number, leg: Leg): { position: Vec3; velocity: Vec3 } } | null = null;
  private tick = 0; private clock = 0; private began = 0; private goal = 0; private from = 0; private lastShot = 0; private legs: Leg[]; private at: Vec3;
  constructor(at: Vec3, who: CharacterId = 'raghav', weapon: WeaponId = 'carbine', legs = COURSE, real: MovementWorld | null = null) {
    this.at = at; this.legs = legs;
    this.world = real ?? { groundHeight: (x, z, max = Infinity) => at[1] + height(x - at[0], at[2] - z, max - at[1]), blocked: (x, y, z, r, h) => solid(x - at[0], y - at[1], at[2] - z, r, h) };
    const state: PlayerState = { id: 0, character: who, position: [...at], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon, ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
    this.seen = { state, before: state, alpha: 0, position: [...at], yaw: 0, pitch: -0.04, leg: legs[0], index: 0, shot: false, time: 0 };
  }
  step(dt: number): Seen {
    const s = this.seen; this.clock += dt; s.time = this.clock; s.shot = false;
    const x = s.position[0] - this.at[0], d = this.at[2] - s.position[2]; let leg = s.leg, t = this.clock - this.began;
    const there = leg.to ? Math.hypot(leg.to[0] - x, leg.to[1] - d) < (leg.to[2] ?? 0.7) || t > (leg.time ?? 14) : t >= leg.time!;
    if (there) { if (s.index + 1 >= this.legs.length) { this.done = true; return s; } leg = s.leg = this.legs[++s.index]; this.began = this.clock; t = 0; this.from = s.yaw; this.lastShot = this.clock; if (leg.weapon) s.state = { ...s.state, weapon: leg.weapon }; if (leg.empty !== undefined) s.state = { ...s.state, unarmed: leg.empty }; }
    if (leg.flick) { const k = Math.min(1, t / leg.flick[1]); s.yaw = this.from + leg.flick[0] * k * k * (3 - 2 * k); }
    else if (leg.spin) s.yaw += leg.spin * dt;
    else if (leg.to) { this.goal = Math.atan2(-(leg.to[0] - x), leg.to[1] - d); s.yaw += Math.max(-4.2 * dt, Math.min(4.2 * dt, wrap(this.goal - s.yaw) * (1 - Math.exp(-7 * dt)))); }
    if (leg.shots && this.clock - this.lastShot > leg.shots) { this.lastShot = this.clock; s.shot = true; }
    if (this.mover) {
      const [r, f] = leg.move ?? [0, 0], c = Math.cos(s.yaw), n = Math.sin(s.yaw), now = this.mover.step(dt, r * c - f * n, -r * n - f * c, leg);
      s.before = s.state; s.state = { ...s.state, ...now, yaw: s.yaw, stance: 'stand', aiming: !!((leg.keys ?? 0) & K.aim) }; for (let i = 0; i < 3; i++) s.position[i] = now.position[i]; s.alpha = 1; return s;
    }
    while (this.tick < this.clock * 30) {
      this.tick++; s.before = s.state; const now = { ...s.state }; if (leg.calm) now.stroll = true; else delete now.stroll;
      s.state = stepMovement(now, { seq: this.tick, moveX: leg.move?.[0] ?? 0, moveY: leg.move?.[1] ?? 0, yaw: s.yaw, pitch: s.pitch, buttons: (leg.keys ?? 0) | (s.shot ? K.fire : 0), weaponSlot: 0 }, this.world);
    }
    const k = s.alpha = Math.max(0, Math.min(1, 1 - (this.tick - this.clock * 30))); for (let i = 0; i < 3; i++) s.position[i] = s.before.position[i] + (s.state.position[i] - s.before.position[i]) * k;
    return s;
  }
}

// Between animator.ts of the players and feet.ts. The animator keeps its own feet; this stands beside them and is asked instead when a switch says so.
// With every switch off there is no Body at all, and the animator goes the way it always went.
import { drive } from '../../../shared/gait.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Animator, Shown } from '../players/animator.ts';
import { ARRIVES } from '../../core/uses.ts';
import { B, FINGERS, RUNGS, type Clip } from '../players/data.ts';
import { rest } from '../players/hands.ts';
import { Leans } from '../players/leans.ts';
import { clamp, ease, mix, qturn, rotate, smooth, wrap, qblend, qinvmul, qmul } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { carry, Feet, going, shoe, SOLE } from './feet.ts';
import type { Deck } from './deck.ts';
import type { Ride } from '../players/ride.ts';
import { SHOES, STEP, type Gives } from './gives.ts';
import { Balance, Hips } from './mass.ts';
import { ARM, Reach } from './reach.ts';
import { on } from './switch.ts';

const V: [number, number, number] = [0, 0, 0], WRIST_ITSELF = [0, 0, 0] as const;
type World = NonNullable<Parameters<Animator['update']>[2]>;

/** What is read of the animator, by the names it has there. They are private, so the compiler does not see when one goes: switch.test.ts does. */
export const READS = ['rig', 'pose', 'over', 'yaw', 'angle', 'legs', 'low', 'gait', 'phase', 'pace', 'window', 'rest', 'calm', 'lean2', 'sinceShot', 'gives', 'gesture', 'mode', 'walk', 'span', 'trots', 'find', 'yielded', 'stays', 'reaction'] as const;
/** Metres his pelvis is under where it stands when he is on one knee, at most. */
const LOWEST = -0.49;
interface Inner { deck: Deck; ladder: Animator['ladder']; rails: number; ride: Ride; reaction: Animator['reaction'];
  rig: Rig; pose: Pose; over: Pose; yaw: number; angle: number; legs: number; low: number; gait: number; phase: number; pace: number; window: Float32Array; rest: number; calm: number; lean2: number; sinceShot: number; gives: number;
  gesture: { kind: string; t: number } | null; mode: string; walk: { on: boolean } | null; span: number; trots: number; find(...names: string[]): Clip; yielded: Gives; stays: boolean;
}
const q1 = new Float32Array(4), q2 = new Float32Array(4), v0 = new Float32Array(3), v1 = new Float32Array(3), stands = new Float32Array(6);
/** The clip's way from hip to ankle, left and right. */
const wasX = new Float32Array(2), wasY = new Float32Array(2), wasZ = new Float32Array(2);

/** What his back adds to his arms, metres, when he bends to a thing (players/leans.ts). */ const STOOPS = 0.23;
/** The cosine of half the angle a hand may have to its forearm, 105 degrees in mover/limits.ts, and a little less. */ const WRIST = Math.cos((102 * Math.PI) / 360);
const SIDES = ['L', 'R'] as const, GOALS = { L: new Float32Array(3), R: new Float32Array(3) }, /** Where a wrist goes, how it is turned, and how much of it is meant. */ wrists = { L: new Float32Array(8), R: new Float32Array(8) };
/** Thigh, calf, foot and toe of both legs, and a place to keep them. */
const LEGS = [B.thighL, B.calfL, B.footL, B.toeL, B.thighR, B.calfR, B.footR, B.toeR], clip = new Float32Array(32);

/** Half the distance between the feet on average, side-stepping, and how much sooner the next step comes. Of people recorded doing so (100STYLE, neutral, at 1.1 m/s): 0.1 to 0.85 m between the feet, 0.56 s for two steps, hips within 10 degrees of where they look. */
const APART = 0.2, QUICK = 0.5;
/** Running to the side or backwards with the gun up nobody pulls his heels up to his seat: above so many metres this share of the clip's lift is left out. */
const LOW = [0.08, 0.75];

/** Metres he sinks to turn on the spot: 5 per cent of him within a fifth of a second (Ellie, reel 145.1 to 145.5 s, 9 per cent, to run). 12 cm with the trunk upright was sitting down (critic ten). */
const TURNS = 0.07; /** Radians his trunk goes forward with it, so that the hips stay over the shoes. */ const BOWS = 0.17;

/** A knee goes with its shoe, but not all the way: a shoe that already points where he turns to took the knee along, and in the middle of a turn the knees stood 55 cm apart and then
 * touched. So many radians outwards and inwards a knee follows; of what is more a tenth. Radians it stays behind the shoe, outwards positive. */
const KNEE = [0.3, 0.12], strays = (out: number) => (out > KNEE[0] ? out - KNEE[0] : out < -KNEE[1] ? out + KNEE[1] : 0) * 0.9;
export class Body {
  /** Metres he goes down to turn round where he stands. */ private squat = 0; /** Radians he bows while he is low. */ get bows() { return this.set ? BOWS * this.squat / TURNS : 0; }
  /** 0 to 1: how much of the legs is planned again after a clip of the whole body had them. */
  private takes = 1;
  /** What his hips weigh, see mass.ts. */ readonly mass = new Hips(); /** And what keeps them over his feet. */ readonly balance = new Balance();
  readonly feet = new Feet(); readonly hand = new Reach();
  private a: Inner; private going = going(); private world: World | null = null; private y = 0; private x = 0; private z = 0; private set = false;
  private ankles = [new Float32Array(4), new Float32Array(4)]; private lower = 0; private lowerV = 0; private wasYaw = 0; private homes: Record<string, Float32Array> = {}; private ahead = -1; private cycle = 0.8; private climb = 0;
  private floor = (x: number, z: number, max: number) => this.world?.groundHeight(x, z, max) ?? this.y;
  constructor(animator: object) { this.a = animator as Inner; }
  /** The floor he stands on moved him so far: that is no speed of his. */ goesWith(d: ArrayLike<number>, at: (x: number, y: number, z: number) => ArrayLike<number>) { if (!this.set) return; this.x += d[0]; this.z += d[2]; this.feet.goesWith(d[1], at); }
  /** For whoever takes the legs over: metres his hips ride above the place the game has him, and how far a short leg pulls them down. */
  rides(y: number) { return this.set ? clamp(this.feet.level - y, -0.4, 0.4) : 0; } get sinks() { return this.set ? this.lower : 0; }
  /** He begins, joined late or was moved through space: the next frame has the feet under him. */
  forget() { this.mass.forget(); this.balance.forget(); this.feet.forget(); this.hand.reset(); this.right.reset(); this.bent = 0; this.lower = this.lowerV = this.climb = this.squat = 0; this.set = false; this.takes = 1; }
  /** Somebody else has drawn the legs until now, see walk.ts: go on from there. One in the air finishes its step. */
  adopt(from: readonly { x: number; z: number; yaw: number; shoe: { y: number }; down?: boolean; since?: number; vx?: number; vz?: number }[], p: readonly number[], /** Where his hips ride now, metres above the place the game has him, and how far a short leg pulls them down. What this body knew of it is from before the run. */ rides = 0, lower = 0, /** He came to a stand behind his gun, from the side or backwards. */ faces = false) {
    this.lower = lower; this.lowerV = 0;
    from.forEach((d, n) => { const f = this.feet.foot[n]; f.x = f.tx = f.sx = d.x; f.z = f.tz = f.sz = d.z; f.yaw = f.tyaw = f.syaw = d.yaw; f.y = f.base = f.ty = d.shoe.y; f.down = true; f.since = 1; f.t = 1; f.load = 1; f.vx = f.vz = f.mx = f.mz = f.over = f.extra = 0; });
    // He ends with one foot ahead, the one that is.
    const [l, r_] = from; this.ahead = (r_.x - l.x) * -Math.sin(this.a.yaw) + (r_.z - l.z) * -Math.cos(this.a.yaw) > 0 ? 1 : 0; /* From there he may have to turn round at once: his feet stand side by side, or the legs cross. */ if (faces) this.ahead = 1;
    this.feet.stands(p[1] + rides); from.forEach((d, n) => { if (d.down === false && d.shoe.y - p[1] > 0.02) this.feet.hangs(n, p[1], d.vx ?? 0, d.vz ?? 0, this.halts ? clamp(0.3 - (d.since ?? 0), 0.12, 0.24) : 0.24); }); this.wasYaw = this.a.yaw; this.x = p[0]; this.y = p[1]; this.z = p[2]; this.set = true; this.going.vx = this.going.vz = 0; this.going.walks = false; this.takes = 1; this.goes = this.halts;
  }
  /** He does something else from this frame on. From hands and knees it is half a metre to the clip that gets up, see bench/rises.ts. */
  changed(was: string, mode: string) { if (on.rise && (was === 'downed' || was === 'floored') && mode === 'ground') this.a.span = 0.55; }
  /** He still slides on a little and wants to stand: his feet go to where he will. */ halts = false; /** The first picture after that: his speed is not known yet from the way he made. */ private goes = false;
  /** The foot he stopped with, 0 left and 1 right. */
  get leads() { return this.ahead; }
  /** Seconds for two steps. On stairs they are shorter. */
  paced(cycle: number) { return (this.cycle = on.feet ? cycle * (1 - 0.18 * this.a.reaction.check) * (1 - 0.6 * this.climb) * (1 - QUICK * this.aside) : cycle); }
  /** 0 to 1: he goes sideways with the gun up. Then he does not turn his hips and walk: one foot goes out, the other comes after it, and they never cross. */
  aside = 0;
  /** Where in the cycle he begins to walk: with the foot that is further back. */
  get begins() { return on.feet ? this.contactOf(this.feet.first(this.going)) : 0.05; }

  /** Metres his hips are down because a leg is short or he turns on the spot. */ get sunk() { return on.feet && this.takes >= 1 ? this.lower + this.squat : 0; }

  /** The legs of this frame, `legs` while they are his and not those of a clip of the whole body. Returns false when the animator should do it itself. */
  step(dt: number, s: Shown, world: World | null, stretch: number, floor: boolean, legs: boolean): boolean {
    if (!on.feet) return false; if (s.seat && s.seat.pose !== 'stand') { this.forget(); return false; }
    const cy = Math.cos(this.a.yaw), sy = Math.sin(this.a.yaw), { rig, pose } = this.a, p = s.position; this.world = world; this.y = p[1];
    const inv = this.set ? 1 / Math.max(dt, 1e-3) : 0, away = this.a.yielded, vx = (p[0] - this.x - away.dx) * inv, vz = (p[2] - this.z - away.dz) * inv; if (!this.set) { this.wasYaw = this.a.yaw; this.going.vx = this.going.vz = 0; } this.x = p[0]; this.z = p[2]; this.set = true;
    if (legs) {
      // Getting up, let go by a hand, washed ashore: until now a clip had the legs, and what is right for a standing man is wrong for one who lies.
      // The planned legs come in from what was drawn.
      // They wait until his hips are upright: between a man on his side and one on his feet there is no sensible middle.
      const from = this.takes; if (from < 1) { rotate(v0, 0, pose.q, 0, 0, 1, 0); if (v0[1] > 0.82) this.takes = Math.min(1, from + dt / 0.28); } if (from >= 1) { this.stand(dt, s, vx, vz, cy, sy, stretch, floor); return true; }
      const k = smooth(0, 1, this.takes); LEGS.forEach((b, i) => { for (let c = 0; c < 4; c++) clip[i * 4 + c] = pose.local[b * 4 + c]; }); const [x, y, z] = pose.root;
      this.stand(dt, s, vx, vz, cy, sy, stretch, floor); LEGS.forEach((b, i) => qblend(pose.local, b * 4, clip, i * 4, pose.local, b * 4, k)); pose.root[0] = mix(x, pose.root[0], k); pose.root[1] = mix(y, pose.root[1], k); pose.root[2] = mix(z, pose.root[2], k); rig.solve(pose, 0, 1); rig.solve(pose, B.thighL, B.toeR + 1);
    } else { this.takes = 0; this.mass.forget(); rig.solve(pose, B.thighL, B.toeR + 1); this.tell(dt, s, vx, vz, cy, sy, 0, 1, false); this.feet.step(dt, this.going, this.floor); } return true;
  }

  /** Phase at which this foot is about to leave the ground while the other one carries. */
  private contactOf(foot: 0 | 1) { const c = this.a.rig.contact.walk; if (!c) return 0.05; return (c[foot * 2] + c[foot * 2 + 1] - 0.03) % 1; }
  /** Where a clip stands: ball x and z in the body frame and the turn of the shoe, left and right. */
  private home(name: string) {
    let h = this.homes[name]; if (h) return h; const { rig, over } = this.a; h = this.homes[name] = new Float32Array(6); rig.sample(over, this.a.find(name), 0, 1, 0); rig.solve(over, 0, B.toeR + 1);
    for (let n = 0; n < 2; n++) { const toe = n ? B.toeR : B.toeL; rotate(v0, 0, over.q, (toe - 1) * 4, 1, 0, 0); h[n * 3] = over.p[toe * 3]; h[n * 3 + 1] = over.p[toe * 3 + 2]; h[n * 3 + 2] = Math.atan2(-v0[2], v0[0]); } return h;
  }

  private tell(dt: number, s: Shown, vx: number, vz: number, cy: number, sy: number, turn: number, stretch: number, floor: boolean) {
    const g = this.going, a = this.a, { pose } = a, w = a.legs, ct = Math.cos(turn), st = Math.sin(turn), wide = 0.095 + a.low * 0.03, speed = a.pace;
    g.x = s.position[0]; g.y = s.position[1]; g.z = s.position[2]; g.vx = ease(g.vx, vx, 40, dt); g.vz = ease(g.vz, vz, 40, dt); g.floor = floor;
    // Braking shows in the speed at once and in the clip a quarter of a second later. The feet go by the speed.
    const now = Math.hypot(g.vx, g.vz); this.climb = ease(this.climb, now > 1 ? clamp(Math.abs(this.feet.climb) / now, 0, 0.6) : 0, 7, dt); const stood = !g.walks; if (this.goes) { this.goes = false; vx = s.state.velocity[0]; vz = s.state.velocity[2]; g.vx = vx; g.vz = vz; } if (Math.hypot(vx, vz) < 0.3 || a.walk?.on) this.halts = false; g.walks = !this.halts && !a.stays && now > (g.walks ? 0.4 : 0.5) && now > a.gait * 0.5; if (stood && g.walks && a.legs < 0.7) a.phase = this.contactOf(this.feet.first(g)); { let d = wrap(s.yaw - a.yaw); /* Half round there are two ways to go: his is the one he turns already. */ if (Math.abs(d) > 2.2 && d * g.spin < 0) d += Math.sign(g.spin) * 2 * Math.PI; g.turns = g.walks ? 0 : clamp(d, -1, 1) * smooth(0.2, 0.9, Math.abs(g.spin)); } g.wide = mix(wide * mix(1, 0.8, smooth(3, 7, speed)), APART, this.aside); g.brisk = s.state.aiming || a.sinceShot < 1;
    const yaw = a.yaw + turn * 0.45 * (1 - 0.7 * this.aside); g.spin = ease(g.spin, wrap(yaw - this.wasYaw) / Math.max(dt, 1e-3), 12, dt); this.wasYaw = yaw; g.yaw = yaw; g.cycle = this.cycle;
    g.away = a.stays ? a.yielded.step_ : 0; g.leads = a.yielded.leads; g.since = a.yielded.since; g.shoes = SHOES; g.quick = STEP;
    g.duty = 0; for (let n = 0; n < 2; n++) {
      const o = (n ? B.toeR : B.toeL) * 3, side = n ? 1 : -1, bx = side * wide; let fx = pose.p[o], fz = pose.p[o + 2]; if (floor) { const dx = (fx - bx) * mix(1, 0.8, w), dz = fz * mix(1, stretch, w); fx = bx + dx * ct + dz * st; fz = -dx * st + dz * ct; }
      // The hips give on landing, the ground does not.
      g.clip[n * 4] = g.x + fx * cy + fz * sy; g.clip[n * 4 + 1] = g.z - fx * sy + fz * cy; { const up = pose.p[o + 1] - a.gives - 0.0084; g.clip[n * 4 + 2] = up - Math.max(0, up - LOW[0]) * LOW[1] * a.trots; } g.clip[n * 4 + 3] = yaw - side * g.out; g.at[n] = (a.phase - a.window[n * 2] + 2) % 1; g.each[n] = a.window[n * 2 + 1]; g.duty += g.each[n] / 2;
    }
    g.slide.fill(0); if (this.halts) { V[0] = vx; V[2] = vz; for (let i = 0; i < 24 && Math.abs(V[0]) + Math.abs(V[2]) > 0.05; i++) { drive(V, 0, 0, 1, 1 / 30); g.slide[0] += V[0] / 30; g.slide[1] += V[2] / 30; } g.slide[2] = 1; } if (a.stays && a.yielded.since < 0.6) { g.slide[0] += a.yielded.leftX + vx * 0.08; g.slide[1] += a.yielded.leftZ + vz * 0.08; g.slide[2] = 1; }
    const still = Math.max(a.rest, a.calm), h = this.home('stand'), b = this.home('easeR'), c = this.home('easeL'), d = this.home('crouch');
    for (let i = 0; i < 6; i++) stands[i] = mix(mix(h[i], mix(b[i], c[i], a.lean2), still), d[i], a.low);
    if (this.ahead >= 0) for (let n = 0; n < 2; n++) stands[n * 3 + 1] += (n === this.ahead ? -0.085 - n * 0.045 : 0.105 + (1 - n) * 0.045) * (1 - a.low); // The man of the clip has his left one ahead.
    // A wider pivot pulls the torso across the sights. Keep the firing stance while aiming
    // or shooting, and ease the swing back in so the free shoe does not jump mid-step.
    g.freeTurn = clamp(g.freeTurn + (g.brisk ? -6 : 6) * dt);
    if (!g.walks && !g.slide[2] && !a.deck.on) {
      const open = smooth(0, 1, g.freeTurn) * smooth(1.1, 3.6, Math.abs(g.spin)) * smooth(0.12, 0.48, Math.abs(g.turns));
      stands[0] -= 0.08 * open; stands[3] += 0.08 * open;
      const stagger = (stands[1] - stands[4]) * open * 0.5;
      stands[1] -= stagger; stands[4] += stagger;
    }
    // On a floor that drives he stands wider, and one foot goes where he would fall.
    const d_ = a.deck, brace = Math.max(d_.on ? d_.wide : 0, a.reaction.balance * 0.155);
    stands[0] -= brace; stands[3] += brace;
    for (let n = 0; n < 2; n++) { const x = stands[n * 3], z = stands[n * 3 + 1], out = d_.on && d_.foot === n ? 1 : 0; g.home[n * 3] = g.x + x * cy + z * sy + d_.out[0] * out; g.home[n * 3 + 1] = g.z - x * sy + z * cy + d_.out[1] * out; g.home[n * 3 + 2] = a.yaw + stands[n * 3 + 2]; }
  }

  /** The planner says where the shoes are, the clip how they roll and which way the knees go. See feet.ts. */
  private stand(dt: number, s: Shown, vx: number, vz: number, cy: number, sy: number, stretch: number, floor: boolean) {
    const { a, feet } = this, { rig, pose } = a, turn = wrap(a.angle - wrap(a.yaw - s.yaw)) * a.legs;
    rig.solve(pose, B.thighL, B.toeR + 1); for (let n = 0; n < 2; n++) { const o = (n ? B.footR : B.footL) * 3; wasX[n] = pose.p[o] - pose.p[o - 6]; wasY[n] = pose.p[o + 1] - pose.p[o - 5]; wasZ[n] = pose.p[o + 2] - pose.p[o - 4]; }
    this.tell(dt, s, vx, vz, cy, sy, turn, stretch, floor); feet.step(dt, this.going, this.floor);
    // On stairs and slopes the hips ride on an even line. Longer steps need lower hips.
    if (floor) pose.root[1] += feet.level - s.position[1] - a.legs * Math.max(0, stretch - 1) * 0.07; { const to = floor && !this.halts ? TURNS * smooth(0.6, 2.6, Math.abs(this.going.spin)) * (1 - a.low) * (1 - a.legs) : 0; this.squat += (to - this.squat) * (1 - Math.exp(-(to > this.squat ? 18 : 8) * dt)); } pose.root[1] -= this.lower + this.squat; if (on.weight) { pose.root[0] += feet.sway[0] * cy - feet.sway[1] * sy; pose.root[2] += feet.sway[0] * sy + feet.sway[1] * cy; } if (floor) { const q = s.position, bal = this.balance, [l, r] = feet.foot, hx = pose.root[0] * cy + pose.root[2] * sy + q[0], hz = pose.root[2] * cy - pose.root[0] * sy + q[2], mid = 0.45 * SOLE, /* In a bend the lean is what keeps him on his feet: his hips are judged as if he stood upright. */ sways = a.deck.on ? a.ride.sways : null; bal.step(dt, hx - (sways ? sways[0] : 0), hz - (sways ? sways[1] : 0), [mix(l.tx, l.x, l.load) + Math.sin(l.yaw) * mid, mix(l.tz, l.z, l.load) + Math.cos(l.yaw) * mid, 0.5 + l.load / 2, mix(r.tx, r.x, r.load) + Math.sin(r.yaw) * mid, mix(r.tz, r.z, r.load) + Math.cos(r.yaw) * mid, 0.5 + r.load / 2], vx, vz, 1); pose.root[0] += bal.x * cy - bal.z * sy; pose.root[2] += bal.x * sy + bal.z * cy; }
    /* The car has stopped and he has not: that is no push of his legs, and nothing holds it back. */ if (a.deck.on && a.ride.flies) this.mass.across();
    if (floor) this.mass.step(dt, pose.root, this.a.yaw, s.position[1]); else this.mass.forget(); /* On his knee on the bed of a car: no lower than that leg is long. */ if (a.deck.on && a.ride.knee > 0) pose.root[1] = Math.max(pose.root[1], LOWEST); rig.solve(pose, 0, 1); rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    let short = 0; const y = s.position[1], stamps = floor && a.gesture?.kind === 'stamp' && a.legs < 0.5 ? a.gesture.t : -1;
    for (let n = 0; n < 2; n++) {
      const S = n ? 'R' : 'L', f = feet.foot[n], foot = n ? B.footR : B.footL, toe = foot + 1, hip = (foot - 2) * 3, ankle = this.ankles[n], leg = (rig.length[`thigh${S}`] + rig.length[`calf${S}`]) * 0.985; q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4));
      // Cold feet stamp on the spot they stand on.
      const cold = stamps < 0 ? 0 : Math.max(0, Math.sin(stamps * 9.2 + (n ? Math.PI : 0))) * smooth(0, 0.3, stamps) * smooth(2.4, 2.1, stamps) * 0.055;
      const dx = f.x - s.position[0], dz = f.z - s.position[2]; short = Math.max(short, shoe(f, 1 - a.legs, q1, q2, wrap(f.yaw - a.yaw), dx * cy - dz * sy, f.y - y + cold, dx * sy + dz * cy, pose.p[hip], pose.p[hip + 1], pose.p[hip + 2], leg, ankle) * f.load);
      // Shin and thigh together: one of them alone can point along the leg when it is folded, and then the knee would flip.
      const yaw = ankle[3] - strays(wrap(f.yaw - a.yaw) * (n ? -1 : 1)) * (n ? -1 : 1); rotate(v0, 0, pose.q, (foot - 1) * 4, 0, 0, -1); rotate(v1, 0, pose.q, (foot - 2) * 4, 0, 0, -1); for (let k = 0; k < 3; k++) v0[k] += v1[k]; const ct = Math.cos(yaw), st = Math.sin(yaw), hx = pose.p[hip], hy = pose.p[hip + 1], hz = pose.p[hip + 2], ax = wasX[n], ay = wasY[n], az = wasZ[n];
      v1[0] = v0[0] * ct + v0[2] * st + (n ? 0.055 : -0.055) * (1 + a.low * 2.2); v1[1] = v0[1]; v1[2] = -v0[0] * st + v0[2] * ct; carry(v1, ax * ct + az * st, ay, -ax * st + az * ct, ankle[0] - hx, ankle[1] - hy, ankle[2] - hz);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, ankle[0], ankle[1], ankle[2], v1[0], v1[1], v1[2]); rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
    const to = short > 0 ? this.lower + short * 1.15 : 0, w = short > 0 ? 22 : 8, h = Math.min(dt, 1 / 30); this.lowerV += ((to - this.lower) * w * w - 2 * w * this.lowerV) * h; this.lower = clamp(this.lower + this.lowerV * h, 0, 0.35);
  }

  /** The other hand, and the back that brings both of them nearer. */ readonly right = new Reach(); private readonly leans = new Leans(); private bent = 0;
  /** After the arms: his hands go to what he uses, see core/uses.ts, or the left one lies on the friend he helps up. What is further away than arm and back reach stays untouched. */
  hands(dt: number, s: Shown) {
    this.climbs(dt); this.holds(dt, s);
    // Where his palms were drawn: from there they set out next time. The gun goes to his back in the same picture, and then the clip already has both hands at his sides.
    const { pose, rig } = this.a; for (const S of SIDES) { const h = B[`hand${S}`], [x, y, z] = rig.grip[S], o = this.palms[S]; rotate(v0, 0, pose.q, h * 4, x, y, z); for (let k = 0; k < 3; k++) o[k] = pose.p[h * 3 + k] + v0[k]; }
  }
  /** On a ladder the clip brings hands and shoes near the rungs. This lays them on: what holds stands still in the world while he goes up, at the height of a rung and where the ladder is drawn. */
  private climbs(dt: number) {
    if (!on.hands) return; const { pose, rig, ladder, mode, rails } = this.a, k = (this.rung = ease(this.rung, mode === 'ladder' && ladder ? 1 - rails : 0, 16, dt)); if (k < 0.01) return;
    const brings = (S: 'L' | 'R', i: number, kind: 'arm' | 'leg', dy: number, dz: number) => {
      const w = i * 3, e = w - 3, o = w - 6, t = B[`toe${S}`], px = pose.p[e] - (pose.p[o] + pose.p[w]) / 2, py = pose.p[e + 1] - (pose.p[o + 1] + pose.p[w + 1]) / 2, pz = pose.p[e + 2] - (pose.p[o + 2] + pose.p[w + 2]) / 2, l = Math.hypot(px, py, pz) || 1;
      for (let j = 0; j < 4; j++) { q1[j] = pose.q[i * 4 + j]; q2[j] = pose.q[t * 4 + j]; }
      rig.reach(pose, i - 2, i - 1, i, kind, S, pose.p[w], pose.p[w + 1] + k * clamp(dy, -0.16, 0.16), pose.p[w + 2] + k * dz, px / l, py / l, pz / l); rig.place(pose, i, q1, 0); rig.joint(pose, i); if (kind === 'leg') { rig.place(pose, t, q2, 0); rig.joint(pose, t); }
    };
    for (const S of SIDES) {
      const h = B[`hand${S}`], [x, y, z] = rig.grip[S], more = RUNGS.step - 1; rotate(v0, 0, pose.q, h * 4, x, y, z);
      brings(S, h, 'arm', more * (pose.p[h * 3 + 1] + v0[1] - 1.52) + RUNGS.hands, RUNGS.deep - (ladder!.off ?? 0.32));
      const t = B[`toe${S}`]; brings(S, t - 1, 'leg', more * (pose.p[t * 3 + 1] - 0.34) + RUNGS.shoes, 0);
    }
  }
  private rung = 0;
  private readonly palms = { L: new Float32Array(3), R: new Float32Array(3) };
  /** Where the palm of his free hand is in the finished picture, in the world: what he takes with him hangs on it (core/uses.ts). */
  palm(s: Shown, out: Map<number, Vec3>, mouths?: Map<number, { at: Vec3; yaw: number }>) {
    const { pose, rig, yaw } = this.a, S = s.shoulder === 1 ? 'L' : 'R', h = B[`hand${S}`], [gx, gy, gz] = rig.grip[S], c = Math.cos(yaw), n = Math.sin(yaw), [px, py, pz] = s.position;
    if (mouths) { const b = B.head; rotate(v0, 0, pose.q, b * 4, 0, -0.03, -0.115); const x = pose.p[b * 3] + v0[0], z = pose.p[b * 3 + 2] + v0[2]; mouths.set(s.state.id, { at: [px + x * c + z * n, py + pose.p[b * 3 + 1] + v0[1], pz - x * n + z * c], yaw }); }
    rotate(v0, 0, pose.q, h * 4, gx, gy, gz); const x = pose.p[h * 3] + v0[0], z = pose.p[h * 3 + 2] + v0[2]; out.set(s.state.id, [px + x * c + z * n, py + pose.p[h * 3 + 1] + v0[1], pz - x * n + z * c]);
  }
  private holds(dt: number, s: Shown) {
    if (!on.hands) return; const a = this.a, u = s.uses ?? null, f = !u && s.helping && a.mode === 'revive' ? s.friend : null, L = this.hand, R = this.right;
    if (!u && !f && L.phase === 'free' && R.phase === 'free' && this.bent <= 0) return;
    const { rig, pose } = a, c = Math.cos(a.yaw), n = Math.sin(a.yaw), p = s.position, spare = s.shoulder === 1 ? 'L' : 'R';
    // Two places: the one further to his left is for his left hand, from whichever side he came.
    const across = (v: ArrayLike<number>) => (v[0] - p[0]) * c - (v[2] - p[2]) * n, swaps = !!u && u.at.length > 1 && across(u.at[0]) > across(u.at[1]);
    const ready = { L: false, R: false };
    for (const S of SIDES) {
      const h = S === 'L' ? L : R, hand = B[`hand${S}`], w = hand * 3, o = (hand - 2) * 3, /* On a friend it is the wrist that is led, as it was seen and judged; on a thing the middle of the fist. */ grip = u || !f && this.used ? rig.grip[S] : WRIST_ITSELF; rotate(v0, 0, pose.q, hand * 4, grip[0], grip[1], grip[2]);
      const sx = pose.p[o], sy = pose.p[o + 1], sz = pose.p[o + 2], X = p[0] + sx * c + sz * n, Y = p[1] + sy, Z = p[2] - sx * n + sz * c, hx = pose.p[w] + v0[0], hy = pose.p[w + 1] + v0[1], hz = pose.p[w + 2] + v0[2];
      const at = u ? (u.at.length > 1 ? u.at[(S === 'L') === swaps ? 1 : 0] : S === spare ? u.at[0] : null) : null, goal = GOALS[S];
      if (at) { goal[0] = at[0]; goal[1] = at[1]; goal[2] = at[2]; }
      // `friend` is the top of the head over the middle of the body. The hand goes to the side that is nearer, a hand's breadth under it.
      else if (f && S === 'L') { const dx = X - f[0], dz = Z - f[2], l = Math.hypot(dx, dz) || 1, k = Math.min(0.17, l) / l; goal[0] = f[0] + dx * k; goal[1] = f[1] - 0.12; goal[2] = f[2] + dz * k; }
      else { goal[0] = h.x; goal[1] = h.y; goal[2] = h.z; h.drop(); }
      // Bent as far as it goes the back brings the shoulder STOOPS forwards and nearly as much down, and never up: what is over his head he has to reach with the arm.
      const gx = goal[0] - X, gy = goal[1] - Y, gz = goal[2] - Z, far = Math.hypot(gx, gy, gz) || 1, back = at ? STOOPS * Math.max(0, (-gx * n - gz * c - gy * 0.87) / far) : 0;
      if (h.phase === 'goes' || h.phase === 'holds') h.way = Math.hypot(h.x - p[0] - hx * c - hz * n, h.y - p[1] - hy, h.z - p[2] + hx * n - hz * c);
      if ((at || f && S === 'L') && (h.phase === 'free' || h.phase === 'leaves')) { if (far < ARM * 0.97 + back) { const [x, y, z] = at ? this.palms[S] : [hx, hy, hz]; h.take(p[0] + x * c + z * n, p[1] + y, p[2] - x * n + z * c, goal[0], goal[1], goal[2], at ? ARRIVES : 1); } }
      h.step(dt, goal[0], goal[1], goal[2], X, Y, Z, 1, back); const k = h.weight, q = wrists[S]; ready[S] = k > 0;
      if (k <= 0) { q[0] = pose.p[w]; q[1] = pose.p[w + 1]; q[2] = pose.p[w + 2]; q[7] = 0; continue; }
      // How the hand lies on it: round what it holds, its back towards him, or from underneath. Let go, it is still turned as it was.
      const dx = h.x - p[0], dz = h.z - p[2], bx = dx * c - dz * n, by = h.y - p[1], bz = dx * n + dz * c, Q = this.turns[S];
      if (at) {
        let rx = u!.round[0] * c - u!.round[2] * n, ry = u!.round[1], rz = u!.round[0] * n + u!.round[2] * c; const out = S === 'L' ? -1 : 1, upright = Math.abs(ry) > 0.7, sign = upright ? Math.sign(ry) : Math.sign(rx || 1) * (u!.under ? out : -out); if (!u!.mouth) { rx *= sign; ry *= sign; rz *= sign; }
        // Along the arm, flattened, square to what he holds.
        let ax = (bx - sx) * 0.35, ay = u!.under ? 0.25 : upright ? 0 : -0.25, az = Math.min(-0.2, bz - sz); if (u!.mouth) { ax = -out; ay = 0.3; az = 0; } const d = ax * rx + ay * ry + az * rz; ax -= rx * d; ay -= ry * d; az -= rz * d; qturn(Q, 0, rig.forward[S], rig.fist[S], ax, ay, az, rx, ry, rz);
      }
      const flat = !at && !u && S === 'L' && (f || !this.used);
      if (flat) q1.set(pose.q.subarray(hand * 4, hand * 4 + 4)); else qblend(q1, 0, pose.q, hand * 4, Q, 0, k * (h.phase === 'goes' ? smooth(0, 1, h.part) : 1));
      rotate(v1, 0, q1, 0, grip[0], grip[1], grip[2]); for (let j = 0; j < 4; j++) q[3 + j] = q1[j];
      q[0] = mix(pose.p[w], bx - v1[0], k); q[1] = mix(pose.p[w + 1], by - v1[1], k); q[2] = mix(pose.p[w + 2], bz - v1[2], k); q[7] = flat ? 0 : k;
    }
    if (u) { this.used = true; this.bent = 1; } else if (f) this.used = false; else this.bent = Math.max(0, this.bent - dt);
    if (this.used && (ready.L || ready.R || this.bent > 0)) this.leans.step(dt, rig, pose, wrists); else this.leans.step(dt, rig, pose, null);
    for (const S of SIDES) {
      if (!ready[S]) continue; const hand = B[`hand${S}`], w = hand * 3, e = w - 3, o = w - 6, q = wrists[S], k = this.used ? q[7] : 0, out = S === 'L' ? -1 : 1;
      const px = pose.p[e] - (pose.p[o] + pose.p[w]) / 2, py = pose.p[e + 1] - (pose.p[o + 1] + pose.p[w + 1]) / 2, pz = pose.p[e + 2] - (pose.p[o + 2] + pose.p[w + 2]) / 2, l = Math.hypot(px, py, pz) || 1;
      for (let j = 0; j < 4; j++) q1[j] = q[3 + j];
      rig.reach(pose, hand - 2, hand - 1, hand, 'arm', S, q[0], q[1], q[2], mix(px / l, out * 0.5, k), mix(py / l, -0.8, k), mix(pz / l, 0.2, k));
      // No wrist turns further than mover/limits.ts lets it, which comes after this and would take the hand off its place with it: so it is turned no further here, and the arm goes to where the palm still lies on the place.
      for (let n = 0; n < 2 && k > 0; n++) {
        qinvmul(q2, 0, pose.q, (hand - 1) * 4, q1, 0); const w1 = Math.min(1, Math.abs(q2[3])); if (w1 >= WRIST) break; const sign = q2[3] < 0 ? -1 : 1, by = Math.sqrt((1 - WRIST * WRIST) / (1 - w1 * w1)) * sign, [u, v, t] = rig.grip[S];
        rotate(v0, 0, q1, 0, u, v, t); q2[0] *= by; q2[1] *= by; q2[2] *= by; q2[3] = WRIST; qmul(q1, 0, pose.q, (hand - 1) * 4, q2, 0); rotate(v1, 0, q1, 0, u, v, t); for (let j = 0; j < 3; j++) q[j] += v0[j] - v1[j];
        rig.reach(pose, hand - 2, hand - 1, hand, 'arm', S, q[0], q[1], q[2], mix(px / l, out * 0.5, k), mix(py / l, -0.8, k), mix(pz / l, 0.2, k));
      }
      rig.place(pose, hand, q1, 0); rig.joint(pose, hand);
      if (k > 0) { const closes = (S === 'L' ? L : R).phase === 'holds' ? 0.8 : 0.25; this.fist[S] += (closes - this.fist[S]) * (1 - Math.exp(-14 * dt)); for (let j = 0; j < 15; j++) { const b = FINGERS[S][j] * 4; q2.fill(0); q2[3] = 1; rest(rig, S, j, q2, 1, this.fist[S], 0, 0); qblend(pose.local, b, pose.local, b, q2, 0, k); } }
    }
  }
  private readonly turns = { L: Float32Array.of(0, 0, 0, 1), R: Float32Array.of(0, 0, 0, 1) }; private used = false; private readonly fist = { L: 0, R: 0 };
}
/** One for each player, or none while all switches of the players are off. */
export const bodyOf = (animator: object): Body | null => (on.feet || on.rise || on.hands ? new Body(animator) : null);

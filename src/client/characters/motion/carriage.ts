// How he carries himself. The takes were made by a man with empty hands who ran at one pace; what a pace, a start and a stop do to the trunk of
// somebody with a pack is added here: how far he leans, how low his hips ride, how the trunk swings on when the legs brake. From behind one
// should know a walk, a jog and a sprint by the outline alone.
import { B } from '../players/data.ts';
import { clamp, mix, qeuler, qinvmul, qmul, smooth } from '../players/maths.ts';
import type { Pose } from '../players/skeleton.ts';

const q0 = new Float32Array(4), q1 = new Float32Array(4), was = new Float32Array(4);
/** Between a walk, a jog and a sprint. */
const by = (v: number, walk: number, jog: number, sprint: number) => (v < 1.6 ? walk * smooth(0, 1.6, v) : v < 3.5 ? mix(walk, jog, smooth(1.6, 3.5, v)) : mix(jog, sprint, smooth(3.5, 6, v)));

export class Carriage {
  /** Metres the hips ride lower than in the take, and metres each foot stands further out. */
  drop = 0; wide = 0; /** Metres from the line he goes on to the middle of each footprint: half the width of his track. */ track = 0.04; /** Metres the hips are higher in this picture than in the take. The feet do not go along. */ bob = 0;
  /** Radians the shoulders are turned to get through a door frame. Left is positive: the right shoulder leads. */
  slip = 0;
  /** -1 to 1: a wall on his left or right takes his pace. He does not run on in the crouch of a faster run: he comes up, and leans a hand's breadth away from it. */
  beside = 0;
  /** Radians the chest goes along when he looks over his shoulder, and 0 to 1: he runs from somebody. */
  look = 0; flees = 0; /** 0 to 1: he runs a bend, and radians the chest turns into it before the hips. */ bent = 0; lead = 0; /** 0 to 1: he brakes from a run, see Walk. */ brake = 0; /** The same of his hips: they stay down longer than his chest stays back. */ sits = 0;
  /** He steps up something high: how much of it, 0 to 1, and for how long already. */
  private heave = 0; private heaved = 9; /** 0 to 1: how deep he crouched when he set off. */ private knelt = 0;
  /** `up`: metres. Asked in every picture, begun once. */
  /** 0 to 1: how much of that he does just now. */ steps = 0;
  climb(up: number) { if (up > 0.2 && this.heaved > 0.6) { this.heave = smooth(0.12, 0.34, up); this.heaved = 0; } }
  /** How much of himself he puts into every step above the hips: 1 as usual, less when he is hurt or out of breath. */ alive = 1; private nods = 0; /** Metres his hips give on a stair just now, see Strides. The chest gives with them. */ gives = 0;
  /** Lean of the trunk, radians, forward. */
  get pitch() { return this.lean + this.swing; }
  private lean = 0; private swing = 0; private swingV = 0; private ahead = 0; private vf = 0; private set = false; private level = 0; /** Where the hips ride while he brakes. */ private low = 0; private sway = 0;
  /** Metres a second he wants to go. */ asks = 0; /** Radians he falls forward to set off, and metres his hips go down with it. */ private fall = 0; private falls = 0; private sinks = 0;
  /** 0 to 1: he steps sideways or backwards behind a gun. */ levels = 0;
  /** Seconds since he left his place, and where his hips were then. */ private leaves = 9; private stood = 0;
  forget() { this.set = false; this.sits = 0; this.levels = this.beside = this.slip = this.look = this.flees = this.sway = this.bob = this.lean = this.swing = this.swingV = this.ahead = this.drop = this.fall = this.falls = 0; }
  /** `forward`: metres per second along the way the hips face. */
  step(dt: number, pose: Pose, speed: number, forward: number, weight: number, phase: number, climbs = 0, low_ = 0, side = 0) {
    if (!this.set) { this.leaves = speed < 0.9 ? 0 : 9; this.stood = pose.root[1]; this.set = true; this.vf = forward; this.level = pose.root[1]; }
    const a = clamp((forward - this.vf) / Math.max(dt, 1e-3), -14, 14); this.vf = forward; this.ahead += (a - this.ahead) * (1 - Math.exp(-13 * dt));
    // Up something high the trunk goes over the leading foot first, the rear leg pushes, and he is upright again when both stand on top.
    this.heaved += dt; const lifts = this.heaved < 0.56 ? Math.sin(Math.PI * smooth(0, 0.56, this.heaved)) * this.heave : 0;
    this.steps = lifts; this.lean += (lifts * 0.45 + this.flees * 0.08 + by(speed, 0.03, 0.12, 0.1) - Math.abs(this.beside) * 0.14 + clamp(this.ahead * 0.014, 0, 0.13) + clamp(climbs, -0.6, 0.6) * (climbs > 0 ? 0.62 : 0.14) + low_ * 0.62 - this.lean) * (1 - Math.exp(-(7 + 6 * low_) * dt));
    // The legs brake in front of him and the trunk stays behind; as the weight arrives over the feet it comes forward, a little too far, and settles.
    const h = Math.min(dt, 1 / 30), w = 8 + 5 * this.brake; this.swingV += ((-clamp(-this.ahead * 0.017, 0, 0.13) - 0.13 * this.brake - this.swing) * w * w - 2 * 0.24 * w * this.swingV) * h; this.swing += this.swingV * h;
    // Where the man of the take already sits deep, in a plant or a hard stop, nothing is added.
    const room = smooth(-0.2, -0.06, pose.root[1]), low = (by(speed, 0.004, 0.03, 0.055) + /* Off backwards behind a gun is no braking. */ clamp(-this.ahead * 0.0105, 0, 0.085) * (1 - Math.max(this.levels, this.knelt * smooth(0.6, 0.3, this.leaves))) + clamp(this.ahead * 0.004, 0, 0.03) + clamp(-climbs, 0, 0.6) * 0.11 + clamp(climbs, 0, 0.6) * 0.04 + (this.heaved < 0.24 ? Math.sin(Math.PI * this.heaved / 0.24) * 0.06 * this.heave : 0)) * (0.15 + 0.85 * room) + low_ * 0.31; this.drop += (low - this.drop) * (1 - Math.exp(-(low > this.drop ? 13 : 6) * dt)); this.wide = by(speed, 0.012, 0.034, 0.024) + low_ * 0.03; this.track = by(speed, 0.058, 0.053, 0.036) + low_ * 0.035;
    const { local, root } = pose; let all = (this.lean + this.swing) * weight;
    // The man of the take throws himself back in a hard stop. Together with ours that is no more than 8 degrees behind upright.
    { let take = 0; for (const b of TRUNK) take -= 2 * Math.atan2(local[b * 4], local[b * 4 + 3]); const over = -0.08 - 0.05 * this.brake - (take + all); all += over > 0 ? over * weight : 0;
      // And pushing off out of a turn he leans as far as a sprinter in his third step, not as if he picked something up.
      const deep = take + all - by(speed, 0.24, 0.32, 0.46) - clamp(climbs, 0, 0.6) * 0.45 - low_ * 0.4; if (deep > 0) all -= deep * 0.85 * weight; }
    // Nobody sets off with the leg. He lets himself fall, chest and head first, and the foot comes under him just in time. A walk begins with half of it.
    { const t = this.leaves, k = smooth(-0.02, 0.12, t) * smooth(0.4, 0.15, t) * smooth(0.4, 3, this.asks) * weight * (1 - low_); this.fall = k * FALL[0]; /* Into a run he goes down with it like somebody who takes up a load, and comes up again over his first two steps. */ this.falls = k * FALL[1] * (1 - this.knelt); if (t < 0.05) this.knelt = Math.max(low_, t < 0.02 ? 0 : this.knelt); /* Who gets up from the crouch is down already. */ this.sinks = (1 - this.knelt) * smooth(-0.04, 0.13, t) * smooth(0.74, 0.18, t) * smooth(1.8, 3.2, this.asks) * weight * (1 - low_) * FALL[2]; all += this.fall; root[1] -= this.falls; }
    // Up and down with every step: the men of the takes ran for a camera in a small room and hardly left the floor.
    // The men of the takes went down before they left, for a camera or out of habit. A little of it is enough to see that he gathers himself.
    this.leaves += dt; if (this.leaves < 1.1) root[1] += Math.max(0, this.stood - 0.02 - root[1]) * 0.95 * smooth(1.1, 0.6, this.leaves) * smooth(0, 0.1, this.leaves) * weight;
    // In a turn, a start or a shuffle the men of the takes went deep, for a room of five metres. Ours goes no lower than in a steady run: by a little more only where he brakes, climbs, crouches or lands.
    { const least = HIPS - by(speed, 0.066, 0.086, 0.13) - low_ * 0.5 - 0.2 * Math.max(this.brake, this.sits) - 0.12 * smooth(0.1, 0.3, Math.abs(climbs)) - (this.heaved < 0.6 ? 0.08 : 0), deep = least - root[1]; if (deep > 0) root[1] += deep * 0.8 * weight * (1 - low_); }
    // Behind a gun the head stays level: the knees take what the steps to the side do to the hips.
    /* Not when he gets up from the crouch: that is no step. */ if (this.levels > 0.01) root[1] += (this.level - root[1]) * LEVELS * this.levels * smooth(0.14, 0.07, Math.abs(this.level - root[1])) * weight;
    this.level += (root[1] - this.level) * (1 - Math.exp(-3.5 * dt)); this.bob = (clamp((root[1] - this.level) * by(speed, 0, 0, 1), -0.05, 0.05) + Math.cos((phase - RISES[1]) * Math.PI * 4) * by(speed, 0, 0, RISES[0]) * (1 - this.brake)) * weight; root[1] += this.bob - this.drop - this.sinks;
    if (this.sits <= 0.01) this.low = this.level - by(speed, 0.004, 0.03, 0.055) - 0.015;
    // Braking the hips go down at once and stay down until he stands. The man of the take is in the air between two of his steps just then: that hop is taken out.
    if (this.sits > 0.01) { root[1] += (this.low - root[1]) * 0.8 * this.sits * weight; }
    // The weight goes over the foot that stands before the other one can leave the floor. `side`: -1 only the left one stands, 1 only the right one.
    this.sway += (side * mix(0.03, by(speed, 0.03, 0.01, 0), smooth(0, 1.6, speed)) - this.sway) * (1 - Math.exp(-11 * dt)); root[0] += this.sway * weight;
    // A sprint goes from leg to leg. The hips come over the shoe that carries and the trunk with them; in the air between two steps he changes sides.
    const leg = Math.cos((phase - CARRIES - by(speed, 0, 0, LATER[1])) * Math.PI * 2) * by(speed, 0, 0.35, 1) * weight * (1 - this.brake); root[0] -= leg * OVER[0];
    // The hips tip a little and the legs do not go with them.
    was.set(local.subarray(0, 4)); qeuler(q0, 0, 0, -(this.lean * 0.3 + this.swing * 0.25) * weight, 0); qmul(local, 0, q0, 0, local, 0);
    // The hips turn with the stride and drop on the free side, a little more than recorded: from three metres away the true size reads as nothing.
    { const x = local[0], y = local[1], z = local[2], w_ = local[3], yaw = Math.atan2(2 * (x * z + w_ * y), 1 - 2 * (x * x + y * y)), roll = Math.asin(clamp(2 * (x * y + w_ * z), -1, 1)); qeuler(q0, 0, (clamp(yaw, -0.22, 0.22) * by(speed, -0.3, -0.15, 0.3) - Math.cos(phase * Math.PI * 2) * by(speed, 0, 0, 0.105) + this.slip * 0.4) * weight, 0, clamp(roll, -0.15, 0.15) * -0.5 * (1 - this.bent) * weight); qmul(local, 0, local, 0, q0, 0); }
    for (const t of [B.thighL, B.thighR]) { qmul(q1, 0, was, 0, local, t * 4); qinvmul(local, t * 4, local, 0, q1, 0); }
    // Shoulders against hips: the takes have plenty of it at a walk and a little too little in a sprint: twelve degrees or so, with both hands on a rifle. In a door frame they hold still, turned.
    const holds = Math.min(1, Math.abs(this.slip) * 2.3), lives = this.alive * (1 - holds) * (1 - this.brake) * (1 - 0.7 * low_), sway = Math.cos((phase - CARRIES - by(speed, 0, 0, LATER[0])) * Math.PI * 2) * by(speed, ...TIPS) * lives, turn = mix(by(speed, -0.3, 0.1, 0.3), -0.75, holds), beat = Math.cos(phase * Math.PI * 2) * (1 - holds);
    for (const [b, k] of BACK) { const o = b * 4, yaw = 2 * Math.atan2(local[o + 1], local[o + 3]); qeuler(q0, 0, (yaw * turn + beat * by(speed, ...TURNS) * this.alive + (this.slip + this.look + this.lead) * k) * weight, -all * k, 0); qmul(local, o, q0, 0, local, o); }
    { const o = B.chest * 4, tip = 2 * Math.atan2(local[o + 2], local[o + 3]); qeuler(q0, 0, 0, 0, clamp(tip, -0.2, 0.2) * by(speed, 0, 0.2, 0.6) * weight + sway * weight); qmul(local, o, local, o, q0, 0);
      if (this.beside) { qeuler(q0, 0, 0, 0, this.beside * 0.045 * weight); for (const n of [B.spine1 * 4, B.spine2 * 4]) qmul(local, n, q0, 0, local, n); }
      // The small of the back takes it back, so that the shoulders tip and the head stays over the road.
      qeuler(q0, 0, 0, 0, -sway * COUNTER * by(speed, 0, 0, 1) * weight); const n = B.spine1 * 4; qmul(local, n, q0, 0, local, n); }
    // The chest gives a little when the shoe takes the weight, a moment later than the hips.
    { this.nods = (Math.cos((phase - CARRIES - 0.06) * Math.PI * 4) * by(speed, ...NODS) * lives + this.gives * 3) * weight; qeuler(q0, 0, 0, -this.nods, 0); const o = B.spine2 * 4; qmul(local, o, q0, 0, local, o); }
    root[2] += all * 0.1 + low_ * 0.05 * weight;
  }
}
/** How much of the ups and downs of his hips is taken out while he does. */
const LEVELS = 0.6;
/** Radians and metres of the fall into the first step, and metres when it is the first of a run. */
const FALL = [0.3, 0.06, 0.088];
/** Where in the stride the left shoe carries; metres the hips go over it, and radians the trunk tips to it by itself. */
const CARRIES = 0.87, OVER = [0.014];
/** Metres he goes up and down more with every step of a sprint, and where in the stride he is highest. The heads of RDR2 and GTA V go 6.6 and 7.8 % of the body's height, ours went 5.0. */
const RISES = [0.02, 0.09];
/**
 * Walking, jogging, sprinting. A sprint is known by the back that rolls as one piece, the shoulder of the arm that is behind always the high one. Films from behind, the same crop,
 * end to end: RDR2 (rdr2-run 28 to 30 s) shoulders 19 degrees, back 20; GTA V (gta5-moves 192.6 to 194.6 s) shoulders 13 and 10; ours had 7 and 3. See tools/characters/locomotion/seen.ts.
 * From behind a turn of the shoulders hardly shows, a line of the shoulders that tips from step to step does (RDR2, GTA V):
 * radians the chest turns against the hips on top of the take, for each of three joints; radians it tips towards the shoe that carries, less than nothing away from it; radians it nods with every landing.
 */
const TURNS = [0, 0.012, 0.077] as const, TIPS = [0.03, -0.08, -0.42] as const, NODS = [0.008, 0.022, 0.034] as const;
/** How much of that tip the small of the back takes back in a sprint: low in the back he goes over the shoe that carries, higher up the shoulders roll against it. So the head stays quiet and over that shoe, as in the films. */
const COUNTER = 0.77;
/** Parts of a stride by which, in a sprint, the tip and the way over the shoe come after the shoe has taken the weight: a load on two straps is late, and the pack stays over the road. */
const LATER = [0.05, 0.15];
/** The hips of the take when he stands, against the pose of the rig. */
const HIPS = 0.007;
/** Pelvis to chest. */
const TRUNK = [0, B.spine1, B.spine2, B.chest];
const BACK: [number, number][] = [[B.spine1, 0.34], [B.spine2, 0.26], [B.chest, 0.18]];

// A bend is one line from the foot that carries to the head. The path says how far he leans, from what the simulation is about to do with
// him and not from how fast the player turns his view. Hips, trunk and footholds are all put to that one angle: before, the take, the
// carriage and the animator each had a lean of their own, half of it was taken back again, and the feet alone flew out of the bend.
import { B } from '../players/data.ts';
import { clamp, qaxis, qmul, smooth } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';

/** Base lean in radians. A hard cut at a jog adds the load on the outside leg. And how much of the lean that would carry him in a perfect balance he shows. */
const MOST = 0.34, SHARE = 0.75, /** Radians from hips to neck he leans forwards in the middle of one. */ FORE = 0.3;
/** How quickly he comes up out of a bend, a second: with the next step, not before it. Respond faster on the way in while there is speed for the next step. */
const LEAVES = 9, BRINGS = 40;
const q0 = new Float32Array(4);
/** Radians somebody leans who is pulled across his way by so many metres per second and second. */
export function leans(pull: number, v: number) {
  // With speed still on him the outside foot must get under him before he can lean all the way.
  // Use the same limit for the trunk and the step predicted in strides.ts.
  const limit = MOST - 0.095 * smooth(3.2, 5.3, v);
  return limit * Math.tanh((pull / 9.81) * SHARE / limit) * smooth(1.5, 2.8, v);
}

export class Bend {
  /** Radians the whole body leans to the right of the way he goes. */
  lean = 0;
  /** Radians the head and then the chest are turned into the bend before the hips are. Left is positive. */
  head = 0; chest = 0;
  /** 0 to 1: how much of a bend this is. */
  much = 0;
  /** 0 to 1: he goes on running through it. Turning back he stops first, on legs set wide apart, and that is no bend. */
  runs = 1;
  private speed = 0; private tip = 0; private tipV = 0; private back = 0; private backV = 0;
  forget() { this.lean = this.head = this.chest = this.much = this.speed = this.tip = this.tipV = this.back = this.backV = 0; }
  /** `ahead`: ground point and yaw after 0.2, 0.4 and 0.67 s, see Way. */
  step(dt: number, vx: number, vz: number, yaw: number, ahead: Float32Array) {
    const v = Math.hypot(vx, vz), goes = smooth(1.5, 2.8, v) * (this.runs = Math.min(smooth(1.2, 2.3, Math.hypot(ahead[3] - ahead[0], ahead[4] - ahead[1]) / 0.2), this.runs + dt * 4)), across = v > 0.3 ? (ahead[0] * -vz + ahead[1] * vx) / v : 0, pull = 2 * across / 0.04;
    // Load into the curve while the outside shoe is still in flight. At a sprint there is less
    // time to catch the weight. A reversal that brings him to a halt is a braking step instead.
    const strong = smooth(3.5, 9.5, Math.abs(pull)) * smooth(2.58, 3.18, v) * smooth(5.3, 3.65, v);
    const to = leans(pull, v) * this.runs * (1 + 0.53 * strong);
    // Unload the outside leg before driving hard into the opposite turn.
    const entering = Math.abs(to) > Math.abs(this.lean) || this.runs < 0.9;
    const w = to * this.lean < 0 ? 11.5 : entering ? 11.5 + 7 * strong : LEAVES;
    const h = Math.min(dt, 1 / 30);
    this.speed += ((to - this.lean) * w * w - 2 * w * this.speed) * h; this.lean += this.speed * h;
    const turn = (i: number) => Math.atan2(Math.sin(ahead[i] - yaw), Math.cos(ahead[i] - yaw)) * goes; this.head += (clamp(turn(5) * 0.6, -0.55, 0.55) - this.head) * (1 - Math.exp(-16 * dt)); this.chest += (clamp(turn(2) * 0.8, -0.44, 0.44) - this.chest) * (1 - Math.exp(-24 * dt));
    this.much = smooth(0.04, 0.16, Math.abs(this.lean));
  }
  /** Tips the hips, and all that stands on them, until hips and neck lie on the line. `ux uz`: the way he goes, in the body frame. `bows`: radians he leans forwards at most. */
  apply(rig: Rig, pose: Pose, ux: number, uz: number, weight: number, bows = 9, dt = 1 / 60) {
    rig.solve(pose, 0, B.neck + 1); const { p } = pose, a = B.thighL * 3, b = B.thighR * 3, n = B.neck * 3; rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    const x = p[n] - (p[a] + p[b]) / 2, y = p[n + 1] - (p[a + 1] + p[b + 1]) / 2, z = p[n + 2] - (p[a + 2] + p[b + 2]) / 2, now = Math.atan2(x * -uz + z * ux, y);
    // In a straight run the takes sway by themselves and are left alone; what they still lean after a bend, or lean the wrong way in it, is not.
    const off = this.lean - now, k = Math.max(this.much, smooth(0.07, 0.16, Math.abs(now))) * weight, turn = clamp(off, -0.61, 0.61) * k, fore = Math.atan2(x * ux + z * uz, y);
    // Pulled to the side he cannot fall forwards as well: the lean of the run goes over into the lean of the bend.
    // The first shoulder goes round the corner with the free knee. Move some of the
    // forward pitch into the turn before the outside leg carries the body through.
    const load = smooth(0.23, 0.43, Math.abs(this.lean));
    const bow = Math.max(Math.max(0, fore - FORE + 0.06 * load) * (0.6 + 0.29 * load) * this.much, Math.max(0, fore - bows) * 0.85) * weight;
    // A trunk of forty kilos is not somewhere else in the next picture: it is brought there, and what the take sways meanwhile is let through.
    // Never in steps longer than a sixtieth of a second: so stiff a spring swings wider with every picture below 32 a second, until he runs upside down.
    const steps = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = Math.min(dt, 0.25) / steps, w = BRINGS; for (let i = 0; i < steps; i++) { this.tipV += ((turn - this.tip) * w * w - 2 * w * this.tipV) * h; this.tip += this.tipV * h; this.backV += ((bow - this.back) * w * w - 2 * w * this.backV) * h; this.back += this.backV * h; } if (Math.abs(this.tip) + Math.abs(this.back) < 1e-4) return;
    qaxis(q0, 0, -uz, 0, ux, this.back); qmul(pose.local, 0, q0, 0, pose.local, 0); qaxis(q0, 0, ux, 0, uz, this.tip); qmul(pose.local, 0, q0, 0, pose.local, 0);
  }
}

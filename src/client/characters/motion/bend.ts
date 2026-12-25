// A bend is one line from the foot that carries to the head. The path says how far he leans, from what the simulation is about to do with
// him and not from how fast the player turns his view. Hips, trunk and footholds are all put to that one angle: before, the take, the
// carriage and the animator each had a lean of their own, half of it was taken back again, and the feet alone flew out of the bend.
import { B } from '../players/data.ts';
import { clamp, qaxis, qmul, smooth } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';

/** Radians he leans at most, of which the spine takes back a quarter: 15 degrees are seen. And how much of the lean that would carry him in a perfect balance he shows. */
const MOST = 0.34, SHARE = 0.75, /** Radians from hips to neck he leans forwards in the middle of one. */ FORE = 0.3;
/** How quickly he comes up out of a bend, a second: with the next step, not before it. In it goes 11.5: with 17 his head was thrown aside by 8 cm more in one picture than in the one before. */
const LEAVES = 8, BRINGS = 40;
const q0 = new Float32Array(4);
/** Radians somebody leans who is pulled across his way by so many metres per second and second. */
export const leans = (pull: number, v: number) => MOST * Math.tanh((pull / 9.81) * SHARE / MOST) * smooth(1.5, 2.8, v);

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
    const v = Math.hypot(vx, vz), goes = smooth(1.5, 2.8, v) * (this.runs = Math.min(smooth(1.2, 2.3, Math.hypot(ahead[3] - ahead[0], ahead[4] - ahead[1]) / 0.2), this.runs + dt * 4)), across = v > 0.3 ? (ahead[0] * -vz + ahead[1] * vx) / v : 0, to = leans((2 * across) / 0.04, v) * this.runs, w = to * this.lean < 0 || Math.abs(to) > Math.abs(this.lean) || this.runs < 0.9 ? 11.5 : LEAVES, h = Math.min(dt, 1 / 30); this.speed += ((to - this.lean) * w * w - 2 * w * this.speed) * h; this.lean += this.speed * h;
    const turn = (i: number) => Math.atan2(Math.sin(ahead[i] - yaw), Math.cos(ahead[i] - yaw)) * goes; this.head += (clamp(turn(5) * 0.6, -0.55, 0.55) - this.head) * (1 - Math.exp(-16 * dt)); this.chest += (clamp(turn(2) * 0.8, -0.44, 0.44) - this.chest) * (1 - Math.exp(-24 * dt));
    this.much = smooth(0.04, 0.16, Math.abs(this.lean));
  }
  /** Tips the hips, and all that stands on them, until hips and neck lie on the line. `ux uz`: the way he goes, in the body frame. `bows`: radians he leans forwards at most. */
  apply(rig: Rig, pose: Pose, ux: number, uz: number, weight: number, bows = 9, dt = 1 / 60) {
    rig.solve(pose, 0, B.neck + 1); const { p } = pose, a = B.thighL * 3, b = B.thighR * 3, n = B.neck * 3; rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    const x = p[n] - (p[a] + p[b]) / 2, y = p[n + 1] - (p[a + 1] + p[b + 1]) / 2, z = p[n + 2] - (p[a + 2] + p[b + 2]) / 2, now = Math.atan2(x * -uz + z * ux, y);
    // In a straight run the takes sway by themselves and are left alone; what they still lean after a bend, or lean the wrong way in it, is not.
    const off = this.lean - now, k = Math.max(this.much, smooth(0.07, 0.16, Math.abs(now))) * weight, turn = clamp(off, -0.5, 0.5) * k, fore = Math.atan2(x * ux + z * uz, y);
    // Pulled to the side he cannot fall forwards as well: the lean of the run goes over into the lean of the bend.
    const bow = Math.max(Math.max(0, fore - FORE) * 0.6 * this.much, Math.max(0, fore - bows) * 0.85) * weight;
    // A trunk of forty kilos is not somewhere else in the next picture: it is brought there, and what the take sways meanwhile is let through.
    // Never in steps longer than a sixtieth of a second: so stiff a spring swings wider with every picture below 32 a second, until he runs upside down.
    const steps = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = Math.min(dt, 0.25) / steps, w = BRINGS; for (let i = 0; i < steps; i++) { this.tipV += ((turn - this.tip) * w * w - 2 * w * this.tipV) * h; this.tip += this.tipV * h; this.backV += ((bow - this.back) * w * w - 2 * w * this.backV) * h; this.back += this.backV * h; } if (Math.abs(this.tip) + Math.abs(this.back) < 1e-4) return;
    qaxis(q0, 0, -uz, 0, ux, this.back); qmul(pose.local, 0, q0, 0, pose.local, 0); qaxis(q0, 0, ux, 0, uz, this.tip); qmul(pose.local, 0, q0, 0, pose.local, 0);
  }
}

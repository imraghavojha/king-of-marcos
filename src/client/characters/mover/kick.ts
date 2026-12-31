import type { Pose, Rig } from '../players/skeleton.ts';
import { mix, qaxis, qblend, qmul, smooth } from '../players/maths.ts';

// The leg of a kick, over whatever his legs are doing. The recorded gaits own both legs since the summer and took only the arms of the kick: until
// 31 December neither foot moved for it. The gait goes on underneath, knows nothing of it and gets the shoe back where it has it by then.

/** Seconds: the sole is there, it stays, the shoe is back in the gait. The host has decided it when the key went down. */
const THERE = 0.085, STAYS = 0.19, BACK = 0.47;
/** From the ankle to the sole that lands, metres. */
const SHOE = 0.12;
const sole = new Float32Array(4), turn = new Float32Array(4);

export class Kick {
  /** Joint of the thigh, 20 left, 24 right, 0 none. */ leg = 0;
  private time = 9;
  get on() { return this.time < BACK; }
  /** Which leg: see Mover.kicks(). */
  begin(leg: 20 | 24) { this.leg = leg; this.time = 0; }
  reset() { this.time = 9; this.leg = 0; }

  /** `free`: metres before his hips until something stands there. */
  step(dt: number, rig: Rig, pose: Pose, free = 9) {
    if (!this.on) return;
    this.time += dt;
    const late = Math.max(0, 1 - this.time / THERE), w = (1 - late * late) * (1 - smooth(STAYS, BACK, this.time)), { p, q } = pose, j = this.leg, f = (j + 2) * 3, h = j * 3;
    if (!this.on) this.leg = 0;
    if (w < 0.001) return;
    // He leans back against it, from the waist.
    qaxis(turn, 0, 1, 0, 0, 0.24 * w); qmul(pose.local, 4, turn, 0, pose.local, 4); rig.solve(pose, 1, 20);
    const S = j === 20 ? 'L' : 'R', long = rig.length[`thigh${S}`] + rig.length[`calf${S}`], side = j === 20 ? -1 : 1;
    qaxis(turn, 0, 1, 0, 0, 1.2); qblend(sole, 0, q, (j + 2) * 4, turn, 0, w);
    // Up with the knee first, then out: the way from the ground is an arc.
    const x = mix(p[f], p[h] - side * 0.04, w), y = mix(p[f + 1], p[h + 1] - 0.1, Math.min(1, w * 1.06)), z = mix(p[f + 2], p[h + 2] - Math.min(long * 0.96, Math.max(0.3, free - SHOE)), w * Math.sqrt(w));
    rig.reach(pose, j, j + 1, j + 2, 'leg', S, x, y, z, side * 0.12, 0.6 * w, -1);
    rig.place(pose, j + 2, sole, 0); rig.joint(pose, j + 2); rig.joint(pose, j + 3);
  }
}

// The animator owns the next two footfalls. Let the legs yield under the weight,
// keeping its foot targets and the original direction of each knee.
import { B } from '../players/data.ts';
import { clamp, qeuler, qmul, smooth } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';

const turn = new Float32Array(4), ankle = new Float32Array(4);
export class Recovery {
  private time = -1;
  private planted = 0;
  private last = 0;
  private load = 0;
  private side = 1;
  private hurt = false;
  private finish = 0;

  get active() { return this.time >= 0; }
  clear() { this.time = -1; }
  step(dt: number, rig: Rig, pose: Pose, down: readonly boolean[], pushing: boolean, hurt: boolean, aims: number) {
    const contact = +down[0] | (+down[1] << 1);
    if (this.time < 0) {
      if (!pushing) return false;
      this.time = this.planted = this.load = this.finish = 0;
      this.last = contact; this.hurt = hurt;
    }
    const landing = contact & ~this.last;
    this.last = contact; this.time += dt;
    if (landing && this.planted < 2) {
      this.planted++; this.side = landing & 1 ? -1 : 1;
      this.load = 0.19;
    }
    // If he stops mid-step, finish settling in place.
    if ((this.planted >= 2 && this.time >= 0.42) || this.time > 0.84) this.finish += dt;
    const effort = (1 - smooth(0, 0.24, this.finish)) * (1 - clamp(aims));
    if (this.finish >= 0.24) { this.clear(); return false; }
    const give = Math.sin(Math.PI * this.load / 0.19);
    this.load = Math.max(0, this.load - dt);
    if (effort < 0.001) return false;
    const stumble = this.hurt && this.planted === 1 ? give : 0;
    const bend = 1 - 0.45 * smooth(0.1, 0.58, this.time);
    const drop = (0.10 * bend + 0.035 * give + 0.035 * stumble) * effort;
    const { local, root, p, q } = pose;
    root[1] -= drop;
    qeuler(turn, 0, 0, -(0.29 * bend + 0.10 * stumble) * effort, -this.side * (0.045 * give + 0.13 * stumble) * effort);
    qmul(local, B.spine1 * 4, turn, 0, local, B.spine1 * 4);
    rig.solve(pose, 0, B.thighL);
    for (const side of ['L', 'R'] as const) {
      const thigh = side === 'L' ? B.thighL : B.thighR, foot = thigh + 2;
      const i = thigh * 3, j = foot * 3;
      // A swinging leg follows the lowering pelvis. Solving a high ankle
      // against the floor would fold the knee twice in the same stride.
      const swing = down[side === 'L' ? 0 : 1] ? 0 : smooth(0.10, 0.26, p[j + 1]);
      if (swing === 1) { rig.solve(pose, thigh, foot + 2); continue; }
      const x = p[j], y = p[j + 1], z = p[j + 2];
      const px = p[i + 3] - (p[i] + x) / 2, py = p[i + 4] - (p[i + 1] + y) / 2, pz = p[i + 5] - (p[i + 2] + z) / 2;
      ankle.set(q.subarray(foot * 4, foot * 4 + 4));
      rig.joint(pose, thigh);
      rig.reach(pose, thigh, thigh + 1, foot, 'leg', side, x, y - swing * drop, z, px, py, pz - 0.04 * effort * (1 - swing));
      rig.place(pose, foot, ankle, 0);
      rig.solve(pose, foot, foot + 2);
    }
    rig.solve(pose, B.toeR + 1);
    return true;
  }
}

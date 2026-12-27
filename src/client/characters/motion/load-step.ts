// Small corrections to the recorded body while walking straight. Time starts at the actual
// plant, even when a change of take left a shoe in the air longer than in the recording.
import { B } from '../players/data.ts';
import { clamp, ease, mix, qeuler, qinvmul, qmul, smooth } from '../players/maths.ts';
import type { Pose } from '../players/skeleton.ts';
import type { Step } from './strides.ts';

const q = new Float32Array(4), before = new Float32Array(4), joint = new Float32Array(4);
const shoulders = [B.spine2, B.chest], trunk = [B.spine1, B.spine2];
const keep = [B.thighL, B.thighR, B.spine1];

export class LoadStep {
  /** Metres added to the height of the hips. The feet still aim for their original floor. */
  height = 0;
  private roll = 0;
  private walkBlend = 0;
  private recovery = 0;
  rollIn = 0;
  private finish = 0;
  private braking = 0;

  forget() { this.recovery = this.walkBlend = this.rollIn = this.height = this.roll = this.finish = this.braking = 0; }

  step(dt: number, pose: Pose, feet: Step[], speed: number, phase: number, amount: number, walking: boolean) {
    const { local, root } = pose, jog = smooth(1.8, 3.2, speed), sprint = smooth(3.8, 5.8, speed);
    // Ease through a change of pace even if the walk key changes mid-plant.
    this.walkBlend = clamp(this.walkBlend + (walking ? dt : -dt) / 0.14);
    // Walking, let the receiving hip take the load as the sole rolls flat.
    // Start straightening before the ankle has travelled back under the knee.
    const rollIn = this.rollIn = smooth(0, 1, this.walkBlend) * smooth(2.6, 1.8, speed);
    const peak = mix(0.08, 0.032, jog) - 0.05 * rollIn, release = mix(0.32, 0.13, jog) - 0.17 * rollIn;
    // For the first few steps on either side of a large riser the legs
    // already push the body up. Ease the extra rise back in on level ground.
    this.recovery = Math.max(0, this.recovery - dt);
    let weight = 0, side = 0;
    for (let i = 0; i < 2; i++) {
      const foot = feet[i];
      if (!foot.down) continue;
      const step = Math.abs(foot.floor - foot.lf);
      if (foot.since <= dt && step > 0.20 && step < 0.55) this.recovery = 1.55;
      const age = foot.since + dt, load = smooth(0, peak, age) * smooth(release, peak, age);
      weight += load;
      side += i ? load : -load;
    }
    // Keep room for the receiving knee. Deepening an already low recorded crouch folds it.
    const rise = mix(0.033, 0.062, jog) + 0.013 * rollIn, give = mix(0.021, 0.026, jog) * (1 - 0.6 * sprint) + 0.003 * rollIn;
    const lift = 1 - 0.82 * smooth(0, 0.55, this.recovery);
    this.height = ease(this.height, amount * lift * (rise - give * weight), 40 + 22 * rollIn, dt);
    root[1] += this.height;
    this.roll = ease(this.roll, side * amount * mix(0.078, 0.112, jog) * (1 - 0.70 * sprint), 46, dt);
    if (Math.abs(this.roll) > 0.0001) {
      before.set(local.subarray(0, 4));
      qeuler(q, 0, 0, 0, this.roll);
      qmul(local, 0, q, 0, local, 0);
      // Rotate the hip sockets, keeping the original thigh directions and the head level.
      for (const bone of keep) {
        qmul(joint, 0, before, 0, local, bone * 4);
        qinvmul(local, bone * 4, local, 0, joint, 0);
      }
    }
    if (amount > 0.001) {
      const beat = Math.cos(phase * 2 * Math.PI) * amount;
      const turn = beat * mix(-0.051, -0.073, jog) * (1 - sprint);
      qeuler(q, 0, turn * 0.5, 0, 0);
      for (const b of shoulders) qmul(local, b * 4, q, 0, local, b * 4);
      // In a sprint the shoulder of the arm driving backwards rises as it turns.
      if (sprint > 0) {
        // The brief sprint contact arrives before the widest part of the sway.
        // Move the pelvis towards the receiving shoe as it comes under the hip.
        root[0] += Math.sin((phase - 0.08) * 2 * Math.PI) * 0.0045 * amount * sprint;
        qeuler(q, 0, 0, 0, -0.013 * beat * sprint);
        qmul(local, B.chest * 4, q, 0, local, B.chest * 4);
      }
    }
  }

  /** The feet finish first. The trunk catches up while the knees are still bent. */
  brake(dt: number, pose: Pose, strength: number) {
    // Let the forward pitch peak just after the legs have come to rest.
    this.braking = ease(this.braking, clamp(strength), strength > this.braking ? 22 : 7, dt);
    this.finish = ease(this.finish, this.braking, 15, dt);
    if (this.finish < 0.001) return;
    qeuler(q, 0, 0, -0.068 * this.finish, 0);
    for (const b of trunk) qmul(pose.local, b * 4, q, 0, pose.local, b * 4);
  }
}

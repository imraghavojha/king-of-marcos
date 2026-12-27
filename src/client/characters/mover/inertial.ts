// Port of inertialize_transition / decay_spring_damper_exact in Holden's
// spring.h. Use shortest scaled angle axes for rotation offsets.
import { BONES } from '../players/data.ts';
import { qaxis, qmulinv, qmul, type Flat } from '../players/maths.ts';
import { Pose } from '../players/skeleton.ts';

const delta = new Float32Array(4);
function angular(out: Flat, j: number, a: Flat, b: Flat, i: number, rate: number) {
  qmulinv(delta, 0, a, i, b, i);
  const x = delta[0], y = delta[1], z = delta[2], w = delta[3], n = Math.sqrt(x*x+y*y+z*z);
  const k = rate * (w < 0 ? -2 : 2) * (n < 1e-6 ? 1 : Math.atan2(n, Math.abs(w))/n);
  out[j] = k*x; out[j+1] = k*y; out[j+2] = k*z;
}

export function decay(x: Flat, v: Flat, dt: number, half: number) {
  const y = 2*Math.LN2/half, e = Math.exp(-y*dt);
  for (let i = 0; i < x.length; i++) {
    const j = (v[i]+y*x[i])*dt;
    x[i] = (x[i]+j)*e;
    v[i] = (v[i]-y*j)*e;
  }
}

export class Inertial {
  private previous = new Pose();
  private offset = new Float32Array((BONES+1)*3);
  private velocity = new Float32Array(this.offset.length);
  private speed = new Float32Array(this.offset.length);
  private valid = false;
  private remaining = 0;

  reset() { this.valid = false; this.remaining = 0; this.speed.fill(0); }

  capture(pose: Pose) {
    this.previous.copy(pose);
    // An outgoing solver may have corrected the hands or hips after
    // sampling. Do not extrapolate an instantaneous correction.
    for (let i=0; i<this.speed.length; i++) {
      const bound = i<3 ? 1.5 : 9;
      this.speed[i] = Math.max(-bound,Math.min(bound,this.speed[i]));
    }
  }

  // Crossing a gate may replace the body frame. Express the preceding
  // output in the incoming frame before measuring the displacement.
  rebase(angle: number) {
    const { local, root } = this.previous;
    const c = Math.cos(angle), s = Math.sin(angle), x = root[0], z = root[2];
    root[0] = c*x+s*z; root[2] = c*z-s*x;
    qaxis(delta, 0, 0,1,0, angle);
    qmul(local, 0, delta, 0, local, 0);
  }

  // When a fresh sample replaces the current one, retain the old output's
  // value and derivative. The incoming derivative comes from one frame ahead.
  apply(pose: Pose, dt: number, changed: boolean, next?: Pose, rate = 30) {
    const { previous, offset, velocity, speed } = this;
    if (changed && this.valid) {
      this.remaining = .2;
      for (let i = 0; i < 3; i++) {
        offset[i] = previous.root[i] - pose.root[i];
        velocity[i] = speed[i] - (next ? (next.root[i]-pose.root[i])*rate : 0);
      }
      for (let i = 0, j = 3; i < BONES*4; i += 4, j += 3) {
        angular(offset, j, previous.local, pose.local, i, 1);
        if (next) angular(velocity, j, next.local, pose.local, i, rate);
        for (let k = j; k < j+3; k++) velocity[k] = speed[k] - (next ? velocity[k] : 0);
      }
    }
    if (this.remaining > 0) {
      this.remaining -= dt;
      decay(offset, velocity, dt, .036);
      for (let i = 0; i < 3; i++) pose.root[i] += offset[i];
      for (let i = 0, j = 3; i < BONES*4; i += 4, j += 3) {
        const x = offset[j], y = offset[j+1], z = offset[j+2], n = Math.sqrt(x*x+y*y+z*z);
        if (n < 1e-6) continue;
        qaxis(delta, 0, x/n, y/n, z/n, n);
        qmul(pose.local, i, delta, 0, pose.local, i);
      }
    }
    if (this.valid && dt > .0001) {
      for (let i = 0; i < 3; i++) speed[i] = (pose.root[i]-previous.root[i])/dt;
      for (let i = 0, j = 3; i < BONES*4; i += 4, j += 3)
        angular(speed, j, pose.local, previous.local, i, 1/dt);
    }
    previous.copy(pose);
    this.valid = true;
  }
}

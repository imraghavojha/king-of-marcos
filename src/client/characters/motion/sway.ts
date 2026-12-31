import type { Vec3 } from '../../../shared/types.ts';
import { clamp } from '../players/maths.ts';

/** Radians the trunk goes over for each metre a second of a push (at its height about half of it is seen), and no more than that. How fast it follows, and how fast the push is over. */
const GIVES = 0.34, MOST = 0.52, FOLLOWS = 11, OVER = 3;
/** The head stays behind the trunk and comes after it: radians for each radian a second. */
const LAGS = 0.38;

/** Whoever is pushed by a car, a horse, a shoulder or a hand and keeps his feet: his trunk goes first, his head after it, and both come back. Until 31 December 2026 only the
 * physical body for standing men was told of such a push, and that one has not been drawn since the 27th: he was moved like a board. */
export class Sway {
  /** Forwards, turned and to his left, radians, like the other things that bend his back; and his head against his chest. */
  tip = 0; readonly turn = 0; roll = 0; nod = 0; tilt = 0;
  private readonly push = [0, 0]; private readonly speed = [0, 0];
  get on() { return !!(this.push[0] || this.push[1] || this.tip || this.roll); }
  /** `push` in the world, metres a second. */
  pushed(push: Readonly<Vec3>, yaw: number) {
    const s = Math.sin(yaw), c = Math.cos(yaw), p = this.push;
    p[0] += -(push[0] * s + push[2] * c) * GIVES; p[1] += (push[2] * s - push[0] * c) * GIVES;
    const l = Math.hypot(p[0], p[1]); if (l > MOST) { p[0] *= MOST / l; p[1] *= MOST / l; }
  }
  forget() { this.tip = this.roll = this.nod = this.tilt = this.push[0] = this.push[1] = this.speed[0] = this.speed[1] = 0; }
  step(dt: number) {
    if (!this.on || dt <= 0) return;
    const { push, speed } = this, e = Math.exp(-FOLLOWS * dt);
    for (let i = 0; i < 2; i++) {
      push[i] *= Math.exp(-OVER * dt);
      const at = i ? this.roll : this.tip, off = at - push[i], v = (speed[i] + FOLLOWS * off) * dt, to = push[i] + (off + v) * e; speed[i] = (speed[i] - FOLLOWS * v) * e;
      if (i) this.roll = to; else this.tip = to;
    }
    this.nod = clamp(-speed[0] * LAGS, -0.62, 0.62); this.tilt = clamp(-speed[1] * LAGS, -0.62, 0.62);
    if (Math.hypot(push[0], push[1], this.tip, this.roll, speed[0], speed[1]) < 0.002) this.forget();
  }
}

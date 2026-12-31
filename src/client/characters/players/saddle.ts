import { clamp, ease, wrap } from './maths.ts';

// Whoever shoots from a saddle or a seat. On foot the feet turn him round and his chest follows; here nothing below him turns, so the hips give what a
// saddle lets them, the chest what a spine can, and behind him the gun goes over to the other shoulder. Until 31 December his chest stopped 44 degrees
// from the horse's nose while the gun went on round him, up to a metre from his hands. The vehicle is never turned for it.

/** Radians his hips turn in a saddle and on a bench. */
export const HIPS = { ride: 0.6, sit: 0.42 } as const;
/** Radians his chest is asked to turn further than his hips. The recorded seat adds some; the joint limits end at 61 degrees, spine and shoulder girdle together. */
export const CHEST = 0.8;
/** How far round the aim is still followed before the gun goes round the front of him to the other side: a little past straight behind. */
const ROUND = Math.PI + 0.35;
/** Radians a second at which it does. */
const SWINGS = 11;

export class Saddle {
  /** He has the gun up, 0 to 1. */ up = 0;
  /** Where the gun points, radians from the nose of the vehicle, left is positive. Up to ROUND either way. */ aim = 0;
  /** What of it the hips do. */ hips = 0;
  /** The shoulder that has the gun: 1 the right one. */ side: 1 | -1 = 1;
  /** 0 to 1: the hand that does not shoot holds the reins, the wheel or his knee. */ off = 0;
  private want = 0; private lag = 0;

  forget() { this.up = this.hips = this.off = this.want = this.lag = this.aim = 0; }

  /** `to`: the aim against the nose of the vehicle. `long`: a gun for two hands. `lone`: his other hand is needed for the vehicle, or does not reach the gun. */
  step(dt: number, to: number, shoulder: 1 | -1, long: boolean, up: boolean, ride: boolean, steers: boolean, lone: boolean) {
    const fresh = this.up < 0.01, was = this.want;
    this.up = ease(this.up, up ? 1 : 0, up ? 16 : 7, dt);
    this.want = fresh ? wrap(to) : was + wrap(to - was);
    if (fresh) this.lag = 0;
    else if (Math.abs(this.want) > ROUND) { const near = wrap(to); this.lag += this.want - near; this.want = near; }
    this.lag -= clamp(this.lag, -SWINGS * dt, SWINGS * dt);
    this.aim = this.want + this.lag;
    // A stock goes to the shoulder that is in front when he has turned. One arm alone reaches further to its own side; and who steers shoots to each side
    // with the hand of that side, or the other one would not reach the reins.
    const a = this.aim, to_ = Math.sign(a) as 1 | -1, far = Math.abs(a), [over, back] = long ? [0.85, 0.6] : steers ? [0.4, 0.25] : [2, 1.7];
    if (far > over) this.side = (long ? to_ : -to_) as 1 | -1; else if (far < back) this.side = shoulder;
    this.hips = ease(this.hips, clamp(a * 0.42, -HIPS[ride ? 'ride' : 'sit'], HIPS[ride ? 'ride' : 'sit']) * this.up, 11, dt);
    this.off = ease(this.off, lone ? 1 : 0, lone ? 14 : 18, dt);
  }
  /** Where the chest may turn to. */
  chest(yaw: number) { return clamp(yaw, this.hips - CHEST, this.hips + CHEST); }
}

/** The gun comes nearer to him when the hand that shoots would not reach it, 0 to `far` metres too far away. Changes `gun`. */
export function within(gun: Float32Array, grip: ArrayLike<number>, p: ArrayLike<number>, shoulder: number, arm: number): number {
  const x = grip[0] - p[shoulder], y = grip[1] - p[shoulder + 1], z = grip[2] - p[shoulder + 2], d = Math.sqrt(x * x + y * y + z * z), over = d - arm;
  if (over <= 0) return 0;
  gun[0] -= x / d * over; gun[1] -= y / d * over; gun[2] -= z / d * over; return over;
}

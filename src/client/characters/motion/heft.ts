// Weight. A body leans into a start before it is fast, leans back against a stop, leans into a bend, and goes down in the knees when it lands.
// Only the picture changes: where he is and what his gun does is the simulation's business, so head and hands are handed back upright.

/** Gravity. */
const G = 9.81;
/** A spring that arrives without swinging over. Exact for any frame time. Returns the new value, the speed is in `s[o + 1]`. */
export function settle(s: Float32Array, o: number, goal: number, w: number, dt: number): number { const x = s[o] - goal, e = Math.exp(-w * dt), k = (s[o + 1] + w * x) * dt; s[o + 1] = (s[o + 1] - w * k) * e; return (s[o] = goal + (x + k) * e); }

export class Heft {
  /** Radians, in the frame of the hips. `pitch` is forward, `roll` to the right. */
  pitch = 0; roll = 0;
  /** Metres the hips are down after a landing. */
  dip = 0;
  private s = new Float32Array(12); private vx = 0; private vz = 0; private set = false;
  reset() { this.set = false; this.s.fill(0); this.pitch = this.roll = this.dip = 0; }
  /** Speed of the body in the world, its yaw, and whether it stands on something. `fall` is the speed downwards in the frame in which it lands, else 0. */
  step(dt: number, vx: number, vz: number, yaw: number, fall = 0) {
    const s = this.s; if (!this.set) { this.set = true; this.vx = vx; this.vz = vz; }
    // The simulation reaches full speed in a few ticks. A body cannot: what is shown is how far a body of that weight would lag behind.
    const h = Math.max(dt, 1e-3), ax = (vx - this.vx) / h, az = (vz - this.vz) / h; this.vx = vx; this.vz = vz; s[8] += (ax - s[8]) * Math.min(1, dt * 11); s[9] += (az - s[9]) * Math.min(1, dt * 11);
    const c = Math.cos(yaw), n = Math.sin(yaw), forth = -(s[8] * n + s[9] * c), right = s[8] * c - s[9] * n, most = 0.21;
    this.pitch = settle(s, 0, Math.max(-most * 0.7, Math.min(most, Math.atan(forth / G) * 0.42)), 11, dt); this.roll = settle(s, 2, Math.max(-most * 0.8, Math.min(most * 0.8, Math.atan(right / G) * 0.42)), 11, dt);
    // Landing: the knees take the speed away over a way that grows with it. 3 m/s is a jump from the kerb, 7 a fall from a floor.
    if (fall > 0.8) s[5] = Math.max(s[5], Math.min(fall, 8) * 0.56); this.dip = Math.min(0.34, Math.max(0, settle(s, 4, 0, 11, dt)));
  }
}

/** Shares of a turn between the hips and the eyes for the three joints of the back, the neck and the head. The eyes arrive first, so the head has most. */
export const SPREAD = [0.2, 0.2, 0.2, 0.2, 0.2] as const;
/** A man who looks around: eyes and head at once, chest after a tenth of a second, hips when that is not enough, feet when the hips turn. Returns the yaw of the chest against the hips. */
export function chest(now: number, twist: number, dt: number): number { return now + (Math.max(-0.75, Math.min(0.75, twist)) - now) * (1 - Math.exp(-14 * dt)); }

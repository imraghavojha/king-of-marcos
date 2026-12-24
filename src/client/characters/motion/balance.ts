// What a push does to a man who stands. The body is a stick with its weight at the top and a foot below (a linear inverted pendulum).
// Where it will come to rest is the capture point: place + speed * sqrt(height / gravity) (Pratt and others, 2006). As long as that is over the feet
// he sways and holds; when it leaves them he needs a step there, and he needs a fifth of a second to begin it; when it is further away than
// a step he needs several; and further than several he goes down. Whether he goes down is never decided here: the simulation does that, this shows it.

/** 1 / sqrt(height of the weight / gravity). */
export const W = Math.sqrt(9.81 / 0.95);
/** Metres from the middle of the feet to the edge that still holds, forward and to the side. */
const HOLD = 0.1;
/** Seconds from the push to the first step: 0.18 to 0.25 in people who did not see it coming. */
export const REACT = 0.18;
/** One step of a man in a hurry. */
const STEP = 0.24, REACH = 0.62;

/** Speed of the weight, in metres per second, that a man takes standing, with one step, or not at all. From the same formula, for a warning or a test. */
export const HOLDS = HOLD * W, ONE = (REACH + HOLD) * W * Math.exp(-W * REACT) + HOLD * W * 0.5, FALLS = 2.6;
export type Answer = 'holds' | 'steps' | 'staggers' | 'falls';
export const answer = (speed: number): Answer => (speed < HOLDS ? 'holds' : speed < ONE ? 'steps' : speed < FALLS ? 'staggers' : 'falls');

export class Balance {
  /** Metres and metres per second: where the hips are shown against the place the simulation has him at. Never more than `most`, always back to nothing. */
  x = 0; z = 0; vx = 0; vz = 0;
  /** Radians the back gives way, in the world: towards x and towards z. The arms go against it. */
  tipX = 0; tipZ = 0;
  /** Steps he has taken since the push, and 0 to 1 how much he fights for his balance: arms out, head down. */
  steps = 0; alarm = 0;
  private fx = 0; private fz = 0; private wait = 0; private sx = 0; private sz = 0; private t = 1; private free = false; private sax = 0; private saz = 0;
  most: number;
  constructor(most = 0.45) { this.most = most; }
  reset() { this.x = this.z = this.vx = this.vz = this.tipX = this.tipZ = this.fx = this.fz = this.alarm = this.steps = this.wait = this.sax = this.saz = 0; this.t = 1; }
  get still() { return this.t >= 1 && this.alarm < 0.01 && Math.abs(this.x) + Math.abs(this.z) < 0.002 && Math.abs(this.vx) + Math.abs(this.vz) < 0.01; }
  /** A blow: how much faster his weight is after it. */
  push(vx: number, vz: number) { const l = Math.hypot(vx, vz), k = l > FALLS ? FALLS / l : 1; if (this.still) { this.wait = REACT; this.steps = 0; } this.vx += vx * k; this.vz += vz * k; this.sax += vx * k * 1.6; this.saz += vz * k * 1.6; }
  step(dt: number) {
    if (this.x === 0 && this.z === 0 && this.vx === 0 && this.vz === 0 && this.tipX === 0 && this.tipZ === 0) return; if (this.still && Math.abs(this.tipX) + Math.abs(this.tipZ) < 0.001) { this.x = this.z = this.vx = this.vz = this.tipX = this.tipZ = this.sax = this.saz = this.alarm = 0; return; }
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 120) this.part(Math.min(left, 1 / 120));
  }
  private part(h: number) {
    this.wait = Math.max(0, this.wait - h); let cx = this.x + this.vx / W - this.fx, cz = this.z + this.vz / W - this.fz, d = Math.hypot(cx, cz); const home = Math.hypot(this.fx, this.fz);
    if (this.t < 1) { this.t = Math.min(1, this.t + h / STEP); if (this.t >= 1) { this.fx = this.sx; this.fz = this.sz; this.steps++; } }
    else if (this.wait <= 0 && d > HOLD) {
      // The foot goes where he will come to rest, seen from the moment in which it lands: until then he falls on over the edge of the other one.
      this.free = cx * this.fx + cz * this.fz < 0 && home > 0.2; const land = this.free ? Math.min(home, d * Math.exp(W * STEP)) : HOLD + (d - HOLD) * Math.exp(W * STEP), k = Math.min(REACH, land) / d; this.sx = this.fx + cx * k; this.sz = this.fz + cz * k; let l = Math.hypot(this.sx, this.sz); if (l < HOLD * 0.8) { this.sx = this.sz = 0; } else if (l > this.most) { this.sx *= this.most / l; this.sz *= this.most / l; } this.t = 0;
    }
    // Weight pushes away from the foot it stands on; the ankle can move that point inside of the sole, and no further.
    // To get home he does what everybody does: lets himself fall a little that way, and the foot follows.
    const lean = this.t >= 1 && home > 0.001 ? Math.min(HOLD * 3.5, home) / home : 0, gx = -this.fx * lean, gz = -this.fz * lean; let px = cx + (cx - gx) * 0.9, pz = cz + (cz - gz) * 0.9; d = Math.hypot(px, pz); if (this.t < 1 && this.free) px = pz = 0; else if (d > HOLD) { px *= HOLD / d; pz *= HOLD / d; }
    this.vx += W * W * (this.x - this.fx - px) * h; this.vz += W * W * (this.z - this.fz - pz) * h; this.x += this.vx * h; this.z += this.vz * h;
    // The place he is shown at may not leave the place where he can be hit.
    const l = Math.hypot(this.x, this.z); if (l > this.most) { const nx = this.x / l, nz = this.z / l, out = this.vx * nx + this.vz * nz; this.x = nx * this.most; this.z = nz * this.most; if (out > 0) { this.vx -= nx * out; this.vz -= nz * out; } }
    // The back is a softer spring than the legs: it goes with the blow and comes back.
    this.sax += (-90 * this.tipX - 15 * this.sax) * h; this.saz += (-90 * this.tipZ - 15 * this.saz) * h; this.tipX += this.sax * h; this.tipZ += this.saz * h; this.alarm += (Math.min(1, Math.max(0, Math.hypot(cx, cz) - HOLD) * 6) - this.alarm) * Math.min(1, h * 9);
  }
}

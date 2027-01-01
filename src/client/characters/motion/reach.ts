// Hands that go to a thing, hold it, and let go of it when it gets too far. The thing may move: a door leaf, a friend, a rail that runs past.
// A hand that holds is where it holds, to the millimetre; what gives is the elbow, and then the shoulder. So the measure is simple: hand minus place.

/** Shoulder to palm of an adult with the elbow almost straight, for a skeleton of size 1. */
export const ARM = 0.6;
/** Seconds a hand needs for a way, after how people reach: 0.2 s to begin with, longer ways a little longer, never in a jerk. */
export const time = (way: number) => Math.min(0.62, 0.2 + 0.42 * way);
const ease = (t: number) => t * t * t * (10 - 15 * t + 6 * t * t);

export type Phase = 'free' | 'goes' | 'holds' | 'leaves';
/** One hand. */
export class Reach {
  /** Where the palm is in the world, and how much of the arm that decides: 0 leaves it to the clip. */
  x = 0; y = 0; z = 0; weight = 0; phase: Phase = 'free'; /** 0 to 1, how much of its way it has made. */ get part() { return this.phase === 'goes' ? this.t : 1; }
  /** Metres between the palm and what it claims to hold. Only counts while it holds. */
  miss = 0;
  /** Metres from where it is to where the clip has it: the way it has before it when it lets go. */ way = 0;
  private fx = 0; private fy = 0; private fz = 0; private t = 0; private T = 0.3; private gx = 0; private gy = 0; private gz = 0; private from = 0;
  reset() { this.phase = 'free'; this.weight = 0; this.miss = 0; }
  /** The hand sets out from where the clip has it now. */
  take(hx: number, hy: number, hz: number, gx: number, gy: number, gz: number, most = 1) {
    if (this.phase === 'free') { this.x = hx; this.y = hy; this.z = hz; } this.fx = this.x; this.fy = this.y; this.fz = this.z; this.gx = gx; this.gy = gy; this.gz = gz; this.T = Math.min(most, time(Math.hypot(gx - this.x, gy - this.y, gz - this.z))); this.t = 0; this.phase = 'goes'; this.weight = 1;
  }
  /** Late joiner or restored game: the hand is already there. */
  hold(gx: number, gy: number, gz: number) { this.x = this.gx = gx; this.y = this.gy = gy; this.z = this.gz = gz; this.phase = 'holds'; this.weight = 1; this.miss = 0; }
  drop() { if (this.phase === 'goes' || this.phase === 'holds') { this.phase = 'leaves'; this.t = 0; this.from = this.weight; this.T = Math.max(0.24, time(this.way)); } }
  /** Once per frame with the thing's place now and the shoulder. `size` is the size of the man, `back` how many metres his back brings the shoulder nearer. */
  step(dt: number, gx: number, gy: number, gz: number, sx: number, sy: number, sz: number, size = 1, back = 0) {
    if (this.phase === 'free') return; const far = Math.hypot(gx - sx, gy - sy, gz - sz), arm = ARM * size + back;
    if (this.phase === 'leaves') { this.t = Math.min(1, this.t + dt / this.T); this.weight = this.from * (1 - ease(this.t)); if (this.t >= 1) this.reset(); return; }
    this.gx = gx; this.gy = gy; this.gz = gz;
    // Nobody holds what he cannot reach. The arm is not made longer, the hand comes off.
    if (far > arm * 1.04 && this.phase === 'holds') { this.drop(); return; } if (far > arm * 1.5) { this.drop(); return; }
    if (this.phase === 'goes') {
      this.t = Math.min(1, this.t + dt / this.T); const u = ease(this.t), up = Math.sin(this.t * Math.PI) * 0.05; this.x = this.fx + (gx - this.fx) * u; this.y = this.fy + (gy - this.fy) * u + up; this.z = this.fz + (gz - this.fz) * u; if (this.t >= 1 && far <= arm * 1.04) this.phase = 'holds';
    } else { this.x = gx; this.y = gy; this.z = gz; }
    const d = Math.hypot(this.x - sx, this.y - sy, this.z - sz); if (d > arm) { const k = arm / d; this.x = sx + (this.x - sx) * k; this.y = sy + (this.y - sy) * k; this.z = sz + (this.z - sz) * k; }
    this.miss = Math.hypot(this.x - gx, this.y - gy, this.z - gz);
  }
}

/** A hand on a rail: it stays at one place while the body goes by, and moves on ahead when it has fallen behind or the arm is nearly straight. */
export class Rail {
  readonly hand = new Reach(); /** Metres along the rail. */ at = 0; readonly place = new Float32Array(3);
  /** The rail from a to b, the shoulder, the hand of the clip, and the way the man goes. Returns false when the rail is out of reach. */
  step(dt: number, a: ArrayLike<number>, b: ArrayLike<number>, sx: number, sy: number, sz: number, hx: number, hy: number, hz: number, vx: number, vz: number, size = 1): boolean {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l, near = (sx - a[0]) * ux + (sy - 0.35 * size - a[1]) * uy + (sz - a[2]) * uz, go = vx * ux + vz * uz, h = this.hand, p = this.place;
    // As far ahead as the way of the hand will take, and no further than the arm.
    let lead = Math.max(-0.5, Math.min(0.5, go * 0.45)), next = 0, off = 0; for (let k = 0; k < 5; k++, lead *= 0.7) { next = Math.max(0, Math.min(l, near + lead)); off = Math.hypot(a[0] + ux * next - sx, a[1] + uy * next - sy, a[2] + uz * next - sz); if (off < ARM * size * 0.95) break; }
    const ok = off < ARM * size * 0.97, now = Math.hypot(p[0] - sx, p[1] - sy, p[2] - sz); if (!ok) h.drop();
    else if (h.phase === 'free' || (h.phase === 'holds' && ((near - this.at) * Math.sign(go || 1) > 0.26 || (now > ARM * size * 0.92 && off < now - 0.06)))) { const on = h.phase === 'holds'; this.at = next; h.take(hx, hy, hz, a[0] + ux * next, a[1] + uy * next, a[2] + uz * next, on ? 0.22 : 1); }
    p[0] = a[0] + ux * this.at; p[1] = a[1] + uy * this.at; p[2] = a[2] + uz * this.at; h.step(dt, p[0], p[1], p[2], sx, sy, sz, size); return ok;
  }
}
/** The handle of a door that turns about its hinge. `swing` in radians, 0 is closed; `yaw` is the way from the hinge to the lock when closed. */
export function handle(hx: number, y: number, hz: number, yaw: number, swing: number, width: number, out: Float32Array) { const a = yaw + swing; out[0] = hx - Math.sin(a) * width; out[1] = y; out[2] = hz - Math.cos(a) * width; return out; }
/** Where a hand takes a friend: the near shoulder of someone who stands, the upper arm of someone on the floor. */
export function friend(x: number, y: number, z: number, yaw: number, floor: boolean, fromX: number, fromZ: number, out: Float32Array) { const c = Math.cos(yaw), s = Math.sin(yaw), side = (fromX - x) * c - (fromZ - z) * s > 0 ? 1 : -1, w = 0.19 * side; out[0] = x + w * c; out[1] = y + (floor ? 0.3 : 1.42); out[2] = z - w * s; return out; }

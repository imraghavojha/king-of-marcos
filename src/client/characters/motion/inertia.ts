// Blends that keep the speed a body has. A normal cross-fade shows two poses at once for its whole length and starts with a jolt; here the
// new pose is taken at once and the difference to the old one, place and speed, dies away on top of it (Bollo, Gears of War, GDC 2018).
// One pose is sampled instead of two, which also makes it cheaper.

/** What is left at time t of a difference x that was changing with v, and is gone with speed and acceleration zero at `time`. x must not be negative. */
export function fade(x: number, v: number, time: number, t: number): number {
  if (t >= time || x < 1e-6) return 0;
  // Speed away from the goal is not carried on, or the joint would overshoot into a wall. Speed towards it may shorten the way.
  v = Math.min(0, v); const T = v < 0 ? Math.min(time, (-5 * x) / v) : time; if (t >= T) return 0;
  const a = Math.max(0, (-8 * v * T - 20 * x) / (T * T)), T2 = T * T, T3 = T2 * T, A = -(a * T2 + 6 * v * T + 12 * x) / (2 * T3 * T2), B = (3 * a * T2 + 16 * v * T + 30 * x) / (2 * T3 * T), C = -(3 * a * T2 + 12 * v * T + 20 * x) / (2 * T3);
  return Math.max(0, ((((A * t + B) * t + C) * t + a / 2) * t + v) * t + x);
}

/** The offsets of a whole skeleton: rotations per joint and one place, the hips. Nothing is allocated after the constructor. */
export class Inertia {
  readonly count: number; private axis: Float32Array; private angle: Float32Array; private rate: Float32Array; private last: Float32Array; private older: Float32Array; private seen = 0; private t = 1; private time = 0; private dt = 1 / 60;
  private at = new Float32Array(3); private way = 0; private speed = 0; private hips = new Float32Array(3); private was = new Float32Array(3);
  constructor(count: number) { this.count = count; this.axis = new Float32Array(count * 3); this.angle = new Float32Array(count); this.rate = new Float32Array(count); this.last = new Float32Array(count * 4); this.older = new Float32Array(count * 4); }
  /** Forget what was shown: a late joiner, a restored game, a man who comes into view. The next pose is taken as it is. */
  reset() { this.seen = 0; this.time = 0; }
  get busy() { return this.t < this.time; }
  /** Call it in the frame in which another pose begins, before `apply`, with the new pose. `seconds` is how long the old one may linger. */
  start(q: Float32Array, p: ArrayLike<number>, seconds: number) {
    if (!this.seen) return; const { last, older, axis } = this, dt = Math.max(this.dt, 1e-3); this.t = 0; this.time = seconds;
    for (let j = 0; j < this.count; j++) {
      const o = j * 4, a = turnOf(last, o, q, o, axis, j * 3); this.angle[j] = a; this.rate[j] = 0; if (this.seen < 2 || a < 1e-4) continue;
      // Speed of the same turn: how large it was a frame earlier about the same axis.
      const b = about(older, o, q, o, axis, j * 3); this.rate[j] = Math.max(-20, Math.min(20, (a - b) / dt));
    }
    const { at, hips, was } = this; let l = 0; for (let k = 0; k < 3; k++) { at[k] = hips[k] - p[k]; l += at[k] * at[k]; } l = Math.sqrt(l); this.way = l; this.speed = 0;
    if (l > 1e-5) { let b = 0; for (let k = 0; k < 3; k++) { at[k] /= l; b += (was[k] - p[k]) * at[k]; } if (this.seen > 1) this.speed = Math.max(-6, Math.min(6, (l - b) / dt)); }
  }
  /** Changes the new pose in place into the one to show. Every frame. */
  apply(q: Float32Array, p: Float32Array, dt: number) {
    if (this.t < this.time) {
      this.t += dt; const { t, time, axis } = this;
      for (let j = 0; j < this.count; j++) { const a = fade(this.angle[j], this.rate[j], time, t); if (a > 1e-5) turnBy(q, j * 4, axis, j * 3, a); }
      const l = fade(this.way, this.speed, time, t); for (let k = 0; k < 3; k++) p[k] += this.at[k] * l;
    }
    this.older.set(this.last); this.last.set(q.subarray(0, this.count * 4)); this.was.set(this.hips); for (let k = 0; k < 3; k++) this.hips[k] = p[k]; this.dt = dt; this.seen = Math.min(2, this.seen + 1);
  }
}

const D = new Float64Array(4);
/** a times the inverse of b, the short way. */
function gap(a: Float32Array, i: number, b: Float32Array, j: number) {
  const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = -b[j], by = -b[j + 1], bz = -b[j + 2], bw = b[j + 3], w = aw * bw - ax * bx - ay * by - az * bz, s = w < 0 ? -1 : 1;
  D[0] = (aw * bx + ax * bw + ay * bz - az * by) * s; D[1] = (aw * by - ax * bz + ay * bw + az * bx) * s; D[2] = (aw * bz + ax * by - ay * bx + az * bw) * s; D[3] = w * s;
}
/** Angle from b to a, its axis goes to `out`. */
function turnOf(a: Float32Array, i: number, b: Float32Array, j: number, out: Float32Array, o: number) { gap(a, i, b, j); const l = Math.sqrt(D[0] * D[0] + D[1] * D[1] + D[2] * D[2]); if (l < 1e-6) { out[o] = 1; out[o + 1] = out[o + 2] = 0; return 0; } out[o] = D[0] / l; out[o + 1] = D[1] / l; out[o + 2] = D[2] / l; return 2 * Math.atan2(l, D[3]); }
/** The part of the turn from b to a that is about this axis. */
function about(a: Float32Array, i: number, b: Float32Array, j: number, axis: Float32Array, o: number) { gap(a, i, b, j); return 2 * Math.atan2(D[0] * axis[o] + D[1] * axis[o + 1] + D[2] * axis[o + 2], D[3]); }
function turnBy(q: Float32Array, o: number, axis: Float32Array, i: number, angle: number) { const s = Math.sin(angle / 2), x = axis[i] * s, y = axis[i + 1] * s, z = axis[i + 2] * s, w = Math.cos(angle / 2), bx = q[o], by = q[o + 1], bz = q[o + 2], bw = q[o + 3]; q[o] = w * bx + x * bw + y * bz - z * by; q[o + 1] = w * by - x * bz + y * bw + z * bx; q[o + 2] = w * bz + x * by - y * bx + z * bw; q[o + 3] = w * bw - x * bx - y * by - z * bz; }

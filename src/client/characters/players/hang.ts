import { B } from './data.ts';
import { clamp, ease, mix, qeuler, qmul, rotate, type Flat } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';
import { breaks, cleans } from '../broken.ts';

// Everything that hangs from a body and has a weight of its own: pack, straps, hood, hem, holster, slung weapon. It is worked out after the
// pose and changes nothing but its own bones. The rule for all of it: what hangs is late. He starts, and it stays behind; he stops, and it
// comes on; he sinks into a step, and it sinks deeper a moment later.

/** What the body does this frame, in its own frame. Filled by the animator; the object is always the same one. */
export interface Carried {
  /** Metres per second squared of the hips' point on the ground, before any smoothing. */
  /** Air lifting the hem during a drop. */ wind?: number;
  ahead: number; right: number; up: number;
  /** 0 to 1, 0 = the left foot lands. Stands still when he stands. */
  phase: number;
  /** Left and right foot carry weight. */
  down: [boolean, boolean];
  /** Lean in radians, forward and to the right positive. */
  pitch: number; roll: number;
  /** Metres per second. */
  speed: number;
}
const G = 9.81, STEP = 1 / 120;

/** A mass on a spring. `hertz` how fast it swings by itself, `damp` 0 for ever, 1 not at all. The force is an acceleration. */
class Mass {
  x = 0; v = 0; private readonly w: number; private readonly c: number; private readonly low: number; private readonly high: number; private readonly bounce: number;
  /** `bounce`: how much of its speed it keeps when it comes to the end of its way. */
  constructor(hertz: number, damp: number, low: number, high: number, bounce = 0) { this.w = (hertz * 2 * Math.PI) ** 2; this.c = 2 * damp * hertz * 2 * Math.PI; this.low = low; this.high = high; this.bounce = bounce; }
  step(force: number, rest = 0) {
    this.v += (force - (this.x - rest) * this.w - this.v * this.c) * STEP; this.x += this.v * STEP;
    // The end of its way is soft on the last fifth, like webbing that tightens.
    const span = this.high - this.low, near = span * 0.2, over = this.x > this.high - near ? this.x - (this.high - near) : this.x < this.low + near ? this.x - (this.low + near) : 0; if (over && over * this.v > 0) this.v *= 1 - Math.min(1, Math.abs(over) / near) * 0.35;
    if (this.x > this.high) { this.x = this.high; if (this.v > 0) this.v *= -this.bounce; } else if (this.x < this.low) { this.x = this.low; if (this.v < 0) this.v *= -this.bounce; }
  }
  still() { this.x = this.v = 0; }
}
const q = new Float32Array(4), v = new Float32Array(3), w = new Float32Array(3), SKIRT = [B.skirtF, B.skirtB, B.skirtL, B.skirtR] as const;

/** How the pack follows the turning shoulders: swings a second, damping. It drags against the air and its own load and not against his back, so it comes about 0.08 s late. */
const TWIST = [3.2, 0.6], DRAG = 2 * TWIST[1] * TWIST[0] * 2 * Math.PI;
/** The same for shoulders that tip from side to side: it goes along a moment later. */
const TIP = [3.3, 0.5], TIPPED = 2 * TIP[1] * TIP[0] * 2 * Math.PI;

/** What a deep breath does to the pack: metres up and radians away from his back. Seen from 2.8 m that is four pixels. */
const HEAVE = [0.012, 0.03] as const;

export class Hang {
  /** How hard the straps pull, 1 when he stands still. Clothes are dented by it. */
  pull = 1;
  // Ten kilos on two straps. They give under the weight; the back of the pack lies against his, so it can swing away from him but not into him.
  private drop = new Mass(2.8, 0.26, -0.034, 0.022); private away = new Mass(1.7, 0.20, -0.034, 0.13, 0.35); private lean = new Mass(TIP[0], TIP[1], -0.17, 0.17); private twist = new Mass(TWIST[0], TWIST[1], -0.24, 0.24);
  private hoodX = new Mass(2.1, 0.34, -0.16, 0.24); private hoodZ = new Mass(2.1, 0.34, -0.2, 0.2); private hipX = new Mass(2.4, 0.26, -0.24, 0.24); private hipZ = new Mass(2.4, 0.26, -0.04, 0.22, 0.2); private tailX = new Mass(1.5, 0.16, -0.9, 0.9); private tailZ = new Mass(1.5, 0.16, -0.7, 0.7);
  /** Front, back, left, right: each side of the hem swings for itself, and only away from him. The body behind it stops it after a centimetre. */
  private hem = [0, 1, 2, 3].map((i) => ({ x: new Mass(1.75 + i * 0.09, 0.26, i === 0 ? -0.05 : -0.34, i === 1 ? 0.05 : 0.42, i < 2 ? 0.3 : 0), z: new Mass(1.65 + i * 0.07, 0.26, i === 3 ? -0.05 : -0.3, i === 2 ? 0.05 : 0.3, i > 1 ? 0.3 : 0) }));
  private slingX = new Mass(1.6, 0.24, -0.16, 0.16); private slingZ = new Mass(1.4, 0.22, -0.2, 0.2);
  private readonly last = new Float32Array(4); private readonly speeds = new Float32Array(4); private readonly shakes = new Float32Array(4); private ahead = 0; private right = 0; private up = 0; /** Radians a second the shoulders tip to the left, and how far they were. */ private tips = 0; private tipped = 0; private tipping = 0; private fresh = true; private rest = 0;

  /** How far the pack has sunk in its straps, metres, down is negative. */
  get sunk() { return this.drop.x; }
  reset() { this.fresh = true; }
  private masses(): Mass[] { return [this.drop, this.away, this.lean, this.twist, this.hoodX, this.hoodZ, this.hipX, this.hipZ, this.tailX, this.tailZ, this.slingX, this.slingZ, ...this.hem.flatMap((h) => [h.x, h.z])]; }

  /** After the animator, before the bones are written. `folds` are the clothes' five weights: bent arms, left and right knee, aiming, straps.
   *  `heave`: a breath, 1 drawn in and -1 blown out, times how spent he is. The shoulders lift the pack by its straps, and the ribs push its foot away. */
  update(dt: number, c: Carried, rig: Rig, pose: Pose, heave = 0) {
    const { p, q: Q, local } = pose, chest = B.chest * 3, h = clamp(dt, 1e-3, 0.1), inv = 1 / h, yaw = heading(Q, B.chest);
    // A spring that has once taken in something that is no number keeps it for ever, and his clothes with it: only head and hands were left of him. Such a picture is left out, and what hangs begins anew.
    if (!Number.isFinite(p[chest] + p[chest + 1] + p[chest + 2] + yaw + Q[B.pelvis * 4] + Q[B.pelvis * 4 + 3] + Q[B.thighL * 4] + Q[B.thighR * 4] + c.ahead + c.right + c.up + c.speed + (c.wind ?? 0) + heave + this.pull + this.speeds[0] + this.speeds[1] + this.speeds[2] + this.speeds[3])) { breaks('clothes', cleans(this).slice(0, 6).join(', ') || 'a pose without numbers'); this.pull = 1; this.rest = 0; this.fresh = true; return; }
    // The simulation moves in steps of a thirtieth of a second, so its pushes come as blows. A body is softer than that.
    this.ahead = ease(this.ahead, clamp(c.ahead, -32, 32), 26, h); this.right = ease(this.right, clamp(c.right, -32, 32), 26, h); this.up = ease(this.up, clamp(c.up, -40, 40), 30, h);
    // And the back moves by itself: it bobs with the step, sways over the foot that carries, and turns against the hips.
    const now = [p[chest], p[chest + 1], p[chest + 2], yaw]; for (let i = 0; i < 4; i++) { const d = i === 3 ? wrap(now[i] - this.last[i]) : now[i] - this.last[i], speed = this.fresh || Math.abs(d) > 0.4 ? 0 : d * inv, old = this.speeds[i]; this.speeds[i] = ease(old, speed, 34, h); this.shakes[i] = this.fresh ? 0 : ease(this.shakes[i], clamp((this.speeds[i] - old) * inv, -26, 26), 30, h); this.last[i] = now[i]; }
    { rotate(v, 0, Q, B.chest * 4, 1, 0, 0); const tip = Math.asin(clamp(v[1], -1, 1)), old = this.tips; this.tips = this.fresh ? 0 : ease(old, clamp((tip - this.tipped) * inv, -6, 6), 34, h); this.tipping = this.fresh ? 0 : ease(this.tipping, clamp((this.tips - old) * inv, -26, 26), 30, h); this.tipped = tip; }
    if (this.fresh) { this.fresh = false; for (const m of this.masses()) m.still(); }
    // What gravity does in his frame: lying, hanging and leaning back are nothing special.
    rotate(v, 0, conj(Q, B.chest), 0, 0, -1, 0); rotate(w, 0, conj(Q, B.pelvis), 0, 0, -1, 0); const upright = clamp(-v[1] * 1.5 - 0.35), tilt = Math.atan2(-v[2], Math.max(0.25, -v[1])), aside = Math.atan2(v[0], Math.max(0.25, -v[1]));
    const ahead = this.ahead - this.shakes[2], right = this.right + this.shakes[0], up = this.up + this.shakes[1], turn = this.shakes[3];
    const thigh = (b: number) => { rotate(v, 0, Q, b * 4, 0, -1, 0); rotate(q, 0, Q, B.pelvis * 4, 0, -1, 0); return Math.atan2(-v[2], -v[1]) - Math.atan2(-q[2], -q[1]); }, L = thigh(B.thighL), R = thigh(B.thighR), lift = (t: number) => clamp(t, 0, 1.3) * 0.36;
    // Legs push the hem out of the way; what they push swings on when they have gone.
    const legs = [Math.max(lift(L), lift(R)) * 0.75, -lift(-Math.min(L, R)) * 0.7, lift(L) * 0.42, lift(R) * 0.42], swell = clamp(c.speed / 6) * 0.05 + (c.wind ?? 0) * 0.21;
    for (this.rest += h; this.rest >= STEP; this.rest -= STEP) {
      this.drop.step(-up - ahead * 0.22, heave * HEAVE[0]); this.away.step(ahead * 2.6 + up * 0.35, clamp(-tilt * 0.10, -0.01, 0.05) + heave * HEAVE[1]); this.lean.step(-right * 2.3 - this.tipping - this.tips * TIPPED, clamp(aside, -0.5, 0.5) * 0.22);
      // The faster the chest reverses, the longer the loaded straps take to pull the pack round.
      this.twist.step(-turn - this.speeds[3] * DRAG * (1 + 0.14 * clamp((c.speed - 3.5) / 2.5)));
      this.hoodX.step(ahead * 3.0 + up * 1.5); this.hoodZ.step(-right * 3.0); this.hipX.step(-ahead * 3.4, clamp(R, -0.5, 0.9) * 0.40); this.hipZ.step(right * -3.2 + up * 0.6); this.tailX.step(-ahead * 5.5, clamp(-tilt, -1.0, 0.35)); this.tailZ.step(-right * 5.5, clamp(aside, -0.6, 0.6));
      this.slingX.step(ahead * 2.2 + up * 0.5); this.slingZ.step(-right * 2.6 - turn * 0.35);
      for (let i = 0; i < 4; i++) { const m = this.hem[i]; m.x.step(-ahead * 4.0 + (i < 2 ? (i ? -1 : 1) : 0) * up * 0.8, legs[i] - (i === 1 ? swell : 0)); m.z.step(-right * 4.0, i === 2 ? -0.03 - swell : i === 3 ? 0.03 + swell : 0); }
    }
    this.pull = ease(this.pull, clamp(1 + (up - (this.drop.x - heave * HEAVE[0]) * 90) / G * 0.55 + Math.abs(this.away.x) * 1.8, 0.45, 2.1), 30, h);

    // The pack turns about the top of its straps, not about its middle, and gives under its weight. Positive `away` takes its foot off his back.
    qeuler(q, 0, this.twist.x, -this.away.x, this.lean.x); local.set(q, B.pack * 4); rig.joint(pose, B.pack);
    const o = B.pack * 3; rotate(v, 0, q, 0, 0, TOP, -0.05); v[0] = -v[0]; v[1] = TOP - v[1] + this.drop.x * mix(0.35, 1, upright); v[2] = -0.05 - v[2]; rotate(v, 0, Q, B.chest * 4, v[0], v[1], v[2]); for (let k = 0; k < 3; k++) p[o + k] += v[k];
    qeuler(local, B.hood * 4, 0, -this.hoodX.x, this.hoodZ.x); qeuler(local, B.holster * 4, 0, this.hipX.x, this.hipZ.x); qeuler(local, B.tail * 4, 0, this.tailX.x, this.tailZ.x);
    for (let i = 0; i < 4; i++) qeuler(local, SKIRT[i] * 4, 0, this.hem[i].x.x, this.hem[i].z.x);
    for (const b of [B.hood, B.holster, B.tail, ...SKIRT]) rig.joint(pose, b);
  }

  /** A weapon on its sling or in its holster, `amount` 0 to 1 of the way there: it swings about where it hangs. For the animator, right after it has put the gun there. */
  sling(gun: Flat, turn: Flat, pose: Pose, amount: number, hip: boolean) {
    const b = hip ? B.pelvis : B.chest, k = amount * (hip ? 0.7 : 1); qeuler(q, 0, 0, -this.slingX.x * k, this.slingZ.x * k); qmul(q, 0, pose.q, b * 4, q, 0); conjOf(pose.q, b); qmul(q, 0, q, 0, CONJ, 0);
    // About a point above it, where the sling lies on the shoulder.
    rotate(v, 0, pose.q, b * 4, 0, hip ? 0.08 : 0.20, 0); const x = pose.p[b * 3] + v[0], y = pose.p[b * 3 + 1] + v[1], z = pose.p[b * 3 + 2] + v[2]; rotate(v, 0, q, 0, gun[0] - x, gun[1] - y, gun[2] - z); gun[0] = x + v[0]; gun[1] = y + v[1] + this.drop.x * 0.6 * k; gun[2] = z + v[2]; qmul(turn, 0, q, 0, turn, 0);
  }
}
/** From the pack's joint up to where the straps are sewn on, metres. */
const TOP = 0.15;
const CONJ = new Float32Array(4), conjOf = (Q: Flat, b: number) => { CONJ[0] = -Q[b * 4]; CONJ[1] = -Q[b * 4 + 1]; CONJ[2] = -Q[b * 4 + 2]; CONJ[3] = Q[b * 4 + 3]; }, conj = (Q: Flat, b: number) => { conjOf(Q, b); return CONJ; };
const wrap = (a: number) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);
const heading = (Q: Flat, b: number) => { rotate(w, 0, Q, b * 4, 0, 0, -1); return Math.atan2(-w[0], -w[2]); };

/** Until the animator says it itself: the same from the state the simulation gives. */
export class Guess implements Carried {
  ahead = 0; right = 0; up = 0; phase = 0; down: [boolean, boolean] = [true, true]; pitch = 0; roll = 0; speed = 0; private vx = 0; private vy = 0; private vz = 0; private held = 0; private raw = [0, 0, 0];
  /** `velocity` changes thirty times a second; a push lasts until the next one comes. */
  read(dt: number, velocity: ArrayLike<number>, yaw: number): this {
    const [x, y, z] = [velocity[0], velocity[1], velocity[2]]; this.held += dt;
    if (x !== this.vx || y !== this.vy || z !== this.vz) { const t = clamp(this.held, 1 / 60, 1 / 15); this.raw = [(x - this.vx) / t, (y - this.vy) / t, (z - this.vz) / t]; this.vx = x; this.vy = y; this.vz = z; this.held = 0; } else if (this.held > 0.045) this.raw = [0, 0, 0];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), [ax, ay, az] = this.raw; this.ahead = -(ax * sy + az * cy); this.right = ax * cy - az * sy; this.up = ay; this.speed = Math.hypot(x, z); return this;
  }
}

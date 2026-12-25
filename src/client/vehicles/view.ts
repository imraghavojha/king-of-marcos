import type { VehicleState } from '../../shared/types.ts';
import { readChassis, type Chassis } from '../../shared/car-grid.ts';

/**
 * What the camera of whoever drives needs from the car. The camera belongs to core/camera.ts; this only says how it should move, so
 * that speed, weight and a slide can be seen. No three.js here: it is tested without a picture.
 */
export interface DriveView {
  /** Radians to add to the camera's yaw in this frame. */
  turn: number;
  /** Metres farther back and lower than at rest, degrees wider, radians of roll. */
  back: number; lower: number; wider: number; roll: number;
  /** 0 to 1: how much the picture may tremble. Bad ground and speed, never a smooth road at 50. */
  tremble: number;
}
const ease = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));
const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const c = {} as Chassis;

export class DriveEye {
  private rest = 0; private into = 0; private pull = 0; private speed = 0; private lean = 0; private bump = 0; private springs = 0; private yaw = NaN; private rate = 0;
  readonly out: DriveView = { turn: 0, back: 0, lower: 0, wider: 0, roll: 0, tremble: 0 };
  /** `yaw`: where the camera looks now. `looked`: the mouse or the right stick moved it in this frame. `aims`: he shoots out of the car. */
  update(dt: number, v: VehicleState, yaw: number, looked: boolean, aims: boolean): DriveView {
    const { out } = this;
    if (dt <= 0 || v.kind === 'horse' || v.kind === 'glassBoat') { out.turn = out.back = out.lower = out.wider = out.roll = out.tremble = 0; return out; }
    if (v.chassis) readChassis(v.chassis, c); else this.guess(dt, v);
    const u = v.driveSpeed ?? 0, w = v.slip ?? 0, fast = Math.hypot(u, w);
    // A hand on the mouse is always right. Six tenths of a second after it lets go the camera swings back behind the car.
    this.rest = looked || aims ? 0 : this.rest + dt;
    // Behind where the car goes, not where it points: in a slide one sees its flank, and the road one is heading for.
    const aside = fast > 4 && u > 0 ? Math.atan2(w, u) : 0, slide = aside * 0.65;
    // At first it lags behind, then it looks into the bend. Not in a slide: there the nose turns, and the road does not.
    const into = Math.max(-0.4, Math.min(0.4, c.yawRate * 0.44)) * (1 - Math.min(1, Math.max(0, Math.abs(aside) - 0.12) * 4)) * Math.min(1, fast / 6);
    this.into = ease(this.into, into, Math.abs(into) < Math.abs(this.into) ? 9 : 3, dt);
    const want = c.yaw - slide + this.into + (u < -2.5 ? Math.PI : 0), off = wrap(want - yaw);
    const rate = this.rest > 0.6 && fast > 2 ? Math.min(1, (this.rest - 0.6) / 0.5) * Math.min(1, fast / 9) * 4.2 : 0;
    out.turn = off * (1 - Math.exp(-rate * dt));
    // It hangs back when the car pulls and closes up when it brakes. That is what acceleration looks like.
    const g = (u - this.speed) / dt / 9.81; this.speed = u;
    this.pull = ease(this.pull, Math.max(-1, Math.min(1, g * 1.6)), 3.5, dt);
    out.back = Math.max(0, fast - 8) * 0.035 + this.pull * 0.45; out.lower = Math.min(0.35, fast * 0.011);
    out.wider = Math.min(14, Math.max(0, fast - 6) * 0.5);
    this.lean = ease(this.lean, -c.roll * 0.22, 6, dt); out.roll = Math.max(-0.05, Math.min(0.05, this.lean));
    const now = c.springFL + c.springFR + c.springRL + c.springRR; this.bump = Math.max(ease(this.bump, 0, 5, dt), Math.min(1, Math.abs(now - this.springs) * 4)); this.springs = now;
    out.tremble = Math.min(1, this.bump * Math.min(1, fast / 12) + Math.max(0, fast - 24) * 0.02);
    return out;
  }
  /** A car without tyres (switch off) remembers less: the same worked out from how it turns and how the ground goes up and down. */
  private guess(dt: number, v: VehicleState): void {
    c.yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]);
    if (!(Math.abs(wrap(c.yaw - this.yaw)) < 1)) { this.yaw = c.yaw; this.rate = 0; this.springs = v.position[1]; this.speed = v.driveSpeed ?? 0; }
    // Its state changes thirty times a second and the picture oftener, so the turn is a mean over a tenth of one.
    this.rate = ease(this.rate, wrap(c.yaw - this.yaw) / dt, 9, dt); this.yaw = c.yaw;
    c.yawRate = this.rate; c.roll = Math.max(-0.11, Math.min(0.11, -this.rate * (v.driveSpeed ?? 0) * 0.0085));
    c.springFL = v.position[1]; c.springFR = c.springRL = c.springRR = 0;
  }
}

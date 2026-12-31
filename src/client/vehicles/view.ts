import type { VehicleState } from '../../shared/types.ts';
import { readChassis, type Chassis } from '../../shared/car-grid.ts';

/**
 * What the camera of whoever drives needs from the car. The camera belongs to core/camera.ts; this only says how it should move, so
 * that speed, weight and a slide can be seen. No three.js here: it is tested without a picture.
 */
export interface DriveView {
  /** Radians to add to the camera's yaw in this frame. */
  turn: number;
  /** The same for its pitch. */
  tip: number;
  /** Metres farther back and lower than at rest, degrees wider, radians of roll. */
  back: number; lower: number; wider: number; roll: number;
  /** Radians the picture looks into the bend, to the left positive. The lens stays where it is, so the car goes to the outside and one sees where one is going. */
  look: number;
  /** 0 to 1: how much the picture shakes, 1 as in an explosion. A crash, and a little of bad ground and high speed, never a smooth road at 50. It ends as soon as he is out of the car. */
  tremble: number;
  /** 0 to 1, only in the frame in which something hits the car: a parked car about 0.3, a wall at 60 all of it. */
  hit: number;
}
const ease = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));
const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const c = {} as Chassis;

/** Radians the picture looks down when nobody has touched the mouse, as in GTA V: the road in the upper half, the car in the lower. */
const DOWN = -0.1;
/** Automatic orbit speed, in radians per second. Never limit manual look. */
export const FOLLOW_TURN = 2.8;
const followTurn = (angle: number, dt: number) => Math.max(-FOLLOW_TURN * dt, Math.min(FOLLOW_TURN * dt, angle));
/** Radians from the way the car points beyond which the hand has turned the view to look back. */
const LOOKS_BACK = 1.2;
/** Metres farther back than the seat in core/camera.ts: standing still the whole car has to be in the picture, down to its wheels. */
const ROOM = 1.1;
export class DriveEye {
  private rest = 0; private pull = 0; private speed = 0; private lean = 0; private bump = 0; private springs = 0; private yaw = NaN; private rate = 0; private y = NaN; private climb = 0;
  private u = 0; private w = 0; private since = 0; private lurch = 0; private jar = 0; private into = 0; private away = 0;
  readonly out: DriveView = { turn: 0, tip: 0, back: 0, lower: 0, wider: 0, roll: 0, look: 0, tremble: 0, hit: 0 };
  /** `yaw`, `pitch`: where the camera looks now. `looked`: the mouse or the right stick moved it in this frame. `aims`: he shoots out of the car. */
  update(dt: number, v: VehicleState, yaw: number, looked: boolean, aims: boolean, pitch = DOWN): DriveView {
    const { out } = this;
    // A picture without time in between (a pause, two pictures at one moment) stays as it is, or the lens would jump in at once and creep out again.
    if (dt <= 0 && Number.isFinite(this.y)) { out.turn = out.tip = out.hit = 0; return out; }
    if (dt > 0 && (v.kind === 'horse' || v.kind === 'glassBoat')) {
      // It comes round behind a horse and a boat too, without hurry, when the hand has let go of the mouse for a while: with the key for left alone one rides a bend and sees where to.
      const heads = 2 * Math.atan2(v.rotation[1], v.rotation[3]), goes = v.driveSpeed ?? Math.hypot(v.velocity[0], v.velocity[2]);
      this.rest = looked || aims ? 0 : this.rest + dt; this.y = NaN;
      out.tip = out.back = out.lower = out.wider = out.roll = out.look = out.tremble = out.hit = 0;
      out.turn = goes > 1.5 ? followTurn(wrap(heads - yaw) * (1 - Math.exp(-1.2 * Math.min(1, Math.max(0, this.rest - 0.8) / 0.5) * Math.min(1, goes / 5) * dt)), dt) : 0;
      return out;
    }
    if (dt <= 0) { out.turn = out.tip = out.back = out.lower = out.wider = out.roll = out.look = out.tremble = out.hit = 0; this.y = NaN; return out; }
    if (v.chassis) readChassis(v.chassis, c); else this.guess(dt, v);
    const u = v.driveSpeed ?? 0, w = v.slip ?? 0, fast = Math.hypot(u, w), fresh = !Number.isFinite(this.y);
    if (fresh) { this.away = Math.min(1.5, Math.max(0, fast - 5) * 0.07); this.into = 0; this.y = v.position[1]; this.speed = this.u = u; this.w = w; this.climb = this.since = 0; }
    out.hit = this.struck(dt, v, u, w);
    // A hand on the mouse is always right. Six tenths of a second after it lets go the camera swings back behind the car.
    // A blow is seen from where he was looking: the lens waits as long again.
    this.rest = looked || aims || out.hit > 0.15 ? 0 : this.rest + dt;
    // Behind where the car goes, not where it points: in a slide one sees its flank, and the road one is heading for.
    const slide = fast > 4 && u > 0 ? Math.atan2(w, u) * 0.65 : 0, off = wrap(c.yaw - slide - yaw);
    // Backwards too it stays behind the car. It used to go round to the bonnet by itself after a second and back again at the first step forward: half a turn in 0.7 s,
    // which a reviewer and two blind players each lost their way in (31 December). Who wants to see where he backs to turns the mouse, and until he drives on it stays there.
    if (u < -0.5 && Math.abs(off) > LOOKS_BACK) this.rest = 0;
    // Unhurried, so that a bend shows the flank of the car, 20 to 35 degrees of it, and the picture comes round about a second later. That is how GTA IV
    // and V show that a car turns. Further round than that it hurries, or he would not see the street he turns into.
    // At walking pace too, or a look aside at a crossing would leave him driving with a shop front in the picture.
    const free = this.rest > 0.6 && fast > 1 ? Math.min(1, (this.rest - 0.6) / 0.4) * Math.min(1, 0.3 + fast / 9) : 0, rate = free * Math.min(5.5, 1.9 + 4 * Math.max(0, Math.abs(off) - 0.55));
    // Driving on after a look back puts the target up to half a turn away.
    // Damping alone makes that first step the fastest.
    out.turn = followTurn(off * (1 - Math.exp(-rate * dt)), dt);
    // Up and down with the street, and level again after a look at the sky.
    this.climb = ease(this.climb, fast > 3 ? Math.max(-0.25, Math.min(0.25, (v.position[1] - this.y) / dt / fast)) : 0, 1.6, dt); this.y = v.position[1];
    out.tip = (DOWN + this.climb * 0.8 * Math.sign(u) - pitch) * (1 - Math.exp(-1.3 * free * dt));
    // It hangs back when the car pulls and closes up when it brakes. That is what acceleration looks like. In a crash the car stops and the picture does not, at first.
    const g = (u - this.speed) / dt / 9.81; this.speed = u;
    this.pull = ease(this.pull, Math.max(-1, Math.min(1, g * 1.6)), 3.5, dt); this.lurch = ease(Math.max(this.lurch, out.hit), 0, 4, dt);
    // And farther the faster it goes, a metre and a half at full speed: seen from there the road runs by quicker, and there is more of it.
    this.away = ease(this.away, Math.min(1.5, Math.max(0, fast - 5) * 0.07), 1.6, dt);
    out.back = ROOM + this.away + this.pull * 0.6 - this.lurch * 0.9; out.lower = Math.min(0.35, fast * 0.011);
    out.wider = Math.min(15, Math.max(0, fast - 4) * 0.6);
    // Nobody who shoots or looks around has his view turned by a bend.
    this.into = ease(this.into, this.rest > 0.6 && fast > 4 && u > 0 ? Math.max(-0.13, Math.min(0.13, c.yawRate * 0.12)) : 0, 2.6, dt); out.look = this.into;
    this.lean = ease(this.lean, -c.roll * 0.22, 6, dt); out.roll = Math.max(-0.05, Math.min(0.05, this.lean));
    const now = c.springFL + c.springFR + c.springRL + c.springRR; this.bump = Math.max(ease(this.bump, 0, 5, dt), Math.min(1, Math.abs(now - this.springs) * 4)); this.springs = now;
    this.jar = Math.max(0, this.jar - dt * 1.7, out.hit && 0.25 + 0.6 * out.hit);
    out.tremble = this.jar * this.jar + 0.16 * Math.min(1, this.bump * Math.min(1, fast / 9) + Math.max(0, fast - 24) * 0.02);
    return out;
  }
  /** Nobody drives now. What the car did before is forgotten, or the next one would begin with a blow. */
  leaves(): void { this.y = this.yaw = NaN; this.rest = this.pull = this.lurch = this.jar = this.lean = this.bump = this.into = this.away = 0; }
  /** 0 to 1: how hard something hit the car in this frame. Known from the speed it lost at once, which no brake can do, or from a push to the side. */
  private struck(dt: number, v: VehicleState, u: number, w: number): number {
    this.since += dt;
    if (u === this.u && w === this.w) return 0;
    // The state may be some steps further on. The foot brake takes up to a metre a second in a step, the handbrake a third of that.
    const steps = Math.max(1, Math.min(4, Math.round(this.since * 30))), lost = Math.abs(this.u) - (Math.sign(u) === Math.sign(this.u) ? Math.abs(u) : -Math.abs(u)), brakes = Math.abs(this.u) * (1 - 0.83 ** steps) + 0.6 * steps, aside = Math.abs(w - this.w);
    this.u = u; this.w = w; this.since = 0;
    const blow = Math.max(lost > brakes + 1 ? lost : 0, aside > 3 * steps ? aside : 0);
    return v.health > 0 || blow > 6 ? Math.min(1, blow / 14) : 0;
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

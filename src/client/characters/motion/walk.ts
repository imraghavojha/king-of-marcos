// Between the animator of the players and the recorded takes: which way the body turns, what it is about to do, and when the takes are his.
// While nobody aims or shoots, the body turns to where he goes, as in every game of this kind; the eyes stay with the player's view.
import { drive, wished } from '../../../shared/gait.ts';
import type { Shown } from '../players/animator.ts';
import { clamp, ease, smooth, wrap } from '../players/maths.ts';
import { Pose, type Rig } from '../players/skeleton.ts';
import { AHEAD, Mover, Moves, type Way } from './moves.ts';
import { Carriage } from './carriage.ts';
import { Strides, type Floor } from './strides.ts';

const all = new WeakMap<Rig, Moves>(), wish = { x: 0, z: 0 }, v: [number, number, number] = [0, 0, 0];
const TICK = 1 / 30;
/** How soon a body has turned: a spring that does not swing over, per second. */
const TURN = 9.5, TURN_AIMED = 15;

export class Walk {
  /** The takes move him now. */
  on = false; started = false; ended = false;
  yaw = 0; stretch = 1;
  /** 0 to 1: how much of the trunk belongs to the takes, and how far he has let go of looking where the player looks. */
  weight = 0; loose = 0;
  private spin = 0; private mover: Mover; private way: Way = { vx: 0, vz: 0, yaw: 0, ahead: new Float32Array(AHEAD.length * 3) };
  private hadX = 0; private hadZ = 0; private changed = false; private rests = 9; private stopped = 0; private away = false;
  constructor(rig: Rig) { let m = all.get(rig); const { info, bin } = rig.motion.moves!; if (!m) all.set(rig, (m = new Moves(bin, info, rig, new Pose()))); this.mover = new Mover(m, rig, new Pose(), new Pose()); }
  readonly strides = new Strides(); private carries = (n: number) => this.mover.down[n]; private lands = (n: number, out: Float32Array) => this.mover.lands(n, out); private feet = new Float32Array(6);
  /** The legs of this frame. `feet`: where the animator drew the shoes last, for the first frame. */
  legs(dt: number, rig: Rig, pose: Pose, s: Shown, vx: number, vz: number, world: Floor | null, gives: number, drawn: { fx: number; fz: number; fyaw: number }[]) {
    drawn.forEach((f, n) => { this.feet[n * 3] = f.fx; this.feet[n * 3 + 1] = f.fz; this.feet[n * 3 + 2] = f.fyaw; }); this.strides.draw(dt, rig, pose, s.position, this.yaw, vx, vz, this.stretch, this.carries, this.lands, this.feet, world, gives - this.carriage.drop, this.carriage.wide);
    // The animator's own feet go on from here when the takes are over.
    this.strides.foot.forEach((f, n) => { drawn[n].fx = f.x; drawn[n].fz = f.z; drawn[n].fyaw = f.yaw; });
  }
  get phase() { return this.mover.phase; }

  /** Which way the hips face this frame. False: not his business, the animator turns him as it always did. */
  turn(dt: number, s: Shown, able: boolean, sinceShot: number, vx: number, vz: number, yaw: number): boolean {
    this.started = this.ended = false; const p = s.state;
    if (!able) { this.ended = this.on; this.leave(); this.weight = ease(this.weight, 0, 12, dt); this.loose = ease(this.loose, 0, 16, dt); this.away = false; return false; }
    wished(p.motion?.wish, wish); const wants = Math.hypot(wish.x, wish.z), speed = Math.hypot(vx, vz), free = !p.aiming && sinceShot > 1.1 && s.zoom < 0.3;
    this.changed = Math.abs(wish.x - this.hadX) + Math.abs(wish.z - this.hadZ) > 0.6; this.hadX = wish.x; this.hadZ = wish.z;
    if (wants > 0.1 || speed > 0.25) this.rests = 0; else this.rests += dt;
    const goes = wants > 0.1 ? Math.atan2(-wish.x, -wish.z) : speed > 0.8 ? Math.atan2(-vx, -vz) : this.yaw;
    // Going another way than he aims is for the old clips: there are no recorded side steps yet.
    const takes = this.rests < 0.2 && (free || Math.abs(wrap(goes - s.yaw)) < 0.6);
    if (takes && !this.on) { this.on = this.started = true; this.yaw = yaw; this.spin = 0; this.mover.stop(); this.strides.forget(); this.carriage.forget(); } else if (!takes && this.on) { this.leave(); this.ended = true; }
    this.weight = ease(this.weight, this.on && !p.aiming ? 1 : 0, 9, dt);
    // Having stopped he stays as he stands until the player looks somewhere else.
    if (this.rests === 0) { this.stopped = s.yaw; this.away = free; } else if (!free || Math.abs(wrap(s.yaw - this.stopped)) > 0.5) this.away = false;
    this.loose = ease(this.loose, free && (this.on || this.away) ? 1 : 0, free ? 9 : 20, dt);
    if (!this.on) { if (!this.away) return false; this.yaw = yaw; return true; }
    const want = free ? goes : s.yaw, k = free ? TURN : TURN_AIMED; this.lead(want, k, vx, vz);
    [this.yaw, this.spin] = spring(this.yaw, this.spin, want, k, dt); return true;
  }
  /** The shoes were drawn somewhere else than the takes put them. */
  moved(at: readonly { x: number; z: number; yaw: number }[]) { if (this.on) at.forEach((f, n) => this.strides.move(n, f.x, f.z, f.yaw)); }
  private leave() { if (this.on) { this.on = false; this.mover.stop(); } }

  /** The way he will go if nothing changes: the simulation's own steps, thought ahead. */
  private lead(want: number, k: number, vx: number, vz: number) {
    const w = this.way; w.vx = v[0] = vx; w.vz = v[2] = vz; w.yaw = this.yaw; let x = 0, z = 0, yaw = this.yaw, spin = this.spin, m = 0;
    for (let i = 1; i <= AHEAD[AHEAD.length - 1]; i++) { drive(v, wish.x, wish.z, 1, TICK); x += v[0] * TICK; z += v[2] * TICK; [yaw, spin] = spring(yaw, spin, want, k, TICK); if (i === AHEAD[m]) { w.ahead[m * 3] = x; w.ahead[m * 3 + 1] = z; w.ahead[m * 3 + 2] = yaw; m++; } }
  }
  pose(dt: number, out: Pose, shown: Pose, low = 0) { this.way.yaw = this.yaw; this.mover.descends = smooth(-0.14, -0.36, this.strides.climbs); this.mover.step(dt, this.way, this.changed, out, shown); this.changed = false; this.stretch = this.mover.stretch; const w = this.way; this.carriage.step(dt, out, Math.hypot(w.vx, w.vz), -w.vx * Math.sin(this.yaw) - w.vz * Math.cos(this.yaw), 1, this.mover.phase, this.strides.climbs, low); }
  /** He stands already and the trunk still comes to rest. */
  arrives(dt: number, out: Pose) { if (this.on || this.rests > 2) return 0; this.carriage.step(dt, out, 0, 0, 1, 0); return this.carriage.drop; }
  readonly carriage = new Carriage();
  /** What the simulation asks of him, metres per second in the world. */
  get wish() { return wish_(this.hadX, this.hadZ); }
}
const asked = { x: 0, z: 0 }, wish_ = (x: number, z: number) => { asked.x = x; asked.z = z; return asked; };
/** One step towards an angle, without swinging over. Near a half turn he keeps to the side he has begun to turn to. */
function spring(x: number, v0: number, to: number, w: number, dt: number): [number, number] {
  let d = wrap(to - x); if (Math.abs(d) > 2.5 && Math.abs(v0) > 0.6 && Math.sign(d) !== Math.sign(v0)) d += Math.sign(v0) * 2 * Math.PI;
  const e = Math.exp(-w * dt), j = v0 - d * w, y = (-d + j * dt) * e; return [x + d + y, clamp((v0 - j * w * dt) * e, -11, 11)];
}

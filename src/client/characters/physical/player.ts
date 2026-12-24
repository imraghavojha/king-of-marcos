// A player's body. The animator makes the pose first; this takes it into the world, lets the body do what it has to and gives the same pose back,
// changed in place. Asleep it costs two copies. How to read the order of things: README.md.
import { BONES as ALL } from '../players/data.ts';
import { clamp, qblend, qinvmul, qmul, rotate, smooth } from '../players/maths.ts';
import { Pose as Drawn, type Rig } from '../players/skeleton.ts';
import { left, newRising, Risings } from '../motion/rise.ts';
import type { Body, Truth } from './body.ts';
import { closest, newThing, type Ground, type Thing } from './ground.ts';
import { BONES, newPose, apart, still, type Pose } from './parts.ts';
import type { Physics } from './physics.ts';

const t3 = new Float32Array(3), turn = new Float32Array(4), q0 = new Float32Array(4), q1 = new Float32Array(4), UNIT = Float32Array.of(0, 0, 0, 1);
export interface State { x: number; y: number; z: number; vx: number; vz: number; yaw: number; floored: boolean; /** Ticks the game still keeps him down. */ ticks?: number; dead: boolean; aims: number }

/** Takes in which somebody comes up from the floor. Only one was made for it and it begins on his back; two in which somebody goes down over his knees or on his side serve for the rest, backwards. */
const WAYS = [['getUp', 1, 0.62], ['deathKnees', -1, 0.6], ['deathSide', -1, 0.6]] as const, EACH = 40;
/** Seconds he may fight before he goes down, when the game has him on the floor for so many ticks: most of them, for down there nothing happens. What lifts him or sweeps him away leaves him less. */
export const struggle = (ticks: number, push: readonly number[]) => clamp((ticks / 30) * 0.7, 0.4, 1.35) * (1 - 0.6 * smooth(1.5, 3.5, push[1])) * (1 - 0.45 * smooth(4.5, 8, Math.hypot(push[0], push[2])));
const shelves = new WeakMap<Rig, Risings>();
export class PlayerBody {
  private readonly rig: Rig; readonly body: Body; readonly want: Pose = newPose();
  readonly truth: Truth = { acts: true, falls: false, dead: false, aims: 0, x: 0, z: 0, vx: 0, vz: 0 };
  /** Whether we have seen him on his feet since he last had this body; how he stood then. */
  stood = false; private over = 0; private readonly kept = new Drawn();
  /** Getting up: seconds since it began, or -1. */
  rising = -1; private rose = 0; private lift = 0; private readonly rise = newRising(); private readonly from: Pose = newPose(); private readonly clip: Pose = newPose(); private long = 1; private readonly shift = new Float32Array(3); private readonly gap = new Float32Array(BONES * 4); private scratch: Drawn; private yaw = 0; private readonly p = [0, 0, 0]; private was = false;
  constructor(physics: Physics, rig: Rig, scratch: Drawn, size = 1, mass = 80, pack = false) {
    this.rig = rig; this.body = physics.body({ rest: rig.rest, parent: rig.parent }, size, mass, pack); this.scratch = scratch;
    let shelf = shelves.get(rig); if (shelf) return; shelf = new Risings(WAYS.length * EACH); shelves.set(rig, shelf);
    for (let n = 0; n < WAYS.length; n++) { const up = rig.motion.clips[WAYS[n][0]]; if (up) for (let i = 0; i < EACH; i++) { const at = i / EACH * WAYS[n][2]; rig.sample(scratch, up, WAYS[n][1] > 0 ? at : 1 - at, 1, 0); rig.solve(scratch); shelf.add(scratch.p, n, at * up.seconds); } }
  }
  get busy() { return this.body.state !== 'off' || this.rising >= 0 || this.turning >= 0; }

  /** From however he lies on to his hands and knees, or on to his belly, whatever the animator has him in: seconds since it began, or -1. */
  turning = -1; private takes = 0.8; private toLie = 0;
  /** One movement of the whole man: he rolls about his own long axis the short way, his limbs go under him meanwhile, and he turns to where he wants to go. */
  crawl(seconds: number) { const b = this.body; this.from.p.set(b.out.p); this.from.q.set(b.out.q); b.end(); this.rising = -1; this.turning = 0; this.takes = seconds; this.over = 0; }
  /** Faster, because his player wants something of him. */
  hurry(seconds: number) { if (this.turning >= 0) this.takes = Math.min(this.takes, Math.max(seconds, this.turning + 0.2)); }
  private turned() {
    const t = clamp(this.turning / this.takes), F = this.from, W = this.want, c = this.clip, { rest, parent } = this.rig, roll = smooth(0, 0.72, t), about = smooth(0.1, 1, t), limbs = smooth(0.08, 0.85, t);
    // Where his head points, seen from above, now and then.
    const n = 5 * 3, fx = F.p[n] - F.p[0], fz = F.p[n + 2] - F.p[2], wx = W.p[n] - W.p[0], wz = W.p[n + 2] - W.p[2]; let d = Math.hypot(fx, fz) > 0.12 && Math.hypot(wx, wz) > 0.12 ? Math.atan2(wx, wz) - Math.atan2(fx, fz) : 0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 2.6 && this.toLie) d = Math.abs(d) * this.toLie; else this.toLie = Math.sign(d) || 1;
    const Y = turn; Y[0] = Y[2] = 0; Y[1] = Math.sin(d / 2); Y[3] = Math.cos(d / 2); qmul(q0, 0, Y, 0, F.q, 0); qinvmul(q1, 0, q0, 0, W.q, 0); // what is left once his head points the right way: the roll
    qblend(q1, 0, UNIT, 0, q1, 0, roll); Y[1] = Math.sin(d * about / 2); Y[3] = Math.cos(d * about / 2); qmul(q0, 0, Y, 0, F.q, 0); qmul(c.q, 0, q0, 0, q1, 0); for (let k = 0; k < 3; k++) c.p[k] = F.p[k] + (W.p[k] - F.p[k]) * about;
    for (let b = 1; b < BONES; b++) {
      const a = parent[b]; qinvmul(q0, 0, F.q, a * 4, F.q, b * 4); qinvmul(q1, 0, W.q, a * 4, W.q, b * 4); qblend(q0, 0, q0, 0, q1, 0, limbs); qmul(c.q, b * 4, c.q, a * 4, q0, 0);
      rotate(t3, 0, c.q, a * 4, rest[b * 3] - rest[a * 3], rest[b * 3 + 1] - rest[a * 3 + 1], rest[b * 3 + 2] - rest[a * 3 + 2]); for (let k = 0; k < 3; k++) c.p[b * 3 + k] = c.p[a * 3 + k] + t3[k];
    }
    // He lies on the ground, not in it. The trunk is thicker than a hand.
    let low = 9; for (let b = 0; b < BONES; b++) low = Math.min(low, c.p[b * 3 + 1] - this.p[1] - (b < 4 ? 0.1 : 0.04)); const up = low < 0 ? -low * (1 - smooth(0.8, 1, t)) : 0; for (let b = 0; b < BONES; b++) c.p[b * 3 + 1] += up;
  }

  /** The finished pose of the animator, before anything is hung on the hands. */
  before(dt: number, pose: Drawn, s: State, ground?: Ground) {
    this.p[0] = s.x; this.p[1] = s.y; this.p[2] = s.z; this.yaw = s.yaw; const t = this.truth; t.falls = s.floored || s.dead;
    // The game may let him go before he has hit the ground. As long as his player asks nothing of him he finishes his fall.
    if (t.falls) this.over = 0.75; else if (this.over > 0) { const b = this.body; this.over = this.was && s.aims < 0.3 && Math.hypot(s.vx, s.vz) < 0.6 && (b.losing || (b.state === 'down' && b.grounded < 0.3)) ? this.over - dt : 0; t.falls = this.over > 0; }
    // While he fights for his balance the animator already lies on the floor. What his body wants then is still how he stood.
    if (!t.falls) { this.kept.p.set(pose.p); this.kept.q.set(pose.q); this.stood = true; this.into(pose, this.want); } else if (this.stood && this.body.state !== 'down') this.into(this.kept, this.want); else this.into(pose, this.want); t.acts = !t.falls; t.dead = s.dead; t.aims = s.aims; t.x = s.x; t.z = s.z; t.vx = s.vx; t.vz = s.vz;
    const b = this.body;
    if (this.rising >= 0) { this.rose += dt; this.rising += dt * (Math.hypot(s.vx, s.vz) > 1 ? 1.6 : 1.15) * smooth(-0.04, 0.22, this.rose); if (t.falls) this.rising = -1; }
    // Dead on the way there: he goes down from where he is.
    if (this.turning >= 0) { this.turning += dt; if (t.falls) { this.turning = -1; this.want.p.set(this.clip.p); this.want.q.set(this.clip.q); } }
    if (b.state === 'off' && this.rising < 0 && this.turning < 0) { b.watch(this.want, dt); if (ground && !t.falls && t.aims < 0.5) b.sense(this.want, ground); }
    if (ground && !t.falls) this.runs(dt, s, ground); else this.hadX = this.hadZ = 0;
    // The game has let him go: he gets up from however he lies.
    if (this.was && !t.falls) { if (b.state === 'down' || b.losing) this.getUp(); } this.was = t.falls;
  }
  private hadX = 0; private hadZ = 0; private metAgo = 9; private readonly close: Thing[] = Array.from({ length: 6 }, newThing);
  /** Whether he has just run into something. The simulation stops him there, or lets him shoulder his way through people, and says nothing about it. */
  private runs(dt: number, s: State, ground: Ground) {
    const vx = this.hadX, vz = this.hadZ, speed = Math.hypot(vx, vz), b = this.body; this.metAgo += dt; this.hadX = s.vx; this.hadZ = s.vz; if (speed < 2 || this.metAgo < 0.7 || s.aims > 0.3 || this.rising >= 0 || this.turning >= 0 || b.state === 'down') return;
    const n = ground.near(s.x, s.y + 1, s.z, 1, this.close); let best = -1, hard = 0, nx = 0, nz = 0; const c = Math.cos(s.yaw), n_ = Math.sin(s.yaw);
    for (let i = 0; i < n; i++) {
      const t = this.close[i]; if (t.kind === 'car') continue; const w = closest(t, s.x, Math.min(s.y + 1.1, t.y + t.hy), s.z), l = Math.hypot(w.nx, w.nz); if (l < 0.3) continue; const x = w.nx / l, z = w.nz / l, into = -((vx - t.vx) * x + (vz - t.vz) * z), lost = (s.vx - vx) * x + (s.vz - vz) * z;
      if (into > hard && (t.kind === 'man' ? w.d < 0.34 && into > 2 : w.d < 0.55 && into > 2.2 && lost > into * 0.45)) { best = i; hard = into; nx = x; nz = z; }
      else if (t.kind === 'wall' && t.y + t.hy > s.y + 1.2 && into > 3 && into > speed * 0.6 && w.d - 0.32 < into * 0.15 && b.state === 'off') { b.expect(this.want, t, -(x * c - z * n_)); }
    }
    if (best < 0) return; this.metAgo = 0; const t = this.close[best]; // which shoulder comes first: the side of him the thing is on
    b.bound = true; b.meet(this.want, t, nx, nz, hard, t.kind === 'man' ? ((t.x - s.x) * c - (t.z - s.z) * n_) / 0.4 : -(nx * c - nz * n_));
  }
  /** For somebody the game knocks down without a push from anywhere. */
  floor() { if (this.body.state === 'off') this.body.collapse(this.want); }

  private up() { return this.rig.motion.clips[WAYS[this.rise.clip][0]]; }
  private getUp() {
    const b = this.body, shelf = shelves.get(this.rig); this.from.p.set(b.out.p); this.from.q.set(b.out.q); b.end(); if (!shelf?.count) return; const p = this.from.p; let floor = 1e9; for (let i = 0; i < BONES; i++) floor = Math.min(floor, p[i * 3 + 1]); shelf.find(p, Math.min(floor, this.p[1]), this.rise); this.rising = this.rose = this.lift = 0; this.long = this.up().seconds - this.rise.at;
    this.sampled(0); apart(this.gap, this.from.q, this.clip.q); for (let k = 0; k < 3; k++) this.shift[k] = p[k] - this.clip.p[k];
  }
  /** The clip in the world, turned and shifted from where he lies to where the game has him. */
  private sampled(t: number) {
    const up = this.up(), r = this.rise, s = this.scratch, u = clamp((r.at + t) / up.seconds); this.rig.sample(s, up, WAYS[r.clip][1] > 0 ? u : 1 - u, 1, 0); this.rig.solve(s, 0, BONES);
    const k = 1 - left(t, Math.min(1, this.long * 0.85)); let d = (this.yaw - r.yaw + Math.PI) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; d -= Math.PI; this.world(s, this.clip, r.yaw + d * k, r.x + (this.p[0] - r.x) * k, this.p[1], r.z + (this.p[2] - r.z) * k);
  }
  /** After the engine's step: what is drawn. */
  after(pose: Drawn) {
    if (this.turning >= 0) { this.turned(); this.back(this.clip, pose); this.body.watch(this.clip, 1 / 60); if (this.turning >= this.takes) this.turning = -1; return; }
    if (this.rising >= 0) {
      const t = this.rising, c = this.clip, w = this.want; this.sampled(t); const k = left(t, this.rise.seconds + 0.25), out = smooth(this.long - 0.55, this.long - 0.1, t); for (let i = 0; i < BONES; i++) { still(c.q, i * 4, this.gap, k); qblend(c.q, i * 4, c.q, i * 4, w.q, i * 4, out); } for (let a = 0; a < 3; a++) c.p[a] = (c.p[a] + this.shift[a] * k) * (1 - out) + w.p[a] * out;
      this.back(c, pose);
      // Nothing of him sinks into the ground on the way up.
      let low = 0.035; for (let i = 0; i < BONES; i++) low = Math.min(low, pose.p[i * 3 + 1]); this.lift += clamp(0.035 - low - this.lift, -0.012, 0.03); if (this.lift > 0.001) { c.p[1] += this.lift; pose.root[1] += this.lift; this.rig.solve(pose, 0, ALL); }
      this.body.watch(c, 1 / 60); if (t >= this.long - 0.1) this.rising = -1; return;
    }
    if (this.body.state !== 'off') this.back(this.body.out, pose);
  }
  private into(a: Drawn, o: Pose) { this.world(a, o, this.yaw, this.p[0], this.p[1], this.p[2]); }
  private world(a: Drawn, o: Pose, yaw: number, x: number, y: number, z: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), { p, q } = a; turn[1] = Math.sin(yaw / 2); turn[3] = Math.cos(yaw / 2); turn[0] = turn[2] = 0;
    for (let i = 0; i < BONES; i++) { const X = p[i * 3], Z = p[i * 3 + 2]; o.p[i * 3] = x + X * c + Z * s; o.p[i * 3 + 1] = y + p[i * 3 + 1]; o.p[i * 3 + 2] = z - X * s + Z * c; qmul(o.q, i * 4, turn, 0, q, i * 4); }
  }
  /** From the world into the animator's own frame. Fingers and the rest ride along. */
  back(o: Pose, a: Drawn) {
    const { rig } = this, yaw = this.yaw; turn[0] = turn[2] = 0; turn[1] = Math.sin(yaw / 2); turn[3] = Math.cos(yaw / 2);
    for (let i = 0; i < BONES; i++) { const p = rig.parent[i]; if (p < 0) qinvmul(a.local, 0, turn, 0, o.q, 0); else qinvmul(a.local, i * 4, o.q, p * 4, o.q, i * 4); }
    turn[1] = -turn[1]; rotate(t3, 0, turn, 0, o.p[0] - this.p[0], o.p[1] - this.p[1], o.p[2] - this.p[2]); for (let k = 0; k < 3; k++) a.root[k] = t3[k] - rig.rest[k]; rig.solve(a, 0, ALL);
  }
}

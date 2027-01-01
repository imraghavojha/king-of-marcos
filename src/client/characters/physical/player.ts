// A player's body. The animator makes the pose first; this takes it into the world, lets the body do what it has to and gives the same pose back,
// changed in place. Asleep it costs two copies. How to read the order of things: README.md.
import { B, BONES as ALL } from '../players/data.ts';
import { clamp, qblend, qinvmul, qmul, rotate, smooth } from '../players/maths.ts';
import { Pose as Drawn, type Rig } from '../players/skeleton.ts';
import { LEAD, type Body, type Truth } from './body.ts';
import { GetUp } from './getup.ts';
import { closest, newThing, type Ground, type Thing } from './ground.ts';
import { BONES, J, newPose, type Pose } from './parts.ts';
import type { Physics } from './physics.ts';
import { Rests } from './rests.ts';

const t3 = new Float32Array(3), turn = new Float32Array(4), q0 = new Float32Array(4), q1 = new Float32Array(4), UNIT = Float32Array.of(0, 0, 0, 1);
export interface State { x: number; y: number; z: number; vx: number; vz: number; /** Up or down, while the game's fall has him. */ vy?: number; yaw: number; floored: boolean; /** Ticks the game still keeps him down. */ ticks?: number; /** They run: he lies still and gets up. */ rises?: boolean; /** Can brace on landing, unless a new blow or loss of health intervenes. */ brace?: boolean; pressing?: boolean; /** Seconds holding his own rescue. */ help?: number; /** Has a long gun or a blade in his right hand. */ armed?: boolean; dead: boolean; /** The last of his health is gone, and he has not moved since. */ spent?: boolean; aims: number }

/** Metres between two middles when they meet (REACH in sim/jostle.ts), and seconds before that in which his arm comes up. */
const MEET = 0.74, AHEAD = 0.22;
/** Seconds his hips have been at rest before he gets up when his player asks nothing of him; slower than so many metres a second is at rest. */
const LIES = 0.5, RESTS = 0.35;
/** Seconds he may fight before he goes down, when the game has him on the floor for so many ticks: most of them, for down there nothing happens. What lifts him or sweeps him away leaves him less. */
export const struggle = (ticks: number, push: readonly number[]) => clamp((ticks / 30) * 0.7, 0.4, 1.35) * (1 - 0.6 * smooth(1.5, 3.5, push[1])) * (1 - 0.45 * smooth(4.5, 8, Math.hypot(push[0], push[2])));
/** Turns a bone, and what hangs on it, the shortest way from one direction to another of the same length. */
function arc(Q: Float32Array, o: number, from: ArrayLike<number>, x: number, y: number, z: number) {
  const l = Math.hypot(from[0], from[1], from[2]) * Math.hypot(x, y, z) || 1; bow[0] = (from[1] * z - from[2] * y) / l; bow[1] = (from[2] * x - from[0] * z) / l; bow[2] = (from[0] * y - from[1] * x) / l; bow[3] = 1 + (from[0] * x + from[1] * y + from[2] * z) / l;
  const m = Math.hypot(bow[0], bow[1], bow[2], bow[3]); if (m < 1e-3) return; for (let k = 0; k < 4; k++) bow[k] /= m; qmul(Q, o, bow, 0, Q, o);
}
const bow = new Float32Array(4), NOW = new Float32Array(BONES * 4);
export class PlayerBody {
  private readonly rig: Rig; readonly body: Body; readonly want: Pose = newPose();
  readonly truth: Truth = { acts: true, falls: false, dead: false, aims: 0, x: 0, z: 0, vx: 0, vz: 0 };
  /** Whether we have seen him on his feet since he last had this body; how he stood then. */
  stood = false; private over = 0; private readonly kept = new Drawn();
  /** Getting up, out of however he lies: getup.ts. */ readonly up: GetUp; private ground: Ground | null = null; private readonly from: Pose = newPose(); private readonly clip: Pose = newPose(); private yaw = 0; private readonly p = [0, 0, 0]; private was = false;
  /** Seconds since it began, or -1. */
  get rising() { return this.up.time; } set rising(t: number) { if (t < 0) this.up.time = -1; }
  constructor(physics: Physics, rig: Rig, _scratch: Drawn, size = 1, mass = 80, pack = false) { this.rig = rig; const bones = { rest: rig.rest, parent: rig.parent }; this.body = physics.body(bones, size, mass, pack); this.up = new GetUp(bones, size, true); this.rests = new Rests(bones, size); }
  /** His trunk lies or is upside down although he is on his way to his feet: the roll after a dive. */ get rolls() { rotate(t3, 0, this.want.q, 0, 0, 1, 0); return t3[1] < 0.5; }
  get busy() { return this.body.state !== 'off' || this.rising >= 0 || this.turning >= 0; }

  /** From however he lies on to his hands and knees, or on to his belly, whatever the animator has him in: seconds since it began, or -1. */
  /** How far he has turned over, 0 to 1. */ get turnDone() { return this.turning < 0 ? 1 : clamp(this.turning / this.takes); }
  turning = -1; private takes = 0.8; private toLie = 0;
  /** One movement of the whole man: arms and legs come in along him, he rolls about his own long axis the short way, low, and only then his limbs go where the animator has them. */
  crawl(seconds: number) { const b = this.body; this.from.p.set(b.out.p); this.from.q.set(b.out.q); b.end(); this.rising = -1; this.turning = this.turnAt = 0; this.takes = seconds; this.over = 0; const { parent } = this.rig; for (let i = B.clavL; i < BONES; i++) qinvmul(this.locals, i * 4, this.from.q, parent[i] * 4, this.from.q, i * 4); /* his limbs begin where they lie */ }
  /** How each bone sits on its parent in somebody who makes himself as narrow as he can: straight, his arms along his sides. */
  private slender: Float32Array | null = null; private readonly locals = new Float32Array(BONES * 4); private turnAt = -1;
  private narrow() {
    if (this.slender) return this.slender; const n = (this.slender = new Float32Array(BONES * 4)), { rest } = this.rig; for (let b = 0; b < BONES; b++) n[b * 4 + 3] = 1;
    for (const [arm, hand] of [[B.upperarmL, B.handL], [B.upperarmR, B.handR]]) { // the shortest way round that takes the arm down
      const x = rest[hand * 3] - rest[arm * 3], y = rest[hand * 3 + 1] - rest[arm * 3 + 1], z = rest[hand * 3 + 2] - rest[arm * 3 + 2], l = Math.hypot(x, y, z), side = Math.sign(x) * 0.08, tx = side, ty = -0.997, vx = x / l, vy = y / l, vz = z / l, o = arm * 4;
      n[o] = -vz * ty; n[o + 1] = vz * tx; n[o + 2] = vx * ty - vy * tx; n[o + 3] = 1 + vx * tx + vy * ty; const m = Math.hypot(n[o], n[o + 1], n[o + 2], n[o + 3]) || 1; for (let k = 0; k < 4; k++) n[o + k] /= m;
    }
    return n;
  }
  /** Faster, because his player wants something of him. */
  hurry(seconds: number) { if (this.turning >= 0) this.takes = Math.min(this.takes, Math.max(seconds, this.turning + 0.2)); }
  private turned() {
    const t = clamp(this.turning / this.takes), F = this.from, W = this.want, c = this.clip, { rest, parent } = this.rig, roll = smooth(0.14, 0.78, t), about = smooth(0.1, 1, t), limbs = smooth(0.62, 1, t), slim = smooth(0, 0.36, t), clear = 0.05 * smooth(0, 0.3, t); /* he may lie on an arm: it is not under the ground because of that */ const N = this.narrow();
    // Where his head points, seen from above, now and then.
    const n = 5 * 3, fx = F.p[n] - F.p[0], fz = F.p[n + 2] - F.p[2], wx = W.p[n] - W.p[0], wz = W.p[n + 2] - W.p[2]; let d = Math.hypot(fx, fz) > 0.12 && Math.hypot(wx, wz) > 0.12 ? Math.atan2(wx, wz) - Math.atan2(fx, fz) : 0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 2.6 && this.toLie) d = Math.abs(d) * this.toLie; else this.toLie = Math.sign(d) || 1;
    const Y = turn; Y[0] = Y[2] = 0; Y[1] = Math.sin(d / 2); Y[3] = Math.cos(d / 2); qmul(q0, 0, Y, 0, F.q, 0); qinvmul(q1, 0, q0, 0, W.q, 0); // what is left once his head points the right way: the roll
    qblend(q1, 0, UNIT, 0, q1, 0, roll); Y[1] = Math.sin(d * about / 2); Y[3] = Math.cos(d * about / 2); qmul(q0, 0, Y, 0, F.q, 0); qmul(c.q, 0, q0, 0, q1, 0);
    // Straight as a board he lies along the ground, and does not stand on it at a slant.
    { rotate(t3, 0, c.q, 0, 0, 1, 0); const l = Math.hypot(t3[0], t3[2]) || 1, tilt = Math.atan2(t3[1], l) * slim * (1 - limbs), s = Math.sin(tilt / 2); q0[0] = t3[2] / l * s; q0[1] = 0; q0[2] = -t3[0] / l * s; q0[3] = Math.cos(tilt / 2); qmul(c.q, 0, q0, 0, c.q, 0); }
    for (let k = 0; k < 3; k++) c.p[k] = F.p[k] + (W.p[k] - F.p[k]) * about;
    for (let b = 1; b < BONES; b++) {
      const a = parent[b], o = b * 3, u = a * 3; qinvmul(q0, 0, F.q, a * 4, F.q, b * 4); qinvmul(q1, 0, W.q, a * 4, W.q, b * 4); qblend(q0, 0, q0, 0, N, b * 4, slim); qblend(q0, 0, q0, 0, q1, 0, limbs);
      rotate(t3, 0, c.q, a * 4, rest[o] - rest[u], rest[o + 1] - rest[u + 1], rest[o + 2] - rest[u + 2]);
      // He lies on the ground, not in it. The trunk carries him; an arm or a leg that would go through the ground slides along it and lifts nobody.
      if (b >= B.clavL && (c.p[u + 1] + t3[1] < this.p[1] + clear) && t < 0.96) {
        // The way out is away from his trunk, or an arm that passes straight below him would whip round.
        const dy = Math.min(0, this.p[1] + clear - c.p[u + 1]), l = Math.hypot(t3[0], t3[1], t3[2]), deep = clamp((dy - t3[1]) / (0.35 * l)), hub = b < B.thighL ? B.chest * 3 : 0, ox = c.p[u] - c.p[hub], oz = c.p[u + 2] - c.p[hub + 2], ol = Math.hypot(ox, oz) || 1, x = t3[0] + ox / ol * l * 0.9 * deep, z = t3[2] + oz / ol * l * 0.9 * deep, flat = Math.hypot(x, z), side = Math.sqrt(Math.max(0, l * l - dy * dy)) / (flat || 1);
        if (flat > 0.01 && -dy < l) { arc(c.q, a * 4, t3, x * side, dy, z * side); t3[0] = x * side; t3[1] = dy; t3[2] = z * side; }
      }
      for (let k = 0; k < 3; k++) c.p[o + k] = c.p[u + k] + t3[k]; qmul(c.q, b * 4, c.q, a * 4, q0, 0);
      if (b === B.head) { let low = 9; for (let i = 0; i <= b; i++) low = Math.min(low, c.p[i * 3 + 1] - this.p[1] - 0.11); const up = low < 0 ? -low * (1 - smooth(0.8, 1, t)) : 0; for (let i = 0; i <= b; i++) c.p[i * 3 + 1] += up; }
    }
    // No limb turns faster than a tired man turns it: what it did a picture ago is still in it.
    const L = this.locals, k = this.turnAt < 0 ? 0 : Math.exp((this.turnAt - this.turning) * 45) * (1 - smooth(0.84, 1, t)); this.turnAt = this.turning;
    for (let b = B.clavL; b < BONES; b++) { qinvmul(NOW, b * 4, c.q, parent[b] * 4, c.q, b * 4); }
    for (let b = B.clavL; b < BONES; b++) { const a = parent[b], o = b * 3, u = a * 3; if (k) qblend(L, b * 4, NOW, b * 4, L, b * 4, k); else for (let i = 0; i < 4; i++) L[b * 4 + i] = NOW[b * 4 + i]; rotate(t3, 0, c.q, a * 4, rest[o] - rest[u], rest[o + 1] - rest[u + 1], rest[o + 2] - rest[u + 2]); for (let i = 0; i < 3; i++) c.p[o + i] = c.p[u + i] + t3[i]; qmul(c.q, b * 4, c.q, a * 4, L, b * 4); }
  }

  /** How he looked in the picture that has just been made, while the clips have him. */
  saw(dt: number, pose: Drawn, at: readonly number[], yaw: number) { for (let i = 0; i < 3; i++) this.p[i] = at[i]; this.yaw = yaw; this.kept.p.set(pose.p); this.kept.q.set(pose.q); this.stood = true; this.was = false; this.over = 0; this.into(pose, this.want); this.body.watch(this.want, dt); }
  /** The finished pose of the animator, before anything is hung on the hands. */
  before(dt: number, pose: Drawn, s: State, ground?: Ground) {
    this.p[0] = s.x; this.p[1] = s.y; this.p[2] = s.z; this.yaw = s.yaw; this.ground = ground ?? null; this.aims = s.aims; this.armed = !!s.armed; const t = this.truth; t.falls = s.floored || s.dead;
    { const v = Math.hypot(s.vx, s.vz); if (v !== this.goes) { this.went = this.goes; this.goes = v; } } // the game goes on every second picture
    // The game may let him go before he has hit the ground. As long as his player asks nothing of him he finishes his fall.
    { const H = this.body.out.p, l = this.lay; if (this.body.state === 'down' && dt > 0) { const v = Math.hypot(H[0] - l[0], H[1] - l[1], H[2] - l[2]) / dt; this.speed += (v - this.speed) * (1 - Math.exp(-dt * 12)); this.calm = this.speed < RESTS && this.body.grounded > 0 ? this.calm + dt : 0; } else { this.calm = 0; this.speed = 9; } l[0] = H[0]; l[1] = H[1]; l[2] = H[2]; }
    if (t.falls) this.over = 1.35; else if (this.over > 0) { const b = this.body, v = Math.hypot(s.vx, s.vz), asks = s.aims > 0.3 || (v > 0.6 && v >= this.went - 0.02); /* what is left of his fall is no wish */ this.over = this.was && !asks && (b.losing || (b.state === 'down' && this.calm < LIES)) ? this.over - dt : 0; t.falls = this.over > 0; }
    // The last part of the knockdown is on the floor. Start gathering his
    // limbs there, but leave the game in charge of when he can move again.
    // A fresh throw resets the countdown and takes over the last shown pose.
    const ticks = s.ticks ?? 0;
    const continuing = this.left > 0 && ticks <= this.left && this.rising >= 0;
    // The game counts already: against a rail or a step he lies higher, and gets up from there.
    const low = this.speed < 0.8 || this.body.out.p[1] < s.y + 0.38, // come down on his feet he has to go to the ground first
      landed = this.body.state === 'down' && s.rises && low && this.body.down > 0.5 && (this.body.grounded > 0 || this.speed < 0.8 && this.body.out.p[1] < s.y + 0.6) || this.body.state === 'down' && this.body.grounded > 0
      && this.body.out.p[1] < s.y + 0.30 && this.body.out.p[J.head * 3 + 1] < s.y + 0.52;
    const brace = (s.rises || (s.brace && ticks <= 20)) && ticks > 0 && !s.dead && !s.spent
      && (continuing || (this.was && landed));
    const help = s.help ?? 0;
    const helping = help > 0 && !s.dead && (this.helping && this.rising >= 0 || this.was && landed);
    const released = this.helping && !helping && s.spent;
    this.helping = helping;
    this.left = brace ? ticks : 0;
    if (brace || helping) { t.falls = false; this.over = 0; }
    // While he fights for his balance the animator already lies on the floor. What his body wants then is still how he stood.
    if (!t.falls) { this.kept.p.set(pose.p); this.kept.q.set(pose.q); this.stood = true; this.into(pose, this.want); } else if (this.stood && this.body.state !== 'down') this.into(this.kept, this.want); else this.into(pose, this.want); t.acts = !t.falls; t.dead = s.dead; t.spent = !!s.spent; t.aims = s.aims; t.x = s.x; t.z = s.z; t.vx = s.vx; t.vz = s.vz; t.led = ticks > 0; t.vy = s.vy ?? 0; t.y = s.y;
    const b = this.body;
    this.dt = dt; if (this.rising >= 0 && t.falls) { this.rising = -1; this.want.p.set(this.up.out.p); this.want.q.set(this.up.out.q); } // struck down again: from where he is
    // A broken hold gives the exact last pose back to gravity.
    if (released && b.state === 'off') this.floor();
    // Dead on the way there: he goes down from where he is.
    if (this.turning >= 0) { this.turning += dt; if (t.falls) { this.turning = -1; this.want.p.set(this.clip.p); this.want.q.set(this.clip.q); } }
    if (b.state === 'off' && this.rising < 0 && this.turning < 0) { b.watch(this.want, dt); if (ground && !t.falls && t.aims < 0.5) b.sense(this.want, ground); }
    if (ground && !t.falls) { this.passes(dt, s, ground); this.runs(dt, s, ground); } else this.hadX = this.hadZ = 0;
    if (this.raised) { this.raised = false; if (!t.falls && !this.busy) { this.up.begin(this.from, this.want, s.x, s.y, s.z, s.yaw, this.armed, this.ground, this.sore); this.sore = false; } }
    // The game has let him go: he gets up from however he lies.
    if (this.was && !t.falls && (b.state === 'down' || b.losing)) this.getUp(helping ? help : 0);
    this.was = t.falls;
    // The floor's own way is not his: he gets up on it, and it takes him along.
    this.ownX = t.vx; this.ownZ = t.vz; if (this.rising >= 0 && ground?.drift?.(s.x, s.y, s.z, t3)) { this.up.ride(t3[0] * dt, t3[1] * dt, t3[2] * dt); if (ticks > 0) { this.ownX -= t3[0]; this.ownZ -= t3[2]; } }
    if (this.rising >= 0) this.up.prepare(this.left, !!s.pressing, helping);
  }
  /** Seconds he has lain still, and how fast his hips go. */ private calm = 0; private speed = 9; private went = 0; private goes = 0; private readonly lay = [0, 0, 0];
  private helping = false; private ownX = 0; private ownZ = 0;
  private left = 0;
  private dt = 1 / 60; private aims = 0; private armed = false;
  private manAgo = 9;
  /** The game says he has run into somebody: what the body found out by itself about the same moment does not count twice. */
  touched() { this.metAgo = 0; this.body.touches(); }
  /** Somebody is in his way and he will be there in a fifth of a second, or he slips past somebody at a walk. */
  private passes(dt: number, s: State, ground: Ground) {
    this.manAgo += dt; const speed = Math.hypot(s.vx, s.vz), b = this.body; if (speed < 0.7 || this.manAgo < 0.55 || s.aims > 0.3 || this.rising >= 0 || this.turning >= 0 || b.state === 'down') return;
    const c = Math.cos(s.yaw), n_ = Math.sin(s.yaw), n = ground.near(s.x, s.y + 1, s.z, speed > 2 ? 1.9 : 0.6, this.close); let best = -1, soon = AHEAD, how: 1 | 2 = 1, side = 0;
    for (let i = 0; i < n; i++) {
      const t = this.close[i]; if (t.kind !== 'man') continue; const dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz) || 0.01, on = ((s.vx - t.vx) * dx + (s.vz - t.vz) * dz) / d, right = (dx * c - dz * n_) / d, past = Math.abs(dx * s.vz - dz * s.vx) / speed;
      if (speed > 2 && on > 1.5 && past < 0.6 && d < MEET + on * AHEAD) { const when = Math.max(0, d - MEET) / on; if (when < soon) { soon = when; best = i; how = 1; side = Math.abs(right) < 0.12 ? (s.armed ? -1 : 1) : right; } }
      else if (best < 0 && speed < 2.6 && d < 0.8 && Math.abs(right) > 0.45 && on > -0.4 * speed && !(s.armed && right > 0)) { best = i; how = 2; side = right; }
    }
    if (best >= 0 && b.sees(this.want, this.close[best], side, how)) this.manAgo = 0;
  }
  private hadX = 0; private hadZ = 0; private metAgo = 9; private readonly close: Thing[] = Array.from({ length: 6 }, newThing);
  /** Whether he has just run into something. The simulation stops him there, or lets him shoulder his way through people, and says nothing about it. */
  private runs(dt: number, s: State, ground: Ground) {
    const vx = this.hadX, vz = this.hadZ, speed = Math.hypot(vx, vz), b = this.body; this.metAgo += dt; this.hadX = s.vx; this.hadZ = s.vz; if (speed < 2 || this.metAgo < 0.7 || s.aims > 0.3 || this.rising >= 0 || this.turning >= 0 || b.state === 'down') return;
    const n = ground.near(s.x, s.y + 1, s.z, 0.6 + speed * LEAD, this.close); let best = -1, hard = 0, nx = 0, nz = 0; const c = Math.cos(s.yaw), n_ = Math.sin(s.yaw);
    for (let i = 0; i < n; i++) {
      const t = this.close[i]; if (t.kind === 'car') continue; const w = closest(t, s.x, Math.min(s.y + 1.1, t.y + t.hy), s.z), l = Math.hypot(w.nx, w.nz); if (l < 0.3) continue; const x = w.nx / l, z = w.nz / l, into = -((vx - t.vx) * x + (vz - t.vz) * z), lost = (s.vx - vx) * x + (s.vz - vz) * z;
      if (into > hard && (t.kind === 'man' ? w.d < 0.34 && into > 2 : w.d < 0.55 && into > 2.2 && lost > into * 0.45)) { best = i; hard = into; nx = x; nz = z; }
      else if (t.kind === 'wall' && t.y + t.hy > s.y + 1.2 && into > 2.2 && into > speed * 0.6 && w.d - 0.32 < into * LEAD && b.state === 'off') { b.expect(this.want, t, -(x * c - z * n_)); }
    }
    if (best < 0) return; this.metAgo = 0; const t = this.close[best]; // which shoulder comes first: the side of him the thing is on
    b.bound = true; b.meet(this.want, t, nx, nz, hard, t.kind === 'man' ? ((t.x - s.x) * c - (t.z - s.z) * n_) / 0.4 : -(nx * c - nz * n_));
  }
  /** For somebody the game knocks down without a push from anywhere. */
  floor() { if (this.body.state === 'off') this.body.collapse(this.want); }

  /** He helps himself up with nothing left in him, or a friend has raised him, from how he was drawn last: he crawled, or was on his way to it. */
  raise(sore: boolean) { this.sore = sore; if (this.body.state !== 'off' || this.rising >= 0) return; if (this.turning >= 0) { this.from.p.set(this.clip.p); this.from.q.set(this.clip.q); this.turning = -1; } else if (this.stood) this.into(this.kept, this.from); else return; this.raised = true; }
  private raised = false; private sore = false;
  private getUp(help: number) { const b = this.body, [x, y, z] = this.p; this.from.p.set(b.out.p); this.from.q.set(b.out.q); const rail = help ? undefined : b.railYaw; b.end(); this.up.begin(this.from, this.want, x, y, z, this.yaw, this.armed, this.ground, this.sore || help > 0, help, rail); this.sore = false; }
  /** After the engine's step: what is drawn. */
  after(pose: Drawn) {
    if (this.turning >= 0) { this.turned(); this.back(this.clip, pose); this.body.watch(this.clip, this.dt); if (this.turning >= this.takes) this.turning = -1; return; }
    if (this.rising >= 0) { const [x, y, z] = this.p; this.up.step(this.dt, this.want, x, y, z, this.yaw, this.ownX, this.ownZ, this.aims); this.back(this.up.out, pose); this.body.watch(this.up.out, this.dt); return; }
    if (this.body.state !== 'off') this.back(this.body.out, pose);
  }
  /** Nothing of him is inside of what he lies on, whoever made the pose: rests.ts. True when it changed something. */
  readonly rests: Rests; private readonly laid: Pose = newPose();
  bed(dt: number, pose: Drawn, x: number, y: number, z: number, yaw: number, ground: Ground, lies: boolean, still: boolean) {
    if (!lies && !this.rests.on) return false; this.p[0] = x; this.p[1] = y; this.p[2] = z; this.yaw = yaw; this.into(pose, this.laid); if (!this.rests.step(dt, this.laid, ground, lies, still, y, x, z)) return false; this.back(this.laid, pose); return true;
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

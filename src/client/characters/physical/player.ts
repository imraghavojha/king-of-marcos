// A player's body. The animator makes the pose first; this takes it into the world, lets the body do what it has to and gives the same pose back,
// changed in place. Asleep it costs two copies. How to read the order of things: README.md.
import { B, BONES as ALL } from '../players/data.ts';
import { clamp, qblend, qinvmul, qmul, rotate, smooth } from '../players/maths.ts';
import type { Pose as Drawn, Rig } from '../players/skeleton.ts';
import { left, newRising, Risings } from '../motion/rise.ts';
import type { Body, Truth } from './body.ts';
import type { Ground } from './ground.ts';
import { BONES, newPose, type Pose } from './parts.ts';
import type { Physics } from './physics.ts';

const t3 = new Float32Array(3), turn = new Float32Array(4);
export interface State { x: number; y: number; z: number; vx: number; vz: number; yaw: number; floored: boolean; dead: boolean; aims: number }

/** A blend that never changes the way round it goes, for turns of nearly half a circle. */
function steady(q: Float32Array, o: number, to: Float32Array, a: number, k: number) { let l = 0; for (let n = 0; n < 4; n++) { q[o + n] = q[o + n] * (1 - k) + to[a + n] * k; l += q[o + n] ** 2; } l = 1 / Math.sqrt(l || 1); for (let n = 0; n < 4; n++) q[o + n] *= l; }
const shelves = new WeakMap<Rig, Risings>();
export class PlayerBody {
  private readonly rig: Rig; readonly body: Body; readonly want: Pose = newPose();
  readonly truth: Truth = { acts: true, falls: false, dead: false, aims: 0, x: 0, z: 0, vx: 0, vz: 0 };
  /** Getting up: seconds since it began, or -1. */
  rising = -1; private readonly rise = newRising(); private readonly from: Pose = newPose(); private readonly clip: Pose = newPose(); private long = 1; private readonly shift = new Float32Array(3); private readonly lastQ = new Float32Array(BONES * 4); private scratch: Drawn; private yaw = 0; private readonly p = [0, 0, 0]; private was = false;
  constructor(physics: Physics, rig: Rig, scratch: Drawn, size = 1, mass = 80, pack = false) {
    this.rig = rig; this.body = physics.body({ rest: rig.rest, parent: rig.parent }, size, mass, pack); this.scratch = scratch;
    let shelf = shelves.get(rig); const up = rig.motion.clips.getUp;
    if (!shelf && up) { shelf = new Risings(48); for (let i = 0; i < 48; i++) { const at = i / 48 * 0.62; rig.sample(scratch, up, at, 1, 0); rig.solve(scratch); shelf.add(scratch.p, 0, at * up.seconds); } shelves.set(rig, shelf); }
  }
  get busy() { return this.body.state !== 'off' || this.rising >= 0; }

  /** The finished pose of the animator, before anything is hung on the hands. */
  before(dt: number, pose: Drawn, s: State) {
    this.p[0] = s.x; this.p[1] = s.y; this.p[2] = s.z; this.yaw = s.yaw; this.into(pose, this.want); const t = this.truth; t.falls = s.floored || s.dead; t.acts = !t.falls; t.dead = s.dead; t.aims = s.aims; t.x = s.x; t.z = s.z; t.vx = s.vx; t.vz = s.vz;
    const b = this.body;
    if (this.rising >= 0) { this.rising += dt * (Math.hypot(s.vx, s.vz) > 1 ? 1.6 : 1.15); if (t.falls) this.rising = -1; }
    if (b.state === 'off' && this.rising < 0) b.watch(this.want, dt);
    // The game has let him go: he gets up from however he lies.
    if (this.was && !t.falls) { if (b.state === 'down') this.getUp(); } this.was = t.falls;
  }
  /** For somebody the game knocks down without a push from anywhere. */
  floor() { if (this.body.state === 'off') this.body.collapse(this.want); }

  private getUp() {
    const b = this.body, up = this.rig.motion.clips.getUp, shelf = shelves.get(this.rig); this.from.p.set(b.out.p); this.from.q.set(b.out.q); b.end(); if (!up || !shelf) return; const p = this.from.p; let floor = 1e9; for (let i = 0; i < BONES; i++) floor = Math.min(floor, p[i * 3 + 1]); shelf.find(p, Math.min(floor, this.p[1]), this.rise); this.rising = 0; this.long = up.seconds - this.rise.at;
    this.sampled(0); this.lastQ.set(this.clip.q); for (let i = 0; i < BONES * 4; i += 4) { const q = this.from.q, l = this.lastQ; if (q[i] * l[i] + q[i + 1] * l[i + 1] + q[i + 2] * l[i + 2] + q[i + 3] * l[i + 3] < 0) for (let n = 0; n < 4; n++) q[i + n] *= -1; } for (let k = 0; k < 3; k++) this.shift[k] = p[k] - this.clip.p[k];
  }
  /** The clip in the world, turned and shifted from where he lies to where the game has him. */
  private sampled(t: number) {
    const up = this.rig.motion.clips.getUp, r = this.rise, s = this.scratch; this.rig.sample(s, up, clamp((r.at + t) / up.seconds), 1, 0); this.rig.solve(s, 0, BONES);
    const k = 1 - left(t, this.long * 0.85); let d = (this.yaw - r.yaw + Math.PI) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; d -= Math.PI; this.world(s, this.clip, r.yaw + d * k, r.x + (this.p[0] - r.x) * k, this.p[1], r.z + (this.p[2] - r.z) * k);
  }
  /** After the engine's step: what is drawn. */
  after(pose: Drawn) {
    if (this.rising >= 0) {
      const t = this.rising, c = this.clip, w = this.want; this.sampled(t); const k = left(t, this.rise.seconds + 0.25), out = smooth(this.long - 0.55, this.long - 0.1, t); for (let i = 0; i < BONES; i++) { const o = i * 4, q = c.q, l = this.lastQ; if (q[o] * l[o] + q[o + 1] * l[o + 1] + q[o + 2] * l[o + 2] + q[o + 3] * l[o + 3] < 0) for (let n = 0; n < 4; n++) q[o + n] *= -1; l.set(q.subarray(o, o + 4), o); steady(q, o, this.from.q, o, k); qblend(c.q, i * 4, c.q, i * 4, w.q, i * 4, out); } for (let a = 0; a < 3; a++) c.p[a] = (c.p[a] + this.shift[a] * k) * (1 - out) + w.p[a] * out;
      this.back(c, pose); this.body.watch(c, 1 / 60); if (t >= this.long - 0.1) this.rising = -1; return;
    }
    if (this.body.state !== 'off') this.back(this.body.out, pose);
  }
  private into(a: Drawn, o: Pose) { this.world(a, o, this.yaw, this.p[0], this.p[1], this.p[2]); }
  private world(a: Drawn, o: Pose, yaw: number, x: number, y: number, z: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), { p, q } = a; turn[1] = Math.sin(yaw / 2); turn[3] = Math.cos(yaw / 2); turn[0] = turn[2] = 0;
    for (let i = 0; i < BONES; i++) { const X = p[i * 3], Z = p[i * 3 + 2]; o.p[i * 3] = x + X * c + Z * s; o.p[i * 3 + 1] = y + p[i * 3 + 1]; o.p[i * 3 + 2] = z - X * s + Z * c; qmul(o.q, i * 4, turn, 0, q, i * 4); }
  }
  /** From the world into the animator's own frame. Fingers and the rest ride along. */
  private back(o: Pose, a: Drawn) {
    const { rig } = this, yaw = this.yaw; turn[0] = turn[2] = 0; turn[1] = Math.sin(yaw / 2); turn[3] = Math.cos(yaw / 2);
    for (let i = 0; i < BONES; i++) { const p = rig.parent[i]; if (p < 0) qinvmul(a.local, 0, turn, 0, o.q, 0); else qinvmul(a.local, i * 4, o.q, p * 4, o.q, i * 4); }
    turn[1] = -turn[1]; rotate(t3, 0, turn, 0, o.p[0] - this.p[0], o.p[1] - this.p[1], o.p[2] - this.p[2]); for (let k = 0; k < 3; k++) a.root[k] = t3[k] - rig.rest[k]; rig.solve(a, 0, ALL);
  }
}
void B;

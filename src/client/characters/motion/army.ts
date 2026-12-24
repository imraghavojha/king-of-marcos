// Between march.ts of the army and crowd.ts: one small object per man who is near. No three.js, no reading of clocks, nothing allocated after the first
// frame in which he is near. It is told what march.ts knows anyway and writes words of his command.
import { Balance } from './balance.ts';
import { CLIMB, COS, feetOf, HIPS, LOCK, MAN, O, ORDER, OUT, SIN, SLACK, stepMan, track, TURNING, type Track } from './crowd.ts';
import type { Ground } from './feet.ts';
import { half } from './half.ts';
import { Heft } from './heft.ts';
import { legsPlanted } from './legs.ts';
import { rotate, qmul } from '../players/maths.ts';

/** What this needs of a clip and of the packed clips. */
export interface Steps { start: number; count: number; loop: boolean; stride: number; seconds: number }
export interface Packed { frames: Uint32Array; skeletons: { parents: number[]; rest: Float32Array }[] }
const tracks = new WeakMap<object, Track>(), bones = new Float32Array(16), at = new Float32Array(12), way = new Float32Array(3);
/** Feet of a clip, read once from its frames: hips, thigh, calf, foot and toe of each side. */
export function trackOf(data: Packed, clip: Steps): Track {
  let t = tracks.get(clip); if (t) return t; const { rest } = data.skeletons[0], raw = new Int16Array(data.frames.buffer, data.frames.byteOffset, data.frames.length * 2), pos = new Float32Array(data.frames.buffer, data.frames.byteOffset, data.frames.length);
  tracks.set(clip, (t = track((phase, foot, out) => {
    const f = clip.loop ? phase * clip.count : phase * (clip.count - 1), a = f | 0, b = a + 1 < clip.count ? a + 1 : clip.loop ? 0 : a, k = f - a, A = (clip.start + a) * 128, B = (clip.start + b) * 128;
    const local = (bone: number, o: number) => { let l = 0, d = 0; for (let i = 0; i < 4; i++) d += raw[A + bone * 4 + i] * raw[B + bone * 4 + i]; for (let i = 0; i < 4; i++) { const v = raw[A + bone * 4 + i] * (1 - k) + raw[B + bone * 4 + i] * (d < 0 ? -k : k); bones[o + i] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) bones[o + i] /= l; };
    local(0, 0); for (let i = 0; i < 3; i++) out[i] = rest[i] + pos[A / 2 + 60 + i] * (1 - k) + pos[B / 2 + 60 + i] * k;
    let from = 0; for (let n = 0; n < 4; n++) { const bone = (foot ? 24 : 20) + n; rotate(way, 0, bones, 0, rest[bone * 3] - rest[from * 3], rest[bone * 3 + 1] - rest[from * 3 + 1], rest[bone * 3 + 2] - rest[from * 3 + 2]); for (let i = 0; i < 3; i++) out[i] += way[i]; local(bone, 4); qmul(bones, 0, bones, 0, bones, 4); from = bone; }
    out[1] -= rest[(foot ? 27 : 23) * 3 + 1];
  }, clip.stride))); return t;
}

/** What a man is told in this frame. Nobody needs it afterwards, so all share it. */
const orders = new Float32Array(ORDER);
/** The numbers of 64 men lie next to each other, his own and then what comes out: the processor reads them in one go. A block goes when its last man does. */
const EACH = MAN + OUT, BLOCK = 64; let block = new Float32Array(0), bits = new Uint32Array(0), taken = BLOCK;

export class Tread {
  private all: Float32Array; private raw: Uint32Array; private m: number; readonly men: Float32Array; readonly out: Float32Array; readonly orders = orders;
  constructor() { if (taken === BLOCK) { block = new Float32Array(EACH * BLOCK); bits = new Uint32Array(block.buffer); taken = 0; } this.all = block; this.raw = bits; this.m = taken++ * EACH; this.men = block.subarray(this.m, this.m + MAN); this.out = block.subarray(this.m + MAN, this.m + EACH); } readonly balance = new Balance(0.25); readonly heft = new Heft();
  /** He is near and his feet are placed. */
  on = false; private wroteX = 0; private wroteZ = 0;
  /** Radians forward and to the right that blows, starts and stops bend his back. */ forward = 0; right = 0;
  /** The clips he had last and what they say about feet: looked up once, not in every frame. */ private body: Steps | null = null; private old: Steps | null = null; private bodyTrack!: Track; private oldTrack!: Track;
  /** Where he was, and for how many frames he need not be looked at again, because he stands and nothing about him moves. */ private x = 0; private y = 0; private z = 0; private rest = 0;
  /** Far away he is worked out in every second picture. Time and way since the last one, whose turn it is, and how fast each foot went then: x, height and z in his own frame, per second, and after them where they were. */ private owed = 0; private odd = false; private yaw = 0; private size = 1; private went = new Float32Array(12); private steady = false; private reads = false;
  forget() { this.men.fill(0); this.balance.reset(); this.heft.reset(); this.wroteX = this.wroteZ = this.forward = this.right = this.rest = this.owed = 0; this.odd = (this.m & EACH) !== 0; this.steady = this.reads = this.on = false; }
  /**
   * One frame. `push` is what march.ts calls stagger: a blow adds to it all at once, which moved the whole man up to 25 cm between two frames.
   * Here the same number becomes a speed, and the balance answers. What is shown comes back in the same place for the next blow and for a fall.
   */
  step(data: Packed, body: Steps, old: Steps, mix: number, cycle: number, oldCycle: number, x: number, y: number, z: number, yaw: number, vx: number, vz: number, size: number, own: boolean, push: { staggerX: number; staggerZ: number }, dt: number, fresh: boolean, ground: Ground, far = false) {
    if (fresh || !this.on) this.forget(); this.on = true; const o = orders, b = this.balance, dx = push.staggerX - this.wroteX, dz = push.staggerZ - this.wroteZ;
    if (this.rest > 0) {
      // Most of an army stands. Until he moves, is pushed, or looks too far round, only his back turns.
      const off = yaw - this.all[this.m + MAN + 11], twist = off - Math.PI * 2 * Math.floor(off / (Math.PI * 2) + 0.5); this.rest--;
      if (x === this.x && z === this.z && y === this.y && vx === 0 && vz === 0 && own && dx === 0 && dz === 0 && body === this.body && Math.abs(twist) < SLACK) { this.all[this.m + MAN + 12] = twist; return; } this.rest = 0;
    }
    if (far && (this.odd = !this.odd) && this.steady && own && mix >= 1 && dx === 0 && dz === 0 && body === this.body && size === this.size && Math.abs(yaw - this.yaw) < 0.004) {
      // The body has moved and the feet on the floor have not: that is exact. A foot in the air goes on as it went.
      const m = this.all, i = this.m, e = i + MAN, part = 1 / size, mx = x - this.x, mz = z - this.z, c = m[i + COS], s = m[i + SIN], rx = (mx * c - mz * s) * part, rz = (mx * s + mz * c) * part, ry = (y - this.y) * part, w = this.went;
      if (mx * mx + mz * mz < 0.09) { for (let n = 0; n < 2; n++) { const a = e + n * 4, k = n * 3; if (m[i + n * 16 + 12] >= 1) { m[a] -= rx; m[a + 1] -= rz; m[a + 2] -= ry; } else { m[a] += w[k] * dt; m[a + 2] = Math.max(m[a + 2] + w[k + 1] * dt, m[a + 2] - m[e + 13 + n]); m[a + 1] += w[k + 2] * dt; } } m[e + 10] -= ry; this.x = x; this.y = y; this.z = z; this.owed += dt; return; }
    }
    dt = Math.min(dt + this.owed, 0.1); this.owed = 0;
    if (dx !== 0 || dz !== 0) { const slack = Math.sqrt(this.wroteX * this.wroteX + this.wroteZ * this.wroteZ) * 6 * dt + 0.004; if (dx * dx + dz * dz > slack * slack) b.push(dx * 5, dz * 5); } b.step(dt); push.staggerX = this.wroteX = b.x; push.staggerZ = this.wroteZ = b.z;
    if (body !== this.body) { this.body = body; this.bodyTrack = trackOf(data, body); } if (mix < 1 && old !== this.old) { this.old = old; this.oldTrack = trackOf(data, old); }
    const speed = Math.sqrt(vx * vx + vz * vz), goes = body.stride ? body : old.stride && mix < 0.5 ? old : body; feetOf(goes === body ? this.bodyTrack : this.oldTrack, goes === body ? cycle : oldCycle, goes.loop, o, 0);
    if (mix < 1) { const rest = goes === body ? old : body; for (let i = 0; i < 6; i++) at[i] = o[O.clip + i]; const p = o[O.phase], a = o[O.down], c = o[O.down + 1], d = o[O.down + 2], e = o[O.down + 3], w = goes === body ? mix : 1 - mix; feetOf(rest === body ? this.bodyTrack : this.oldTrack, goes === body ? oldCycle : cycle, rest.loop, o, 0); for (let i = 0; i < 6; i++) o[O.clip + i] = at[i] * w + o[O.clip + i] * (1 - w); o[O.phase] = p; o[O.down] = a; o[O.down + 1] = c; o[O.down + 2] = d; o[O.down + 3] = e; }
    // Backwards the clip runs forwards and the sum of the way runs with it: the planner only needs the time of one round.
    o[O.x] = x; o[O.y] = y; o[O.z] = z; o[O.yaw] = yaw; o[O.vx] = vx; o[O.vz] = vz; o[O.size] = size; o[O.lock] = own ? 1 : 0; o[O.cycle] = goes.stride ? Math.min(2.4, (Math.abs(goes.stride) * size) / Math.max(speed, 0.3)) : goes.seconds; o[O.push] = b.x; o[O.push + 1] = b.z; o[O.pushed] = b.vx; o[O.pushed + 1] = b.vz;
    const m = this.all, i = this.m, hips = stepMan(m, i, o, 0, m, i + MAN, dt, ground); this.heft.step(dt, vx, vz, hips); this.forward = this.heft.pitch; this.right = this.heft.roll;
    if (b.tipX !== 0 || b.tipZ !== 0) { const c = Math.cos(hips), s = Math.sin(hips); this.forward -= b.tipX * s + b.tipZ * c; this.right += b.tipX * c - b.tipZ * s; }
    const e = i + MAN; const knew = this.reads; this.reads = far; this.steady = far && knew && b.still && m[i + LOCK] > 0.999; this.yaw = yaw; this.size = size;
    if (far) { const w = this.went, k = 1 / Math.max(dt, 0.001); for (let n = 0; n < 2; n++) { const a = e + n * 4, j = n * 3, hx = m[a], hy = m[a + 2], hz = m[a + 1]; w[j] = (hx - w[j + 6]) * k; w[j + 1] = (hy - w[j + 7]) * k; w[j + 2] = (hz - w[j + 8]) * k; w[j + 6] = hx; w[j + 7] = hy; w[j + 8] = hz; } }
    this.x = x; this.y = y; this.z = z; if (speed === 0 && own && mix >= 1 && b.still && m[i + 12] >= 1 && m[i + 28] >= 1 && m[i + TURNING] === 0 && m[i + LOCK] > 0.999 && Math.abs(m[i + CLIMB]) < 0.001 && Math.abs(this.forward) + Math.abs(this.right) < 0.0005) this.rest = 8;
  }
  get hips() { return this.out[11]; }
  /** Yaw of the chest against the hips: what the back has to turn so that he still looks and strikes where the snapshot says. */
  get twist() { return this.out[12]; }
  /** The eight words for `legsShader`, two half floats each. The third argument is of no use any more. */
  words(a: Uint32Array, w: number, _half2?: unknown) { const r = this.raw, o = this.m + MAN; for (let i = 0; i < 5; i++) a[w + i] = half(r[o + i * 2]) | (half(r[o + i * 2 + 1]) << 16); a[w + 5] = half(r[o + 10]) | (half(r[o + 12]) << 16); a[w + 6] = half(r[o + 13]) | (half(r[o + 14]) << 16); a[w + 7] = half(r[o + 15]) | 0x3c000000; }
}

interface V { x: number; y: number; z: number } interface Q extends V { w: number }
const P = new Float32Array(84), G = new Float32Array(112), turn = new Float32Array(4), back = new Float32Array(4), root = new Float32Array(3), flat = new WeakMap<object, Float32Array>();
/** The same legs for the CPU skeleton of rig.ts, so that a man who falls begins to fall in the pose that was on the screen. `p` and `q` are in the world. */
export function rigLegs(p: V[], q: Q[], rest: V[], tread: Tread, x: number, y: number, z: number, size: number) {
  let r = flat.get(rest); if (!r) { r = new Float32Array(84); for (let i = 0; i < 28; i++) r.set([rest[i].x, rest[i].y, rest[i].z], i * 3); flat.set(rest, r); } const h = tread.hips / 2; turn[0] = turn[2] = back[0] = back[2] = 0; turn[1] = Math.sin(h); turn[3] = back[3] = Math.cos(h); back[1] = -turn[1];
  for (let i = 0; i < 28; i++) { rotate(root, 0, back, 0, (p[i].x - x) / size, (p[i].y - y) / size, (p[i].z - z) / size); P.set(root, i * 3); G[i * 4] = q[i].x; G[i * 4 + 1] = q[i].y; G[i * 4 + 2] = q[i].z; G[i * 4 + 3] = q[i].w; qmul(G, i * 4, back, 0, G, i * 4); }
  const before = P[1]; legsPlanted(P, G, r, tread.out, 0); const drop = (P[1] - before) * size;
  for (let i = 0; i < p.length; i++) if (i < 20 || i > 27) p[i].y += drop; else { rotate(root, 0, turn, 0, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); p[i].x = x + root[0] * size; p[i].y = y + root[1] * size; p[i].z = z + root[2] * size; qmul(G, i * 4, turn, 0, G, i * 4); q[i].x = G[i * 4]; q[i].y = G[i * 4 + 1]; q[i].z = G[i * 4 + 2]; q[i].w = G[i * 4 + 3]; }
}

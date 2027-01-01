// Between march.ts of the army and crowd.ts: one small object per man who is near. No three.js, no reading of clocks, nothing allocated after the first
// frame in which he is near. It is told what march.ts knows anyway and writes words of his command.
import { Deck } from './deck.ts';
import { Balance } from './balance.ts';
import { CLIMB, COS, feetOf, HIP, hipOf, HIPS, LOCK, MAN, O, ORDER, OUT, SIN, SLACK, stepMan, track, TURNING, type Track } from './crowd.ts';
import type { Ground } from './feet.ts';
import { half } from './half.ts';
import { Heft } from './heft.ts';
import { legsPlanted } from './legs.ts';
import { on } from './switch.ts';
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
    local(0, 0); for (let i = 0; i < 3; i++) out[i] = rest[i] + pos[A / 2 + 60 + i] * (1 - k) + pos[B / 2 + 60 + i] * k; const high = out[1];
    let from = 0; for (let n = 0; n < 4; n++) { const bone = (foot ? 24 : 20) + n; rotate(way, 0, bones, 0, rest[bone * 3] - rest[from * 3], rest[bone * 3 + 1] - rest[from * 3 + 1], rest[bone * 3 + 2] - rest[from * 3 + 2]); for (let i = 0; i < 3; i++) out[i] += way[i]; local(bone, 4); qmul(bones, 0, bones, 0, bones, 4); from = bone; }
    out[1] -= rest[(foot ? 27 : 23) * 3 + 1]; out[3] = high;
  }, clip.stride))); return t;
}

/** What march.ts knows of blows and bends: how far he is pushed aside, and how far he leans into a turn. */
export interface Shoved { staggerX: number; staggerZ: number; turn: number }
/** What a man is told in this frame. Nobody needs it afterwards, so all share it. */
const orders = new Float32Array(ORDER);
/** The numbers of 64 men lie next to each other, his own and then what comes out: the processor reads them in one go. A block goes when its last man does. */
const EACH = MAN + OUT, BLOCK = 64; let block = new Float32Array(0), bits = new Uint32Array(0), taken = BLOCK;

export class Tread {
  private all: Float32Array; private raw: Uint32Array; private m: number; readonly men: Float32Array; readonly out: Float32Array; readonly orders = orders;
  constructor() { if (taken === BLOCK) { block = new Float32Array(EACH * BLOCK); bits = new Uint32Array(block.buffer); taken = 0; } this.all = block; this.raw = bits; this.m = taken++ * EACH; this.men = block.subarray(this.m, this.m + MAN); this.out = block.subarray(this.m + MAN, this.m + EACH); } readonly balance = new Balance(0.25); readonly heft = new Heft();
  /** He is near and his feet are placed. */
  planted = false; on = false; /** He strikes while he goes: his feet are those of a walk or a run, this far through it, and this much, 0 to 1: they come and go within a seventh of a second. */ strides = false; way = 0; under = 0; walks: Steps | null = null; private walksOf: Steps | null = null; private walksTrack!: Track; private wroteX = 0; private wroteZ = 0;
  /** Radians forward and to the right that blows, starts and stops bend his back. */ forward = 0; right = 0;
  /** The clips he had last and what they say about feet: looked up once, not in every frame. */ private body: Steps | null = null; private old: Steps | null = null; private bodyTrack!: Track; private oldTrack!: Track;
  /** Where he was, and for how many frames he need not be looked at again, because he stands and nothing about him moves. */ private x = 0; private y = 0; private z = 0; private rest = 0;

  forget() { this.men.fill(0); this.balance.reset(); this.heft.reset(); this.wroteX = this.wroteZ = this.forward = this.right = this.rest = this.under = 0; this.on = this.strides = false; }
  /**
   * One frame. `push` is what march.ts calls stagger: a blow adds to it all at once, which moved the whole man up to 25 cm between two frames.
   * Here the same number becomes a speed, and the balance answers. What is shown comes back in the same place for the next blow and for a fall.
   */
  step(data: Packed, body: Steps, old: Steps, mix: number, cycle: number, oldCycle: number, x: number, y: number, z: number, yaw: number, vx: number, vz: number, size: number, own: boolean, push: Shoved, dt: number, fresh: boolean, ground: Ground, plant = on.ranks) {
    if (fresh || !this.on || this.planted !== plant) this.forget(); this.on = true; this.planted = plant; const o = orders, b = this.balance, dx = push.staggerX - this.wroteX, dz = push.staggerZ - this.wroteZ;
    if (this.rest > 0) {
      // Most of an army stands. Until he moves, is pushed, or looks too far round, only his back turns.
      const off = yaw - this.all[this.m + MAN + 11], twist = off - Math.PI * 2 * Math.floor(off / (Math.PI * 2) + 0.5); this.rest--;
      if (x === this.x && z === this.z && y === this.y && vx === 0 && vz === 0 && own && dx === 0 && dz === 0 && body === this.body && Math.abs(twist) < SLACK) { this.all[this.m + MAN + 12] = twist; return; } this.rest = 0;
    }
    if (!on.weight) { this.wroteX = push.staggerX; this.wroteZ = push.staggerZ; this.right = push.turn; } else if (dx !== 0 || dz !== 0) { const slack = Math.sqrt(this.wroteX * this.wroteX + this.wroteZ * this.wroteZ) * 6 * dt + 0.004; if (dx * dx + dz * dz > slack * slack) b.push(dx * 5, dz * 5); } if (on.weight) { b.step(dt); push.staggerX = this.wroteX = b.x; push.staggerZ = this.wroteZ = b.z; }
    // Weight alone needs no word of the shader: he leans and sways, and his feet are those of the clip.
    if (!plant) { this.out[11] = yaw; this.out[12] = 0; this.heavy(dt, vx, vz, yaw); return; }
    if (body !== this.body) { this.body = body; this.bodyTrack = trackOf(data, body); } if (mix < 1 && old !== this.old) { this.old = old; this.oldTrack = trackOf(data, old); }
    const speed = Math.sqrt(vx * vx + vz * vz), goes = body.stride ? body : old.stride && mix < 0.5 ? old : body; feetOf(goes === body ? this.bodyTrack : this.oldTrack, goes === body ? cycle : oldCycle, goes.loop, o, 0);
    if (mix < 1) { const rest = goes === body ? old : body; for (let i = 0; i < 6; i++) at[i] = o[O.clip + i]; const p = o[O.phase], a = o[O.down], c = o[O.down + 1], d = o[O.down + 2], e = o[O.down + 3], w = goes === body ? mix : 1 - mix; feetOf(rest === body ? this.bodyTrack : this.oldTrack, goes === body ? oldCycle : cycle, rest.loop, o, 0); for (let i = 0; i < 6; i++) o[O.clip + i] = at[i] * w + o[O.clip + i] * (1 - w); o[O.phase] = p; o[O.down] = a; o[O.down + 1] = c; o[O.down + 2] = d; o[O.down + 3] = e; }
    const walks = this.under > 0 ? this.walks : null, half = this.under * this.under * (3 - 2 * this.under), steps = walks && half > 0.5 ? walks : goes;
    if (walks) {
      if (walks !== this.walksOf) { this.walksOf = walks; this.walksTrack = trackOf(data, walks); } for (let i = 0; i < 6; i++) at[i] = o[O.clip + i]; const p = o[O.phase], a = o[O.down], c = o[O.down + 1], d = o[O.down + 2], e = o[O.down + 3];
      feetOf(this.walksTrack, this.way, true, o, 0); for (let i = 0; i < 6; i++) o[O.clip + i] = o[O.clip + i] * half + at[i] * (1 - half); if (steps !== walks) { o[O.phase] = p; o[O.down] = a; o[O.down + 1] = c; o[O.down + 2] = d; o[O.down + 3] = e; }
    }
    /* A lunge or a man on his knees has the hips low by itself, and they do not go down a second time for the same feet. */ o[O.hip] = (body.stride ? HIP : hipOf(this.bodyTrack, cycle, body.loop)) * mix + (mix >= 1 ? 0 : (old.stride ? HIP : hipOf(this.oldTrack, oldCycle, old.loop)) * (1 - mix));
    // Backwards the clip runs forwards and the sum of the way runs with it: the planner only needs the time of one round.
    o[O.x] = x; o[O.y] = y; o[O.z] = z; o[O.yaw] = yaw; o[O.vx] = vx; o[O.vz] = vz; o[O.size] = size; o[O.lock] = own && !(body.loop && this.bodyTrack.lies) ? 1 : 0; o[O.cycle] = steps.stride ? Math.min(2.4, (Math.abs(steps.stride) * size) / Math.max(speed, 0.3)) : steps.seconds; o[O.push] = push.staggerX; o[O.push + 1] = push.staggerZ; o[O.pushed] = b.vx; o[O.pushed + 1] = b.vz;
    const m = this.all, i = this.m, hips = stepMan(m, i, o, 0, m, i + MAN, dt, ground); if (on.weight) this.heavy(dt, vx, vz, hips);
    this.x = x; this.y = y; this.z = z; if (speed === 0 && own && mix >= 1 && b.still && m[i + 12] >= 1 && m[i + 28] >= 1 && m[i + TURNING] === 0 && m[i + LOCK] > 0.999 && Math.abs(m[i + CLIMB]) < 0.001 && Math.abs(this.forward) + Math.abs(this.right) < 0.0005) this.rest = 8;
  }
  /** Starts, stops and what a blow does to his back. */
  private heavy(dt: number, vx: number, vz: number, hips: number) { const b = this.balance; this.heft.step(dt, vx, vz, hips); this.forward = this.heft.pitch; this.right = this.heft.roll; if (b.tipX !== 0 || b.tipZ !== 0) { const c = Math.cos(hips), s = Math.sin(hips); this.forward -= b.tipX * s + b.tipZ * c; this.right += b.tipX * c - b.tipZ * s; } }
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
  if (!on.ranks || !tread.planted) return;
  let r = flat.get(rest); if (!r) { r = new Float32Array(84); for (let i = 0; i < 28; i++) r.set([rest[i].x, rest[i].y, rest[i].z], i * 3); flat.set(rest, r); } const h = tread.hips / 2; turn[0] = turn[2] = back[0] = back[2] = 0; turn[1] = Math.sin(h); turn[3] = back[3] = Math.cos(h); back[1] = -turn[1];
  for (let i = 0; i < 28; i++) { rotate(root, 0, back, 0, (p[i].x - x) / size, (p[i].y - y) / size, (p[i].z - z) / size); P.set(root, i * 3); G[i * 4] = q[i].x; G[i * 4 + 1] = q[i].y; G[i * 4 + 2] = q[i].z; G[i * 4 + 3] = q[i].w; qmul(G, i * 4, back, 0, G, i * 4); }
  const before = P[1]; legsPlanted(P, G, r, tread.out, 0); const drop = (P[1] - before) * size;
  for (let i = 0; i < p.length; i++) if (i < 20 || i > 27) p[i].y += drop; else { rotate(root, 0, turn, 0, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); p[i].x = x + root[0] * size; p[i].y = y + root[1] * size; p[i].z = z + root[2] * size; qmul(G, i * 4, turn, 0, G, i * 4); q[i].x = G[i * 4]; q[i].y = G[i * 4 + 1]; q[i].z = G[i * 4 + 2]; q[i].w = G[i * 4 + 3]; }
}

/** What is read of a Man of march.ts, and of the world he stands in. */
interface Walker extends Shoved { tread?: Tread; /** Nothing under him: no foot to plant. */ airborne?: boolean; /** What the floor does to him that drives under him, and how far he leans for it: forward, right. */ rides?: Deck; leans?: [number, number]; alive: boolean; flags: number; seatX: number; seatY: number; seatZ: number; anim: number; position: ArrayLike<number>; clips?: (Steps | undefined)[]; body: Steps; old: Steps; cycle: number; oldCycle: number; yaw: number; vx: number; vz: number; beast?: { riding?: boolean }; outfit: { look: { height: number; mount?: unknown } } }
interface Floors { floorBelow?(x: number, z: number, max: number): number; groundHeight(x: number, z: number): number; drives?(x: number, y: number, z: number): ArrayLike<number> | null }
let world: Floors; const floor: Ground = (x, z, most) => world.floorBelow?.(x, z, most) ?? world.groundHeight(x, z);
/** The one question march.ts asks, once per man and frame. Nothing comes back while the switches are off, and for everybody who is far away, rides, sits, climbs, kneels, falls or is dead. */
const EAST = [1, 0, 0], UP = [0, 1, 0], SOUTH = [0, 0, 1];
/** On the bed of a truck his feet belong to it, but the pull of it goes through his back as through a player's: the same motion/deck.ts, in the frame of the world. */
function rides(m: Walker, dt: number, fresh: boolean) { const d = (m.rides ??= new Deck()); if (fresh) d.forget(); d.step(dt, m.position, EAST, UP, SOUTH, m.yaw); const c = Math.cos(m.yaw), s = Math.sin(m.yaw); m.leans ??= [0, 0]; m.leans[0] = -(d.x * s + d.z * c) * GIVES; m.leans[1] = (d.x * c - d.z * s) * GIVES; }
/** The floor of a course has a height like any other, and takes him along: whoever stood on the truck in the garage was given the feet of a man who runs ten metres a second, and they pulled his hips down to his knees. */
function driven(w: Floors, m: Walker) { const f = w.drives?.(m.position[0], m.position[1], m.position[2]); if (!f) return false; const fast = Math.hypot(f[0], f[2]); return fast > 0.9 && (fast > 2.5 || Math.hypot(m.vx - f[0], m.vz - f[2]) < 0.9); }
/** He has no hand free and nothing to hold on to: he sways more than a player does. */ const GIVES = 1.5;
export function treadOf(data: Packed, m: Walker, mix: number, near: boolean, seat: number, where: Floors | undefined, dt: number, fresh: boolean, detailed = true): Tread | undefined {
  const plant = on.ranks && detailed; if (!plant && !on.weight) return undefined; const { anim, outfit: { look }, position: p } = m;
  // Everything that loops leaves him his own feet: standing, walking, running, waiting. In a blow the clip says where they belong, and they go there in steps: given to the clip
  // outright, a foot was dragged half a metre over the ground in a tenth of a second. A seat and a fall bring theirs along.
  if (!near || !m.alive || !where || m.beast?.riding || look.mount || m.flags & 8 || m.seatY !== 0 || m.airborne || anim === 16 || anim === 12 || anim === 14 || seat === 1 || seat === 2 || seat === 6 || seat === 10) { if (m.alive && m.tread) m.tread.on = false; return undefined; }
  // Low keeps the original weight response without probing the floor or building a foot track.
  if (!plant) {
    const tread = (m.tread ??= new Tread());
    tread.step(data, m.body, m.old, mix, m.cycle, m.oldCycle, p[0] + m.seatX, p[1], p[2] + m.seatZ, m.yaw, m.vx, m.vz, look.height, m.body.loop && !seat, m, dt, fresh, floor, false);
    return tread;
  }
  // He moves and the ground lies deep under his soles: what he stands on drives. Its speed is not his own, and there is no ground here to plant a foot on.
  world = where; if (Math.abs(m.vx) + Math.abs(m.vz) > 0.9 && (p[1] - floor(p[0], p[2], p[1] + 0.5) > 0.4 || driven(where, m))) { if (m.tread) { m.tread.on = false; m.tread.under = 0; m.tread.strides = false; } rides(m, dt, fresh); return undefined; } if (m.rides?.on) m.rides.forget();
  world = where; const tread = (m.tread ??= new Tread()); let own = !seat && (m.body.loop || (anim >= 5 && anim <= 10));
  // The feet of a blow stay in one place: who is carried on while he strikes walks or runs under it.
  const v = Math.sqrt(m.vx * m.vx + m.vz * m.vz), goes = !m.body.loop && !seat && anim >= 5 && anim <= 10 && m.clips && v > (tread.strides ? 0.45 : 0.9) ? m.clips[v > 2.6 ? 2 : 1] : undefined; tread.strides = !!goes?.stride;
  if (tread.strides) { if (!tread.under || !tread.walks) { tread.walks = goes!; tread.way = m.old.stride ? m.oldCycle : 0; } own = true; }
  tread.under = Math.min(1, Math.max(0, tread.under + (tread.strides ? dt : -dt) * 7)); if (tread.under && tread.walks) { tread.way += (v * dt) / (Math.abs(tread.walks.stride) * look.height); tread.way -= Math.floor(tread.way); }
  tread.step(data, m.body, m.old, mix, m.cycle, m.oldCycle, p[0] + m.seatX, p[1], p[2] + m.seatZ, m.yaw, m.vx, m.vz, look.height, own, m, dt, fresh, floor); return tread;
}
/** His eight words behind the thirty-six of the command, when there is room for them: see LEG_WORDS. The shader looks at the first seven only when the last one says so. */
export function putFeet(a: Uint32Array, w: number, tread: Tread | undefined) { if (!on.ranks) return; if (tread?.planted) tread.words(a, w); else a[w + 7] = 0; }

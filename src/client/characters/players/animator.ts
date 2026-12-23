import type { World } from '../../../sim/world.ts';
import type { PlayerState, Vec3 } from '../../../shared/types.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';
import { SOCKETS } from '../../combat/sockets.ts';
import { B, BONES, type Clip } from './data.ts';
import { HOLDS, type Carry, type Hold } from './holds.ts';
import { clamp, ease, mix, qaxis, qblend, qeuler, qinvmul, qmul, qmulinv, qturn, rotate, smooth, wrap, type Flat } from './maths.ts';
import { Pose, type Rig } from './skeleton.ts';

/** What one player is doing this frame, already smoothed. */
export interface Shown {
  state: PlayerState;
  position: Vec3;
  /** Where the gun points, world radians. */
  yaw: number; pitch: number;
  zoom: number; shoulder: 1 | -1;
  /** In a vehicle: where hands and feet go, in the body frame. */
  seat: { hands: [Vec3, Vec3]; feet: [Vec3, Vec3]; pose: 'sit' | 'ride' | 'stand'; drives: boolean } | null;
  /** Bent over a friend, getting them up. */
  helping: boolean;
}
/** Where the hips are in the body frame while seated. The seat's own frame has them at zero. */
export const SEATED: Vec3 = [0, 0.508, 0.013];
/** The gun's own movement within its mount: recoil, reload tilt. Read back from the combat module. */
export interface GunMotion { position: Flat; quaternion: Flat }

type Side = 'L' | 'R';
interface Foot { S: Side; x: number; z: number; yaw: number; planted: boolean; ox: number; oz: number; oyaw: number; step: number; ground: number; lift: number; /** Where it was drawn last frame, in the world. */ fx: number; fz: number; fyaw: number; /** Pulled off the ground early; stays up until its next contact. */ loose: boolean; up: number }
const newFoot = (S: Side): Foot => ({ S, x: 0, z: 0, yaw: 0, planted: false, ox: 0, oz: 0, oyaw: 0, step: 1, ground: 0, lift: 0, fx: 0, fz: 0, fyaw: 0, loose: false, up: 0 });

const q0 = new Float32Array(4), q1 = new Float32Array(4), q2 = new Float32Array(4), q3 = new Float32Array(4), aimQ = new Float32Array(4), gunQ = new Float32Array(4), chestQ = new Float32Array(4), handQ = { L: new Float32Array(4), R: new Float32Array(4) };
const v0 = new Float32Array(3), v1 = new Float32Array(3), gun = new Float32Array(3), centre = new Float32Array(3), handP = { L: new Float32Array(3), R: new Float32Array(3) };
const ONE = Float32Array.of(0, 0, 0, 1), before = new Float32Array(BONES * 4);

/** Seconds for one full cycle of two steps at a speed. Faster means longer strides first, then quicker feet. */
const cadence = (v: number) => v < 1.3 ? 1.12 : v < 3.1 ? mix(1.12, 0.8, (v - 1.3) / 1.8) : v < 4.8 ? mix(0.8, 0.69, (v - 3.1) / 1.7) : mix(0.69, 0.56, clamp((v - 4.8) / 2.85));

export class Animator {
  readonly pose = new Pose();
  /** Facing of the body frame. Everything in `pose` is relative to this and to the player's position. */
  yaw = 0;
  readonly mountPosition = new Float32Array(3); readonly mountQuaternion = Float32Array.of(0, 0, 0, 1);
  /** 0..1 bend of elbows, knees and waist for the cloth shader: elbow L, elbow R, knee L, knee R. */
  readonly bends = new Float32Array(4);
  breath = 0;
  private rig: Rig; private base = new Pose(); private over = new Pose();
  private started = false; private last: Vec3 = [0, 0, 0]; private vx = 0; private vz = 0; private ax = 0; private az = 0;
  private phase = 0; private time = Math.random() * 10; private legs = 0; private back = false; private low = 0; private sprint = 0; private angle = 0; private turning = false;
  private side = 1; private rest = 0; private sinceShot = 10; private shots = 0; private push = 0; private pushV = 0; private reload = 0; private inserts = 1; private swap = 1; private weapon = '';
  readonly feet = [newFoot('L'), newFoot('R')]; private absorb = false; private window = new Float32Array(4); private dip = 0; private heading = 0; private since = 1; private gait = 0; private strode = false; private dipV = 0; private sink = 0; private lean = 0; private roll = 0; private lastYaw = 0; private turnRate = 0;
  private mode = ''; private clip: Clip | null = null; private clock = 0; private full = 0; private handsFull = 0; private pace = 0; private net = 0; private dazzle = 0; private load = 0; private stow = 0; private bare = 0; private hurt = 0; private hurtYaw = 0;
  private carry = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  /** Difference between the pose that was showing and the one that took over, faded out. Stops every pop. */
  private inertia = new Float32Array(BONES * 4); private inertiaRoot = new Float32Array(3); private settle = 1; private fresh = true;
  private act: { clip: Clip; t: number } | null = null;

  constructor(rig: Rig) { this.rig = rig; for (let i = 0; i < BONES; i++) this.inertia[i * 4 + 3] = 1; }

  private find(...names: string[]): Clip { for (const n of names) { const c = this.rig.motion.clips[n]; if (c) return c; } return this.rig.motion.clips.stand; }
  shot(kick: number) { this.sinceShot = 0; this.shots++; this.pushV += 2.6 + kick * 34; }
  hit(yaw: number, amount: number) { this.hurt = Math.min(1, this.hurt + 0.25 + amount / 45); this.hurtYaw = yaw; }
  /** A one-off action over whatever else is going on: shove, kick, slash, throw. */
  play(name: string) { const clip = this.rig.motion.clips[name]; if (clip) { this.act = { clip, t: 0 }; this.jolt(0.16); } }
  reset() { this.started = false; this.act = null; this.hurt = 0; }
  /** Call when the pose is about to jump. The jump is measured on the next frame and faded over `settle`. */
  private span = 0.2;
  private jolt(seconds: number) { this.fresh = true; this.absorb = true; this.span = seconds; }

  update(dt: number, s: Shown, world: World | null, gunMotion: GunMotion | null) {
    const { rig, pose } = this, p = s.state, hold = HOLDS[p.weapon], stance = p.stance; this.time += dt;
    if (!this.started || Math.hypot(s.position[0] - this.last[0], s.position[2] - this.last[2]) > 3) this.begin(s);
    if (p.weapon !== this.weapon) { this.weapon = p.weapon; this.swap = 0; this.reload = 0; }
    this.swap = Math.min(1, this.swap + dt / 0.38); this.sinceShot += dt;

    // ---- how the body is really travelling
    const inv = 1 / Math.max(dt, 1e-3), ovx = this.vx, ovz = this.vz;
    this.vx = ease(this.vx, (s.position[0] - this.last[0]) * inv, 16, dt); this.vz = ease(this.vz, (s.position[2] - this.last[2]) * inv, 16, dt);
    const moved = Math.hypot(s.position[0] - this.last[0], s.position[2] - this.last[2]); for (let i = 0; i < 3; i++) this.last[i] = s.position[i];
    this.ax = ease(this.ax, (this.vx - ovx) * inv, 8, dt); this.az = ease(this.az, (this.vz - ovz) * inv, 8, dt);
    const speed = this.pace = Math.hypot(this.vx, this.vz), driving = s.seat !== null;
    const mode = driving ? (s.seat!.pose === 'ride' ? 'ride' : s.seat!.pose === 'stand' ? 'ground' : 'drive') : stance === 'dead' ? 'dead' : stance === 'downed' ? 'downed' : p.swimming ? 'swim' : stance === 'mantle' ? (p.motion?.action === 'ladder' ? 'ladder' : p.motion?.action === 'climb' ? 'mantle' : 'vault') : stance === 'slide' ? 'slide' : stance === 'dive' ? (p.motion?.action === 'roll' ? 'roll' : 'dive') : stance === 'air' ? 'air' : s.helping && speed < 0.6 ? 'revive' : 'ground';
    if (mode !== this.mode) {
      const was = this.mode; this.mode = mode; this.jolt(mode === 'slide' || mode === 'dive' || mode === 'vault' || mode === 'mantle' ? 0.17 : mode === 'roll' ? 0.08 : was === 'air' ? 0.1 : 0.22);
      if (mode === 'roll' || (mode === 'dead' && !this.fall)) { if (mode === 'roll') { this.act = { clip: this.find('roll'), t: 0 }; } else this.fall = this.find(['deathBack', 'deathKnees', 'deathSide', 'deathSpin'][(Math.random() * 4) | 0], 'dive'); }
      if (was === 'downed' && mode === 'ground') this.act = { clip: this.find('getUp'), t: 0.35 };
      if (mode !== 'dead') this.fall = null;
      if (mode === 'ground' && was === 'air') this.dipV -= clamp(this.clock * 3.2, 0.6, 3); for (const f of this.feet) { f.planted = false; f.step = 1; }
      this.clock = 0;
    }
    this.clock += dt;
    const ground = mode === 'ground'; this.net = ease(this.net, p.netTicks ? 1 : 0, 9, dt); this.dazzle = ease(this.dazzle, p.blindTicks ? 1 : 0, p.blindTicks ? 16 : 4, dt); this.load = ease(this.load, p.carrying ? 1 : 0, 6, dt);
    this.low = ease(this.low, stance === 'crouch' ? 1 : p.netTicks ? 0.45 : 0, 10, dt);
    this.sprint = ease(this.sprint, ground && speed > 5.6 && !p.aiming && stance === 'stand' ? 1 : 0, 8, dt);
    this.legs = ease(this.legs, ground && speed > 0.35 ? 1 : 0, speed > 0.35 ? 14 : 9, dt);

    // ---- which way the hips face
    if (speed > 0.45) this.heading = Math.atan2(-this.vx, -this.vz); const travel = speed > 0.45 || this.legs > 0.1 ? wrap(this.heading - s.yaw) : 0;
    const limit = this.back ? 1.75 : 2.05, wasBack = this.back; this.back = Math.abs(travel) > limit; if (wasBack !== this.back) { this.jolt(0.2); }
    const along = this.back ? wrap(travel + Math.PI) : travel; this.angle = this.angle + wrap(along - this.angle) * (1 - Math.exp(-12 * dt)); this.angle = wrap(this.angle);
    const off = wrap(s.yaw - this.yaw);
    if (driving) this.yaw = s.seat!.pose === 'stand' ? this.yaw : 0;
    else if (mode === 'dead') { /* stays as he fell */ }
    else if (!ground && mode !== 'air') this.yaw += wrap((speed > 1.5 && (mode === 'dive' || mode === 'roll' || mode === 'slide') ? Math.atan2(-this.vx, -this.vz) : s.yaw) - this.yaw) * (1 - Math.exp(-18 * dt));
    else if (speed > 0.35 || mode === 'air') {
      const want = s.yaw + mix(clamp(this.angle, -1.5, 1.5) * 0.5, this.angle, this.sprint); this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-13 * dt)); this.turning = false;
    } else {
      // Standing still the feet stay put until the aim has gone too far round, then he steps after it.
      const slack = p.aiming || this.sinceShot < 1 ? 0.55 : 0.95; if (Math.abs(off) > slack) this.turning = true; if (Math.abs(off) < 0.06) this.turning = false;
      if (this.turning) this.yaw += off * (1 - Math.exp(-7.5 * dt)); if (Math.abs(off) > 1.5) this.yaw += off - Math.sign(off) * 1.5;
    }
    this.yaw = wrap(this.yaw); this.turnRate = ease(this.turnRate, wrap(s.yaw - this.lastYaw) * inv, 9, dt); this.lastYaw = s.yaw;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), toBody = (x: number, z: number, out: Flat) => { out[0] = x * cy - z * sy; out[2] = x * sy + z * cy; };

    // ---- base pose
    const base = this.base; before.set(pose.local); const oldRoot0 = pose.root[0], oldRoot1 = pose.root[1], oldRoot2 = pose.root[2];
    let mixed = 0, stretch = 1, full = 0, arms = 0; const window_ = this.window; window_.fill(0);
    if (ground || mode === 'air') {
      // The step changes character more slowly than the simulation changes speed, which is what a braking step looks like.
      this.gait = ease(this.gait, speed, speed > this.gait ? 14 : 7.5, dt); const v = this.gait, up = 1 - this.low, w = this.legs, gait = ground ? w : 0, still = 1 - gait;
      const walk = smooth(3.1, 1.6, v), sprint = smooth(5.2, 7.2, v), jog = (1 - walk) * smooth(4.7, 3.2, v), run = Math.max(0, 1 - walk - sprint - jog);
      let stride = 0; const add = (clip: Clip, weight: number) => { if (weight > 0.001) { const c = rig.contact[clip.name], share = weight / Math.max(gait, 1e-3); for (let i = 0; i < 4; i += 2) { const start = c[i] > 0.6 && i === 0 ? c[i] - 1 : c[i]; window_[i] += start * share; window_[i + 1] += c[i + 1] * share; } stride += Math.abs(clip.stride) * weight; mixed = rig.sample(base, clip, this.phase, weight, mixed); } };
      if (mode === 'air') { const jump = this.find('jump'), fall = this.find('fall'), t = smooth(0.2, 0.42, this.clock), rising = p.velocity[1] > 0.5 || this.clock < 0.3; if (rising) mixed = rig.sample(base, jump, this.clock / jump.seconds, 1 - t * 0.6, mixed); mixed = rig.sample(base, fall, this.time / fall.seconds, rising ? t * 0.6 + 0.001 : 1, mixed); }
      else {
        mixed = rig.sample(base, this.find('stand'), this.time / 4.4, still * up, mixed); mixed = rig.sample(base, this.find('crouch'), this.time / 4, still * this.low, mixed);
        if (gait > 0.001) {
          if (this.back) { const quick = smooth(1.8, 3.4, v); add(this.find('back'), gait * up * (1 - quick)); add(this.find('backRun', 'back'), gait * up * quick); add(this.find('sneakBack'), gait * this.low); }
          else { add(this.find('walk'), gait * up * walk); add(this.find('jog'), gait * up * jog); add(this.find('run'), gait * up * run); add(this.find('sprint'), gait * up * sprint); add(this.find('sneak'), gait * this.low); }
          stride /= gait; const cycle = cadence(v) * mix(1, 1.06, this.low); stretch = clamp((v * cycle) / Math.max(stride, 0.1), 0.35, 1.85);
          this.phase += (v * dt) / Math.max(stride * stretch, 0.2); this.phase -= Math.floor(this.phase);
        } else this.phase = 0.05;
      }
    } else {
      full = 1; const c = this.pick(mode, p); this.clip = c; const t = mode === 'ladder' ? (-s.position[1] / -Math.abs(c.stride || 0.6)) : mode === 'downed' || mode === 'swim' ? 0 : this.clock / c.seconds;
      if (mode === 'downed' || mode === 'swim') { this.phase += (moved * 0.9 + dt * (mode === 'swim' ? 0.35 : 0)) / 1.1; mixed = rig.sample(base, c, this.phase, 1, 0); } else mixed = rig.sample(base, c, t, 1, 0);
      arms = c.layer === 'full' ? 1 : 0; if (mode === 'downed') arms = p.aiming || this.sinceShot < 1.2 ? 0 : 0.8; if (mode === 'ride' || mode === 'drive') arms = p.aiming || this.sinceShot < 1.5 ? 0 : 1;
    }
    let whole = false;
    if (this.act) {
      const a = this.act; a.t += dt; const u = a.t / a.clip.seconds, body = WHOLE.has(a.clip.name) && !(a.clip.name === 'kick' && speed > 1); if (a.t <= dt * 1.01) this.jolt(body ? 0.1 : 0.12);
      if (u >= (body ? 0.88 : 1)) { this.act = null; this.jolt(0.24); }
      else if (body) { mixed = rig.sample(base, a.clip, u, 1, 0); whole = true; full = 1; arms = Math.max(arms, smooth(0, 0.12, u)); }
      else { const k = smooth(0, 0.14, u) * smooth(1, 0.74, u); rig.sample(this.over, a.clip, u, 1, 0); for (let i = 4; i < 80; i += 4) qblend(base.local, i, base.local, i, this.over.local, i, k); qblend(base.local, 0, base.local, 0, this.over.local, 0, k * (1 - this.legs) * 0.6); arms = Math.max(arms, k); full = Math.max(full, k); }
    }

    // ---- fade out whatever jump the change of clip caused
    if (this.fresh && this.shown) {
      for (let i = 0; i < 112; i += 4) { qmulinv(q0, 0, before, i, base.local, i); this.inertia.set(q0, i); }
      this.inertiaRoot[0] = oldRoot0 - base.root[0]; this.inertiaRoot[1] = oldRoot1 - base.root[1]; this.inertiaRoot[2] = oldRoot2 - base.root[2]; this.settle = 0;
    }
    this.fresh = false; this.shown = true;
    pose.local.set(base.local); pose.root.set(base.root);
    if (this.settle < 1) { this.settle = Math.min(1, this.settle + dt / this.span); const k = this.fade(); for (let i = 0; i < 28; i++) { qblend(q0, 0, ONE, 0, this.inertia, i * 4, k); qmul(pose.local, i * 4, q0, 0, pose.local, i * 4); } for (let c = 0; c < 3; c++) pose.root[c] += this.inertiaRoot[c] * k; }

    // ---- lean into starts, stops and turns
    toBody(this.ax, this.az, v0); const forward = -v0[2], sideways = v0[0], moving = ground ? 1 : 0;
    this.lean = ease(this.lean, clamp(forward * 0.016, -0.16, 0.2) * moving, 9, dt); this.roll = ease(this.roll, clamp(-sideways * 0.014 + this.turnRate * speed * 0.011, -0.22, 0.22) * moving, 8, dt);
    if (this.hurt > 0) this.hurt = Math.max(0, this.hurt - dt * 2.8);
    this.dipV += (-this.dip * 190 - this.dipV * 19) * dt; this.dip += this.dipV * dt; if (moving && !whole) pose.root[1] += clamp(this.dip, -0.26, 0.05);
    if (moving) { qeuler(q0, 0, 0, -this.lean * 0.6, this.roll * 0.7); qmul(pose.local, 0, q0, 0, pose.local, 0); pose.root[0] -= this.roll * 0.35; }
    rig.solve(pose, 0, 1);

    // ---- feet
    if ((ground || mode === 'air') && !whole) this.stand(dt, s, world, toBody, cy, sy, stretch, moving); else { this.sink = ease(this.sink, 0, 10, dt); rig.solve(pose, B.thighL, B.toeR + 1); for (const f of this.feet) { const o = (f.S === 'L' ? B.toeL : B.toeR) * 3; f.planted = false; f.fx = s.position[0] + pose.p[o] * cy + pose.p[o + 2] * sy; f.fz = s.position[2] - pose.p[o] * sy + pose.p[o + 2] * cy; f.fyaw = this.yaw; } this.absorb = true; }
    if (driving && s.seat!.pose !== 'stand') this.sit(s);

    // ---- spine towards the aim
    this.full = ease(this.full, full, 14, dt); this.handsFull = ease(this.handsFull, arms, arms > this.handsFull ? 22 : 14, dt);
    const free = mode === 'dead' || mode === 'roll' || mode === 'ladder' || mode === 'mantle' || mode === 'vault' || mode === 'swim' || mode === 'revive' ? 0 : (mode === 'drive' || mode === 'ride') && !p.aiming ? 0.3 : mode === 'dive' ? 0.25 : mode === 'downed' ? 0.45 : this.act ? (whole ? 0 : 0.25) : 1;
    this.follow = ease(this.follow, free, 14, dt); this.side = ease(this.side, s.shoulder, 10, dt);
    const relaxed = !p.aiming && this.sinceShot > 2.6 && !p.reloading && ground && s.zoom < 0.05; this.rest = ease(this.rest, relaxed ? 1 : 0, relaxed ? 3 : 22, dt);
    const relYaw = wrap(s.yaw - this.yaw), blade = mix(hold.blade[1], hold.blade[0], s.zoom) * this.side * (1 - this.rest * 0.55) * (1 - this.sprint);
    const breathing = Math.sin(this.time * mix(1.6, 3.4, clamp(speed / 7))); this.breath = breathing;
    // Recoil shoves the shoulders back and lets them come forward again.
    this.pushV += (-this.push * 260 - this.pushV * 24) * dt; this.push += this.pushV * dt;
    const flinch = this.hurt * this.hurt * 0.4, fy = Math.sin(this.hurtYaw - this.yaw), fz = Math.cos(this.hurtYaw - this.yaw);
    rig.solve(pose, 1, 4);
    qeuler(q0, 0, (relYaw + blade) * mix(1, 0.35, this.sprint), s.pitch * mix(0.52, 0.2, this.sprint) - this.lean * 0.7 - mix(0.05, 0.16, s.zoom) - this.low * 0.08 - this.sprint * 0.16 + breathing * 0.012 + this.push * 0.11 + flinch * fz, this.roll * 0.4 + flinch * fy);
    if (this.net > 0.01) { const t = this.time * 9; qeuler(q1, 0, Math.sin(t) * 0.22 * this.net, -0.2 * this.net + Math.sin(t * 1.7) * 0.07 * this.net, Math.sin(t * 1.3 + 1) * 0.16 * this.net); qmul(q0, 0, q0, 0, q1, 0); }
    if (this.load > 0.01) { qeuler(q1, 0, 0, -0.24 * this.load, 0.1 * this.load); qmul(q0, 0, q0, 0, q1, 0); }
    if (this.dazzle > 0.01) { qeuler(q1, 0, 0.35 * this.dazzle, -0.14 * this.dazzle, 0); qmul(q0, 0, q0, 0, q1, 0); }
    qblend(q1, 0, ONE, 0, pose.q, B.chest * 4, 0.45); qmul(chestQ, 0, q0, 0, q1, 0);
    if (this.follow > 0.001) for (const [i, k] of SPINE) { qblend(q2, 0, pose.q, 0, chestQ, 0, k); qblend(q3, 0, pose.q, i * 4, q2, 0, this.follow); q3save(i); }
    for (const [i] of SPINE) { rig.place(pose, i, SAVED, i * 4); rig.joint(pose, i); }

    // ---- head and eyes
    rig.solve(pose, 4, 6);
    if (this.follow > 0.001) {
      const cheek = s.zoom * (hold.kind === 'long' || hold.kind === 'heavy' ? 1 : 0.25); qeuler(q0, 0, clamp(relYaw, -1.7, 1.7) + cheek * 0.10 * this.side, s.pitch * 0.9 - cheek * 0.05, -cheek * 0.2 * this.side + this.roll * 0.2);
      qblend(q1, 0, pose.q, B.head * 4, q0, 0, this.follow * mix(1, 0.85, this.sprint)); qblend(q2, 0, pose.q, B.chest * 4, q1, 0, 0.5); rig.place(pose, B.neck, q2, 0); rig.joint(pose, B.neck); rig.place(pose, B.head, q1, 0); rig.joint(pose, B.head);
    }
    qeuler(pose.local, B.eyeL * 4, Math.sin(this.time * 0.7) * 0.06 * this.rest, 0, 0); pose.local.copyWithin(B.eyeR * 4, B.eyeL * 4, B.eyeL * 4 + 4);

    this.arms(dt, s, hold, relYaw, gunMotion, speed, mode);
    rig.solve(pose, 28, BONES);
    this.finish(s, cy, sy);
    const w = (a: number, b: number) => { qinvmul(q0, 0, pose.q, a * 4, pose.q, b * 4); return clamp(Math.acos(clamp(Math.abs(q0[3]), 0, 1)) * 2 / 2.2); };
    this.bends[0] = w(B.upperarmL, B.forearmL); this.bends[1] = w(B.upperarmR, B.forearmR); this.bends[2] = w(B.thighL, B.calfL); this.bends[3] = w(B.thighR, B.calfR);
  }
  private follow = 1; private shown = false; private fall: Clip | null = null;
  private fade() { const t = 1 - this.settle; return t * t * (3 - 2 * t); }

  private pick(mode: string, p: PlayerState): Clip {
    if (mode === 'dead') return this.fall ?? this.find('dive'); if (mode === 'downed') return this.find('crawl', 'crouch'); if (mode === 'swim') return this.pace > 0.6 ? this.find('swim', 'fall') : this.find('tread', 'fall'); if (mode === 'ladder') return this.find('ladder', 'mantle');
    if (mode === 'roll') return this.find('roll', 'crouch'); if (mode === 'dive') return this.clock < 0.5 ? this.find('dive') : this.find('dive'); void p; return this.find(mode);
  }

  private begin(s: Shown) {
    this.started = true; this.shown = false; this.last = [...s.position]; this.vx = this.vz = this.ax = this.az = 0; this.yaw = this.lastYaw = s.yaw; this.settle = 1; this.fresh = false; this.legs = 0; this.phase = 0.05; this.mode = ''; for (const f of this.feet) { f.planted = false; f.step = 1; f.ox = f.oz = f.oyaw = 0; f.ground = s.position[1]; }
    this.fresh = false; this.inertia.fill(0); for (let i = 0; i < BONES; i++) this.inertia[i * 4 + 3] = 1; this.inertiaRoot.fill(0);
  }

  /** Feet: stretched and turned to the real direction of travel, locked where they land, resting on the real ground. */
  private stand(dt: number, s: Shown, world: World | null, toBody: (x: number, z: number, out: Flat) => void, cy: number, sy: number, stretch: number, grounded: number) {
    const { rig, pose, base } = this, y = s.position[1], hips = wrap(this.angle - wrap(this.yaw - s.yaw)), turn = hips * this.legs, ct = Math.cos(turn), st = Math.sin(turn);
    // Where the clip has its feet, before anything moved the hips.
    v1[0] = pose.root[0]; rig.solve(pose, B.thighL, B.toeR + 1); void base;
    let down = 0; const target = TARGETS;
    for (let n = 0; n < 2; n++) {
      const f = this.feet[n], foot = f.S === 'L' ? B.footL : B.footR, side = f.S === 'L' ? -1 : 1, o = (foot + 1) * 3, w = this.legs, wide = 0.095 + this.low * 0.03;
      let fx = pose.p[o], fz = pose.p[o + 2]; const height = pose.p[foot * 3 + 1], hx = pose.p[foot * 3] - fx, hz = pose.p[foot * 3 + 2] - fz;
      // Turn and lengthen the swing of the foot, not its distance from the middle.
      const bx = side * wide, dx = (fx - bx) * mix(1, 0.8, w), fast = smooth(3.8, 7.2, this.pace) * w * (this.back ? 0 : 1), reach = (fz - 0.13 * fast) * mix(1, stretch, w), dz = reach > 0.5 ? 0.5 + 0.24 * (1 - Math.exp(-(reach - 0.5) / 0.24)) : reach; fx = bx + dx * ct + dz * st; fz = -dx * st + dz * ct;
      // Body to world.
      const wx = s.position[0] + fx * cy + fz * sy, wz = s.position[2] - fx * sy + fz * cy, wyaw = this.yaw + turn * 0.45;
      const quick = smooth(2.2, 5, this.pace), length = this.window[n * 2 + 1], into = (this.phase - this.window[n * 2] - length * 0.2 * quick + 2) % 1, stepping = w > 0.5, due = into < length * (1 - 0.36 * quick), plant = grounded > 0 && (stepping ? due && !f.loose : f.step >= 1); if (!due || !stepping) f.loose = false;
      // After a change of clip or direction the foot carries on from where it was drawn.
      if (this.absorb) { f.ox = clamp(f.fx - wx, -0.9, 0.9); f.oz = clamp(f.fz - wz, -0.9, 0.9); f.oyaw = wrap(f.fyaw - wyaw); f.planted = false; }
      // Coming to a stop, a foot in the air finishes its step to where it will stand.
      else if (this.strode && !stepping && !f.planted) { f.ox = f.fx - wx; f.oz = f.fz - wz; f.oyaw = wrap(f.fyaw - wyaw); f.step = 0; }
      if (!grounded) { f.planted = false; f.ox = ease(f.ox, 0, 10, dt); f.oz = ease(f.oz, 0, 10, dt); f.oyaw = ease(f.oyaw, 0, 10, dt); f.step = 1; }
      else if (plant) {
        if (!f.planted) { f.planted = true; f.x = wx + f.ox; f.z = wz + f.oz; f.yaw = wyaw + f.oyaw; }
        f.ox = f.x - wx; f.oz = f.z - wz; f.oyaw = wrap(f.yaw - wyaw);
        const far = Math.hypot(f.ox, f.oz), room = stepping ? 0.3 : 0.4; if (stepping && far > 0.36) { f.loose = true; f.planted = false; this.since = Math.min(this.since, 0.08); } else if (far > room) { const k = 1 - (1 - room / far) * (1 - Math.exp(-22 * dt)); f.ox *= k; f.oz *= k; f.x = wx + f.ox; f.z = wz + f.oz; }
        if (!stepping) { const other = this.feet[1 - n]; if ((far > 0.1 || Math.abs(f.oyaw) > 0.42) && other.step >= 1) { f.step = 0; f.planted = false; } }
      } else {
        if (f.planted) f.planted = false;
        const rate = stepping ? 13 * smooth(0, 0.16, this.since) : 0; if (stepping) { f.ox = ease(f.ox, 0, rate, dt); f.oz = ease(f.oz, 0, rate, dt); f.oyaw = ease(f.oyaw, 0, rate, dt); f.step = 1; }
        else { const old = f.step; f.step = Math.min(1, f.step + dt / 0.27); const a = 1 - smooth(0, 1, old), b = 1 - smooth(0, 1, f.step), k = a > 1e-4 ? b / a : 0; f.ox *= k; f.oz *= k; f.oyaw *= k; }
      }
      f.up = ease(f.up, f.loose ? 0.09 : 0, 16, dt); f.lift = f.up + (!stepping && f.step < 1 ? Math.sin(Math.PI * f.step) * 0.075 : 0);
      const gx = wx + f.ox, gz = wz + f.oz; f.fx = gx; f.fz = gz; f.fyaw = wyaw + f.oyaw; const h = grounded && world ? world.groundHeight(gx, gz, y + 0.45) : y; f.ground = ease(f.ground, clamp(h - y, -0.42, 0.42), 20, dt); if (!grounded) f.ground = 0;
      toBody(gx - s.position[0], gz - s.position[2], v0); const spin = turn * 0.45 + f.oyaw, cs = Math.cos(spin), ss = Math.sin(spin); target[n * 5] = v0[0] + hx * cs + hz * ss; target[n * 5 + 1] = height + f.ground + f.lift; target[n * 5 + 2] = v0[2] - hx * ss + hz * cs; target[n * 5 + 3] = spin; target[n * 5 + 4] = foot; down = Math.min(down, f.ground);
    }
    this.since = this.absorb ? 0 : this.since + dt; this.absorb = false; this.strode = this.legs > 0.5; this.sink = ease(this.sink, down * grounded, 12, dt);
    pose.root[1] += this.sink - this.legs * Math.max(0, stretch - 1) * 0.07; rig.solve(pose, 0, 1); rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    for (let n = 0; n < 2; n++) {
      const S = n ? 'R' : 'L', foot = target[n * 5 + 4], toe = foot + 1, yaw = target[n * 5 + 3]; q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); qaxis(q0, 0, 0, 1, 0, yaw); qmul(q1, 0, q0, 0, q1, 0); qmul(q2, 0, q0, 0, q2, 0);
      // Knees point where the shin of the clip pointed, turned with the foot.
      rotate(v0, 0, pose.q, (foot - 1) * 4, 0, 0, -1); const kx = v0[0] * Math.cos(yaw) + v0[2] * Math.sin(yaw) + (n ? 0.12 : -0.12) * (1 + this.low), kz = -v0[0] * Math.sin(yaw) + v0[2] * Math.cos(yaw);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, target[n * 5], target[n * 5 + 1], target[n * 5 + 2], kx, v0[1], kz);
      rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
  }

  private sit(s: Shown) {
    const { rig, pose } = this, seat = s.seat!, ride = seat.pose === 'ride';
    for (let n = 0; n < 2; n++) {
      const S = n ? 'R' : 'L', foot = n ? B.footR : B.footL, f = seat.feet[n], out = n ? 1 : -1; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, f[0], f[1] + 0.08, f[2], out * (ride ? 0.9 : 0.25), 1, ride ? -0.8 : -0.4); qeuler(q0, 0, -out * (ride ? 0.3 : 0.12), ride ? 0.12 : 0.3, 0); rig.place(pose, foot, q0, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
    }
  }

  /** Places the gun, then both hands on it. */
  private arms(dt: number, s: Shown, hold: Hold, relYaw: number, motion: GunMotion | null, speed: number, mode: string) {
    const { rig, pose } = this, p = s.state, spec = WEAPON_STATS[p.weapon], ticks = TICK_RATE, side = this.side, c = this.carry;
    rig.solve(pose, B.clavL, B.thighL);
    for (let k = 0; k < 3; k++) centre[k] = (pose.p[B.upperarmL * 3 + k] + pose.p[B.upperarmR * 3 + k]) / 2;
    const zoom = s.zoom, runs = this.sprint, eased = this.rest * (1 - runs) * (1 - zoom), ready = Math.max(0, 1 - zoom - runs - eased);
    const put = (key: 'x' | 'y' | 'z' | 'yaw' | 'pitch' | 'roll', get: (h: Carry) => number) => { const want = get(hold.aim) * zoom + get(hold.run) * runs + get(hold.rest) * eased + get(hold.ready) * ready; c[key] = ease(c[key], want, 26, dt); };
    put('x', (h) => h.at[0]); put('y', (h) => h.at[1]); put('z', (h) => h.at[2]); put('yaw', (h) => h.yaw ?? 0); put('pitch', (h) => h.pitch ?? 0); put('roll', (h) => h.roll ?? 0);
    // Weight of the gun: it swings a little behind the body and bobs with each step.
    const step = this.phase * Math.PI * 4, bob = this.legs * mix(0.006, 0.02, clamp(speed / 7)) * (1 - zoom * 0.7), draw = 1 - smooth(0, 1, this.swap);
    const lag = clamp(this.turnRate * 0.012, -0.09, 0.09) * (1 - zoom * 0.6);
    qeuler(aimQ, 0, relYaw - lag, s.pitch, 0); qeuler(q0, 0, c.yaw * side, c.pitch - draw * 0.9, c.roll * side + this.roll * 0.4); qmul(gunQ, 0, aimQ, 0, q0, 0);
    // At rest the gun hangs from the chest and stops following the pitch of the eyes.
    if (eased + runs > 0.001) { qeuler(q1, 0, relYaw * (1 - runs), s.pitch * 0.25, 0); qblend(q1, 0, aimQ, 0, q1, 0, clamp(eased + runs)); } else q1.set(aimQ);
    if (eased + runs > 0.001) qmul(gunQ, 0, q1, 0, q0, 0);
    rotate(v0, 0, q1, 0, c.x * side + Math.sin(step / 2) * bob * 0.8, c.y + Math.cos(step) * bob - draw * 0.24 + this.breath * 0.003 * (1 - zoom * 0.5), c.z + draw * 0.06 + this.push * 0.02); for (let k = 0; k < 3; k++) gun[k] = centre[k] + v0[k];

    // The gun may instead belong to the hand of a full-body action.
    const taken = this.handsFull;
    // Where the clip itself has the hands, before anything reaches for the gun.
    for (const S of ['L', 'R'] as const) { handP[S].set(pose.p.subarray(B[`hand${S}`] * 3, B[`hand${S}`] * 3 + 3)); handQ[S].set(pose.q.subarray(B[`hand${S}`] * 4, B[`hand${S}`] * 4 + 4)); }
    // A throw with a gun in hand is made with the other arm: the clip's right hand, mirrored.
    const lefty = this.act?.clip.name === 'throw' && hold.kind !== 'hand', gunTaken = lefty ? 0 : taken;
    if (lefty) { const q = handQ.R; handP.L[0] = -handP.R[0]; handP.L[1] = handP.R[1]; handP.L[2] = handP.R[2]; handQ.L[0] = q[0]; handQ.L[1] = -q[1]; handQ.L[2] = -q[2]; handQ.L[3] = q[3]; }
    if (gunTaken > 0.001) {
      this.grip('R', hold, q0); qmulinv(q2, 0, handQ.R, 0, q0, 0); qblend(gunQ, 0, gunQ, 0, q2, 0, gunTaken); rotate(v0, 0, handQ.R, 0, rig.grip.R[0], rig.grip.R[1], rig.grip.R[2]); for (let k = 0; k < 3; k++) gun[k] = mix(gun[k], handP.R[k] + v0[k], gunTaken);
    }
    // With both hands needed elsewhere, a long gun goes on its sling across the back and a small one to the hip.
    const away = mode === 'ladder' || mode === 'mantle' || mode === 'swim' || mode === 'revive' || ((mode === 'drive' || mode === 'ride') && !p.aiming) ? 1 : 0; this.stow = ease(this.stow, away, away ? 14 : 10, dt);
    if (this.stow > 0.01) {
      const hip = hold.kind === 'short' || hold.kind === 'hand', b = hip ? B.pelvis : B.chest; qeuler(q0, 0, hip ? 0 : 0.5, hip ? -1.45 : -0.95, hip ? 0 : 1.35); qmul(q0, 0, pose.q, b * 4, q0, 0); qblend(gunQ, 0, gunQ, 0, q0, 0, this.stow);
      rotate(v0, 0, pose.q, b * 4, hip ? 0.24 : 0.02, hip ? 0.05 : 0.16, hip ? 0.0 : hold.kind === 'pole' ? 0.2 : 0.21); for (let k = 0; k < 3; k++) gun[k] = mix(gun[k], pose.p[b * 3 + k] + v0[k], this.stow);
    }
    this.mountPosition.set(gun); this.mountQuaternion.set(gunQ);

    // ---- what the hands do: hold, load, work the action
    let open = 0, insert = 0, chamber = 0;
    if (p.reloading && spec.reload.length) { const [a, b, d] = spec.reload; if (this.reload === 0) this.inserts = spec.perShell ? Math.max(1, Math.min(p.reserve, spec.magazine - p.ammo)) : 1; this.reload += dt * ticks; const end = a.ticks + b.ticks * this.inserts; open = clamp(this.reload / a.ticks); insert = this.reload >= end ? 1 : clamp(((this.reload - a.ticks) % b.ticks) / b.ticks); if (this.reload < a.ticks) insert = 0; chamber = clamp((this.reload - end) / d.ticks); } else this.reload = 0;
    const sockets = SOCKETS[p.weapon], after = this.sinceShot, work = hold.cycle ? Math.sin(Math.PI * clamp((after - 0.11) / Math.min(0.59, 46 / spec.rpm))) : 0, rack = Math.sin(Math.PI * chamber);
    // Gun parts in the gun's frame, moved by recoil and reload tilt.
    const g0 = motion ? motion.quaternion : ONE, gp = motion ? motion.position : ZERO; qmul(q3, 0, gunQ, 0, g0, 0); const inGun = (x: number, y: number, z: number, out: Flat) => { rotate(out, 0, g0, 0, x, y, z); rotate(out, 0, gunQ, 0, out[0] + gp[0], out[1] + gp[1], out[2] + gp[2]); for (let k = 0; k < 3; k++) out[k] += gun[k]; };
    // How far the trigger hand has left the gun for something else. It lets go quickly and comes back a little slower.
    const leaves = mode === 'vault' || mode === 'mantle' || mode === 'ladder' || mode === 'dead' || mode === 'swim' || mode === 'revive' || mode === 'dive' || mode === 'roll' || (this.act !== null && !lefty); this.bare = ease(this.bare, leaves ? 1 : 0, leaves ? 18 : 11, dt);
    const swapT = clamp(side * 0.5 + 0.5), oneHand = hold.support === null || (hold.kind === 'short' && (runs > 0.5 || p.stance === 'downed'));
    for (const S of ['L', 'R'] as const) {
      const main = S === 'R' ? swapT : 1 - swapT, i = B[`hand${S}`], sgn = S === 'R' ? 1 : -1;
      // Trigger hand.
      let mx = sockets.right[0], my = sockets.right[1], mz = sockets.right[2]; const bolt = hold.cycle === 'bolt' ? Math.max(work, rack) : 0; if (bolt > 0) { const e = smooth(0, 0.35, bolt); mx = mix(mx, sockets.port[0] + 0.03, e); my = mix(my, sockets.port[1] - 0.01, e); mz = mix(mz, sockets.port[2] + 0.05 + bolt * 0.06, e); } if (hold.cycle === 'lever') my -= Math.max(work, rack) * 0.055;
      this.grip(S, hold, q0); qmul(q1, 0, q3, 0, q0, 0); inGun(mx, my, mz, v0); rotate(v1, 0, q1, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); const ax = v0[0] - v1[0], ay = v0[1] - v1[1], az = v0[2] - v1[2];
      let x = ax, y = ay, z = az, curl = 1, reachIt = 1;
      if (main < 0.999) {
        if (!oneHand) {
          const h = hold.support!; let lx = h[0], ly = h[1] - 0.012, lz = h[2], away = 0; if (hold.cycle === 'pump') lz += 0.089 * Math.max(work, rack);
          if (open > 0) {
            // Hand to the magazine or port, down with it, back up, then home.
            const reachMag = smooth(0.15, 0.7, open) * smooth(0.75, 0.2, chamber), m = hold.load === 'magazine' || hold.load === 'belt' ? sockets.magazine : sockets.port, removal = open - insert, pouch = hold.load === 'magazine' ? 0 : Math.sin(Math.PI * clamp(1 - insert)) * smooth(0.6, 1, open);
            const drop = hold.load === 'magazine' ? 0.31 * removal * smooth(0.6, 1, open) : 0.2 * pouch; lx = mix(lx, m[0] - 0.02 - (hold.load === 'magazine' ? 0.037 * removal : 0.06 * pouch), reachMag); ly = mix(ly, m[1] - 0.045 - drop, reachMag); lz = mix(lz, m[2] + 0.01 + (hold.load === 'magazine' ? 0.036 * removal : 0.12 * pouch), reachMag); away = reachMag * 0.6;
            if (!hold.cycle && hold.kind !== 'short') { const k = rack * smooth(0, 0.3, chamber); lx = mix(lx, sockets.port[0] - 0.03, k); ly = mix(ly, sockets.port[1] + 0.02, k); lz = mix(lz, sockets.port[2] + 0.06 + 0.05 * k, k); }
          }
          this.support(S, hold, away, q0); qmul(q2, 0, q3, 0, q0, 0); inGun(lx * sgn * -1, ly, lz, v0); rotate(v1, 0, q2, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]);
          x = mix(v0[0] - v1[0], ax, main); y = mix(v0[1] - v1[1], ay, main); z = mix(v0[2] - v1[2], az, main); qblend(q1, 0, q2, 0, q1, 0, main); curl = mix(hold.kind === 'short' ? 0.85 : 0.62, 1, main);
        } else {
          // A free arm: elbows bent, swinging against the legs.
          const swing = Math.sin((this.phase + (S === 'L' ? 0.0 : 0.5)) * Math.PI * 2) * this.legs * mix(0.10, 0.26, clamp(speed / 7)); rotate(v0, 0, pose.q, B.chest * 4, sgn * mix(0.25, 0.17, runs), mix(-0.42, -0.24, clamp(this.legs * speed / 5)) + Math.abs(swing) * 0.25, -0.10 + swing * -1 - runs * 0.08);
          qturn(q2, 0, rig.forward[S], rig.fist[S], -sgn * 0.15, mix(-0.9, 0.1, clamp(this.legs * speed / 5)), -0.6, -sgn * 0.2, 0.5, -0.8); x = mix(centre[0] + v0[0], ax, main); y = mix(centre[1] + v0[1], ay, main); z = mix(centre[2] + v0[2], az, main); qblend(q1, 0, q2, 0, q1, 0, main); curl = mix(0.45, 1, main); if (hold.kind === 'pole') reachIt = 1;
        }
      }
      const own = (S === 'L' ? taken : lefty ? 0 : Math.max(taken, this.bare) * this.bare) * reachIt;
      if (own > 0.001) { x = mix(x, handP[S][0], own); y = mix(y, handP[S][1], own); z = mix(z, handP[S][2], own); qblend(q1, 0, q1, 0, handQ[S], 0, own); curl = mix(curl, 0.35, own * (S === 'L' ? 1 : 0)); }
      // The free hand: up against a blinding light, or steadying a friend across the shoulders.
      const spare = (1 - main) * Math.max(this.dazzle, this.load) * (1 - taken);
      if (spare > 0.01) { const l = this.load > this.dazzle, h = l ? B.upperarmL * 3 : B.head * 3; rotate(v0, 0, pose.q, l ? B.chest * 4 : B.head * 4, l ? sgn * 0.05 : sgn * 0.09, l ? 0.10 : 0.055, l ? -0.2 : -0.17); if (l && S === 'R') v0[0] += pose.p[B.upperarmR * 3] - pose.p[h]; qturn(q2, 0, rig.forward[S], rig.fist[S], -sgn * 0.8, l ? 0.5 : 0.12, l ? 0.1 : -0.1, 0.0, 0.55, l ? -0.8 : 0.8); x = mix(x, pose.p[h] + v0[0], spare); y = mix(y, pose.p[h + 1] + v0[1], spare); z = mix(z, pose.p[h + 2] + v0[2], spare); qblend(q1, 0, q1, 0, q2, 0, spare); curl = mix(curl, 0.25, spare); }
      if (s.seat && s.seat.pose !== 'stand' && taken > 0.5) { const h = s.seat.hands[S === 'L' ? 0 : 1]; x = h[0]; y = h[1]; z = h[2]; qturn(q1, 0, rig.fist[S], rig.forward[S], sgn * -0.35, 0.9, 0.1, 0, -0.1, -1); rotate(v1, 0, q1, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); x -= v1[0]; y -= v1[1]; z -= v1[2]; curl = 1; }
      // The shoulder blade follows a far reach.
      const cl = B[`clav${S}`], ua = B[`upperarm${S}`]; let rx = x - pose.p[ua * 3], ry = y - pose.p[ua * 3 + 1], rz = z - pose.p[ua * 3 + 2]; const far = Math.hypot(rx, ry, rz), k = smooth(0.32, 0.56, far) * 0.055 + 0.01; rx /= far; ry /= far; rz /= far;
      const cx = pose.p[ua * 3] - pose.p[cl * 3], cyy = pose.p[ua * 3 + 1] - pose.p[cl * 3 + 1], cz = pose.p[ua * 3 + 2] - pose.p[cl * 3 + 2]; PAIR0[0] = cx; PAIR0[1] = cyy; PAIR0[2] = cz; qturn(q2, 0, PAIR0, UP, cx + rx * k, cyy + ry * k, cz + rz * k, 0, 1, 0); qmul(q2, 0, q2, 0, pose.q, cl * 4); rig.place(pose, cl, q2, 0); rig.joint(pose, cl); rig.joint(pose, ua);
      // Elbows hang down and out; the trigger elbow lifts a little when aiming a long gun.
      const flare = main * zoom * (hold.kind === 'long' ? 0.35 : 0.1); rotate(v0, 0, pose.q, B.chest * 4, sgn * (0.42 + flare), -0.85 + flare * 0.8, 0.28); rig.reach(pose, ua, B[`forearm${S}`], i, 'arm', S, x, y, z, v0[0], v0[1], v0[2]);
      rig.place(pose, i, q1, 0); rig.joint(pose, i);
      // The turn of the wrist is shared with the forearm.
      const f = B[`forearm${S}`], ax_ = rig.bone[`fore${S}`]; qinvmul(q2, 0, pose.q, f * 4, q1, 0); const d = q2[0] * ax_[0] + q2[1] * ax_[1] + q2[2] * ax_[2], n = Math.hypot(d, q2[3]) || 1, sign = q2[3] < 0 ? -1 : 1; let half = 2 * Math.atan2((d * sign) / n, (q2[3] * sign) / n) * 0.75; half = clamp(half, -1.6, 1.6); qaxis(pose.local, B[`twist${S}`] * 4, ax_[0], ax_[1], ax_[2], half);
      this.fingers(S, curl, main > 0.5 && !oneHand ? (this.sinceShot < 0.09 ? 0.95 : zoom > 0.5 || this.sinceShot < 1 ? 0.6 : 0.18) : curl);
    }
    rig.solve(pose, B.fingAL, B.thumbL + 1); rig.solve(pose, B.fingAR, B.thumbR + 1);
  }

  /** The trigger hand in the gun's frame. */
  private grip(S: Side, hold: Hold, out: Flat) { const x = S === 'R' ? 1 : -1, k = hold.slope; if (hold.kind === 'hand') qturn(out, 0, this.rig.fist[S], this.rig.forward[S], 0, 0, -1, x * -0.25, -0.1, 0.05); else qturn(out, 0, this.rig.fist[S], this.rig.forward[S], x * -0.04, 0.95 - 0.42 * k, -0.3 - 0.55 * k, x * -0.16, -0.12 - 0.5 * k, -1); }
  /** The other hand: under the fore-end, or wrapped round the trigger hand on a pistol. */
  private support(S: Side, hold: Hold, away: number, out: Flat) { const x = S === 'R' ? 1 : -1; if (hold.kind === 'short') qturn(out, 0, this.rig.fist[S], this.rig.forward[S], x * -0.1, 0.8, -0.6, x * -0.55, -0.15, -0.8); else qturn(out, 0, this.rig.fist[S], this.rig.forward[S], x * 0.12, mix(0.02, 0.55, away), -1, x * -0.85, mix(0.42, 0.3, away), -0.4); }

  private fingers(S: Side, curl: number, trigger: number) {
    const { rig, pose } = this, f = rig.fist[S], h = rig.forward[S], sgn = S === 'R' ? 1 : -1, set = (bone: number, amount: number) => qaxis(pose.local, bone * 4, f[0] * sgn, f[1] * sgn, f[2] * sgn, amount);
    set(B[`fingA${S}`], 1.08 * curl); set(B[`fingB${S}`], 1.22 * curl); set(B[`indexA${S}`], 0.95 * trigger); set(B[`indexB${S}`], 1.1 * trigger);
    qaxis(q0, 0, h[0], h[1], h[2], -0.42 * sgn * curl); qaxis(q2, 0, f[0] * sgn, f[1] * sgn, f[2] * sgn, 0.42 * curl); qmul(pose.local, B[`thumb${S}`] * 4, q0, 0, q2, 0); set(B[`thumb2${S}`], 0.5 * curl);
  }

  /** The mount in world space, for the combat module. */
  private finish(s: Shown, cy: number, sy: number) {
    const m = this.mountPosition; if (s.seat && s.seat.pose !== 'stand') return;
    const x = m[0], z = m[2]; m[0] = s.position[0] + x * cy + z * sy; m[1] += s.position[1]; m[2] = s.position[2] - x * sy + z * cy; qaxis(q0, 0, 0, 1, 0, this.yaw); qmul(this.mountQuaternion, 0, q0, 0, this.mountQuaternion, 0);
  }
}
/** Actions that move the feet themselves. */
const WHOLE = new Set(['roll', 'getUp', 'kick']);
const SPINE: [number, number][] = [[1, 0.3], [2, 0.62], [3, 1]], SAVED = new Float32Array(BONES * 4), UP = Float32Array.of(0, 1, 0), PAIR0 = new Float32Array(3), TARGETS = new Float32Array(10), ZERO = new Float32Array(3);
const q3save = (i: number) => { SAVED.set(q3, i * 4); };

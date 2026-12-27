// Between the animator of the players and the recorded takes: which way the body turns, what it is about to do, and when the takes are his.
// While nobody aims or shoots, the body turns to where he goes, as in every game of this kind; the eyes stay with the player's view.
import { drive, wished } from '../../../shared/gait.ts';
import type { Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { clamp, ease, mix, qeuler, qmul, smooth, wrap } from '../players/maths.ts';
import { Pose, type Rig } from '../players/skeleton.ts';
import { AHEAD, Mover, Moves, type Way } from './moves.ts';
import { Bend } from './bend.ts';
import { LoadStep } from './load-step.ts';
import { Carriage } from './carriage.ts';
import { arms, trunk } from './laid.ts';
import { Strides, type Floor } from './strides.ts';

const all = new WeakMap<Rig, Moves>(), wish = { x: 0, z: 0 }, v: [number, number, number] = [0, 0, 0];
const TICK = 1 / 30, q0 = new Float32Array(4);
/** How soon a body has turned: a spring that does not swing over, per second. */
/** Metres per second from which nobody goes sideways any more; radians the hips give towards the way at a walk, sideways, backwards and half ahead; and radians they turn away from the gun at most. */
const SIDEWAYS = [1.9, 2.6], GIVE = [0.26, 0.24, 0.45], TWIST = 1.05;
/** How much of the recorded trunk shows up a stair, down it and in a bend. */
const LAYS = [0.85, 0.8, 0.8], /** Radians he leans forwards more than its man, up and down. */ MORE = [0.21, 0.3], /** Metres per second from which somebody going down a stair no longer lets his arms hang as at a walk, and from which he has the arms of a run. */ HURRIES = [1.3, 2];
/** Metres per second between which a man who stops gets up out of his braking step. */
const RISES = [0.4, 2.3];
/** The same of his hips alone: they stay at their lowest until he stands, and come up in about 0.3 seconds. Metres a second, and how fast. */
const SITS = [0.05, 0.6, 7];
/** Metres a second below which somebody who lets go of the keys behind his gun, or beside his way, is planned as a man who stands: his next step goes to where he will stand. Later, his feet still finished the steps of a run that was over, and his legs hung aside like a plank for a quarter of a second. */
const HALTS = 2.2;
/** Metres between the shoes of somebody who goes sideways or backwards. */
const APART = 0.09;
const TURN = 9.5, TURN_OPENS = 7, TURN_AIMED = 15, TURN_PUSHED = 20;
/** How much slower somebody turns round who is bent double. */
const DUCKED = 0.45;

/** Does a man of this size stand in something there? The world of the simulation knows. */
export type Blocked = (x: number, y: number, z: number, radius: number, height: number) => boolean;

export class Walk {
  /** The takes move him now. */
  on = false; started = false; ended = false;
  yaw = 0; stretch = 1;
  /** 0 to 1: how much of the trunk belongs to the takes, and how far he has let go of looking where the player looks. */
  weight = 0; loose = 0;
  /** Radians he still has to turn to face his way. Left is positive. */ left = 0;
  private spin = 0; private mover: Mover; private way: Way = { vx: 0, vz: 0, yaw: 0, ahead: new Float32Array(AHEAD.length * 3) };
  /** He came to a halt with his legs apart, behind a gun or from the side: from walking pace on whoever plans the legs of a standing man has them, see Body. */ halted = false;
  private hadX = 0; private hadZ = 0; private changed = false; private rests = 9; private stopped = 0; private away = false;
  constructor(rig: Rig) { let m = all.get(rig); const { info, bin } = rig.motion.moves!; if (!m) all.set(rig, (m = new Moves(bin, info, rig, new Pose()))); this.mover = new Mover(m, rig, new Pose(), new Pose()); }
  /**
   * Something stands in his way. 'along': he is pushed along it, so his body turns that way and his legs do the speed he really has.
   * 'held': it stops him, so the run ends and he stands at it.
   */
  against: '' | 'along' | 'held' = ''; /** He takes a step away from a blow, see gives.ts: the push of it does not set him walking. */ holds = false; private stuck = 0; /** Which side of him the wall is on that pushes him along: -1 left, 1 right. */ side = 0;
  private press(dt: number, s: Shown, vx: number, vz: number, blocked: Blocked | undefined) {
    const ask = Math.hypot(wish.x, wish.z), speed = Math.hypot(vx, vz), p = s.position, ux = wish.x / (ask || 1), uz = wish.z / (ask || 1);
    // The wall is asked for only when he does not get what he wants. Low things he steps over are not in the way.
    const lost = ask > 0.5 && (vx * ux + vz * uz < ask * 0.8), wall = lost && !!blocked && blocked(p[0] + ux * 0.13, p[1] + 0.42, p[2] + uz * 0.13, 0.31, 0.95);
    this.stuck = wall && speed < (this.against === 'held' ? 0.6 : 0.4) ? this.stuck + dt : 0;
    this.against = !wall ? '' : this.stuck > 0.15 ? 'held' : speed > 0.5 ? 'along' : this.against;
    if (this.against === 'along' && speed > 0.3) { const a = (wish.x * -vz + wish.z * vx) / speed; if (Math.abs(a) > 0.2) this.side = Math.sign(a); wish.x = vx; wish.z = vz; } else if (this.against === 'held') wish.x = wish.z = 0;
  }
  /** He is on his way through a door frame. */
  get frame() { return this.on && this.slot !== 0; }
  /** The door before him, until his chest is in it: which shoulder he pulls back, 1 left, -1 right. */
  get door() { return this.on && this.slot !== 0 && this.enters ? Math.sign(this.carriage.slip || this.slot) : 0; }
  private enters = false;
  private slot = 0; private asks = 0; private slipV = 0;
  /** Metres between the walls to his left and right at a place on his way, and which one is nearer: -1 left, 1 right. More than 1.15 m is nothing to think about. */
  private gap(s: Shown, ux: number, uz: number, on: number, blocked: Blocked): [number, number] {
    const p = s.position, x = p[0] + ux * on, z = p[2] + uz * on, wall = (n: number) => { for (let d = 0.3; d < 0.86; d += 0.11) if (blocked(x - uz * n * d, p[1] + 0.9, z + ux * n * d, 0.05, 0.5)) return d; return 9; }, l = wall(-1), r = l > 1 ? 9 : wall(1);
    return [l + r, l < r - 0.02 ? -1 : 1];
  }
  /** A door frame: he pulls back the shoulder that is nearer to it and leads with the other one. Not in a corridor, which is narrow before and behind him too. */
  private slips(dt: number, s: Shown, vx: number, vz: number, blocked: Blocked | undefined) {
    const speed = Math.hypot(vx, vz);
    if ((this.asks += dt) > 0.05) {
      this.asks = 0; this.slot = 0;
      if (blocked && speed > 0.7 && !s.state.aiming && this.on) {
        const ux = vx / speed, uz = vz / speed; let [wide, near] = this.gap(s, ux, uz, speed * 0.3, blocked); this.enters = this.gap(s, ux, uz, 0, blocked)[0] > 1.15; for (const on of [speed * 0.1, 0, -0.2]) if (wide > 1.15) [wide, near] = this.gap(s, ux, uz, on, blocked);
        if (wide < 1.15 && (this.gap(s, ux, uz, 0.85, blocked)[0] > 1.15 || this.gap(s, ux, uz, -0.75, blocked)[0] > 1.15)) this.slot = (this.slot || (near > 0 ? -1 : 1)) * mix(0.5, 0.74, smooth(1.4, 3.2, speed)) * smooth(1.2, 0.95, wide);
      }
    }
    // Once a shoulder leads it goes on leading until he is through.
    const c = this.carriage, to = this.slot && Math.abs(c.slip) > 0.05 ? Math.abs(this.slot) * Math.sign(c.slip) : this.slot; const w = to ? 17 : 9, h = Math.min(dt, 1 / 30); this.slipV += ((to - c.slip) * w * w - 2 * w * this.slipV) * h; c.slip += this.slipV * h;
  }
  /** Seconds since he last went sideways or backwards behind his gun. */ sidled = 9; readonly strides = new Strides(); private carries = (n: number) => this.mover.down[n]; private lands = (n: number, out: Float32Array) => this.mover.lands(n, out); private feet = new Float32Array(6);
  /** The legs of this frame. `feet`: where the animator drew the shoes last, for the first frame. */
  legs(dt: number, rig: Rig, pose: Pose, s: Shown, vx: number, vz: number, world: Floor | null, gives: number, drawn: { fx: number; fz: number; fyaw: number }[]) {
    drawn.forEach((f, n) => { this.feet[n * 3] = f.fx; this.feet[n * 3 + 1] = f.fz; this.feet[n * 3 + 2] = f.fyaw; });
    this.strides.brace = this.strides.ends && !this.mover.aside && !s.state.aiming ? smooth(1.8, 3.4, this.fast) * this.loose : 0;
    this.strides.draw(dt, rig, pose, s.position, this.yaw, vx, vz, this.stretch, this.carries, this.lands, this.feet, world, gives - this.carriage.drop + this.carriage.bob + this.load.height, this.carriage.wide, this.carriage.track, this.way.ahead, this.bend.lean, this.bend.runs, this.brake);
    // The animator's own feet go on from here when the takes are over.
    this.strides.foot.forEach((f, n) => { drawn[n].fx = f.x; drawn[n].fz = f.z; drawn[n].fyaw = f.yaw; });
  }
  get phase() { return this.strides.climb.on ? this.strides.climb.phase : this.mover.phase; }

  /** He goes backwards, or sideways with quick steps, and looks where he looked. */ private backs = false;
  /**
   * Which way the hips face while the eyes and the gun hold on to something else. Walking they give a little towards the way and the legs step sideways or backwards.
   * Too fast for that they turn until he runs, forwards or backwards, and only the chest stays with the gun.
   */
  private hips(goes: number, looks: number, speed: number) {
    const off = wrap(goes - looks), a = Math.abs(off), quick = smooth(SIDEWAYS[0], SIDEWAYS[1], speed); this.backs = this.mover.backs = a > (this.backs ? 1.75 : 2.05);
    const back = this.backs ? Math.PI - a : 0, slow = this.backs ? -Math.min(back, GIVE[1]) : Math.min(a, a < 0.9 ? GIVE[2] : GIVE[0]), fast = this.backs ? -Math.min(back, TWIST) : Math.min(a, TWIST), by = mix(slow, fast, quick) * Math.sign(off);
    const left = Math.abs(wrap(off - by)); this.mover.aside = this.backs || left > (this.mover.aside ? 0.55 : 0.75); return looks + by;
  }
  /** Which way the hips face this frame. False: not his business, the animator turns him as it always did. `acts`: his arms and his chest do something, a throw, and his legs go on. */
  turn(dt: number, s: Shown, able: boolean, sinceShot: number, vx: number, vz: number, yaw: number, blocked?: Blocked, acts = false): boolean {
    this.started = this.ended = false; this.left = 0; const p = s.state;
    this.mover.stroll = this.strides.stroll = !!p.stroll && !p.aiming && p.stance === 'stand';
    if (!able) { this.brake = 0; this.against = ''; this.ended = this.on; this.leave(); this.weight = ease(this.weight, 0, 12, dt); this.loose = ease(this.loose, 0, 16, dt); this.away = false; return false; }
    wished(p.motion?.wish, wish); if (!p.aiming) this.press(dt, s, vx, vz, blocked); else this.against = ''; const wants = Math.hypot(wish.x, wish.z), speed = Math.hypot(vx, vz), free = !p.aiming && sinceShot > 1.1 && s.zoom < 0.3 && !acts;
    this.slips(dt, s, vx, vz, blocked);
    this.changed = Math.abs(wish.x - this.hadX) + Math.abs(wish.z - this.hadZ) > 0.6; this.hadX = wish.x; this.hadZ = wish.z;
    const halts = this.on && wants < 0.1 && speed < HALTS && (this.mover.aside || !free); if (this.against === 'held' || halts || (this.halted && wants < 0.1 && speed < HALTS + 0.3)) { this.rests = Math.max(0.2, this.rests + dt); this.halted ||= halts; } else if (wants > 0.1 || speed > 0.25) this.rests = 0; else this.rests += dt;
    const goes = wants > 0.1 ? Math.atan2(-wish.x, -wish.z) : speed > 0.8 ? Math.atan2(-vx, -vz) : this.yaw;
    if (this.holds && wants < 0.1) this.rests = Math.max(0.2, this.rests);
    const takes = this.rests < 0.2; if (wants > 0.1 || speed < 0.25) this.halted = false;
    if (takes && !this.on) { this.on = this.started = true; this.yaw = yaw; this.spin = 0; this.mover.stop(); this.strides.forget(); this.load.forget(); this.carriage.forget(); this.bend.forget(); this.brake = 0; } else if (!takes && this.on) { this.leave(); this.ended = true; }
    this.weight = ease(this.weight, this.on && !p.aiming ? 1 : 0, 9, dt);
    // Having stopped he stays as he stands until the player looks somewhere else.
    if (this.rests === 0 || this.against === 'held') { this.stopped = s.yaw; this.away = free; } else if (!free || Math.abs(wrap(s.yaw - this.stopped)) > 0.5) this.away = false;
    this.loose = ease(this.loose, free && (this.on || this.away) ? 1 : 0, free ? 9 : 20, dt);
    if (!this.on) { if (!this.away) return false; this.yaw = yaw; return true; }
    // Who went backwards and lets go of the gun opens his hips step by step: his legs go on sideways until he faces near enough to his way.
    if (free) { this.backs = this.mover.backs = false; if (this.mover.aside) this.mover.aside = speed > 0.8 && Math.abs(wrap(Math.atan2(-vx, -vz) - this.yaw)) > 0.95; } const opens = free && this.mover.aside, want = free ? goes : this.hips(goes, s.yaw, Math.max(speed, Math.min(wants, speed + 1))), k = (this.against === 'along' ? TURN_PUSHED : opens ? TURN_OPENS : free ? TURN : TURN_AIMED) * (1 - DUCKED * this.ducks); this.lead(want, k, vx, vz);
    [this.yaw, this.spin] = spring(this.yaw, this.spin, want, k, dt); this.left = free && this.on ? wrap(want - this.yaw) : 0; return true;
  }
  /** The shoes were drawn somewhere else than the takes put them. */
  moved(at: readonly { x: number; z: number; yaw: number }[]) { if (this.on) at.forEach((f, n) => this.strides.move(n, f.x, f.z, f.yaw)); }
  /** Places are told in another frame from here on: the shoes he had are nowhere now. */
  forget() { this.on = this.started = this.ended = false; this.mover.stop(); this.strides.forget(); }
  private leave() { if (this.on) { this.on = false; this.mover.stop(); } }

  /** The way he will go if nothing changes: the simulation's own steps, thought ahead. */
  private lead(want: number, k: number, vx: number, vz: number) {
    const w = this.way; w.vx = v[0] = vx; w.vz = v[2] = vz; w.yaw = this.yaw; let x = 0, z = 0, yaw = this.yaw, spin = this.spin, m = 0;
    for (let i = 1; i <= AHEAD[AHEAD.length - 1]; i++) { drive(v, wish.x, wish.z, 1, TICK); x += v[0] * TICK; z += v[2] * TICK; [yaw, spin] = spring(yaw, spin, want, k, TICK); if (i === AHEAD[m]) { w.ahead[m * 3] = x; w.ahead[m * 3 + 1] = z; w.ahead[m * 3 + 2] = yaw; m++; } }
  }
  pose(dt: number, out: Pose, shown: Pose, low = 0, bare = shown) { this.way.yaw = this.yaw; this.mover.treads = Math.max(smooth(-0.14, -0.36, this.strides.climbs), this.strides.stairs); this.carriage.climb(this.strides.high); this.carriage.asks = Math.hypot(this.hadX, this.hadZ); { const v_ = Math.hypot(this.way.vx, this.way.vz), lets = Math.hypot(this.hadX, this.hadZ) < 0.1 && this.against === ''; this.mover.halts = lets && v_ > 0.25; this.strides.ends = lets; if (!lets) this.fast = v_; /* He comes up while he still slows down, and stands tall as soon as he stands. */ const on = lets ? smooth(1.8, 4.2, this.fast) * smooth(RISES[0], RISES[1], v_) : 0; this.brake += (on - this.brake) * (1 - Math.exp(-(on > this.brake ? 24 : 16) * dt)); this.carriage.brake = this.brake; const deep = lets ? smooth(1.8, 4.2, this.fast) * smooth(SITS[0], SITS[1], v_) : 0; this.carriage.sits += (deep - this.carriage.sits) * (1 - Math.exp(-(deep > this.carriage.sits ? 24 : lets ? SITS[2] : 16) * dt)); } this.mover.late = this.strides.late; this.sidled = this.mover.aside ? 0 : this.sidled + dt; this.strides.apart = this.mover.aside ? Math.max(0.03, ease(this.strides.apart, APART, 9, dt)) : ease(this.strides.apart, 0, 9, dt); this.carriage.levels = ease(this.carriage.levels, this.mover.aside ? 1 : 0, 9, dt); if (this.strides.left) this.mover.finds(this.strides.stance); this.mover.step(dt, this.way, this.changed, out, shown, bare); this.changed = false; this.stretch = this.mover.stretch; const w = this.way; this.bend.step(dt, w.vx, w.vz, this.yaw, w.ahead); this.carriage.bent = this.bend.much; this.carriage.gives = Math.max(0, this.strides.dips); this.carriage.lead = this.bend.chest; const { foot, climb } = this.strides, down = climb.on ? [foot[0].down, foot[1].down] : this.mover.down; this.carriage.step(dt, out, Math.hypot(w.vx, w.vz), -w.vx * Math.sin(this.yaw) - w.vz * Math.cos(this.yaw), 1, this.phase, this.strides.climbs, low, (down[1] ? 1 : 0) - (down[0] ? 1 : 0)); this.lays(dt, out, low);
    const speed = Math.hypot(w.vx, w.vz);
    const flat = this.mover.aside || this.against || this.strides.ends || this.loose < 0.95 ? 0 :
      (1 - low) * this.weight * (1 - this.bend.much) * (1 - this.strides.stairs) *
      smooth(0.15, 0.04, Math.abs(this.strides.climbs)) * smooth(0.5, 1, this.strides.leaves) * smooth(0.8, 1.5, speed);
    this.load.step(dt, out, foot, speed, this.phase, flat, this.strides.stroll);
    this.strides.rollIn = this.load.rollIn;
    this.load.brake(dt, out, this.strides.ends && !this.mover.aside && (foot[0].down || foot[1].down) ? smooth(1.8, 3.5, this.fast) * smooth(0.82, 0.08, speed) * (1 - low) * this.loose : 0);
  }
  private readonly load = new LoadStep();
  /** 0 to 1: how much of his chest and arms is from a recorded stride up a stair, down it or through a bend, and not from the run on the flat. */ laid = 0;
  /** Radians he may bow further than on the flat: up a stair, and onto a block. */ get bows() { return this.up * MORE[0] + this.carriage.steps * 0.2; }
  /** 0 to 1: he runs up or down a stair, and his arms work. */ get treads() { return Math.max(this.strides.stairs, this.down * smooth(HURRIES[0], HURRIES[1], Math.hypot(this.way.vx, this.way.vz))); }
  private up = 0; private down = 0; private round = 0; private turns = 0;
  /** The legs find their own way over treads and through bends. Trunk and arms of a man who really did that go over them, in step. */
  private lays(dt: number, out: Pose, low: number) {
    const { strides, bend } = this, { vx, vz } = this.way, v = Math.hypot(vx, vz), can = this.mover.aside || this.against !== '' ? 0 : (1 - low) * (1 - this.brake) * smooth(0.6, 1.2, v);
    this.up = ease(this.up, strides.stairs * can, 8, dt); this.down = ease(this.down, (strides.foot.some((f) => !f.down && f.next < f.lf - 0.1) && strides.climbs < 0.1 ? 1 : smooth(-0.14, -0.3, strides.climbs)) * can * (1 - strides.stairs), 8, dt); this.round = ease(this.round, bend.much * can * (1 - this.up) * (1 - this.down) * smooth(2, 3, v) * smooth(6, 5, v), 12, dt);
    const off = v > 0.8 ? clamp(wrap(Math.atan2(-vx, -vz) - this.yaw), -0.6, 0.6) : 0; this.turns = ease(this.turns, off, 20, dt); const p = this.phase, left = bend.lean < 0;
    trunk(out.local, 'bend', p, this.round * LAYS[2], left, this.turns); arms(out.local, 'bend', p, this.round * LAYS[2], left);
    trunk(out.local, 'climb', p, this.up * LAYS[0], false, this.turns); arms(out.local, 'run', p, this.up * LAYS[0]);
    trunk(out.local, 'descend', p, this.down * LAYS[1], false, this.turns); { const runs = smooth(HURRIES[0], HURRIES[1], v); arms(out.local, 'descend', p, this.down * LAYS[1] * (1 - runs)); arms(out.local, 'run', p, this.down * LAYS[1] * runs); }
    // Nobody carried a pack and a rifle in those takes, and nobody was in a hurry.
    { const fore = this.up * MORE[0] + this.down * MORE[1]; if (fore > 0.002) { qeuler(q0, 0, 0, -fore / 3, 0); for (const b of [B.spine1, B.spine2, B.chest]) qmul(out.local, b * 4, q0, 0, out.local, b * 4); } }
    this.laid = 1 - (1 - this.up * 0.1) * (1 - this.down * 0.55) * (1 - this.round * LAYS[2]);
  }
  /** He stands already and the trunk still comes to rest. `low`: he crouches, and then nothing lifts his hips to where a standing man has them. */
  arrives(dt: number, out: Pose, low = 0) { if (this.on || this.rests > 2) return 0; this.brake *= Math.exp(-12 * dt); this.carriage.brake = this.brake; this.carriage.sits *= Math.exp(-SITS[2] * dt); this.carriage.step(dt, out, 0, 0, 1 - low, 0); this.load.brake(dt, out, 0); return this.carriage.drop; }
  /** 0 to 1: he has let go of the keys at a run and brakes with his whole body: hips down, chest back, arms out. */ brake = 0; private fast = 0;
  readonly carriage = new Carriage(); /** How he lies in a bend. */ readonly bend = new Bend();
  // Quicker, shorter steps. Mover fits their length back to ground speed
  // before Strides fixes each planted foot in world space.
  set check(k: number) { this.mover.check = k; }
  /** 0 to 1: how far he ducks just now. */ ducks = 0;
  /** What the simulation asks of him, metres per second in the world. */
  get wish() { return wish_(this.hadX, this.hadZ); }
}
const asked = { x: 0, z: 0 }, wish_ = (x: number, z: number) => { asked.x = x; asked.z = z; return asked; };
/** One step towards an angle, without swinging over. Near a half turn he keeps to the side he has begun to turn to. */
function spring(x: number, v0: number, to: number, w: number, dt: number): [number, number] {
  let d = wrap(to - x); if (Math.abs(d) > 2.5 && Math.abs(v0) > 0.6 && Math.sign(d) !== Math.sign(v0)) d += Math.sign(v0) * 2 * Math.PI;
  const e = Math.exp(-w * dt), j = v0 - d * w, y = (-d + j * dt) * e; return [x + d + y, clamp((v0 - j * w * dt) * e, -9.5, 9.5)];
}

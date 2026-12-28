import { CHEST, STEP } from '../../../shared/over.ts';
import { B } from './data.ts';
import { clamp, ease, mix, qaxis, qblend, qeuler, qmul, qturn, rotate, smooth, type Flat } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';

// Over a rail, a wall or onto a block, with his hands on the edge. shared/over.ts moves him; here the body shows how: nothing runs by a clock,
// everything by where the edge is from him. So the hand stays on one place of the edge while he goes past it, and no boot goes through it.
// The body's frame: feet at 0, forward is -z, right is +x.

type Side = 'L' | 'R';
const SIDES = ['L', 'R'] as const, q = new Float32Array(4), r = new Float32Array(4), spread = new Float32Array(4), v = new Float32Array(3), to: Flat = new Float32Array(3);
interface Hand { p: Flat; q: Flat; fist: number; wall: number; on: number; pole: Flat }
interface Ground { groundHeight(x: number, z: number, max: number): number; vehicleTop?(x: number, z: number, max: number): number }
interface Boot { x: number; y: number; z: number; /** Still pushes on the ground where it stood. */ stands: boolean; wx: number; wy: number; wz: number; face: number; tip: number }
const boot = (): Boot => ({ x: 0, y: 0, z: 0, stands: false, wx: 0, wy: 0, wz: 0, face: 0, tip: 0 });
/** Metres up to which he steps on it or strides over it like over a stair, and from where he needs the hand. */
const STEPS = 0.56, NEEDS = 0.72;
/** Metres from the hips to the ground of a man who stands. */
const HIPS = 0.93;

/** The grip of the gun in the hand that does not hold the edge, metres from the shoulder: ahead, to the side, below. How far the barrel stays over the top, and how far it points across him. */
const AHEAD = 0.44, ASIDE = 0.04, BELOW = 0.26, CLEAR = 0.09, ACROSS = 0.2;

export class Vaults {
  readonly hands: Record<Side, Hand>;
  private readonly boots = { L: boot(), R: boot() };
  /** The edge: a place on it, the way over it, how high it is and how deep the thing behind it. */
  private ex = 0; private ez = 0; private nx = 0; private nz = -1; private top = 0; private deep = 0; private from = 0; private known = false;
  private down = 0; private bend = 0; private roll = 0; private turn = 0; private time = 0; private fast = 0;
  private loads = false;
  private skipped = 0; private load = 0;
  /** At 60 Hz we sometimes see the jump half a simulation tick late. Keep the previous floor
   * under both feet even in that first picture, after the animator has blended the poses. */
  takeUp(climbed: number) {
    if (!this.loads) return 0;
    if (this.skipped < 0) this.skipped = clamp(climbed, 0, 0.12);
    return this.skipped * this.load;
  }
  climbs = false;
  /** Of something low: the foot that goes up first, the one he does not push off with. */
  private first: Side = 'R';
  /** How fast he comes down behind the edge, metres a second: his knees take that. */
  sinks = 0; private wasY = 0;
  /** Has had hold of the edge, and how far the hand has gone from it since, 0 to 1. */
  private readonly held = { L: false, R: false }; private readonly gone = { L: 0, R: 0 };
  /** Which way over it he goes, seen from his body: for the gun. */ private wayX = 0; private wayZ = -1;
  /** Metres from him to the edge, less than 0 behind it, and how far his feet are below it. For the measuring tool. */
  ahead = 0; rise = 0;
  constructor(hands: Record<Side, Hand>) { this.hands = hands; }
  get on() { return this.known; }
  end() { this.known = false; }

  /** Looks for the edge once, from where he takes off. */
  begin(w: Ground, pos: ArrayLike<number>, m: { action: string; x: number; y: number; z: number }, pace: number) {
    const [x, y, z] = [pos[0], pos[1], pos[2]], l = Math.hypot(m.x - x, m.z - z), high = (a: number, b: number) => Math.max(w.groundHeight(a, b, m.y + 0.05), w.vehicleTop?.(a, b, m.y + 0.05) ?? -Infinity);
    this.known = false; if (l < 0.1) return; this.nx = (m.x - x) / l; this.nz = (m.z - z) / l; this.top = m.y; this.from = y; this.climbs = m.action === 'climb' || m.y - y >= CHEST; this.time = 0; this.fast = pace; this.loads = false; this.skipped = -1;
    let d = 0.1; while (d < l && high(x + this.nx * d, z + this.nz * d) < m.y - 0.12) d += 0.02;
    this.ex = x + this.nx * d; this.ez = z + this.nz * d; this.deep = 0; while (this.deep < 1.2 && high(this.ex + this.nx * (this.deep + 0.02), this.ez + this.nz * (this.deep + 0.02)) > m.y - 0.3) this.deep += 0.04;
    this.down = 0; this.bend = 0; this.roll = 0; this.turn = 0; this.known = true;
    for (const S of SIDES) { this.boots[S].stands = false; this.hands[S].on = 0; this.held[S] = false; this.gone[S] = 0; }
    // On an oblique approach the wall is at a different depth under each toe.
    if (this.climbs) for (const S of SIDES) {
      const side = S === 'L' ? -0.18 : 0.18;
      let a = -0.2, b = 0.2;
      for (let i = 0; i < 6; i++) {
        const mid = (a + b) / 2;
        if (high(this.ex + this.nx * mid - this.nz * side, this.ez + this.nz * mid + this.nx * side) < m.y - 0.12) a = mid;
        else b = mid;
      }
      this.boots[S].face = b - 0.12;
    }
    this.sinks = 0; this.wasY = y;
  }

  /** Where the feet were drawn last, in the world: the one behind pushes him off. */
  plants(L: ArrayLike<number>, R: ArrayLike<number>) {
    // Only a grounded start has two shoes to push from. Keep both original contacts during the crouch.
    this.loads = this.climbs && this.fast < 1.5;
    if (this.loads) {
      for (const S of SIDES) {
        const p = S === 'L' ? L : R, o = this.boots[S];
        o.wx = p[0]; o.wy = p[1]; o.wz = p[2];
      }
      return;
    }
    const along = (p: ArrayLike<number>) => p[0] * this.nx + p[2] * this.nz, S: Side = L[1] - R[1] > 0.06 ? 'R' : R[1] - L[1] > 0.06 ? 'L' : along(L) > along(R) ? 'L' : 'R', p = S === 'L' ? L : R, o = this.boots[S];
    this.first = S === 'L' ? 'R' : 'L'; if (p[1] < this.from + 0.16) { o.stands = true; o.wx = p[0]; o.wy = this.from + 0.095; o.wz = p[2]; }
  }

  /**
   * Where the other hand has the gun meanwhile, by its grip: held out before his ribs, clear of the legs that swing through under it and with the stock out of his face, the muzzle ahead and down.
   * It is lifted only as far as the top he goes over needs, so the barrel never goes into the edge. `long`: metres from the grip to the muzzle.
   */
  carries(pose: Pose, long: number, at: Float32Array, turn: Float32Array) {
    const sh = B.upperarmR * 3, X = this.wayX, Z = this.wayZ, small = 1 - smooth(0.25, 0.5, long);
    // Right of his way is (-Z, X). The barrel points a little across him, as in the hand of somebody who runs with it.
    at[0] = pose.p[sh] + X * AHEAD - Z * ASIDE; at[1] = pose.p[sh + 1] - BELOW; at[2] = pose.p[sh + 2] + Z * AHEAD + X * ASIDE;
    const mine = this.ahead - (at[0] * X + at[2] * Z), tip = mine - long * 0.95;
    // Over it or before it with the muzzle over it: as low as the top lets it be. A hand's width before the edge it begins to give way.
    const over = smooth(0.22, 0.02, tip) * smooth(-this.deep - 0.35, -this.deep - 0.1, mine), room = at[1] - (this.rise + CLEAR), low = -0.5 + 0.2 * small, least = Math.asin(clamp(-room / Math.max(long, 0.1), -0.9, 0.5));
    if (room < 0) at[1] -= room * over;
    const pitch = mix(low, Math.max(low, least), over); qeuler(turn, 0, Math.atan2(-X, -Z) + ACROSS, pitch, -0.3);
  }

  /** Metres a wrist has to go up on its way to the edge or home from it, so that it goes over the top and not through the front of it. Far below the top it is not on its way there. */
  wrist(x: number, y: number, z: number): number {
    if (!this.known) return 0;
    const before = this.ahead - (x * this.wayX + z * this.wayZ), need = this.rise + 0.03 - y;
    return need <= 0 ? 0 : need * (1 - smooth(0.26, 0.38, need)) * smooth(0.13, 0.03, before) * smooth(-this.deep - 0.12, -this.deep, before);
  }

  /** On its way there out of the run the barrel may not go through the edge either: it comes up as far as its muzzle would be too low. */
  clears(long: number, at: Float32Array, turn: Float32Array) {
    rotate(v, 0, turn, 0, 0, 0, -long); const X = this.wayX, Z = this.wayZ, grip = this.ahead - (at[0] * X + at[2] * Z), tip = grip - (v[0] * X + v[2] * Z);
    const need = (this.rise + 0.05 - (at[1] + v[1])) * smooth(0.75, 0.06, tip) * smooth(-this.deep - 0.3, -this.deep - 0.02, grip); if (need <= 0) return;
    // Most of it is the wrist, which tips the muzzle up, and the rest the arm.
    const l = Math.hypot(v[0], v[2]) || 1, was = Math.asin(clamp(v[1] / long, -1, 1)), up = Math.min(0.9, Math.asin(clamp((v[1] + need * 0.75) / long, -0.95, 0.8))) - was;
    if (up > 0) { qaxis(q, 0, -v[2] / l, 0, v[0] / l, up); qmul(turn, 0, q, 0, turn, 0); } at[1] += need - Math.max(0, Math.sin(was + Math.max(0, up)) * long - v[1]);
  }

  show(rig: Rig, pose: Pose, pos: ArrayLike<number>, yaw: number, w: Ground, dt: number, riseToFeet = 0) {
    this.time += dt; this.sinks = Math.max(0, (this.wasY - pos[1]) / dt); this.wasY = pos[1];
    const c = Math.cos(yaw), n = Math.sin(yaw), body = (x: number, y: number, z: number) => { const a = x - pos[0], b = z - pos[2]; to[0] = a * c - b * n; to[1] = y - pos[1]; to[2] = a * n + b * c; };
    const d = this.ahead = (this.ex - pos[0]) * this.nx + (this.ez - pos[2]) * this.nz, rise = this.rise = this.top - pos[1], tall = this.top - this.from, up = clamp((pos[1] - this.from) / Math.max(tall, 0.1)), end = Math.min(this.deep, 0.6);
    // Which way over it he goes, seen from his body: nearly always straight ahead.
    const fx = this.nx * c - this.nz * n, fz = this.nx * n + this.nz * c, broad = this.deep > 0.7, climbs_ = this.climbs; this.wayX = fx; this.wayZ = fz;
    /** 1 while his hips are over the edge, less before it and as soon as he sinks behind it: never so that they rise once more. */
    const falls = d < 0.05 ? smooth(this.top - 0.04, this.top - 0.8, pos[1]) : 0,
      /** 1 when he has opened up again for the next stride: begins as soon as the hand lets go, not only when he falls. */ opens = Math.max(falls, smooth(-this.deep - 0.3, -this.deep - 1.5, d)), above = smooth(climbs_ ? 0.75 : 1.5, climbs_ ? 0.2 : 1.1, d) * (broad ? smooth(-0.75, 0.05, d) : 1 - opens), dips = this.fast < 1.5 ? 0.17 * smooth(0, 0.07, this.time) * smooth(0.45, 0, up) : 0.07 * smooth(0.4, 0, up);
    /** 1 as soon as there is nothing under him any more: from there his legs reach for the ground, and his hips sink as evenly as he falls. */
    const past = broad ? 0 : smooth(-this.deep + 0.1, -this.deep - 0.62, d), sinks = d < 0.05 ? clamp((this.top - pos[1]) / Math.max(tall, 0.3)) : 0, over = smooth(climbs_ ? 0.75 : 1.5, climbs_ ? 0.2 : 1.1, d);
    // At a run he is over the edge before he is up, so he bends down to it by the way that is left too.
    const near = (a: number, b: number) => Math.max(smooth(a, b, up), smooth(0.95, 0.45, d) * smooth(0.05, 0.35, up));
    const climbs = this.climbs, hang = climbs ? smooth(0.95, 1.4, rise) : 0;
    const down = climbs ? dips + (broad ? 0.42 * above : mix(0.42 * over, 0.13, sinks)) * smooth(0.66, 0.1, rise) + 0.3 * smooth(1.35, 0.95, rise) * smooth(0.35, 0.9, rise) : dips + (broad ? 0.44 * above : mix(0.54 * over, 0.13, sinks)) * near(0.25, 0.8), bend = climbs ? 0.12 + 0.62 * above * smooth(1.15, 0.35, rise) - hang * 0.1 : 0.16 + (broad ? 0.78 : 0.68) * above * near(0, 0.5) + 0.2 * falls;
    /** 1 for something as low as a chair. */
    const low = 1 - smooth(STEPS, NEEDS, tall), steps = low > 0.5;
    const k = this.time <= dt * 1.01 ? 1 : 1 - Math.exp(-(climbs || this.fast < 4 ? 26 : 40) * dt); this.down += (mix(down, dips + 0.17 * (broad ? above : over), low) - this.down) * k; this.bend += (mix(bend, 0.2 + 0.2 * above, low) - this.bend) * k;
    this.roll += ((climbs || broad ? 0.05 : 0.38 * above * (1 - falls) * (1 - low)) - this.roll) * k; this.turn += ((climbs ? 0.08 : broad ? 0.1 : -0.34 * above * (1 - low)) - this.turn) * k;
    pose.root[0] = (climbs ? 0 : 0.10) * this.roll; pose.root[1] = -this.down; pose.root[2] = 0.14 * this.bend + (climbs ? 0.12 * smooth(1.35, 0.95, rise) * smooth(0.35, 0.9, rise) : 0);
    // Ease out of the deep tuck before solving the boots and hands at
    // the lip. Applying it after the solve would lift the planted foot.
    if (riseToFeet) {
      const dip = Math.max(0,-pose.root[1]-.18);
      pose.root[1] += riseToFeet*dip*dip/(.14+dip);
    }
    // Take up the first few centimetres of the simulation's jump in the legs. Release that
    // offset over the spring, before the arms pull. Neither the player nor the camera waits.
    const age = this.time - dt;
    if (this.loads) {
      const load = this.load = 1 - smooth(0.1, 0.35, age), squat = smooth(0, 0.1, age);
      pose.root[1] = mix(pose.root[1], this.from - pos[1] - 0.17 * squat, load);
      pose.root[2] += 0.12 * squat * load;
    }
    qeuler(q, 0, this.turn, -this.bend * 0.75, this.roll); pose.local.set(q, 0); qeuler(r, 0, -this.turn * 0.3, -this.bend * 0.16, -this.roll * 0.08); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);

    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, lead = S === (steps ? this.first : 'R'), o = this.boots[S];
      let x: number, y: number, z: number, tip: number;
      if (climbs || broad || steps) {
        // Boots on the wall and push; then the right one is on the edge, and the left one follows.
        const step = steps ? (lead ? smooth(1.0, 0.5, d) : smooth(0.3, 0.02, rise) * smooth(0.25, -0.1, d)) : lead ? smooth(climbs ? 0.66 : 0.75, climbs ? 0.26 : 0.3, rise) : smooth(climbs ? 0.34 : 0.3, 0.02, rise) * smooth(0.3, 0.02, d), wall = Math.max(d - 0.2, -0.05), on = Math.max(lead ? d + 0.17 : Math.min(d + 0.12, 0.1), -0.32);
        x = s * 0.12; y = mix(climbs ? 0.2 + (lead ? 0.12 : 0) + 0.12 * hang : 0.13, rise + 0.095, step) + Math.sin(Math.PI * step) * 0.13; z = -mix(climbs ? Math.min(wall, 0.24) : -0.12, on, step); tip = mix(climbs ? 0.75 : -0.35, 0, step);
        // Off something narrow the left one goes first, and the right one stands on it until then.
        if (!broad) { const goes = lead ? smooth(-0.22, -0.5, d) : smooth(0.16, -0.24, d); z = mix(z, lead ? 0.22 : -0.30, goes); y = mix(y, lead ? rise + 0.2 : 0.10, goes * 0.5); tip = mix(tip, lead ? -0.5 : 0.1, goes); }
      } else {
        // Both legs swing through beside the hand, to the right, the right one first.
        // The right one stretched out to the side and forward past the hand, the left one drawn up and behind it.
        const t = clamp((0.62 - d) / (1.05 + end)), out = Math.sin(Math.PI * clamp(t * 1.05)); x = s * 0.09 + out * (lead ? 0.52 : 0.40); y = 0.20 + out * (lead ? 0.38 : 0.30); z = lead ? mix(0.12, -0.52, smooth(0.05, 0.7, t)) : mix(0.42, 0.06, smooth(0.3, 1, t)); tip = lead ? 0.15 : -0.5 * (1 - smooth(0.4, 0.9, t));
      }
      if (past > 0) {
        // The one that lands goes ahead and down as far as it is long, the other one stays behind for the next stride.
        const lands = climbs || steps ? !lead : lead, hip = (foot - 2) * 3; rig.joint(pose, foot - 2);
        // And only once it is over the edge itself does it sink.
        const free = lands ? past : smooth(-this.deep - 0.38, -this.deep - 0.95, d);
        // The other knee comes through in the air already, so that the next stride goes on out of the landing.
        const swing = Math.max(smooth(0.25, 1, sinks), smooth(-this.deep - 0.4, -this.deep - 1.6, d));
        x = mix(x, s * 0.1, past); y = mix(y, pose.p[hip + 1] - (lands ? mix(0.68, 0.77, swing) : mix(0.56, 0.46, swing)), free); z = mix(z, pose.p[hip + 2] + (lands ? mix(-0.46, -0.2, sinks) : mix(0.42, -0.14, swing)), past); tip = mix(tip, lands ? mix(0.3, 0, sinks) : mix(-0.6, -0.2, swing), past);
      }
      // Before the edge a boot goes up along it, a toe's length away, and only then over it.
      if (y < rise + 0.10) { const over_ = x * fx + z * fz - (d - 0.2); if (over_ > 0 && over_ < 0.2 + this.deep + 0.12) { if (over_ < 0.5) { x -= fx * over_; z -= fz * over_; } else y = rise + 0.10; } }
      if (o.stands) {
        rig.joint(pose, foot - 2); body(o.wx, o.wy, o.wz); const hx = pose.p[(foot - 2) * 3], hy = pose.p[(foot - 2) * 3 + 1], hz = pose.p[(foot - 2) * 3 + 2], far = Math.hypot(to[0] - hx, to[1] - hy, to[2] - hz);
        if (far > 0.86 || this.time > 0.24) { o.stands = false; x = o.x; y = o.y; z = o.z; } else { x = o.x = to[0]; y = o.y = to[1] + 0.05 * smooth(0.02, 0.2, this.time); z = o.z = to[2]; tip = -0.5 * smooth(0, 0.2, this.time); }
      } else if (this.time > dt * 1.01) { const e = 1 - Math.exp(-24 * dt); x = o.x += (x - o.x) * e; y = o.y += (y - o.y) * e; z = o.z += (z - o.z) * e; }
      else { o.x = x; o.y = y; o.z = z; }
      if (climbs) {
        // Brace first the right boot and then the left at fixed heights on the face. As the
        // hips pass each foothold the leg extends, then folds to clear the lip.
        const press = smooth(lead ? 1.15 : 0.93, lead ? 0.88 : 0.69, rise) * smooth(lead ? 0.42 : 0.26, lead ? 0.70 : 0.53, rise) * smooth(0.75, 0.45, d);
        if (press > 0) {
          body(this.ex + this.nx * o.face - this.nz * s * 0.18, this.top - (lead ? 0.66 : 0.36), this.ez + this.nz * o.face + this.nx * s * 0.18);
          x = mix(x, to[0], press); y = mix(y, to[1], press); z = mix(z, to[2], press); tip = mix(tip, -0.35, press);
        }
        if (this.loads) {
          const ground = 1 - smooth(lead ? 0.10 : 0.15, lead ? 0.27 : 0.34, age);
          body(o.wx, o.wy, o.wz);
          x = mix(x, to[0], ground); y = mix(y, to[1], ground); z = mix(z, to[2], ground); tip = mix(tip, 0, ground);
        }
      }
      o.tip = tip = this.time <= dt * 1.01 ? tip : ease(o.tip, tip, 20, dt);
      // No boot goes through what he climbs over.
      if (!o.stands) { const a = d - (x * fx + z * fz); if (a < 0.02 && a > -this.deep - 0.12) y = Math.max(y, rise + 0.10); }
      { const wx = pos[0] + x * c + z * n, wz = pos[2] - x * n + z * c, floor = Math.max(w.groundHeight(wx, wz, pos[1] + STEP), w.vehicleTop?.(wx, wz, pos[1] + STEP) ?? -Infinity) - pos[1]; y = Math.max(y, floor + 0.095); }
      rig.joint(pose, foot - 2); rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, x, y, z, s * (climbs ? 0.5 : 0.25) + (climbs || broad || steps ? 0 : 0.35 * above), 0.35, -1); qeuler(q, 0, -s * 0.12, tip, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);

      // The hands. Over something low the left one alone, the gun is in the other.
      const h = this.hands[S], side = s * (climbs ? 0.23 : 0.2);
      if (steps || (S === 'R' && !climbs)) { h.on = 0; continue; }
      const in_ = broad && !climbs ? 0.24 : 0.07, gx = this.ex + this.nx * in_ + side * c, gz = this.ez + this.nz * in_ - side * n; body(gx, this.top, gz); const sh = (S === 'L' ? B.upperarmL : B.upperarmR) * 3; rig.solve(pose, B.chest, B.upperarmR + 1);
      const reach = Math.hypot(to[0] - pose.p[sh], to[1] + 0.03 - pose.p[sh + 1], to[2] - pose.p[sh + 2]), want = reach < (d > 0.1 ? (this.fast > 4 ? 1.2 : 0.98) : 0.76) && (climbs ? d > -0.28 && rise > -0.02 : d > -0.58 - end * 0.5) ? 1 : 0;
      if (want) this.held[S] = true;
      // On the edge by the time he is within reach of it; behind it the arm comes in.
      const lets = this.held[S] && !want; h.on = ease(h.on, want || lets ? 1 : 0, (this.fast > 4 && !climbs ? 36 : 26) * smooth(-0.03, climbs ? 0.12 : 0.08, this.time), dt); if (h.on > 0.97 && want) h.on = 1; const g = this.gone[S] = ease(this.gone[S], lets ? 1 : 0, 11, dt); h.wall = h.on * (1 - g); h.fist = mix(0.12, 0.35, g);
      qturn(h.q, 0, rig.forward[S], rig.fist[S], fx * 0.95 + -s * 0.2, -0.12, fz * 0.95, 0, -1, 0); rotate(v, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); h.p[0] = to[0] - v[0]; h.p[1] = to[1] + 0.025 - v[1]; h.p[2] = to[2] - v[2];
      if (g > 0.001) {
        // They come in from the edge to his ribs, bent, the left one ahead as in the next stride. Never like wings.
        qturn(spread, 0, rig.forward[S], rig.fist[S], -s * 0.25, -0.35, -0.9, 0, -1, 0); qblend(h.q, 0, h.q, 0, spread, 0, g);
        h.p[0] = mix(h.p[0], pose.p[sh] + s * 0.07, g); h.p[1] = mix(h.p[1], pose.p[sh + 1] - 0.4, g); h.p[2] = mix(h.p[2], pose.p[sh + 2] - (S === 'L' ? 0.26 : 0.08), g);
      }
      h.pole[0] = s * (climbs ? 1.2 : 0.8); h.pole[1] = climbs ? 0.4 : 0.1; h.pole[2] = 0.7;
    }
  }
}

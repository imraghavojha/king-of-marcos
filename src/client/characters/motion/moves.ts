// Recorded walking, running, starting, stopping and turning, and the choice among it. Every tenth of a second, and at once when the player
// wants something else, all recorded pictures are compared with where the body is about to go and with how its feet stand now; the nearest
// one plays on from there. The jump between the two dies away as a spring, so no joint ever stops or starts at once. This is how The Last of
// Us Part II does it (GDC 2021), only small: one man, a few minutes of recordings, four players. The takes: tools/characters/players/moves.py.
import { clamp, mix, qblend, qinvmul, qmul, qmulinv, rotate, smooth, wrap, type Flat } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { sides } from './laid.ts';

export interface MovesFile { fps: number; width: number; takes: { name: string; start: number; count: number; path: [number, number, number][] }[] }
const JOINTS = 28, PELVIS = 0, TOE_L = 23, TOE_R = 27, FOOT_L = 22, FOOT_R = 26;
/** Left for right. */
const OTHER = Array.from({ length: JOINTS }, (_, i) => (i >= 6 && i < 13 ? i + 7 : i >= 13 && i < 20 ? i - 7 : i >= 20 && i < 24 ? i + 4 : i >= 24 ? i - 4 : i));
/** Pictures ahead at which the way is compared: a fifth, two fifths and two thirds of a second. */
export const AHEAD = [6, 12, 20];
/** What is compared: place of both feet (6), their speed (6), speed of the hips (2), the way ahead (6), the way he faces there (6). */
const PARTS: [size: number, weight: number][] = [[6, 0.9], [6, 0.75], [2, 1.3], [6, 1.35], [6, 1.1]], WIDE = 26;
/** Pictures before the end of a take that comes to rest in which the man already brakes, and how much worse any other picture is for somebody who lets go of the keys at a run. */
const HALT = 62, OTHERWISE = 30;
/** Every so many pictures is one to jump to. */
const EVERY = 1;

/** All takes, once as recorded and once mirrored, with what the search compares. One for everybody. */
export class Moves {
  readonly fps: number; readonly count: number; private bin: Int16Array; private wide: number;
  /** Per picture: x, z and yaw of the ground point, unmirrored. */
  readonly path: Float32Array; readonly end: Int32Array;
  /** Metres per second of the ground point. */
  readonly pace: Float32Array; /** Steps a second in the take around this picture, also where the man of the take gets slower or quicker. */ readonly steps: Float32Array;
  /** Steps a second the man of the take makes around this picture, 0 where he starts, stops or stands. */
  readonly beat: Float32Array;
  /** Balls of both feet in the frame of the ground point, left then right, unmirrored. */
  readonly balls: Float32Array;
  private features: Float32Array; private from: Int32Array; /** This picture is on the way to a stop and no longer than that away from it. */ private halts: Uint8Array; /** The highest speed in its take. */ private tops: Float32Array; /** The foot that leaves the ground next, 0 left, 1 right, -1 neither. */ private lifts: Int8Array; readonly mean = new Float32Array(WIDE); readonly scale = new Float32Array(WIDE); private rows = 0; /** Rows of the takes that go the way they look. */ private ahead = 0;

  /** From this picture on: steps to the side and backwards. Only somebody who looks another way than he goes is given one, and nobody else ever. */ readonly aside: number;
  constructor(bin: Int16Array, info: MovesFile, rig: Rig, scratch: Pose) {
    this.aside = info.takes.reduce((n, t) => n + t.count, 0); { const more = sides(this.aside, info.width); if (info.width === WIDTH) { const all = new Int16Array(bin.length + more.bin.length); all.set(bin); all.set(more.bin, bin.length); bin = all; info = { ...info, takes: [...info.takes, ...more.takes] }; } }
    this.bin = bin; this.wide = info.width; this.fps = info.fps; this.count = info.takes.reduce((n, t) => n + t.count, 0); const n = this.count;
    this.path = new Float32Array(n * 3); this.end = new Int32Array(n); this.pace = new Float32Array(n);
    for (const t of info.takes) t.path.forEach((p, i) => { this.path.set(p, (t.start + i) * 3); this.end[t.start + i] = t.start + t.count - 1; });
    const far = AHEAD[AHEAD.length - 1], last = (i: number) => this.end[i];
    for (let i = 0; i < n; i++) { const a = Math.max(i - 1, 0), b = Math.min(i + 1, last(i)), s = last(a) === last(i) ? a : i; this.pace[i] = Math.hypot(this.path[b * 3] - this.path[s * 3], this.path[b * 3 + 1] - this.path[s * 3 + 1]) * this.fps / Math.max(b - s, 1); }
    this.beat = new Float32Array(n); this.steps = new Float32Array(n);
    for (const t of info.takes) {
      const falls: number[] = [], stop = t.start + t.count; let was = -1;
      for (let i = t.start + 1; i < stop; i++) for (const k of [0, 1] as const) if (k !== was && this.carries(i, false, k) && !this.carries(i - 1, false, k)) { falls.push(i); was = k; break; }
      for (let i = t.start; i < stop; i++) {
        // The two steps around the picture, so that a man who limps a little does not hurry every other step.
        let m = falls.findIndex((f) => f > i); if (m < 0) m = falls.length; const a = clamp(m - 1, 0, Math.max(0, falls.length - 3)), b = Math.min(a + 2, falls.length - 1); if (b <= a) continue;
        const step = (falls[b] - falls[a]) / (b - a); let least = 99, most = 0; for (let j = Math.max(t.start, i - 6); j <= Math.min(stop - 1, i + 6); j++) { least = Math.min(least, this.pace[j]); most = Math.max(most, this.pace[j]); }
        if (step > 5 && step < 26) this.steps[i] = this.fps / step; if (step > 5 && step < 26 && least > 0.8 && least > most * 0.72) this.beat[i] = this.fps / step;
      }
    }
    // Balls of the feet in the frame of the ground point.
    const balls = this.balls = new Float32Array(n * 6); for (let i = 0; i < n; i++) { this.pose(scratch, i, false); rig.solve(scratch, 0, 1); rig.solve(scratch, 20, 28); balls.set(scratch.p.subarray(TOE_L * 3, TOE_L * 3 + 3), i * 6); balls.set(scratch.p.subarray(TOE_R * 3, TOE_R * 3 + 3), i * 6 + 3); }
    this.features = new Float32Array(n * 2 * WIDE); this.from = new Int32Array(n * 2); this.halts = new Uint8Array(n * 2); this.tops = new Float32Array(n * 2); this.lifts = new Int8Array(n * 2).fill(-1); const row = new Float32Array(WIDE);
    for (const t of info.takes) {
      if (t.start === this.aside) this.ahead = this.rows;
      const top = Math.max(...this.pace.subarray(t.start, t.start + t.count));
      for (let i = t.start; i < t.start + t.count; i += EVERY) {
        // Near the end of a take there is no way ahead to compare. Standing still may go on for ever.
        const stands = this.pace[last(i)] < 0.25; if (i + (stands ? 4 : far) > last(i)) continue;
        const [x, z, yaw] = this.path.subarray(i * 3, i * 3 + 3), c = Math.cos(yaw), s = Math.sin(yaw), inv = this.fps / 2, a = Math.max(i - 1, t.start), b = Math.min(i + 1, last(i));
        const local = (j: number, o: number) => { const dx = this.path[j * 3] - x, dz = this.path[j * 3 + 1] - z; row[o] = dx * c - dz * s; row[o + 1] = dx * s + dz * c; };
        for (let k = 0; k < 6; k++) { row[k] = balls[i * 6 + k]; row[6 + k] = (balls[b * 6 + k] - balls[a * 6 + k]) * inv; }
        local(b, 12); const bx = row[12], bz = row[13]; local(a, 12); row[12] = (bx - row[12]) * inv; row[13] = (bz - row[13]) * inv;
        AHEAD.forEach((k, m) => { const j = Math.min(i + k, last(i)), turn = this.path[j * 3 + 2] - yaw; local(j, 14 + m * 2); row[20 + m * 2] = -Math.sin(turn); row[21 + m * 2] = -Math.cos(turn); });
        for (const mirror of [0, 1]) {
          if (mirror) { for (const k of [0, 6]) { for (let q = 0; q < 3; q++) { const h = row[k + q]; row[k + q] = row[k + 3 + q]; row[k + 3 + q] = h; } } for (const k of [0, 3, 6, 9, 12, 14, 16, 18, 20, 22, 24]) row[k] = -row[k]; }
          this.features.set(row, this.rows * WIDE); this.halts[this.rows] = stands && last(i) - i < HALT && this.pace[i] > 0.5 ? 1 : 0; this.tops[this.rows] = top; for (let j = i; j <= last(i) && j < i + 40; j++) { const l = this.carries(j, !!mirror, 0), r = this.carries(j, !!mirror, 1); if (l && r) continue; this.lifts[this.rows] = l ? 1 : r ? 0 : -1; break; } this.from[this.rows++] = i * 2 + mirror;
        }
      }
    }
    if (!this.ahead) this.ahead = this.rows;
    // Every group counts by its spread over the takes that go ahead, then by its weight. What was added for the side steps changes nothing for a run.
    let o = 0; const n_ = this.ahead; for (const [size, weight] of PARTS) { let spread = 0; for (let k = o; k < o + size; k++) { let m = 0, v = 0; for (let r = 0; r < n_; r++) m += this.features[r * WIDE + k]; m /= n_; for (let r = 0; r < n_; r++) v += (this.features[r * WIDE + k] - m) ** 2; this.mean[k] = m; spread += Math.sqrt(v / n_) / size; } for (let k = o; k < o + size; k++) this.scale[k] = weight / Math.max(spread, 1e-4); o += size; }
    for (let r = 0; r < this.rows; r++) for (let k = 0; k < WIDE; k++) this.features[r * WIDE + k] = (this.features[r * WIDE + k] - this.mean[k]) * this.scale[k];
  }

  /** One recorded picture, standing on its ground point and facing -z. */
  pose(out: Pose, frame: number, mirror: boolean) {
    const o = frame * this.wide, { bin } = this, { local, root } = out;
    for (let j = 0; j < JOINTS; j++) { const a = o + (mirror ? OTHER[j] : j) * 4, s = mirror ? -1 : 1; local[j * 4] = bin[a] / 32767; local[j * 4 + 1] = s * bin[a + 1] / 32767; local[j * 4 + 2] = s * bin[a + 2] / 32767; local[j * 4 + 3] = bin[a + 3] / 32767; }
    root[0] = (mirror ? -1 : 1) * bin[o + 112] / 8192; root[1] = bin[o + 113] / 8192; root[2] = bin[o + 114] / 8192;
  }
  /** Does this foot carry him in this picture? */
  carries(frame: number, mirror: boolean, foot: 0 | 1) { return !!(this.bin[frame * this.wide + 115] & ((foot === 1) !== mirror ? 2 : 1)); }

  /** The picture nearest to what is asked for, as picture * 2 + mirrored. `stay` is the one that plays now and gets a bonus. */
  find(query: Float32Array, stay: number, bonus: number, halts = false, most = 99, foot = -1, aside = false): { at: number; cost: number; now: number } {
    const { features, from } = this; let best = Infinity, at = -1, now = Infinity;
    for (let r = aside ? this.ahead : 0, end = aside ? this.rows : this.ahead; r < end; r++) {
      let cost = 0; const o = r * WIDE; const mine = Math.abs(from[r] - stay) <= 2 && (from[r] & 1) === (stay & 1); if (mine) cost -= bonus; if (halts && !this.halts[r]) cost += OTHERWISE; if (this.tops[r] > most) cost += OTHERWISE; if (foot >= 0 && this.lifts[r] !== foot) cost += OTHERWISE;
      for (let k = 0; k < WIDE && cost < best; k++) { const d = features[o + k] - query[k]; cost += d * d; }
      if (mine && cost < now) now = cost; if (cost < best) { best = cost; at = from[r]; }
    }
    return { at, cost: best, now };
  }
}

/** What a player is about to do, in the world. */
export interface Way { vx: number; vz: number; yaw: number; /** Ground point and yaw at the moments of AHEAD, relative to now: x, z, yaw. */ ahead: Float32Array }
const q0 = new Float32Array(4), q1 = new Float32Array(4), v0 = new Float32Array(3), query = new Float32Array(WIDE);

/** One player's place in the recordings. */
export class Mover {
  /** An ordinary walk, distinct from running against an obstacle or into a turn. */
  stroll = false;
  frame = -1; mirror = false; /** Seconds since it was asked last, and since the last jump. */ private asked = 9; since = 9;
  /** How much longer his steps are than the recorded ones, and how much quicker. */
  check = 0;
  stretch = 1; quick = 1; /** 0 to 1: how much he is on stairs or something as steep. Then he walks with quick short steps, whatever his speed: a runner would hang in the air over the treads. */ treads = 0; /** Metres the foot that carries has stayed behind him further than one does at his speed: the other one hurries then, and no step becomes a lunge. */ late = 0; /** He has let go of the keys at a run: he brakes, and does not run another step first. */ halts = false; readonly down: [boolean, boolean] = [true, true];
  private moves: Moves; private rig: Rig; private a: Pose; private b: Pose;
  private off = new Float32Array(JOINTS * 3); private offV = new Float32Array(JOINTS * 3); private rootOff = new Float32Array(3); private rootV = new Float32Array(3);
  private feet = new Float32Array(12); private had = false;
  constructor(moves: Moves, rig: Rig, a: Pose, b: Pose) { this.moves = moves; this.rig = rig; this.a = a; this.b = b; }
  /** He goes another way than he looks: sideways or backwards, with the gun up. */ aside = false; /** Of the two, backwards. */ backs = false;
  /** The foot he has to leave with, or -1. */ private goes = -1;
  /** Seconds since he left his place. */ private leaves = 9;
  get active() { return this.frame >= 0; }
  /** 0 where the left foot lands, 0.5 where the right one does. For what swings along: breath, gun, pack. */
  phase = 0;
  stop() { this.frame = -1; this.had = false; this.off.fill(0); this.offV.fill(0); this.rootOff.fill(0); this.rootV.fill(0); }

  /** His feet were somewhere else than in the take for a while. It is asked again at once, for a moment that fits them: x, y, z of both balls in the body frame and their speeds. */
  finds(feet: Float32Array) { if (this.frame < 0) return; this.feet.set(feet); this.asked = 9; this.fits = true; } private fits = false;
  /** When and where the take puts this foot down next: seconds from now, x and z of the ball in the body frame. False: not within this take. */
  lands(n: number, out: Float32Array): boolean {
    if (this.frame < 0) return false; const { moves } = this, from = Math.round(this.frame), last = moves.end[from];
    for (let i = from + 1; i <= last && i < from + 26; i++) if (moves.carries(i, this.mirror, n as 0 | 1)) { const o = i * 6 + ((n === 1) !== this.mirror ? 3 : 0); out[0] = (i - this.frame) / (moves.fps * this.quick); out[1] = (this.mirror ? -1 : 1) * moves.balls[o]; out[2] = moves.balls[o + 2]; return true; }
    return false;
  }

  /** Faster than the recordings go is asked for as the fastest they have; the rest comes from longer and quicker steps. */
  private ask(w: Way) {
    const c = Math.cos(w.yaw), s = Math.sin(w.yaw), speed = Math.hypot(w.vx, w.vz), tamed = (v: number) => mix(this.aside ? Math.min(v, this.backs ? RETREATS : SIDLES) : tame(v), Math.min(tame(v), 1.55), this.treads), k = tamed(speed) / Math.max(speed, 1e-3), f = this.feet, { mean, scale } = this.moves;
    for (let i = 0; i < 12; i++) query[i] = f[i]; query[12] = (w.vx * c - w.vz * s) * k; query[13] = (w.vx * s + w.vz * c) * k;
    for (let m = 0; m < 3; m++) { const x = w.ahead[m * 3], z = w.ahead[m * 3 + 1], far = Math.hypot(x, z) / (AHEAD[m] / 30), h = tamed(far) / Math.max(far, 1e-3), t = wrap(w.ahead[m * 3 + 2] - w.yaw); query[14 + m * 2] = (x * c - z * s) * h; query[15 + m * 2] = (x * s + z * c) * h; query[20 + m * 2] = -Math.sin(t); query[21 + m * 2] = -Math.cos(t); }
    for (let i = 0; i < WIDE; i++) query[i] = (query[i] - mean[i]) * scale[i];
  }

  /** Puts the picture of this moment into `out`. `changed`: he wants something else from this frame on. */
  step(dt: number, w: Way, changed: boolean, out: Pose, from: Pose, /** The same without what the animator lays over every picture, a duck or a lean: it does so to the first picture of the take as well. */ bare = from) {
    const { moves } = this; this.asked += dt; this.since += dt; const first = this.frame < 0;
    if (first) { this.measure(from, from, 1); this.had = false; this.leaves = Math.hypot(w.vx, w.vz) < 0.9 ? 0 : 9; }
    const last = first ? 0 : moves.end[this.frame | 0], over = !first && this.frame >= last - 0.5;
    // The foot that stands behind goes first. The one in front would only be put back where it was.
    if (first) { const c = Math.cos(w.yaw), n = Math.sin(w.yaw), x = w.ahead[6], z = w.ahead[7], l = Math.hypot(x, z) || 1, f = this.feet, on = ((f[0] - f[3]) * (x * c - z * n) + (f[2] - f[5]) * (x * n + z * c)) / l; this.goes = this.leaves > LEAVES || l < 0.2 || Math.abs(on) < 0.05 ? -1 : /* Sideways he opens his legs with the foot on that side. */ on > 0 !== (this.aside && Math.abs(x * c - z * n) > l * 0.7) ? 1 : 0; } else if (this.goes >= 0 && !this.down[this.goes]) this.goes = -1;
    if (first || over || (changed && this.asked > 0.06) || this.asked > 0.1) {
      this.ask(w); this.asked = 0; const stay = first ? -9 : Math.round(this.frame) * 2 + (this.mirror ? 1 : 0), r = moves.find(query, stay, over || this.fits ? 0 : 0.35, this.halts, this.leaves < LEAVES && !this.aside ? Math.max(2.1, Math.hypot(w.ahead[6] - w.ahead[3], w.ahead[7] - w.ahead[4]) / ((AHEAD[2] - AHEAD[1]) / 30) * 1.35) : 99, this.goes, this.aside);
      // Whoever only begins has no picture yet (-1), and that is not beside the first three of the recordings: he took none, and his whole body was no number from then on.
      const near = !first && Math.abs((r.at >> 1) - this.frame) < 4 && !!(r.at & 1) === this.mirror;
      // Not again and again between two that are nearly as good.
      if (r.at >= 0 && !near && (first || over || this.fits || r.cost < r.now * (this.since < 0.2 ? 0.7 : 0.93))) this.jump(r.at >> 1, !!(r.at & 1), first ? bare : null, dt); this.fits = false;
      if (this.frame < 0) this.jump(0, false, bare, dt); // nothing fits at all
    }
    // How often he steps is a matter of his speed; the rest comes from longer or shorter steps. Where the take has no rhythm, in a start or a
    // stop, quicker for the larger part.
    const speed = Math.hypot(w.vx, w.vz), pace = this.at(moves.pace), ratio = pace < 0.4 || speed < 0.25 ? 1 : clamp(speed / pace, 0.5, this.aside ? 2.8 : 1.9), fit = 1 - Math.exp(-14 * dt), slowed = !this.halts && !this.aside && this.leaves > LEAVES && speed < 3 ? smooth(1.55, 1.8, speed) * smooth(3, 2.7, speed) : 0, sure_ = this.aside ? 0 : moves.beat[this.frame | 0], beat = sure_ || (slowed && moves.steps[this.frame | 0]), sure = sure_ ? smooth(0.7, 1.4, speed) : beat ? slowed : 0;
    // Leave the first two steps to the recorded start, then settle into two steps a second.
    const extra = this.stroll ? 0.3 * smooth(1.2, 2, this.leaves) * smooth(0.8, 1.55, speed) * smooth(2.1, 1.6, speed) : 0;
    const hurry = mix(clamp(ratio ** (ratio > 1 ? 0.75 : 0.6), 0.75, this.aside ? 2 : 1.42), clamp((rhythm(speed) + extra) / (beat || 1), 0.7, 1.65), sure), brakes = this.halts && speed > 0.8 ? (this.down[0] || this.down[1] ? 1.25 : 1.75) : 1, off = this.leaves < START ? 1 - smooth(START * 0.6, START, this.leaves) : 0;
    this.leaves += dt; this.quick += (mix(mix(hurry, clamp(speed * 0.95, 1, 1.9), this.treads) * brakes * (1 + 0.24 * this.check), HASTE, off) - this.quick) * (off ? 1 : fit); // Neither may jump when another take begins: the foot in the air would.
    this.stretch += ((pace < 0.4 || speed < 0.25 ? 1 : clamp(ratio / this.quick, mix(0.7, 0.5, this.treads), 1.6)) - this.stretch) * (1 - Math.exp(-9 * dt));
    this.frame = Math.min(this.frame + dt * moves.fps * this.quick * (1 + Math.min(0.8, this.late * 5)), moves.end[this.frame | 0]);
    this.sample(out, this.frame); const i = Math.round(this.frame); this.down[0] = moves.carries(i, this.mirror, 0); this.down[1] = moves.carries(i, this.mirror, 1);
    const swing = this.feetPhase(); this.phase = swing; this.fade(dt, out); this.measure(out, this.a, dt); this.a.copy(out);
  }
  private feetPhase() { const f = this.feet, z = f[5] - f[2], v = f[11] - f[8], a = Math.atan2(v * 0.09, z) / (2 * Math.PI); return (a + 1) % 1; }
  private at(a: Float32Array) { const i = this.frame | 0, j = Math.min(i + 1, this.moves.end[i]); return mix(a[i], a[j], this.frame - i); }

  private sample(out: Pose, frame: number) {
    const i = frame | 0, j = Math.min(i + 1, this.moves.end[i]), t = frame - i; this.moves.pose(out, i, this.mirror); if (t < 1e-3 || i === j) return;
    this.moves.pose(this.b, j, this.mirror); for (let k = 0; k < JOINTS; k++) qblend(out.local, k * 4, out.local, k * 4, this.b.local, k * 4, t); for (let k = 0; k < 3; k++) out.root[k] = mix(out.root[k], this.b.root[k], t);
  }

  /** Goes on from another picture. What was on the screen, and how fast it moved, is handed over to the springs. */
  private jump(frame: number, mirror: boolean, shown: Pose | null, dt: number) {
    const old = this.scratch, next = this.next, h = 1 / this.moves.fps; void dt;
    const speeds = (pose: Pose, a: number, m: boolean, out: Float32Array, root: Float32Array) => { const j = Math.min(a + 1, this.moves.end[a]), keep = this.mirror; this.mirror = m; this.moves.pose(this.b, j, m); this.moves.pose(pose, a, m); for (let k = 0; k < JOINTS; k++) turnOf(this.b.local, k * 4, pose.local, k * 4, out, k * 3, 1 / h); for (let k = 0; k < 3; k++) root[k] = (this.b.root[k] - pose.root[k]) / h; this.mirror = keep; };
    if (shown) { old.local.set(shown.local); old.root.set(shown.root); this.va.fill(0); this.ra.fill(0); } else { speeds(old, this.frame | 0, this.mirror, this.va, this.ra); this.sample(old, this.frame); }
    speeds(next, frame, mirror, this.vb, this.rb); this.moves.pose(next, frame, mirror);
    for (let k = 0; k < JOINTS; k++) {
      // The old offset on the old picture, seen from the new one.
      fromTurn(this.off, k * 3, q0); if (shown) { q0[0] = q0[1] = q0[2] = 0; q0[3] = 1; } qmul(q0, 0, q0, 0, old.local, k * 4); turnOf(q0, 0, next.local, k * 4, this.off, k * 3, 1);
      for (let c = 0; c < 3; c++) this.offV[k * 3 + c] = clamp((shown ? 0 : this.offV[k * 3 + c]) + this.va[k * 3 + c] - this.vb[k * 3 + c], -12, 12);
    }
    for (let c = 0; c < 3; c++) { this.rootOff[c] = (shown ? 0 : this.rootOff[c]) + old.root[c] - next.root[c]; this.rootV[c] = clamp((shown ? 0 : this.rootV[c]) + this.ra[c] - this.rb[c], -2, 2); }
    this.frame = frame; this.mirror = mirror; this.since = 0;
  }
  private scratch = { local: new Float32Array(76 * 4), root: new Float32Array(3) } as unknown as Pose; private next = { local: new Float32Array(76 * 4), root: new Float32Array(3) } as unknown as Pose;
  private va = new Float32Array(JOINTS * 3); private vb = new Float32Array(JOINTS * 3); private ra = new Float32Array(3); private rb = new Float32Array(3);

  private fade(dt: number, out: Pose) {
    const { off, offV, rootOff, rootV } = this;
    for (let k = 0; k < JOINTS; k++) {
      // Legs let go of the old picture sooner than the trunk: they have to arrive with the feet.
      const y = k >= 20 ? 15 : 11, e = Math.exp(-y * dt); let some = false;
      for (let c = k * 3; c < k * 3 + 3; c++) { const j = offV[c] + off[c] * y; offV[c] = e * (offV[c] - j * y * dt); off[c] = e * (off[c] + j * dt); if (off[c] > 1e-4 || off[c] < -1e-4) some = true; }
      if (some) { fromTurn(off, k * 3, q0); qmul(out.local, k * 4, q0, 0, out.local, k * 4); }
    }
    const y = 11, e = Math.exp(-y * dt); for (let c = 0; c < 3; c++) { const j = rootV[c] + rootOff[c] * y; rootV[c] = e * (rootV[c] - j * y * dt); rootOff[c] = e * (rootOff[c] + j * dt); out.root[c] += rootOff[c]; }
  }

  /** Where the feet are in this picture and how fast they go, for the next question. */
  private measure(now: Pose, then: Pose, dt: number) {
    const { rig, feet } = this, was = this.had; void then; rig.solve(now, PELVIS, 1); rig.solve(now, 20, 28);
    for (let n = 0; n < 2; n++) { const o = (n ? TOE_R : TOE_L) * 3; for (let c = 0; c < 3; c++) { const x = now.p[o + c], v = was ? (x - feet[n * 3 + c]) / Math.max(dt, 1e-3) : 0; feet[6 + n * 3 + c] += (v - feet[6 + n * 3 + c]) * (was ? 0.6 : 1); feet[n * 3 + c] = x; } }
    this.had = true;
  }
}
/** He who leaves his place has its first foot off the floor within a fifth of a second: the men of the takes were in no hurry. */
const START = 0.3, HASTE = 2.4;
/** Numbers for each picture in moves.bin. */
const WIDTH = 117;
/** Metres a second the men of the side steps go at most, most of the time. */
const SIDLES = 1.9; /** And the one who ran backwards. */ const RETREATS = 3.1;
/** Seconds in which he leaves with the man who went as fast as he will: a sprinter goes down like a cat first, and nobody does that for a walk. */
const LEAVES = 0.9;
/** The speed a recording is looked for by. The men in them run up to 4 and 5 m/s. */
export const tame = (v: number) => (v < 3.8 ? v : 3.8 + (v - 3.8) * 0.42);

/** Steps a second at a speed: 1.7 at a walk, 2.7 at a jog, 3.85 in a sprint. Between walk and jog, where a wall or a slope slows him, he jogs with short steps: 0.75 m at 2.1 m/s, no lunges. */
const BEATS = [0, 1.2, 1.6, 1.7, 2.1, 3.25, 2.6, 3.15, 3.5, 2.7, 6, 3.85];
export const rhythm = (v: number) => { let i = 0; while (i < 8 && v > BEATS[i + 2]) i += 2; return mix(BEATS[i + 1], BEATS[i + 3], clamp((v - BEATS[i]) / (BEATS[i + 2] - BEATS[i]))); };

/** The turn from b to a as an axis times an angle, times k. */
function turnOf(A: Flat, a: number, C: Flat, b: number, out: Flat, o: number, k: number) { qmulinv(q1, 0, A, a, C, b); const s = q1[3] < 0 ? -1 : 1, l = Math.hypot(q1[0], q1[1], q1[2]), t = l < 1e-6 ? 2 * s * k : ((2 * Math.atan2(l, q1[3] * s) * s) / l) * k; out[o] = q1[0] * t; out[o + 1] = q1[1] * t; out[o + 2] = q1[2] * t; }
function fromTurn(v: Flat, o: number, out: Flat) { const l = Math.hypot(v[o], v[o + 1], v[o + 2]); if (l < 1e-6) { out[0] = out[1] = out[2] = 0; out[3] = 1; return; } const s = Math.sin(l / 2) / l; out[0] = v[o] * s; out[1] = v[o + 1] * s; out[2] = v[o + 2] * s; out[3] = Math.cos(l / 2); }
void qinvmul; void rotate; void v0; void FOOT_L; void FOOT_R;

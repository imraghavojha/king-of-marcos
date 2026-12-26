// Four hooves that are placed. A hoof that is down stands still, one that is up swings to where the horse will be; when each one lifts follows
// from the gait, and the gait from the speed: walk (four beats), trot (diagonal pairs), gallop. Between them the beats move over, no foot jumps.
// Speeds and times after measurements of real horses, see SOURCES.md. Order everywhere: left fore, right fore, left hind, right hind.
import type { Ground } from './feet.ts';
import { share } from './span.ts';

/** Where the hooves stand under a horse at rest: x to the right, z to the tail, for the skeleton of SKELETON.md. */
export const STAND = Float32Array.of(-0.277, -0.395, 0.277, -0.395, -0.195, 0.49, 0.195, 0.49);
/** Beats of the gaits: when in the cycle each hoof comes down, how long it stays, metres per cycle at which speed, and how high it is lifted. */
interface Gait { name: 'walk' | 'trot' | 'gallop'; beat: readonly [number, number, number, number]; duty: number; lift: number }
const WALK: Gait = { name: 'walk', beat: [0.25, 0.75, 0, 0.5], duty: 0.62, lift: 0.11 }, TROT: Gait = { name: 'trot', beat: [0.5, 0, 0, 0.5], duty: 0.42, lift: 0.18 }, GALLOP: Gait = { name: 'gallop', beat: [0.5, 0.38, 0, 0.12], duty: 0.27, lift: 0.3 };
/** Metres per second. A horse changes up later than it changes down, or it would flicker at the border. The simulation has the same borders, see HORSE in shared/stride.ts: a trot ends at 4.4. */
export const UP = [2.3, 4.8] as const, DOWN = [1.9, 4.42] as const;
/** Seconds for one cycle at a speed. */
export const period = (v: number, g: 0 | 1 | 2) => (g === 0 ? Math.min(1.7, 1.25 / Math.sqrt(Math.max(0.3, v) / 1.4)) : g === 1 ? 0.76 - 0.03 * (Math.min(5.5, v) - 2) : Math.max(0.4, 0.56 - 0.012 * (v - 5)));
const wrap = (a: number) => a - Math.floor(a), near = (a: number) => a - 2 * Math.PI * Math.floor(a / (2 * Math.PI) + 0.5), smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far a hoof may be from its place under the horse before it has to come along, forward and back. */
const REACH = 0.62;
/** Up and down a slope the steps are shorter and quicker: by so much for each radian. */
const SLOPE = 1.5;

export class Hooves {
  /** World places of the soles: x y z of each hoof. `air` is the way through the swing, 0 to 1, and -1 while it stands. `turn` is the yaw of the hoof. */
  readonly at = new Float32Array(12); readonly air = new Float32Array(4).fill(-1); readonly turn = new Float32Array(4);
  /** The gait: 0 walk, 1 trot, 2 gallop. `phase` 0 to 1. */
  gait: 0 | 1 | 2 = 0; phase = 0;
  /** What the hooves do to the body: metres the trunk is lifted against the simulation, radians nose up, radians right side up. */
  lift = 0; pitch = 0; roll = 0;
  /** Which hooves came down in this frame, as bits: a sound and a puff of dust each. */
  struck = 0;
  private from = new Float32Array(16); private to = new Float32Array(16); private took = new Float32Array(4); private beat = new Float32Array(4); private duty = 0.62; private high = 0.1; private s = new Float32Array(6); private set = false; private quick = 0; private yaw = 0; private spin = 0; private y = 0;
  reset() { this.set = false; }
  step(dt: number, x: number, y: number, z: number, yaw: number, vx: number, vz: number, ground: Ground, size = 1) {
    const v = Math.hypot(vx, vz), c = Math.cos(yaw), s = Math.sin(yaw), { at, air, turn, from, to, took, beat } = this; this.struck = 0;
    if (!this.set) { this.set = true; this.yaw = yaw; this.y = y; this.spin = 0; this.gait = v > UP[1] ? 2 : v > UP[0] ? 1 : 0; const g = [WALK, TROT, GALLOP][this.gait]; beat.set(g.beat); this.duty = g.duty; this.high = g.lift; this.s.fill(0); air.fill(-1); for (let i = 0; i < 4; i++) this.home(i, x, y, z, c, s, 0, 0, size, ground, at, i * 3), (turn[i] = yaw); this.body(0, x, y, z, c, s, size); return; }
    // The simulation takes a step of a stair at once. The trunk does not: what is more than a slope would give is taken back and dies away.
    const rise = y - this.y, jump = Math.sign(rise) * Math.max(0, Math.abs(rise) - 0.55 * v * dt - 0.004); this.y = y; if (jump && Math.abs(jump) < 0.6) this.s[0] -= jump;
    const spin = near(yaw - this.yaw) / Math.max(dt, 1e-3); this.yaw = yaw; this.spin += (spin - this.spin) * share(10, dt);
    if (this.gait === 0 && v > UP[0]) this.gait = 1; else if (this.gait === 1 && v > UP[1]) this.gait = 2; else if (this.gait === 2 && v < DOWN[1]) this.gait = 1; else if (this.gait === 1 && v < DOWN[0]) this.gait = 0;
    // The faster he goes the sooner a hoof has to be on its way: at a gallop it leaves the ground already moving.
    this.quick = 0.85 * smooth(1, 7, v);
    // The beats of the new gait are reached within about a cycle: each hoof is late or early for a step or two, as in a real change.
    const g = [WALK, TROT, GALLOP][this.gait], T = period(v, this.gait) * (1 - Math.min(0.35, SLOPE * Math.abs(this.pitch))), k = 1 - Math.exp(-dt * 7); this.duty += (g.duty - this.duty) * k; this.high += (g.lift - this.high) * k; for (let i = 0; i < 4; i++) { let d = g.beat[i] - beat[i]; d -= Math.round(d); beat[i] = wrap(beat[i] + d * k); }
    const goes = v > 0.25; if (goes) this.phase = wrap(this.phase + dt / T); const stance = this.duty * T, swing = (1 - this.duty) * T; let up = 0; for (let i = 0; i < 4; i++) if (air[i] >= 0) up++;
    for (let i = 0; i < 4; i++) {
      const o = i * 3, q = i * 4;
      if (air[i] < 0) {
        this.home(i, x, y, z, c, s, 0, 0, size, null, spot, 0); const dx = at[o] - spot[0], dz = at[o + 2] - spot[2], off = Math.hypot(dx, dz), back = goes ? -(dx * vx + dz * vz) / v : 0; let go = 0;
        if (goes) { const u = wrap(this.phase - beat[i]); const free = this.gait > 0 || up < 2; if ((free && ((u > this.duty && u < 0.97 && back > -0.05) || back > REACH * size)) || off > REACH * 1.25 * size) go = Math.max(0.14, u > this.duty ? Math.min(swing, (1 - u) * T + 0.02) : swing); }
        // Standing it shifts one hoof at a time, a turn on the spot is walked: hind, fore, hind, fore.
        else if (up === 0 && (off > 0.13 * size || Math.abs(near(turn[i] - yaw)) > 0.4)) { let worst = true; for (let j = 0; j < 4; j++) if (j !== i) { this.home(j, x, y, z, c, s, 0, 0, size, null, spot, 0); if (Math.hypot(at[j * 3] - spot[0], at[j * 3 + 2] - spot[2]) > off + 0.01) worst = false; } if (worst) go = 0.34; }
        if (go > 0) { took[i] = go; air[i] = 0; up++; from[q] = at[o]; from[q + 1] = at[o + 1]; from[q + 2] = at[o + 2]; from[q + 3] = turn[i]; }
      }
      if (air[i] >= 0) {
        const t = Math.min(1, air[i] + dt / took[i]), rest = (1 - air[i]) * took[i];
        if (air[i] < 0.55) {
          // Under its place when it lands, plus half of what the horse travels while it stands there; round a bend the horse is turned by then.
          // A foreleg reaches further ahead than back, so its whole step lies 12 cm further ahead, less at a gallop, where the back does the reaching.
          const w = goes ? rest + Math.min(stance / 2, (REACH * 0.8 * size) / Math.max(v, 0.3)) : rest * 0.8, a = yaw + Math.max(-0.7, Math.min(0.7, this.spin * w)), h = yaw + this.spin * w * 0.5, l = goes ? -(vx * s + vz * c) : 0, side = goes ? vx * c - vz * s : 0, cc = Math.cos(h), ss = Math.sin(h), vX = goes ? -l * ss + side * cc : vx, vZ = goes ? -l * cc - side * ss : vz, W = w + (goes && i < 2 ? (0.12 * smooth(0.3, 1.5, v) * (1 - 0.6 * smooth(4, 8, v))) / v : 0); this.home(i, x, y, z, Math.cos(a), Math.sin(a), vX * W, vZ * W, size, ground, to, q); to[q + 3] = a;
          if (air[i] > 0) { const u = path(air[i], this.quick), e = 1 / (1 - u); from[q] = (at[o] - to[q] * u) * e; from[q + 2] = (at[o + 2] - to[q + 2] * u) * e; }
        }
        air[i] = t; const u = path(t, this.quick), rise = to[q + 1] - from[q + 1]; at[o] = from[q] + (to[q] - from[q]) * u; at[o + 2] = from[q + 2] + (to[q + 2] - from[q + 2]) * u; turn[i] = from[q + 3] + near(to[q + 3] - from[q + 3]) * smooth(0.1, 0.85, t);
        at[o + 1] = from[q + 1] + rise * smooth(rise > 0 ? 0 : 0.5, rise > 0 ? 0.55 : 1, t) + Math.max(goes ? this.high * (i < 2 ? 1 : 0.85) : 0.07, Math.abs(rise) > 0.08 ? 0.12 : 0) * size * Math.sin(Math.PI * Math.pow(t, 0.85));
        if (t >= 1) { air[i] = -1; at[o] = to[q]; at[o + 1] = to[q + 1]; at[o + 2] = to[q + 2]; turn[i] = to[q + 3]; this.struck |= 1 << i; }
      }
    }
    this.body(dt, x, y, z, c, s, size);
  }
  private home(i: number, x: number, y: number, z: number, c: number, s: number, ax: number, az: number, size: number, ground: Ground | null, out: Float32Array, o: number) { const hx = STAND[i * 2] * size, hz = STAND[i * 2 + 1] * size, X = x + ax + hx * c + hz * s, Z = z + az - hx * s + hz * c; out[o] = X; out[o + 2] = Z; if (ground) { const h = ground(X, Z, y + 0.9); out[o + 1] = Math.abs(h - y) < 1.1 ? h : y; } else out[o + 1] = y; }
  /** The trunk lies on the hooves that carry: fore and hind for the pitch, left and right for the roll. */
  private body(dt: number, x: number, y: number, z: number, c: number, s: number, size: number) {
    const base = (i: number) => (this.air[i] < 0 ? this.at[i * 3 + 1] : this.from[i * 4 + 1] + (this.to[i * 4 + 1] - this.from[i * 4 + 1]) * this.air[i]) - y, fore = (base(0) + base(1)) / 2, hind = (base(2) + base(3)) / 2, L = (base(0) + base(2)) / 2, R = (base(1) + base(3)) / 2, S = this.s; void x; void z; void c; void s;
    const pitch = Math.atan((fore - hind) / (0.885 * size)), roll = Math.atan((R - L) / (0.47 * size)) * 0.35, lift = (fore + hind) / 2; if (dt === 0) { S.fill(0); S[0] = lift; S[2] = pitch; S[4] = roll; } else { spring(S, 0, lift, dt); spring(S, 2, pitch, dt); spring(S, 4, roll, dt); } this.lift = S[0]; this.pitch = S[2]; this.roll = S[4];
  }
}
const spot = new Float32Array(3), spring = (S: Float32Array, o: number, goal: number, dt: number) => { const w = 11, x = S[o] - goal, e = Math.exp(-w * dt), k = (S[o + 1] + w * x) * dt; S[o + 1] = (S[o + 1] - w * k) * e; S[o] = goal + (x + k) * e; };
/** Way of a hoof over the ground through its swing. Slow, it leaves and arrives without speed. `quick` lets it leave moving and, at a gallop, come down while it still catches up with the ground, or the leg would have to reach a metre and more ahead. */
const path = (t: number, quick: number) => { const q = Math.min(1, Math.max(0, (t - 0.04) / 0.88)), p = Math.min(1, t / 0.97), end = quick * 0.6, slow = q * q * q * (10 - 15 * q + 6 * q * q); return slow + (p * (quick + p * (3 - 2 * quick - end + p * (quick + end - 2))) - slow) * Math.min(1, quick * 1.6); };

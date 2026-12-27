// Up a flight of stairs. Nobody was recorded on stairs, and a run slowed down on them stays on one leg for half a second and steps over four
// treads. So here the steps are his own: which tread comes next follows from the stairs, and when he is there from how fast the body goes.
import { clamp, mix, smooth, wrap } from '../players/maths.ts';
import { TIP } from './feet.ts';
import type { Step } from './strides.ts';

type Ground = (x: number, z: number, most: number) => number;
/** Seconds between two steps, the furthest a foot lands in front of the hips, and seconds both feet stand. */
const BEAT = 0.3, FRONT = 0.34, BOTH = 0.035;
/** Metres of a tread the ball of the foot keeps from the edge behind it. */
const EDGE = 0.09;
/** Metres he rather reaches further than set his foot down right in front of the first tread: the next step would have to take three. */
const SHY = 0.2;

export class Climb {
  on = false; /** 0 where the left foot lands, 0.5 where the right one does. */ phase = 0;
  /** Which foot is in the air, how far on its way, 0 to 1, and where it began. */
  private n = -1; private u = 0; private sx = 0; private sz = 0; private vx = 0; private vz = 0; private from = 0;
  get swings() { return this.n; }
  /** How far the heel is up, radians. */
  readonly heel = [0, 0];
  begin(foot: readonly Step[], x: number, z: number, dx: number, dz: number) {
    const [a, b] = foot, on = (f: Step) => (f.x - x) * dx + (f.z - z) * dz; this.on = true; this.heel[0] = a.down ? 0 : 0.5; this.heel[1] = b.down ? 0 : 0.5;
    this.n = a.down !== b.down ? (a.down ? 1 : 0) : a.down ? (on(a) < on(b) ? 0 : 1) : on(a) > on(b) ? 0 : 1; this.lifts(foot[this.n]); this.u = foot[this.n].since > 0.12 ? 0.3 : 0; this.from = this.phase = this.n ? 0 : 0.5;
  }
  /** Out of a run neither foot stands: where the first one lands is settled once. */ private leaps = false;
  private lifts(f: Step) { this.u = 0; this.leaps = false; this.sx = f.x; this.sz = f.z; this.vx = f.vx; this.vz = f.vz; f.lx = f.x; f.lz = f.z; f.lf = f.floor; f.down = false; f.since = 0; }

  /** The next foothold of foot `n`: on the tread that lies a step ahead, never more than two up, three in a sprint. */
  private aim(foot: readonly Step[], x: number, z: number, dx: number, dz: number, speed: number, track: number, ground: Ground, y: number) {
    const n = this.n, f = foot[n], other = foot[1 - n], out = n ? track : -track, bx = x - dz * out, bz = z + dx * out, stands = other.down, long = clamp(speed * BEAT, 0.28, 0.95), o = stands ? (other.x - x) * dx + (other.z - z) * dz : 0, want = stands ? o + long : speed * 0.12 + long * 0.5, most = speed > 2.7 ? 3 : 2;
    let was = stands ? other.floor : y, from = -9, up = 0, best = 9, at = want, high = was; const begins = stands ? o : -0.1;
    const take = (to: number, last: boolean) => {
      const lo = from + EDGE, hi = to - TIP - 0.02, s = last ? Math.max(want, lo) : hi < lo ? mix(from, to, 0.55) : clamp(want, lo, hi), cost = Math.abs(s - want) + Math.max(0, up - most) * 5 + (up === 0 && !last ? (stands && other.floor > f.lf + 0.05 ? 0.6 : SHY) : 0); if (cost < best) { best = cost; at = s; high = was; }
    };
    let s = begins; for (; s < want + 0.6 && up <= most; s += 0.04) { const h = ground(bx + dx * s, bz + dz * s, was + 0.395); if (Number.isNaN(h) || Math.abs(h - was) < 0.05) continue; let a = s - 0.04, b = s; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (Math.abs(ground(bx + dx * m, bz + dz * m, was + 0.395) - was) < 0.05) a = m; else b = m; } take(b, false); from = b; if (h > was) up++; was = h; }
    if (up <= most) take(s, true); f.nx = bx + dx * at; f.nz = bz + dz * at; f.next = high; return long;
  }

  /** Moves both feet by one picture. Returns how high the one in the air is lifted. */
  step(dt: number, foot: readonly Step[], x: number, z: number, yaw: number, vx: number, vz: number, dx: number, dz: number, track: number, ground: Ground, y: number): number {
    const speed = Math.max(0.3, Math.hypot(vx, vz)), inv = 1 / Math.max(dt, 1e-3); let n = this.n, f = foot[n], other = foot[1 - n];
    if (f.down && (f.since >= BOTH || (other.x - x) * dx + (other.z - z) * dz < -0.4)) { this.n = n = 1 - n; f = foot[n]; other = foot[1 - n]; if (f.down) this.lifts(f); else { const floor = f.floor; this.lifts(f); f.lf = floor; } }
    const long = this.aimed(foot, x, z, dx, dz, speed, track, ground, y), front = Math.min(FRONT, long * 0.5 + 0.04);
    if (!f.down) {
      const d = (f.nx - x) * dx + (f.nz - z) * dz, left = Math.max(0, (d - front) / speed); this.u = Math.min(1, this.u + Math.min(dt / 0.17, left > dt ? ((1 - this.u) * dt) / left : 1)); const u = this.u, e = u * u * u * (10 - 15 * u + 6 * u * u), go = 0.2 * u * (1 - u) ** 3;
      const X = mix(this.sx, f.nx, e) + this.vx * go, Z = mix(this.sz, f.nz, e) + this.vz * go; f.vx = (X - f.x) * inv; f.vz = (Z - f.z) * inv; f.x = X; f.z = Z; if (u >= 1) { f.down = true; f.since = -dt; f.vx = f.vz = 0; this.from = n ? 0.5 : 0; }
    }
    // The one that has pushed off and is not yet asked for its next step hangs behind him.
    if (!other.down) { other.x += vx * dt * 0.7; other.z += vz * dt * 0.7; other.vx = vx * 0.7; other.vz = vz * 0.7; other.nx = other.x; other.nz = other.z; other.next = other.floor; }
    for (const i of [0, 1]) { const g = foot[i]; g.since += dt; g.yaw += wrap(yaw + (i ? -0.1 : 0.1) - g.yaw) * (g.down ? 0 : 1 - Math.exp(-14 * dt)); const want = g.down ? (f.down && i !== n ? 0.45 : 0) : mix(0.75, 0.02, smooth(0.25, 0.85, i === n ? this.u : 0)); this.heel[i] += (want - this.heel[i]) * (1 - Math.exp(-(g.down ? 26 : 22) * dt)); }
    const s = f.down ? f.since : other.down ? other.since : 0; this.phase = (this.from + 0.5 * clamp((s * speed) / long) + 1) % 1;
    return f.down ? 0 : Math.sin(Math.PI * this.u) * 0.06;
  }
  /** A foothold once chosen stays: the shoe is on its way there. Only in the first half it may still be another one. */
  private aimed(foot: readonly Step[], x: number, z: number, dx: number, dz: number, speed: number, track: number, ground: Ground, y: number) { const f = foot[this.n]; if (f.down || this.u > 0.45 || (!foot[1 - this.n].down && this.leaps)) return clamp(speed * BEAT, 0.28, 0.95); this.leaps = true; return this.aim(foot, x, z, dx, dz, speed, track, ground, y); }
}

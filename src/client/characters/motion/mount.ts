// Between mounts.ts of the army and horse.ts. The clip has moved the whole horse already; here the trunk is laid on the hooves and each leg reaches for
// the place where its hoof stands. The legs are solved the way tools/characters/army/motion_beasts.py solves them for the clips: hoof, cannon, then the two upper bones.
import { rotate, qaxis, qmul } from '../players/maths.ts';
import type { Ground } from './feet.ts';
import { settle } from './heft.ts';
import { Hooves, STAND } from './horse.ts';
import { share } from './span.ts';
import { on } from './switch.ts';

interface V { x: number; y: number; z: number } interface Q extends V { w: number }
/** What is read of a MountHorse. */
interface Horse { readonly position: ArrayLike<number>; yaw: number; air: number; gait: string; alive: boolean }
interface Place { level?: { world: { groundHeight(x: number, z: number, max: number, whole?: boolean): number } } | null; world: { groundHeight(x: number, z: number): number } }
let place: Place; const ground: Ground = (x, z, max) => place.level?.world.groundHeight(x, z, max, true) ?? place.world.groundHeight(x, z);
/** Whose ground the horses of this frame stand on. */
export const standOn = (ctx: Place) => { place = ctx; };

/** Shoulder or thigh of each leg, in the order of horse.ts; three bones follow it. */
const LEGS = [7, 14, 20, 24] as const, RAD = Math.PI / 180;
/** Height and place along the back about which the trunk tips: over the hooves, so that the legs stay upright on a slope. */
const TIP_Y = 1.25, TIP_Z = 0.048;
const q0 = new Float32Array(4), q1 = new Float32Array(4), turnQ = new Float32Array(4), v0 = new Float32Array(3), hip = new Float32Array(3), knee = new Float32Array(3), fet = new Float32Array(3), mid = new Float32Array(3), pole = new Float32Array(3);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Up and down again without a jerk at either end. */
const bump = (t: number) => Math.sin(Math.PI * t) ** 2, SWIFT = 40;
const gap = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), span = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** `to` keeps its direction from `from` and gets this length. */
const pull = (from: Float32Array, to: Float32Array, l: number) => { const k = l / (gap(from, to) || 1); for (let i = 0; i < 3; i++) to[i] = from[i] + (to[i] - from[i]) * k; };
/** The shortest turn that brings the bone from a to b at rest, turned with the horse, onto the way from `from` to `to`. */
function aim(out: Q, a: V, b: V, from: Float32Array, to: Float32Array, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), l = span(a, b), m = gap(from, to) || 1, dx = (to[0] - from[0]) / m, dz = (to[2] - from[2]) / m, ax = (b.x - a.x) / l, ay = (b.y - a.y) / l, az = (b.z - a.z) / l, bx = dx * c - dz * s, by = (to[1] - from[1]) / m, bz = dx * s + dz * c;
  q0[0] = ay * bz - az * by; q0[1] = az * bx - ax * bz; q0[2] = ax * by - ay * bx; q0[3] = 1 + ax * bx + ay * by + az * bz; const n = Math.hypot(q0[0], q0[1], q0[2], q0[3]); if (n < 1e-4) return; for (let i = 0; i < 4; i++) q0[i] /= n; qaxis(q1, 0, 0, 1, 0, yaw); qmul(q0, 0, q1, 0, q0, 0); put(out, q0);
}
const put = (out: Q, q: Float32Array) => { out.x = q[0]; out.y = q[1]; out.z = q[2]; out.w = q[3]; }, to = (out: V, v: Float32Array) => { out.x = v[0]; out.y = v[1]; out.z = v[2]; };

export class Hoofed {
  readonly hooves = new Hooves(); /** 1 while the hooves are placed, 0 while the clip has the legs: a leap, a rearing horse, a fall. */ weight = 0; /** Metres the worst hoof is from its place, while they are placed. */ miss = 0;
  private x = 0; private z = 0; private vx = 0; private vz = 0; private clock = -1; private angles = new Float32Array(16);
  /** All joints `p` and `q` of this frame in the world, changed in place. Returns false when nothing was changed. */
  show(horse: Horse, clock: number, p: V[], q: Q[], rest: readonly V[]): boolean {
    const [x, y, z] = [horse.position[0], horse.position[1], horse.position[2]], dt = Math.min(0.1, clock - this.clock), far = this.clock < 0 || Math.hypot(x - this.x, z - this.z) > 3; if (dt <= 0) return false; this.clock = clock;
    const k = far ? 1 : share(16, dt); if (far) { this.vx = this.vz = 0; this.hooves.reset(); } else { this.vx += ((x - this.x) / dt - this.vx) * k; this.vz += ((z - this.z) / dt - this.vz) * k; } this.x = x; this.z = z;
    const stands = horse.alive && horse.gait !== 'rear' && horse.air < 0.05; if (!stands && this.weight <= 0) return false; if (stands && this.weight <= 0) this.hooves.reset();
    this.weight = far ? +stands : Math.min(1, Math.max(0, this.weight + (stands ? dt : -dt) / 0.2)); const h = this.hooves, w = this.weight * this.weight * (3 - 2 * this.weight), { yaw } = horse; h.step(dt, x, y, z, yaw, this.vx, this.vz, ground); this.miss = 0;
    const c = Math.cos(yaw), s = Math.sin(yaw), px = x + TIP_Z * s, py = y + TIP_Y, pz = z + TIP_Z * c, v = Math.hypot(this.vx, this.vz), lift = (h.lift - 0.06 * smooth(0.3, 1.5, v)) * w;
    // Nose up about the axis across him, right side up about the one along him.
    qaxis(turnQ, 0, c, 0, -s, h.pitch * w); qaxis(q0, 0, s, 0, c, h.roll * w); qmul(turnQ, 0, turnQ, 0, q0, 0);
    for (let b = 0; b < p.length; b++) { const j = p[b], g = q[b]; rotate(v0, 0, turnQ, 0, j.x - px, j.y - py, j.z - pz); j.x = px + v0[0]; j.y = py + v0[1] + lift; j.z = pz + v0[2]; q0[0] = g.x; q0[1] = g.y; q0[2] = g.z; q0[3] = g.w; qmul(q0, 0, turnQ, 0, q0, 0); put(g, q0); }
    const tuck = 0.3 + 0.45 * Math.min(1, v / 1.4) + 0.4 * smooth(3, 9, v);
    for (let i = 0; i < 4; i++) {
      const a = LEGS[i], front = i < 2, C = p[a + 2], D = p[a + 3], o = i * 3, air = h.air[i], T = Math.max(0, air), look = h.turn[i], cl = Math.cos(look), sl = Math.sin(look), hx = STAND[i * 2], hz = STAND[i * 2 + 1];
      // How far the hoof is ahead of its place under him: that leans the cannon.
      const ahead = -((h.at[o] - x) * s + (h.at[o + 2] - z) * c) + hz, up = bump(Math.min(1, T * 1.15)), slope = h.pitch * (air < 0 ? 1 : 1 - up);
      // The bones have weight: their angles follow, the place of the hoof does not wait for them.
      const S = this.angles, n = i * 4, e = Math.exp(-SWIFT * dt); if (far) { S[n] = slope; S[n + 1] = S[n + 2] = S[n + 3] = 0; }
      const hoof = settle(S, n, slope - 65 * RAD * up * tuck - 35 * RAD * smooth(0.15, 0.55, -ahead) * (1 - up), SWIFT, dt, e), cannon = settle(S, n + 2, 36 * RAD * Math.max(-0.75, Math.min(0.5, ahead)) - (front ? 62 : 34) * Math.sin(Math.PI * T) * tuck * RAD, SWIFT, dt, e);
      const upper = span(rest[a], rest[a + 1]), lower = span(rest[a + 1], rest[a + 2]), shin = span(rest[a + 2], rest[a + 3]), most = (upper + lower) * 0.995, least = Math.abs(upper - lower) + 0.06, full = (upper + lower) * 0.998, soft = full * 0.9; hip[0] = p[a].x; hip[1] = p[a].y; hip[2] = p[a].z;
      // A long step needs more than the leg: the shoulder blade glides along, the trunk goes 6 cm lower (above), and the hoof rolls over the toe (below).
      if (front) { const glide = 0.1 * Math.max(-1, Math.min(1, ahead * 2)) * w; hip[0] -= s * glide; hip[2] -= c * glide; to(p[a], hip); }
      let ry = rest[a + 3].y * Math.cos(hoof) - (rest[a + 3].z - hz) * Math.sin(hoof), rz = rest[a + 3].y * Math.sin(hoof) + (rest[a + 3].z - hz) * Math.cos(hoof), rx = rest[a + 3].x - hx; fet[0] = h.at[o] + rx * cl + rz * sl; fet[1] = h.at[o + 1] + ry; fet[2] = h.at[o + 2] - rx * sl + rz * cl;
      ry = rest[a + 2].y - rest[a + 3].y; rz = rest[a + 2].z - rest[a + 3].z; rx = rest[a + 2].x - rest[a + 3].x; const y1 = ry * Math.cos(cannon) - rz * Math.sin(cannon), z1 = ry * Math.sin(cannon) + rz * Math.cos(cannon); knee[0] = fet[0] + rx * c + z1 * s; knee[1] = fet[1] + y1; knee[2] = fet[2] - rx * s + z1 * c;
      if (w < 1) { knee[0] = C.x + (knee[0] - C.x) * w; knee[1] = C.y + (knee[1] - C.y) * w; knee[2] = C.z + (knee[2] - C.z) * w; fet[0] = D.x + (fet[0] - D.x) * w; fet[1] = D.y + (fet[1] - D.y) * w; fet[2] = D.z + (fet[2] - D.z) * w; }
      // Too far for the upper bones: the cannon gives way first, the hoof stays.
      const fx = fet[0], fy = fet[1], fz = fet[2]; // The last tenth of a straight leg is given slowly, or the elbow would snap.
      for (let n = 0; n < 12; n++) { const g = gap(hip, knee), r = g > soft ? soft + (full - soft) * (1 - Math.exp(-(g - soft) / (full - soft))) : g; if (g - r < 0.0005) break; pull(hip, knee, r); pull(fet, knee, shin); } if (gap(hip, knee) > most) pull(hip, knee, most); else if (gap(hip, knee) < least) pull(hip, knee, least); pull(knee, fet, shin); this.miss = Math.max(this.miss, w < 1 ? 0 : Math.hypot(fet[0] - fx, fet[1] - fy, fet[2] - fz));
      const d = gap(hip, knee), ex = (knee[0] - hip[0]) / d, ey = (knee[1] - hip[1]) / d, ez = (knee[2] - hip[2]) / d, along = (upper * upper + d * d - lower * lower) / (2 * d), high = Math.sqrt(Math.max(0, upper * upper - along * along)), way = front ? 1 : -1;
      pole[0] = s * way; pole[1] = 0; pole[2] = c * way; const off = pole[0] * ex + pole[2] * ez; pole[0] -= ex * off; pole[1] -= ey * off; pole[2] -= ez * off; const l = Math.hypot(pole[0], pole[1], pole[2]) || 1; mid[0] = hip[0] + ex * along + (pole[0] / l) * high; mid[1] = hip[1] + ey * along + (pole[1] / l) * high; mid[2] = hip[2] + ez * along + (pole[2] / l) * high;
      aim(q[a], rest[a], rest[a + 1], hip, mid, yaw); aim(q[a + 1], rest[a + 1], rest[a + 2], mid, knee, yaw); aim(q[a + 2], rest[a + 2], rest[a + 3], knee, fet, yaw); to(p[a + 1], mid); to(C, knee); to(D, fet);
      qaxis(q0, 0, 0, 1, 0, look); qaxis(q1, 0, 1, 0, 0, hoof); qmul(q0, 0, q0, 0, q1, 0); const g = q[a + 3], side = g.x * q0[0] + g.y * q0[1] + g.z * q0[2] + g.w * q0[3] < 0 ? -w : w; q1[0] = g.x * (1 - w) + q0[0] * side; q1[1] = g.y * (1 - w) + q0[1] * side; q1[2] = g.z * (1 - w) + q0[2] * side; q1[3] = g.w * (1 - w) + q0[3] * side; const m = Math.hypot(q1[0], q1[1], q1[2], q1[3]) || 1; for (let n = 0; n < 4; n++) q1[n] /= m; put(g, q1);
    } return true;
  }
}
/** One for each horse, or none while the switch is off. */
export const hoofed = (): Hoofed | null => (on.horse ? new Hoofed() : null);

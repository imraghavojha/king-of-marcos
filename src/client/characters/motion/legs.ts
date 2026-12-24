// The leg part of the crowd's shader in numbers, as it is today and as it is with crowd.ts. It poses 28 bones of one man on the CPU,
// so that a table and a test can say what the graphics chip will show. The twin in WGSL is `legsShader` in crowd.wgsl.ts.
import { qblend, qmul, rotate, smooth } from '../players/maths.ts';

const q0 = new Float32Array(4), q1 = new Float32Array(4), v0 = new Float32Array(3), v1 = new Float32Array(3), ONE = Float32Array.of(0, 0, 0, 1);
/** The shortest turn from one direction to another. */
function between(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  let l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l; const w = 1 + ax * bx + ay * by + az * bz, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, n = Math.hypot(x, y, z, w) || 1;
  if (w < 1e-4) { q0[0] = 0; q0[1] = 1; q0[2] = 0; q0[3] = 0; } else { q0[0] = x / n; q0[1] = y / n; q0[2] = z / n; q0[3] = w / n; }
}
/** plant() of the shader: bends a leg so that the ankle lands on the goal, the knee stays on its side. P holds places, G rotations, both in the man's frame. */
export function plant(P: Float32Array, G: Float32Array, hip: number, x: number, y: number, z: number) {
  const a = hip * 3, k = a + 3, f = a + 6, l1 = Math.hypot(P[a] - P[k], P[a + 1] - P[k + 1], P[a + 2] - P[k + 2]), l2 = Math.hypot(P[k] - P[f], P[k + 1] - P[f + 1], P[k + 2] - P[f + 2]);
  let dx = x - P[a], dy = y - P[a + 1], dz = z - P[a + 2]; const d = Math.hypot(dx, dy, dz) || 1, len = Math.min((l1 + l2) * 0.998, Math.max(Math.abs(l1 - l2) + 0.01, d)); dx /= d; dy /= d; dz /= d;
  const ox = P[k] - P[a], oy = P[k + 1] - P[a + 1], oz = P[k + 2] - P[a + 2], s = ox * dx + oy * dy + oz * dz; rotate(v0, 0, G, (hip + 2) * 4, 0, 0, -1); const t = v0[0] * dx + v0[1] * dy + v0[2] * dz;
  let px = ox - dx * s + (v0[0] - dx * t) * 0.02, py = oy - dy * s + (v0[1] - dy * t) * 0.02, pz = oz - dz * s + (v0[2] - dz * t) * 0.02; const n = Math.hypot(px, py, pz) || 1; px /= n; py /= n; pz /= n;
  const al = (l1 * l1 + len * len - l2 * l2) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - al * al)), kx = P[a] + dx * al + px * h, ky = P[a + 1] + dy * al + py * h, kz = P[a + 2] + dz * al + pz * h, fx = P[a] + dx * len, fy = P[a + 1] + dy * len, fz = P[a + 2] + dz * len;
  between(ox, oy, oz, kx - P[a], ky - P[a + 1], kz - P[a + 2]); qmul(G, hip * 4, q0, 0, G, hip * 4); between(P[f] - P[k], P[f + 1] - P[k + 1], P[f + 2] - P[k + 2], fx - kx, fy - ky, fz - kz); qmul(G, (hip + 1) * 4, q0, 0, G, (hip + 1) * 4);
  P[k] = kx; P[k + 1] = ky; P[k + 2] = kz; P[f] = fx; P[f + 1] = fy; P[f + 2] = fz;
}
const toe = (P: Float32Array, G: Float32Array, foot: number, rest: Float32Array) => { const f = foot * 3; rotate(v0, 0, G, foot * 4, rest[f + 3] - rest[f], rest[f + 4] - rest[f + 1], rest[f + 5] - rest[f + 2]); for (let i = 0; i < 3; i++) P[f + 3 + i] = P[f + i] + v0[i]; };

/** What the shader does today: the clip's feet, on a plane through the man. */
export function legsToday(P: Float32Array, G: Float32Array, rest: Float32Array, slopeX: number, slopeZ: number) {
  const L = 66, R = 78, dl = slopeX * P[L] + slopeZ * P[L + 2], dr = slopeX * P[R] + slopeZ * P[R + 2], low = Math.min(P[L + 1], P[R + 1]), fix = Math.min(0.06, Math.max(-0.034, 0.072 - low)) * (1 - smooth(0.105, 0.17, low)), sink = Math.min(dl, dr, 0) + fix, y = [P[L + 1], P[R + 1]], x = [P[L], P[R]], z = [P[L + 2], P[R + 2]];
  for (let i = 0; i < 28; i++) P[i * 3 + 1] += sink;
  for (let n = 0; n < 2; n++) {
    const foot = 22 + 4 * n, contact = 1 - smooth(0.087, 0.157, y[n]), height = (y[n] + fix) * (1 - contact) + 0.073 * contact + (n ? dr : dl); plant(P, G, foot - 2, x[n], height, z[n]);
    rotate(v0, 0, G, foot * 4, 0, 1, 0); between(v0[0], v0[1], v0[2], -slopeX, 1, -slopeZ); qblend(q1, 0, ONE, 0, q0, 0, contact); qmul(G, foot * 4, q1, 0, G, foot * 4); qblend(G, (foot + 1) * 4, G, (foot + 1) * 4, G, foot * 4, contact); toe(P, G, foot, rest);
  }
}

/** With crowd.ts: `out` says where the balls of the feet are. The clip keeps the roll of the shoe while it is in the air. */
export function legsPlanted(P: Float32Array, G: Float32Array, rest: Float32Array, out: Float32Array, o: number) {
  let drop = out[o + 10], lower = 0;
  for (let n = 0; n < 2; n++) {
    const foot = 22 + 4 * n, f = foot * 3, h = f - 6, i = o + n * 4, tilt = out[o + 8 + n], air = smooth(0.004, 0.05, out[o + 13 + n]), leg = LEG;
    // How high the clip has the heel over the ball, and how much of that is meant: a man who stands stands flat.
    const heel = P[f + 1] - P[f + 4] - rest[f + 1] + rest[f + 4], roll = smooth(0.02, 0.05, heel);
    was[n * 6] = P[f] - P[h]; was[n * 6 + 1] = P[f + 1] - P[h + 1]; was[n * 6 + 2] = P[f + 2] - P[h + 2]; was[n * 6 + 3] = P[h + 3] - P[h]; was[n * 6 + 4] = P[h + 4] - P[h + 1]; was[n * 6 + 5] = P[h + 5] - P[h + 2];
    // The clip's shoe wanders a little while it stands. Ours points where it was put, in the air as well.
    rotate(v0, 0, G, foot * 4, 1, 0, 0); const half = turnTo(Math.atan2(-v0[2], v0[0]), out[i + 3]) * out[o + 15] / 2;
    // Turned to where the foot points, flat while it is on the floor, and tipped with the slope.
    q0[0] = q0[2] = 0; q0[1] = Math.sin(half); q0[3] = Math.cos(half); qmul(G, foot * 4, q0, 0, G, foot * 4); qmul(G, (foot + 1) * 4, q0, 0, G, (foot + 1) * 4);
    rotate(v0, 0, G, foot * 4, 1, 0, 0); const l = Math.hypot(v0[0], v0[2]) || 1, rx = v0[0] / l, rz = v0[2] / l; axis(q1, rx, rz, tilt);
    const yaw = Math.atan2(-rz, rx) / 2; q0[0] = q0[2] = 0; q0[1] = Math.sin(yaw); q0[3] = Math.cos(yaw); qmul(q1, 0, q1, 0, q0, 0); qblend(G, foot * 4, G, foot * 4, q1, 0, (1 - air) * (1 - roll)); qblend(G, (foot + 1) * 4, G, (foot + 1) * 4, q1, 0, 1 - air);
    // From the sole under the ball back to the ankle. Behind a man who walks the heel comes up when the leg gets too short.
    const bx = out[i], by = out[i + 2] + rest[f + 4], bz = out[i + 1], hx = P[h], hy = P[h + 1] + out[o + 10], hz = P[h + 2]; let up = 0, short = 0;
    for (let k = 0; k < 4; k++) {
      rotate(v0, 0, G, foot * 4, rest[f] - rest[f + 3], rest[f + 1] - rest[f + 4], rest[f + 2] - rest[f + 5]); const dx = bx + v0[0] - hx, dy = by + v0[1] - hy, dz = bz + v0[2] - hz, d = Math.hypot(dx, dy, dz); short = d - leg; if (short < 0.002 || k === 3 || air > 0.5) break;
      const near = -(rz * v0[1] * dx + (-rz * v0[0] + rx * v0[2]) * dy - rx * v0[1] * dz) / d; if (near < 0.02) break; const a = Math.min(short / near, 0.45, 1.1 - up); if (a <= 0) break; up += a; axis(q1, rx, rz, -a); qmul(G, foot * 4, q1, 0, G, foot * 4);
    }
    // On its way through the air the heel keeps the height of the ball: toes up would drag it over the floor.
    rotate(v1, 0, G, foot * 4, 0, -rest[f + 1], HEEL); const under = Math.max(0, rest[f + 4] - v0[1] - v1[1]) * smooth(0, 0.02, out[o + 13 + n]);
    aim[n * 3] = bx + v0[0]; aim[n * 3 + 1] = by + v0[1] + under; aim[n * 3 + 2] = bz + v0[2];
    // What the heel cannot give the hips do. A thigh and a heel need their room, too: in the air the foot hangs lower instead.
    if (short > 0) lower = Math.max(lower, short * 1.1 * (1 - air)); else if (air > 0.5) { const far = Math.min(Math.hypot(aim[n * 3] - hx, aim[n * 3 + 2] - hz), leg * 0.45), y = hy - Math.sqrt((leg * 0.5) ** 2 - far * far); if (aim[n * 3 + 1] > y) aim[n * 3 + 1] = Math.max(y, Math.min(aim[n * 3 + 1], out[o + 10] + 0.12)); }
  }
  drop -= Math.min(lower, 0.16); for (let i = 0; i < 28; i++) P[i * 3 + 1] += drop;
  for (let n = 0; n < 2; n++) {
    const foot = 22 + 4 * n, h = (foot - 2) * 3, w = n * 6; between(was[w], was[w + 1], was[w + 2], aim[n * 3] - P[h], aim[n * 3 + 1] - P[h + 1], aim[n * 3 + 2] - P[h + 2]); q1.set(q0);
    // The whole leg swings to its new line first, knee and all; then only the length is left to bend.
    qmul(G, (foot - 2) * 4, q1, 0, G, (foot - 2) * 4); qmul(G, (foot - 1) * 4, q1, 0, G, (foot - 1) * 4); rotate(v0, 0, q1, 0, was[w + 3], was[w + 4], was[w + 5]); for (let i = 0; i < 3; i++) P[h + 3 + i] = P[h + i] + v0[i]; rotate(v0, 0, q1, 0, was[w], was[w + 1], was[w + 2]); for (let i = 0; i < 3; i++) P[h + 6 + i] = P[h + i] + v0[i];
    plant(P, G, foot - 2, aim[n * 3], aim[n * 3 + 1], aim[n * 3 + 2]); toe(P, G, foot, rest);
  }
}
const turnTo = (from: number, to: number) => { const a = (to - from) / (2 * Math.PI); return (a - Math.floor(a + 0.5)) * 2 * Math.PI; };
const aim = new Float32Array(6), was = new Float32Array(12);
/** Ankle to the back of the sole. */
const HEEL = 0.055;
/** Hip to ankle of the skeleton, almost straight. */
const LEG = 0.862;
/** A turn about a level axis. Positive lifts the toes. */
const axis = (q: Float32Array, x: number, z: number, a: number) => { q[0] = x * Math.sin(a / 2); q[1] = 0; q[2] = z * Math.sin(a / 2); q[3] = Math.cos(a / 2); };

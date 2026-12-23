// Quaternions and vectors in flat arrays, so posing four people every frame makes no garbage. `o`, `a`, `b` are offsets.
export type Flat = Float32Array;
export const clamp = (x: number, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Moves towards a target at a rate that does not depend on the frame rate. */
export const ease = (value: number, target: number, rate: number, dt: number) => value + (target - value) * (1 - Math.exp(-rate * dt));
export const wrap = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };

export function qmul(out: Flat, o: number, A: Flat, a: number, C: Flat, b: number) {
  const ax = A[a], ay = A[a + 1], az = A[a + 2], aw = A[a + 3], bx = C[b], by = C[b + 1], bz = C[b + 2], bw = C[b + 3];
  out[o] = ax * bw + aw * bx + ay * bz - az * by; out[o + 1] = ay * bw + aw * by + az * bx - ax * bz;
  out[o + 2] = az * bw + aw * bz + ax * by - ay * bx; out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** conjugate(A) * C */
export function qinvmul(out: Flat, o: number, A: Flat, a: number, C: Flat, b: number) {
  const ax = -A[a], ay = -A[a + 1], az = -A[a + 2], aw = A[a + 3], bx = C[b], by = C[b + 1], bz = C[b + 2], bw = C[b + 3];
  out[o] = ax * bw + aw * bx + ay * bz - az * by; out[o + 1] = ay * bw + aw * by + az * bx - ax * bz;
  out[o + 2] = az * bw + aw * bz + ax * by - ay * bx; out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** A * conjugate(C) */
export function qmulinv(out: Flat, o: number, A: Flat, a: number, C: Flat, b: number) {
  const ax = A[a], ay = A[a + 1], az = A[a + 2], aw = A[a + 3], bx = -C[b], by = -C[b + 1], bz = -C[b + 2], bw = C[b + 3];
  out[o] = ax * bw + aw * bx + ay * bz - az * by; out[o + 1] = ay * bw + aw * by + az * bx - ax * bz;
  out[o + 2] = az * bw + aw * bz + ax * by - ay * bx; out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** Shortest normalized blend. Close enough to slerp for the angles between two poses. */
export function qblend(out: Flat, o: number, A: Flat, a: number, C: Flat, b: number, t: number) {
  const s = A[a] * C[b] + A[a + 1] * C[b + 1] + A[a + 2] * C[b + 2] + A[a + 3] * C[b + 3] < 0 ? -t : t, u = 1 - t;
  const x = A[a] * u + C[b] * s, y = A[a + 1] * u + C[b + 1] * s, z = A[a + 2] * u + C[b + 2] * s, w = A[a + 3] * u + C[b + 3] * s, n = 1 / (Math.hypot(x, y, z, w) || 1);
  out[o] = x * n; out[o + 1] = y * n; out[o + 2] = z * n; out[o + 3] = w * n;
}
export function qaxis(out: Flat, o: number, x: number, y: number, z: number, angle: number) {
  const s = Math.sin(angle / 2); out[o] = x * s; out[o + 1] = y * s; out[o + 2] = z * s; out[o + 3] = Math.cos(angle / 2);
}
/** Yaw about y, then pitch about x, then roll about z. Looking along -z, positive pitch looks up, positive yaw turns left. */
export function qeuler(out: Flat, o: number, yaw: number, pitch: number, roll: number) {
  const a = Math.cos(yaw / 2), b = Math.sin(yaw / 2), c = Math.cos(pitch / 2), d = Math.sin(pitch / 2), e = Math.cos(roll / 2), f = Math.sin(roll / 2);
  const x = a * d, y = b * c, z = -b * d, w = a * c;
  out[o] = x * e + y * f; out[o + 1] = y * e - x * f; out[o + 2] = z * e + w * f; out[o + 3] = w * e - z * f;
}
export function rotate(out: Flat, o: number, Q: Flat, q: number, x: number, y: number, z: number) {
  const a = Q[q], b = Q[q + 1], c = Q[q + 2], w = Q[q + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  out[o] = x + w * tx + b * tz - c * ty; out[o + 1] = y + w * ty + c * tx - a * tz; out[o + 2] = z + w * tz + a * ty - b * tx;
}
export function unit(v: Flat, o: number) { const n = 1 / (Math.hypot(v[o], v[o + 1], v[o + 2]) || 1); v[o] *= n; v[o + 1] *= n; v[o + 2] *= n; }

const bx = new Float32Array(9), by = new Float32Array(9);
function frame(out: Flat, dx: number, dy: number, dz: number, nx: number, ny: number, nz: number) {
  let l = 1 / (Math.hypot(dx, dy, dz) || 1); dx *= l; dy *= l; dz *= l;
  const k = nx * dx + ny * dy + nz * dz; nx -= dx * k; ny -= dy * k; nz -= dz * k;
  l = Math.hypot(nx, ny, nz);
  if (l < 1e-5) { nx = Math.abs(dy) < 0.9 ? 0 : 1; ny = Math.abs(dy) < 0.9 ? 1 : 0; nz = 0; const q = nx * dx + ny * dy; nx -= dx * q; ny -= dy * q; nz -= dz * q; l = Math.hypot(nx, ny, nz); }
  nx /= l; ny /= l; nz /= l;
  out[0] = dx; out[1] = dy; out[2] = dz; out[3] = nx; out[4] = ny; out[5] = nz; out[6] = dy * nz - dz * ny; out[7] = dz * nx - dx * nz; out[8] = dx * ny - dy * nx;
}
/** The rotation that carries direction d0 onto d1 while keeping n0 as close as possible to n1. */
export function qturn(out: Flat, o: number, d0: ArrayLike<number>, n0: ArrayLike<number>, d1x: number, d1y: number, d1z: number, n1x: number, n1y: number, n1z: number) {
  frame(bx, d0[0], d0[1], d0[2], n0[0], n0[1], n0[2]); frame(by, d1x, d1y, d1z, n1x, n1y, n1z);
  const m = (r: number, c: number) => by[r] * bx[c] + by[3 + r] * bx[3 + c] + by[6 + r] * bx[6 + c];
  const a = m(0, 0), b = m(1, 1), c = m(2, 2), t = a + b + c; let x, y, z, w;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m(2, 1) - m(1, 2)) / s; y = (m(0, 2) - m(2, 0)) / s; z = (m(1, 0) - m(0, 1)) / s; }
  else if (a > b && a > c) { const s = Math.sqrt(1 + a - b - c) * 2; w = (m(2, 1) - m(1, 2)) / s; x = s / 4; y = (m(0, 1) + m(1, 0)) / s; z = (m(0, 2) + m(2, 0)) / s; }
  else if (b > c) { const s = Math.sqrt(1 + b - a - c) * 2; w = (m(0, 2) - m(2, 0)) / s; x = (m(0, 1) + m(1, 0)) / s; y = s / 4; z = (m(1, 2) + m(2, 1)) / s; }
  else { const s = Math.sqrt(1 + c - a - b) * 2; w = (m(1, 0) - m(0, 1)) / s; x = (m(0, 2) + m(2, 0)) / s; y = (m(1, 2) + m(2, 1)) / s; z = s / 4; }
  const n = 1 / Math.hypot(x, y, z, w); out[o] = x * n; out[o + 1] = y * n; out[o + 2] = z * n; out[o + 3] = w * n;
}

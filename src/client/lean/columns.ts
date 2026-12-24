/**
 * A tile of the town for the way over the net: the same bytes as in memory, but sorted by what they mean, as steps from one corner to the next.
 * Gzip packs that five times smaller. Corners are numbered in the order in which triangles use them, which the chip likes too.
 */
export interface Columns { vertices: Uint8Array; indices: Uint32Array; /** Three numbers each. */ runs: Uint32Array; clusters: Float32Array }
export interface Counts { vertices: number; indices: number; runs: number; clusters: number }
const STRIDE = 20, /** Places in a corner that are 16 bit wide, and the single bytes. */ WIDE = [0, 2, 4, 12, 14], NARROW = [6, 7, 8, 9, 10, 11, 16, 17, 18, 19];

/** Puts corners in the order of their first use and leaves out those nobody uses. */
export function tidy({ vertices, indices, runs, clusters }: Columns): Columns {
  const to = new Int32Array(vertices.length / STRIDE).fill(-1), out = new Uint8Array(vertices.length), next = new Uint32Array(indices.length); let n = 0;
  for (let i = 0; i < indices.length; i++) { const v = indices[i]; if (to[v] < 0) { to[v] = n; out.set(vertices.subarray(v * STRIDE, v * STRIDE + STRIDE), n++ * STRIDE); } next[i] = to[v]; }
  return { vertices: out.slice(0, n * STRIDE), indices: next, runs, clusters };
}
/** Takes what `tidy` gave. */
export function encode({ vertices, indices, runs, clusters }: Columns): Uint8Array {
  const n = vertices.length / STRIDE, m = indices.length, r = runs.length / 3, out = new Uint8Array(vertices.length + m * 4 + runs.length * 4 + clusters.byteLength); let at = 0;
  for (const c of WIDE) { let was = 0; for (let i = 0; i < n; i++) { const o = i * STRIDE + c, v = vertices[o] | vertices[o + 1] << 8, d = v - was & 65535; was = v; out[at + i] = d; out[at + n + i] = d >> 8; } at += n * 2; }
  for (const c of NARROW) { let was = 0; for (let i = 0; i < n; i++) { const v = vertices[i * STRIDE + c]; out[at + i] = v - was; was = v; } at += n; }
  // A corner nobody has used yet is 0, the one before it 1.
  let high = 0; for (let i = 0; i < m; i++) { const d = high - indices[i]; if (d < 0) throw new Error('Corners are not in the order of their use'); if (!d) high++; for (let k = 0; k < 4; k++) out[at + m * k + i] = d >>> k * 8; } at += m * 4;
  for (let c = 0; c < 3; c++) { let was = 0; for (let i = 0; i < r; i++) { const v = runs[i * 3 + c], d = v - was >>> 0; was = v; for (let k = 0; k < 4; k++) out[at + r * k + i] = d >>> k * 8; } at += r * 4; }
  out.set(new Uint8Array(clusters.buffer, clusters.byteOffset, clusters.byteLength), at); return out;
}
export function decode(data: Uint8Array, count: Counts): Columns {
  const { vertices: n, indices: m, runs: r } = count, vertices = new Uint8Array(n * STRIDE), indices = new Uint32Array(m), runs = new Uint32Array(r * 3); let at = 0;
  for (const c of WIDE) { let v = 0; for (let i = 0, o = c; i < n; i++, o += STRIDE) { v = v + (data[at + i] | data[at + n + i] << 8) & 65535; vertices[o] = v; vertices[o + 1] = v >> 8; } at += n * 2; }
  for (const c of NARROW) { let v = 0; for (let i = 0, o = c; i < n; i++, o += STRIDE) { v = v + data[at + i] & 255; vertices[o] = v; } at += n; }
  const a = at, b = at + m, c = at + m * 2, d = at + m * 3; let high = 0; for (let i = 0; i < m; i++) { const back = data[a + i] | data[b + i] << 8 | data[c + i] << 16 | data[d + i] << 24; indices[i] = high - back; if (!back) high++; } at += m * 4;
  for (let k = 0; k < 3; k++) { let v = 0; for (let i = 0; i < r; i++) { v = v + (data[at + i] | data[at + r + i] << 8 | data[at + r * 2 + i] << 16 | data[at + r * 3 + i] << 24) >>> 0; runs[i * 3 + k] = v; } at += r * 4; }
  return { vertices, indices, runs, clusters: new Float32Array(data.slice(at, at + count.clusters * 32).buffer) };
}

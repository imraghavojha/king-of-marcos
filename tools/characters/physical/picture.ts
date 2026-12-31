// A small renderer on the processor for the course's films: skinned bodies, boxes and a floor in squares. No browser, no graphics chip.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
export type V = [number, number, number];
export interface Skin { p: Float32Array; w: Uint8Array; j: Uint8Array; c: Uint8Array; tri: Uint32Array }
/** A player as the game loads him, one coarse level. */
export function load(folder: string, who: string): Skin[] {
  const info = JSON.parse(readFileSync(`${folder}/${who}.json`, 'utf8')), raw = gunzipSync(readFileSync(`${folder}/${who}.bin.gz`)), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, wear = new Set(info.groups.map((g: string, i: number) => (['body', 'hat', 'shoes', 'pack', 'hairfar'].includes(g) ? i : -1)));
  return info.kinds.filter((k: { name: string }) => k.name !== 'glass' && k.name !== 'brow').map((k: Record<string, number> & { levels: [number, number][][]; name: string }) => {
    const n = k.vertices, l = k.name === 'hair' ? 2 : 1, parts = k.levels.flatMap((g, i) => (wear.has(i) && g[l][1] ? [new Uint32Array(blob, g[l][0], g[l][1])] : [])), tri = new Uint32Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { tri.set(p, at); at += p.length; }
    return { p: new Float32Array(blob, k.position, n * 3), w: new Uint8Array(blob, k.skinWeight, n * 4), j: new Uint8Array(blob, k.skinIndex, n * 4), c: new Uint8Array(blob, k.color, n * 4), tri };
  });
}
export class Picture {
  readonly rgb: Uint8Array; private depth: Float32Array; readonly w: number; readonly h: number; private eye: V; private f: V; private r: V; private u: V; private lens: number;
  /** `view`: yaw, how far up, metres. */
  constructor(w: number, h: number, at: V, view: V) {
    this.w = w; this.h = h; this.rgb = new Uint8Array(w * h * 3).fill(196); this.depth = new Float32Array(w * h).fill(1e9); const [yaw, up, far] = view, c = Math.cos(up), d: V = [Math.sin(yaw) * c, Math.sin(up), Math.cos(yaw) * c]; this.eye = [at[0] + d[0] * far, at[1] + d[1] * far, at[2] + d[2] * far]; this.f = [-d[0], -d[1], -d[2]]; this.r = [Math.cos(yaw), 0, -Math.sin(yaw)]; const [r, f] = [this.r, this.f]; this.u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; this.lens = h * 1.25;
  }
  private at(p: ArrayLike<number>, o: number): V { const x = p[o] - this.eye[0], y = p[o + 1] - this.eye[1], z = p[o + 2] - this.eye[2], d = x * this.f[0] + y * this.f[1] + z * this.f[2], k = this.lens / Math.max(d, 0.05); return [this.w / 2 + (x * this.r[0] + y * this.r[1] + z * this.r[2]) * k, this.h / 2 - (x * this.u[0] + y * this.u[1] + z * this.u[2]) * k, d]; }
  triangle(v: ArrayLike<number>, a: number, b: number, c: number, R: number, G: number, B: number) {
    const A = this.at(v, a), Q = this.at(v, b), C = this.at(v, c); if (A[2] < 0.1 || Q[2] < 0.1 || C[2] < 0.1) return; const area = (Q[0] - A[0]) * (C[1] - A[1]) - (Q[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6) return;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const { f, r } = this, s = -(nx * f[0] + ny * f[1] + nz * f[2]) < 0 ? -1 : 1, lit = 0.42 + 0.66 * Math.max(0, s * (ny * 0.62 - (nx * f[0] + nz * f[2]) * 0.5 - (nx * r[0] + nz * r[2]) * 0.5));
    const x0 = Math.max(0, Math.floor(Math.min(A[0], Q[0], C[0]))), x1 = Math.min(this.w - 1, Math.ceil(Math.max(A[0], Q[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], Q[1], C[1]))), y1 = Math.min(this.h - 1, Math.ceil(Math.max(A[1], Q[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = ((Q[0] - x) * (C[1] - y) - (Q[1] - y) * (C[0] - x)) / area, g = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / area, q = 1 - e - g; if (e < 0 || g < 0 || q < 0) continue; const z = 1 / (e / A[2] + g / Q[2] + q / C[2]), o = y * this.w + x; if (z >= this.depth[o]) continue; this.depth[o] = z; this.rgb[o * 3] = Math.min(255, R * lit); this.rgb[o * 3 + 1] = Math.min(255, G * lit); this.rgb[o * 3 + 2] = Math.min(255, B * lit); }
  }
  /** Squares of half a metre round a place, on whatever floor there is. */
  floor(height: (x: number, z: number) => number, x: number, z: number, r: number, colour: V = [120, 124, 118], /** Metres of a square: small for treads and kerbs. */ s = 0.5) {
    const i0 = Math.floor((x - r) / s), i1 = Math.ceil((x + r) / s), j0 = Math.floor((z - r) / s), j1 = Math.ceil((z + r) / s), v = new Float32Array(12);
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const n = (i + j) & 1 ? 1 : 0.86, e = 0.002, X = i * s, Z = j * s; [[X, Z], [X + s, Z], [X + s, Z + s], [X, Z + s]].forEach(([a, b], k) => { v[k * 3] = a; v[k * 3 + 1] = height(a + (k === 1 || k === 2 ? -e : e), b + (k > 1 ? -e : e)); v[k * 3 + 2] = b; }); this.triangle(v, 0, 3, 6, colour[0] * n, colour[1] * n, colour[2] * n); this.triangle(v, 0, 6, 9, colour[0] * n, colour[1] * n, colour[2] * n); }
  }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw: number, colour: V) {
    const v = new Float32Array(24), c = Math.cos(yaw), s = Math.sin(yaw); for (let n = 0; n < 8; n++) { const a = (n & 4 ? 1 : -1) * hx, b = (n & 1 ? 1 : -1) * hz; v[n * 3] = x + a * c + b * s; v[n * 3 + 1] = y + (n & 2 ? 1 : -1) * hy; v[n * 3 + 2] = z - a * s + b * c; }
    for (const f of [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3].reduce<number[][]>((o, n, i) => { if (i % 3 === 0) o.push([]); o[o.length - 1].push(n * 3); return o; }, [])) this.triangle(v, f[0], f[1], f[2], ...colour);
  }
  /** `m`: sixteen numbers a bone, `at` and `yaw`: where the body's own frame is. */
  skin(kinds: Skin[], m: Float32Array, at: V, yaw: number) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (const k of kinds) {
      const v = new Float32Array(k.p.length), done = new Uint8Array(k.p.length / 3);
      for (const i of k.tri) { if (done[i]) continue; done[i] = 1; let a = 0, b = 0, c = 0; const px = k.p[i * 3], py = k.p[i * 3 + 1], pz = k.p[i * 3 + 2]; for (let n = 0; n < 4; n++) { const w = k.w[i * 4 + n] / 255; if (!w) continue; const o = k.j[i * 4 + n] * 16; a += w * (m[o] * px + m[o + 4] * py + m[o + 8] * pz + m[o + 12]); b += w * (m[o + 1] * px + m[o + 5] * py + m[o + 9] * pz + m[o + 13]); c += w * (m[o + 2] * px + m[o + 6] * py + m[o + 10] * pz + m[o + 14]); } v[i * 3] = at[0] + a * cy + c * sy; v[i * 3 + 1] = at[1] + b; v[i * 3 + 2] = at[2] - a * sy + c * cy; }
      for (let i = 0; i < k.tri.length; i += 3) { const a = k.tri[i]; this.triangle(v, a * 3, k.tri[i + 1] * 3, k.tri[i + 2] * 3, 34 + k.c[a * 4], 34 + k.c[a * 4 + 1], 34 + k.c[a * 4 + 2]); }
    }
  }
}
/** Tiles in rows of `cols`. */
export function sheet(tiles: Picture[], cols: number) { const w = tiles[0].w, h = tiles[0].h, rows = Math.ceil(tiles.length / cols), out = Buffer.alloc(cols * w * rows * h * 3, 255); tiles.forEach((p, i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * h; for (let r = 0; r < h; r++) out.set(p.rgb.subarray(r * w * 3, (r + 1) * w * 3), ((y + r) * cols * w + x) * 3); }); return { width: cols * w, height: rows * h, pixels: out }; }

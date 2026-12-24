import type { AssetStore } from '../core/context.ts';
import { unzip } from './files.ts';
import { buffer, note, sees, vertexArray, type GL, type Program } from './gl.ts';
import { TOWN_VERTEX, type Touch } from './town.ts';
/** What reaches a tile, with the programs for it. `begin` starts a picture. */
type Lights = Touch & { begin(): Program };

const /** Patches along a tile, and cells of 2 m along a patch. */ PATCHES = 4, CELLS = 8;
const S = 64, N = 33, BLOCK = 512, STEP = 16, EDGE = BLOCK / STEP + 1;
export interface Surface { height(x: number, z: number): number; /** Level of the water that covers this place, or less than the ground. */ water(x: number, z: number): number; colour(x: number, z: number): ArrayLike<number> }
interface Tile { key: string; i: number; j: number; vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; box: number[]; /** Its places among the fine and the coarse pictures, or -1. */ fine: number; far: number; /** Its place among the maps of how much sky the ground sees, or 0 for open land. */ open: number; wants: string[]; water: { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number } | null; streets: { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number } | null }
interface Block { x: number; z: number; vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; y: [number, number] }
interface Pictures { size: number; levels: number; tiles: string[] }
export interface GroundIndex { fine: Pictures; far: Pictures; streets: string[]; /** Tiles with a map of how much sky each place sees, `x_z.open`. */ open?: string[] }
const OPEN = 128;
/** Bytes of pictures sent to the chip in one go. */
const BITE = 300_000;
/** Pictures of one size, as layers of one texture. */
class Album {
  readonly map: WebGLTexture; readonly free: number[]; readonly has: Set<string>; readonly set: Pictures; private readonly gl: GL; private readonly format: number;
  constructor(gl: GL, set: Pictures, layers: number) {
    this.gl = gl; this.set = set; this.has = new Set(set.tiles); this.free = Array.from({ length: layers }, (_, i) => i); const s3 = gl.getExtension('WEBGL_compressed_texture_s3tc_srgb'), soft = gl.getExtension('EXT_texture_filter_anisotropic'), t = this.map = gl.createTexture()!; if (!s3) throw new Error('This graphics chip cannot read the compressed pictures'); this.format = s3.COMPRESSED_SRGB_S3TC_DXT1_EXT;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, set.levels, this.format, set.size, set.size, layers);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); if (soft) gl.texParameteri(gl.TEXTURE_2D_ARRAY, soft.TEXTURE_MAX_ANISOTROPY_EXT, 2);
  }
  /** Sends one size of a picture and returns where the next one starts, or 0 after the last. */
  put(data: Uint8Array, layer: number, level: number, at: number): number {
    const { gl, set } = this, s = set.size >> level, n = Math.max(1, s >> 2) ** 2 * 8; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.map); gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, level, 0, 0, layer, s, s, 1, this.format, data, at, n); return level + 1 < set.levels ? at + n : 0;
  }
}

/**
 * The ground: a photograph from above for every 64 m around the player, taken from the full game, on the game's own heights. Where there is no
 * picture, and far out, every corner has the colour of what lies there. Kerbs and paving are meshes from the same source.
 */
export class Ground {
  private readonly gl: GL; private readonly assets: AssetStore; private readonly surface: Surface; private readonly index: GroundIndex; private readonly kerbs = new Set<string>();
  private readonly tiles = new Map<string, Tile>(); private readonly blocks = new Map<string, Block>(); private readonly fine: WebGLBuffer; private readonly rough: WebGLBuffer; private readonly fineCount: number; private readonly roughCount: number; private readonly wide: WebGLBuffer;
  private readonly albums: { fine: Album; far: Album }; private busy = 0; private left = 1; /** Metres with a mesh of its own, with a fine picture, and with anything at all. */ readonly reach: number; readonly close: number; readonly far: number;
  changed: () => void = () => {};
  /** How much of the sky each half metre sees. Layer 0 is open land. */
  readonly sky: WebGLTexture; private readonly skyFree = Array.from({ length: 180 }, (_, i) => i + 1); private readonly skies: ReadonlySet<string>;
  private see(t: Tile, data: Uint8Array): void {
    const { gl } = this; if (this.tiles.get(t.key) !== t || !this.skyFree.length) return; const layer = this.skyFree.pop()!;
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sky); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, OPEN, OPEN, 1, gl.RED, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); t.open = layer;
  }
  constructor(gl: GL, assets: AssetStore, surface: Surface, index: GroundIndex, reach = 330, close = 90, far = 1100) {
    this.gl = gl; this.assets = assets; this.surface = surface; this.index = index; this.skies = new Set(index.open ?? []);
    this.sky = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sky); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, OPEN, OPEN, 181); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, OPEN, OPEN, 1, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(OPEN * OPEN).fill(255)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); this.reach = reach; this.close = close; this.far = far; this.albums = { fine: new Album(gl, index.fine, 26), far: new Album(gl, index.far, 150) }; for (const t of index.streets) this.kerbs.add(t);
    const fine: number[] = [], rough: number[] = []; // In patches of 16 m, so that a lamp costs nothing beyond the patches it shines on.
    for (const [s, out] of [[1, fine], [2, rough]] as const) for (let patch = 0; patch < PATCHES * PATCHES; patch++) for (let v = 0; v < CELLS; v += s) for (let u = 0; u < CELLS; u += s) { const j = Math.floor(patch / PATCHES) * CELLS + v, i = patch % PATCHES * CELLS + u, a = j * N + i; out.push(a, a + s * N, a + s, a + s, a + s * N, a + s * N + s); }
    // In stretches of 64 m, so that those with a tile of their own can be left out.
    const wide: number[] = [], k = S / STEP; for (let v = 0; v < BLOCK / S; v++) for (let u = 0; u < BLOCK / S; u++) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const a = (v * k + j) * EDGE + u * k + i; wide.push(a, a + EDGE, a + 1, a + 1, a + EDGE, a + EDGE + 1); }
    this.fineCount = fine.length; this.roughCount = rough.length; this.fine = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(fine)); this.rough = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(rough)); this.wide = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(wide));
  }
  private readonly states = new Array<number>(PATCHES * PATCHES).fill(-1);
  get settled(): boolean { return this.busy === 0 && this.left === 0; }

  /** Builds and loads what is near and missing, `most` tiles a call, and forgets what is far behind. */
  stream(x: number, z: number, most = 1): void {
    for (let n = most; n > 0 && this.feed.length; n--) if (this.feed[0]()) this.feed.shift();
    const { tiles, blocks, reach, far } = this, want: [number, () => void][] = [], away = (X: number, Z: number, size: number): number => { const a = Math.max(X - x, 0, x - X - size), b = Math.max(Z - z, 0, z - Z - size); return Math.sqrt(a * a + b * b); };
    for (let j = Math.floor((z - reach) / S); j <= (z + reach) / S; j++) for (let i = Math.floor((x - reach) / S); i <= (x + reach) / S; i++) { const d = away(i * S, j * S, S), key = `${i}_${j}`; if (d < reach && !tiles.has(key)) want.push([d, () => this.tile(key, i, j)]); }
    for (let j = Math.floor((z - far) / BLOCK); j <= (z + far) / BLOCK; j++) for (let i = Math.floor((x - far) / BLOCK); i <= (x + far) / BLOCK; i++) { const d = away(i * BLOCK, j * BLOCK, BLOCK), key = `${i}_${j}`; if (d < far && !blocks.has(key)) want.push([d + 60, () => this.block(key, i * BLOCK, j * BLOCK)]); }
    this.left = want.length; want.sort((a, b) => a[0] - b[0]); for (const [, make] of want.slice(0, most)) make();
    for (const [key, t] of tiles) {
      const d = away(t.i * S, t.j * S, S); if (t.fine >= 0 && d > this.close + 40) { this.albums.fine.free.push(t.fine); t.fine = -1; } if (t.streets && d > 240) { this.drop(t.streets.vao, t.streets.buffers); t.streets = null; } if (d <= reach + 50) continue;
      this.drop(t.vao, t.buffers); if (t.water) this.drop(t.water.vao, t.water.buffers); if (t.open) this.skyFree.push(t.open); if (t.far >= 0) this.albums.far.free.push(t.far); tiles.delete(key);
    }
    for (const [key, b] of blocks) if (away(b.x, b.z, BLOCK) > far + 300) { this.drop(b.vao, b.buffers); blocks.delete(key); }
    const { fine, far: coarse } = this.albums, ask: [number, Tile, 'fine' | 'far' | 'streets' | 'open'][] = [];
    for (const t of tiles.values()) { const d = away(t.i * S, t.j * S, S), miss = (what: string): boolean => !t.wants.includes(what); if (!t.open && miss('open') && this.skyFree.length && this.skies.has(t.key)) ask.push([d + 15, t, 'open']); if (d < this.close && t.fine < 0 && miss('fine') && fine.has.has(t.key)) ask.push([d, t, 'fine']); if (t.far < 0 && miss('far') && coarse.has.has(t.key)) ask.push([d + 20, t, 'far']); if (d < 180 && !t.streets && miss('streets') && this.kerbs.has(t.key)) ask.push([d + 10, t, 'streets']); }
    this.left += ask.length; ask.sort((a, b) => a[0] - b[0]); for (const [, t, what] of ask) { if (this.busy >= 3) break; if ((what === 'fine' || what === 'far') && !this.albums[what].free.length) continue; t.wants.push(what); void this.load(t, what); }
  }
  private drop(vao: WebGLVertexArrayObject, buffers: WebGLBuffer[]): void { this.gl.deleteVertexArray(vao); for (const b of buffers) this.gl.deleteBuffer(b); }
  private mesh(X: number, Z: number, n: number, step: number): { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; y: [number, number] } {
    const { gl, surface } = this, w = n + 2, h = HEIGHTS.length >= w * w ? HEIGHTS : (HEIGHTS = new Float32Array(w * w)), bytes = new ArrayBuffer(n * n * 20), f = new Float32Array(bytes), b = new Int8Array(bytes), u = new Uint8Array(bytes); let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) h[j * w + i] = surface.height(X + (i - 1) * step, Z + (j - 1) * step);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = (j + 1) * w + i + 1, y = h[c], nx = (h[c - 1] - h[c + 1]) / 2 / step, nz = (h[c - w] - h[c + w]) / 2 / step, l = Math.hypot(nx, 1, nz), k = j * n + i, col = surface.colour(X + i * step, Z + j * step); lo = Math.min(lo, y); hi = Math.max(hi, y);
      f[k * 5] = i * step; f[k * 5 + 1] = y; f[k * 5 + 2] = j * step; const o = k * 20 + 12; b[o] = nx / l * 127; b[o + 1] = 127 / l; b[o + 2] = nz / l * 127; b[o + 3] = 127; for (let q = 0; q < 3; q++) u[o + 4 + q] = Math.sqrt(col[q]) * 255; u[o + 7] = 255;
    }
    const vb = buffer(gl, gl.ARRAY_BUFFER, u); return { vao: vertexArray(gl, vb, 20, [[0, 3, gl.FLOAT, 0], [1, 4, gl.BYTE, 12, true], [2, 4, gl.UNSIGNED_BYTE, 16, true]], null), buffers: [vb], y: [lo, hi] };
  }
  private tile(key: string, i: number, j: number): void { const { vao, buffers, y } = this.mesh(i * S, j * S, N, 2); this.tiles.set(key, { key, i, j, vao, buffers, box: [i * S, y[0] - 1, j * S, i * S + S, y[1] + 1, j * S + S], fine: -1, far: -1, open: 0, wants: [], water: this.lake(i * S, j * S), streets: null }); }
  /** Water lies in cells of 2 m. Its edge is where the ground comes through. */
  private lake(X: number, Z: number): Tile['water'] {
    const { gl, surface } = this, at = new Float32Array(N * N), wet = new Uint8Array(N * N); let any = false; for (let j = 0; j < N; j += 4) for (let i = 0; i < N; i += 4) any ||= surface.water(X + i * 2, Z + j * 2) > surface.height(X + i * 2, Z + j * 2) - 0.6; if (!any) return null; any = false;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const y = surface.water(X + i * 2, Z + j * 2); at[j * N + i] = y; if (y > surface.height(X + i * 2, Z + j * 2)) { wet[j * N + i] = 1; any = true; } } if (!any) return null;
    const v: number[] = [], index: number[] = []; for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < N; i++) { const c = [j * N + i, j * N + i + 1, (j + 1) * N + i, (j + 1) * N + i + 1]; if (!c.some((k) => wet[k])) continue; const level = Math.max(...c.filter((k) => wet[k]).map((k) => at[k])), o = v.length / 4; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = X + (i + a) * 2, z = Z + (j + b) * 2; v.push((i + a) * 2, level, (j + b) * 2, Math.max(0, level - surface.height(x, z))); } index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const vb = buffer(gl, gl.ARRAY_BUFFER, Float32Array.from(v)), ib = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(index)); return { vao: vertexArray(gl, vb, 16, [[0, 4, gl.FLOAT, 0]], ib), buffers: [vb, ib], count: index.length };
  }
  private block(key: string, x: number, z: number): void { const { vao, buffers, y } = this.mesh(x, z, EDGE, STEP); this.blocks.set(key, { x, z, vao, buffers, y }); }
  private readonly worker = new Worker(new URL('./picture.ts', import.meta.url), { type: 'module' }); private readonly waiting = new Map<number, (b: Uint8Array | null) => void>(); private asks = 0;
  private packed(data: ArrayBuffer): Promise<Uint8Array | null> {
    this.worker.onmessage ??= ({ data: m }: MessageEvent<{ id: number; out?: Uint8Array; error?: string }>) => { if (m.error) console.warn('A picture of the ground is broken:', m.error); this.waiting.get(m.id)?.(m.out ?? null); this.waiting.delete(m.id); };
    const id = ++this.asks; this.worker.postMessage({ id, data }, [data]); return new Promise((done) => this.waiting.set(id, done));
  }
  /** Pictures that have arrived and wait for their turn: while one plays, the chip gets one bite of at most `BITE` bytes per frame. */
  private readonly feed: (() => boolean)[] = [];
  private send(t: Tile, what: 'fine' | 'far', data: Uint8Array): Promise<void> {
    const album = this.albums[what]; let layer = -1, level = 0, at = 0;
    return new Promise((done) => this.feed.push(() => {
      const gone = this.tiles.get(t.key) !== t; if (layer < 0) { if (gone || !album.free.length) { done(); return true; } layer = album.free.pop()!; } else if (gone) { album.free.push(layer); done(); return true; }
      for (let left = BITE; left > 0;) { const next = album.put(data, layer, level++, at); if (!next) { t[what] = layer; note(`ground ${what} ${t.key}`); done(); return true; } left -= next - at; at = next; } return false;
    }));
  }
  private async load(t: Tile, what: 'fine' | 'far' | 'streets' | 'open'): Promise<void> {
    this.busy++; const { gl, assets } = this, end = { fine: 'webp', far: 'far.webp', streets: 'streets', open: 'open' }[what];
    try {
      const file = await assets.buffer(`lean/ground/${t.key}.${end}`);
      if (what === 'open') this.see(t, new Uint8Array(await unzip(file))); else if (what !== 'streets') { const picture = await this.packed(file); if (picture) await this.send(t, what, picture); }
      else { const data = await unzip(file); if (this.tiles.get(t.key) !== t) return; const n = new Uint32Array(data, 0, 2), vb = buffer(gl, gl.ARRAY_BUFFER, new Uint8Array(data, 8, n[0] * 20)), ib = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(data, 8 + n[0] * 20, n[1])); t.streets = { vao: vertexArray(gl, vb, 20, TOWN_VERTEX(gl), ib), buffers: [vb, ib], count: n[1] }; note(`street pieces ${t.key} ${(data.byteLength / 1e6).toFixed(1)} MB`); }
      t.wants.splice(t.wants.indexOf(what), 1);
    } catch (error) { console.warn('No ground for', t.key, (error as Error).message); } finally { this.busy--; }
  }

  /** `photo` for tiles with a picture, `plain` for all others. */
  draw(photo: (map: WebGLTexture) => Lights, plain: Lights, seen: Float32Array, x: number, z: number, drawn: (triangles: number) => void): void {
    const { gl } = this; let touch: Lights = plain, p = plain.begin(); const reach = (b: number[]): void => { p = touch.set(p, touch.of(b[0], b[1], b[2], b[3], b[4], b[5])); }; const visible: Tile[] = []; let layer = (t: Tile): number => t.fine;
    for (const t of this.tiles.values()) { const b = t.box; if (sees(seen, b[0], b[1], b[2], b[3], b[4], b[5])) visible.push(t); }
    const one = (t: Tile): void => {
      const b = t.box, near = (b[0] + 32 - x) ** 2 + (b[2] + 32 - z) ** 2 < 12100, n = (near ? this.fineCount : this.roughCount) / (PATCHES * PATCHES), whole = touch.of(b[0], b[1], b[2], b[3], b[4], b[5]), { states } = this; gl.bindVertexArray(t.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, near ? this.fine : this.rough);
      const pass = (state: number, first: number, count: number): void => { p = touch.set(p, state); if (touch !== plain) p.float('uLayer', layer(t)).float('uOpenLayer', t.open); p.vec('uCorner', b[0], 0, b[2]); gl.drawElements(gl.TRIANGLES, count * n, gl.UNSIGNED_SHORT, first * n * 2); drawn(count * n / 3); };
      if (!whole) { pass(0, 0, PATCHES * PATCHES); return; } const w = S / PATCHES;
      for (let k = 0; k < PATCHES * PATCHES; k++) { const X = b[0] + k % PATCHES * w, Z = b[2] + Math.floor(k / PATCHES) * w; states[k] = sees(seen, X, b[1], Z, X + w, b[4], Z + w) ? touch.of(X, b[1], Z, X + w, b[4], Z + w) : -1; }
      for (let k = 0; k < states.length; k++) { const state = states[k]; if (state < 0) continue; let first = -1; for (let q = k; q <= states.length; q++) { const same = q < states.length && states[q] === state; if (same) { states[q] = -1; if (first < 0) first = q; } else if (first >= 0) { pass(state, first, q - first); first = -1; } } }
    };
    for (const what of ['fine', 'far'] as const) { const list = visible.filter((t) => t[what] >= 0 && (what === 'fine' || t.fine < 0)); if (!list.length) continue; touch = photo(this.albums[what].map); p = touch.begin(); layer = (t) => t[what]; for (const t of list) one(t); }
    touch = plain; p = plain.begin(); for (const t of visible) if (t.fine < 0 && t.far < 0) one(t);
    const each = (S / STEP) ** 2 * 6, row = BLOCK / S;
    for (const b of this.blocks.values()) {
      if (!sees(seen, b.x, b.y[0] - 1, b.z, b.x + BLOCK, b.y[1] + 1, b.z + BLOCK)) continue; reach([b.x, b.y[0], b.z, b.x + BLOCK, b.y[1], b.z + BLOCK]); p.vec('uCorner', b.x, 0, b.z); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.wide); let first = -1;
      for (let k = 0; k <= row * row; k++) { const own = k < row * row && !this.tiles.has(`${b.x / S + k % row}_${b.z / S + Math.floor(k / row)}`); if (own && first < 0) first = k; if (!own && first >= 0) { gl.drawElements(gl.TRIANGLES, (k - first) * each, gl.UNSIGNED_SHORT, first * each * 2); drawn((k - first) * each / 3); first = -1; } }
    }
  }
  get hasWater(): boolean { for (const t of this.tiles.values()) if (t.water) return true; return false; }
  drawWater(p: Program, seen: Float32Array, drawn: (triangles: number) => void): void { const { gl } = this; for (const t of this.tiles.values()) { const b = t.box; if (!t.water || !sees(seen, b[0], b[1], b[2], b[3], b[4] + 6, b[5])) continue; p.vec('uCorner', b[0], 0, b[2]); gl.bindVertexArray(t.water.vao); gl.drawElements(gl.TRIANGLES, t.water.count, gl.UNSIGNED_SHORT, 0); drawn(t.water.count / 3); } }
  drawStreets(p: Program, seen: Float32Array, drawn: (triangles: number) => void, touch: Touch): void {
    const { gl } = this; for (const t of this.tiles.values()) { const b = t.box; if (!t.streets || !sees(seen, b[0], b[1], b[2], b[3], b[4], b[5])) continue; p = touch.set(p, touch.of(b[0], b[1], b[2], b[3], b[4], b[5])); p.vec('uCorner', b[0], 0, b[2]); gl.bindVertexArray(t.streets.vao); gl.drawElements(gl.TRIANGLES, t.streets.count, gl.UNSIGNED_INT, 0); drawn(t.streets.count / 3); }
  }
}
let HEIGHTS = new Float32Array(0);

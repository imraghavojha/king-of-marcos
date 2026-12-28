import type { AssetStore } from '../core/context.ts';
import type { CityIndex } from '../../shared/city.ts';
import type { Sent } from '../world/buildings/worker.ts';
import type { Unpacked } from './unpack.ts';
import { nearest, note, sees, vertexArray, type Attribute, type GL, type Program } from './gl.ts';

type Range = [first: number, count: number];
interface Head { vertices: number; indices: number; runs: number; clusters: number; buildings: number[]; squares: { i: number; j: number; y: [number, number]; /** Walls, the plain shape for far out, rooms, panes: which clusters. */ sections: [Range, Range, Range, Range] }[] }
interface Loaded { head: Head; vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; bytes: number; /** Sorted: building * 65536 + panel, first index, how many. */ runs: Uint32Array; /** First index, how many, and the box in the square. */ clusters: Float32Array; indices: Uint32Array | null }
interface Tile { name: string; x0: number; z0: number; x1: number; z1: number; ids: number[]; plain: Loaded | null; full: Loaded | null; /** What the army left on the houses. */ worn: Loaded | null; asked: { plain: boolean; full: boolean } }
export const TOWN_VERTEX = (gl: GL): Attribute[] => [[0, 3, gl.SHORT, 0], [1, 2, gl.UNSIGNED_BYTE, 6, false, true], [2, 3, gl.BYTE, 8, true], [3, 1, gl.UNSIGNED_BYTE, 11, true], [4, 2, gl.UNSIGNED_SHORT, 12], [5, 4, gl.UNSIGNED_BYTE, 16, true]];
/** Asks which lamps and rooms reach a box, and picks the shortest program that can draw it: 0 for bare walls, 1 with lamps, 2 with rooms. `set` gives back the program that is in use from then on. */
export interface Touch { of(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number; group(state: number): number; set(p: Program, state: number): Program }
/** Bytes that go to the chip with one picture. A large tile takes a few. */
const BITE = 1_500_000;

/**
 * The houses of the whole city, loaded around the player: plain shapes far out, frames, railings and rooms close by. A panel that breaks is
 * taken out of the index. Which panels are gone is kept here, so that a tile that loads later knows.
 */
export class Town {
  private readonly gl: GL; private readonly assets: AssetStore; private readonly index: CityIndex; private readonly tiles: Tile[] = []; private readonly byBuilding = new Map<number, Tile>(); private readonly gone = new Map<number, Set<number>>(); private busy = 0;
  /** Metres within which houses are whole, loaded whole, and loaded at all. */
  readonly reach: { detail: number; full: number; plain: number };
  /** Called when something that casts a shadow has changed. */
  changed: (x: number, z: number) => void = () => {};
  /** The share of lit windows, a byte for each building. */
  readonly lit: WebGLTexture; private readonly shares = new Uint8Array(128 * 128).fill(115); private dim = true;
  light(id: number, share: number): void { const v = Math.round(Math.min(1, Math.max(0, share)) * 255); if (this.shares[id] !== v) { this.shares[id] = v; this.dim = true; } }
  constructor(gl: GL, assets: AssetStore, index: CityIndex, reach: Town['reach']) {
    this.lit = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.lit); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, 128, 128); nearest(gl, gl.TEXTURE_2D);
    this.gl = gl; this.assets = assets; this.index = index; this.reach = reach; const by = new Map<string, Tile>();
    index.buildings.forEach((b, id) => {
      // Removed footprints keep their building number but contribute no geometry or bounds.
      if (b.panels === 0) return;
      let t = by.get(b.tile); if (!t) { by.set(b.tile, t = { name: b.tile, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity, ids: [], plain: null, full: null, worn: null, asked: { plain: false, full: false } }); this.tiles.push(t); } t.ids.push(id); t.x0 = Math.min(t.x0, b.min[0]); t.z0 = Math.min(t.z0, b.min[2]); t.x1 = Math.max(t.x1, b.max[0]); t.z1 = Math.max(t.z1, b.max[2]); this.byBuilding.set(id, t);
    });
  }
  private away(t: Tile, x: number, z: number): number { return Math.hypot(Math.max(t.x0 - x, 0, x - t.x1), Math.max(t.z0 - z, 0, z - t.z1)); }
  get settled(): boolean { return this.busy === 0 && this.started; }
  private started = false; private turn = 0;

  /** Loads what comes near and lets go of what is left behind. Two files at a time, nearest first. */
  stream(x: number, z: number, most = 2): void {
    this.started = true; this.upload();
    // Nobody crosses a tile within four pictures.
    if (most === 2 && ++this.turn & 3) return; const { reach } = this, want: [number, Tile, 'plain' | 'full'][] = [];
    for (const t of this.tiles) {
      const d = this.away(t, x, z);
      if (d < reach.full && !t.asked.full) want.push([d, t, 'full']); if (d < reach.plain && !t.asked.plain) want.push([d + reach.full, t, 'plain']);
      if (d > reach.full * 1.5 && t.full) { this.drop(t.full); t.full = null; t.asked.full = false; } if (d > reach.plain * 1.3 && t.plain) { this.drop(t.plain); t.plain = null; t.asked.plain = false; }
    }
    want.sort((a, b) => a[0] - b[0]); for (const [, t, kind] of want) { if (this.busy >= most) break; void this.load(t, kind); }
  }
  async near(x: number, z: number): Promise<void> { do { this.stream(x, z, 6); await new Promise((r) => setTimeout(r, 15)); } while (this.busy); }
  private readonly worker = new Worker(new URL('./unpack.ts', import.meta.url), { type: 'module' }); private readonly waiting = new Map<number, (u: Unpacked | null) => void>(); private asks = 0; private readonly feed: (() => boolean)[] = [];
  private unpack(data: ArrayBuffer | Sent): Promise<Unpacked | null> {
    this.worker.onmessage ??= ({ data: m }: MessageEvent<{ id: number; out?: Unpacked; error?: string }>) => { if (m.error) console.warn('A tile of the town is broken:', m.error); this.waiting.get(m.id)?.(m.out ?? null); this.waiting.delete(m.id); };
    const id = ++this.asks; this.worker.postMessage({ id, data }, data instanceof ArrayBuffer ? [data] : [data.position, data.normal, data.uv, data.tint, data.info, data.index, data.slots].map((a) => a.buffer) as ArrayBuffer[]); return new Promise((done) => this.waiting.set(id, done));
  }
  /** Sends the next bite of whatever has arrived. */
  private upload(): void { if (this.dim) { this.dim = false; const { gl } = this; gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, this.lit); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 128, gl.RED, gl.UNSIGNED_BYTE, this.shares); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); } const next = this.feed[0]; if (next && next()) this.feed.shift(); }
  private async load(t: Tile, kind: 'plain' | 'full'): Promise<void> {
    t.asked[kind] = true;
    // At the edge of the baked area only the distant version may be in the pack.
    const path = `lean/town/${t.name}${kind === 'plain' ? '-far' : ''}.bin`;
    if (this.assets.has?.(path) === false) return;
    this.busy++;
    try {
      const data = await this.assets.buffer(path), u = await this.unpack(data); if (!u) return; const { gl } = this, head = JSON.parse(u.head) as Head, vb = gl.createBuffer()!, ib = gl.createBuffer()!, { vertices, indices, runs, clusters } = u, loaded: Loaded = { head, vao: null as never, buffers: [vb, ib], bytes: vertices.length + indices.length * 4, runs, clusters, indices: kind === 'full' ? indices : null };
      const parts: [number, WebGLBuffer, Uint8Array][] = [[gl.ARRAY_BUFFER, vb, vertices], [gl.ELEMENT_ARRAY_BUFFER, ib, new Uint8Array(indices.buffer)]]; let part = 0, at = -1;
      await new Promise<void>((done) => this.feed.push(() => {
        for (let left = BITE; left > 0 && part < 2;) { const [target, b, bytes] = parts[part]; gl.bindVertexArray(null); gl.bindBuffer(target, b); if (at < 0) { gl.bufferData(target, bytes.length, gl.STATIC_DRAW); at = 0; } const n = Math.min(left, bytes.length - at); if (n) gl.bufferSubData(target, at, bytes, at, n); at += n; left -= Math.max(n, 1); if (at >= bytes.length) { part++; at = -1; } }
        if (part < 2) return false; done(); return true;
      }));
      loaded.vao = vertexArray(gl, vb, 20, TOWN_VERTEX(gl), ib); if (!t.asked[kind]) { this.drop(loaded); return; } t[kind] = loaded; note(`houses ${kind} ${t.name} ${(loaded.bytes / 1e6).toFixed(1)} MB`);
      // Whatever broke while it was on its way.
      if (kind === 'full') for (const id of t.ids) for (const p of new Set([...this.gone.get(id) ?? [], ...this.roomy.get(id) ?? []])) this.redo(loaded, id, p);
      this.changed((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2);
    } catch (error) { if (kind === 'full') console.warn('No houses for', t.name, (error as Error).message); } finally { this.busy--; }
  }
  /** Tiles near enough to be seen whole. */
  close(x: number, z: number, reach: number): { name: string; ids: readonly number[] }[] { return this.tiles.filter((t) => t.full && this.away(t, x, z) < reach); }
  /** Hangs banners, boards and soot on the houses of a tile, or takes them down. */
  async wear(name: string, mesh: Sent | null, away: readonly [number, readonly number[]][] = []): Promise<void> {
    const t = this.tiles.find((q) => q.name === name); if (!t) return; const u = mesh?.index.length ? await this.unpack(mesh) : null; if (t.worn) { this.drop(t.worn); t.worn = null; }
    const before = new Map(t.ids.flatMap((id): [number, ReadonlySet<number>][] => { const had = this.roomy.get(id); return had ? [[id, had]] : []; })); for (const id of t.ids) this.roomy.delete(id); for (const [id, panels] of away) this.roomy.set(id, new Set(panels));
    if (t.full) for (const id of t.ids) for (const p of new Set([...before.get(id) ?? [], ...this.roomy.get(id) ?? []])) this.redo(t.full, id, p); if (!u) return;
    const { gl } = this, { vertices, indices, runs, clusters } = u, vb = gl.createBuffer()!, ib = gl.createBuffer()!; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    t.worn = { head: JSON.parse(u.head) as Head, vao: vertexArray(gl, vb, 20, TOWN_VERTEX(gl), ib), buffers: [vb, ib], bytes: vertices.length + indices.length * 4, runs, clusters, indices };
    // What hung on a wall that has fallen since is gone with it.
    for (const id of t.ids) for (const p of this.gone.get(id) ?? []) this.redo(t.worn, id, p); this.changed((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2);
  }
  /** Windows and doors that made room for something the army left there. They are not drawn, what replaced them is. */
  private readonly roomy = new Map<number, ReadonlySet<number>>();
  /** Shows a panel or empties it, whichever is right by now. */
  private redo(l: Loaded, id: number, panel: number): void {
    const { gl } = this, off = !!this.gone.get(id)?.has(panel) || l.indices !== null && l === this.byBuilding.get(id)?.full && !!this.roomy.get(id)?.has(panel); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l.buffers[1]);
    this.stretches(l, id * 65536 + panel, (first, count) => { if (off) this.blank(first, count); else gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, first * 4, l.indices!, first, count); });
  }
  /** Finds a panel's stretches of the index. */
  private stretches(l: Loaded, key: number, each: (first: number, count: number) => void): void { const r = l.runs; let lo = 0, hi = r.length / 3; while (lo < hi) { const m = (lo + hi) >> 1; if (r[m * 3] < key) lo = m + 1; else hi = m; } for (; lo < r.length / 3 && r[lo * 3] === key; lo++) each(r[lo * 3 + 1], r[lo * 3 + 2]); }
  private blank(first: number, count: number): void { if (ZERO.length < count) ZERO = new Uint32Array(count * 2); this.gl.bufferSubData(this.gl.ELEMENT_ARRAY_BUFFER, first * 4, ZERO, 0, count); }
  private drop(l: Loaded): void { for (const b of l.buffers) this.gl.deleteBuffer(b); this.gl.deleteVertexArray(l.vao); }

  /** Takes panels away or puts them back. */
  show(building: number, panels: Iterable<number>, on: boolean): void {
    const t = this.byBuilding.get(building); let set = this.gone.get(building); if (!set) this.gone.set(building, set = new Set());
    for (const p of panels) { if (on ? !set.delete(p) : set.has(p)) continue; if (!on) set.add(p); if (t?.full) this.redo(t.full, building, p); if (t?.worn) this.redo(t.worn, building, p); }
    const b = this.index.buildings[building]; if (b) this.changed((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2);
  }
  isGone(building: number, panel: number): boolean { return this.gone.get(building)?.has(panel) ?? false; }
  /** Everything stands again except what is listed. */
  reset(broken: Record<number, number[]>, hidden: ReadonlyMap<number, ReadonlySet<number>>): void {
    const next = new Map<number, Set<number>>(); for (const [id, list] of Object.entries(broken)) next.set(Number(id), new Set(list)); for (const [id, list] of hidden) { const s = next.get(id) ?? new Set(); for (const p of list) s.add(p); next.set(id, s); }
    for (const [id, had] of [...this.gone]) { const now = next.get(id); this.show(id, [...had].filter((p) => !now?.has(p)), true); } for (const [id, list] of next) this.show(id, list, false);
  }

  /** `pass` draws one stretch of the index. Houses near the camera are whole, and their rooms show within `rooms` metres. Panes there are left out: `panes` draws them once everything behind them stands. */
  draw(p: Program, seen: Float32Array, x: number, z: number, detail: number, rooms: number, pass: (range: Range) => void, panes = false, only = false, touch: Touch | null = null): void {
    const { gl, order, squares, runs } = this;
    // The same for every pass of a picture.
    if (this.sorted[0] !== x || this.sorted[1] !== z) { this.sorted = [x, z]; order.length = 0; const reach = this.reach.plain * 1.3; for (const t of this.tiles) { const d = this.away(t, x, z); if (d < reach) order.push([d, t]); } order.sort((a, b) => a[0] - b[0]); }
    for (const [away, t] of order) for (const source of [t.full, t.worn, t.plain]) {
      if (!source) continue; const full = source !== t.plain, c = source.clusters; if (full && away > detail) continue; squares.length = 0; for (const r of runs) r.length = 0;
      for (const q of source.head.squares) {
        const X = q.i * 64, Z = q.j * 64, near = Math.hypot(Math.max(X - x, 0, x - X - 64), Math.max(Z - z, 0, z - Z - 64)); if (full ? near > detail : only || near <= detail && t.full) continue;
        if (sees(seen, X - 8, q.y[0], Z - 8, X + 72, q.y[1], Z + 72)) squares.push([near, q]);
      }
      // Near squares first: what they hide is never painted.
      squares.sort((a, b) => a[0] - b[0]);
      for (const [near, q] of squares) {
        const X = q.i * 64, Z = q.j * 64, s = q.sections;
        const list = ([from, n]: Range, reach: number, least = -1): void => {
          // Clusters that lie next to each other in the index, are both in view and are reached by the same lamps become one call.
          let at = 0, count = 0, state = 0; const put = (): void => { if (count) runs[touch ? touch.group(state) : 0].push(at, count, state, X, Z); };
          for (let i = from; i < from + n; i++) {
            const o = i * 8, x0 = X + c[o + 2], y0 = c[o + 3], z0 = Z + c[o + 4], x1 = X + c[o + 5], y1 = c[o + 6], z1 = Z + c[o + 7]; const ax = x0 > x ? x0 - x : x > x1 ? x - x1 : 0, az = z0 > z ? z0 - z : z > z1 ? z - z1 : 0, d = Math.sqrt(ax * ax + az * az); if (d > reach || d <= least || !sees(seen, x0, y0, z0, x1, y1, z1)) continue;
            const now = touch ? touch.of(x0, y0, z0, x1, y1, z1) : 0; if (count && at + count === c[o] && now === state) count += c[o + 1]; else { put(); at = c[o]; count = c[o + 1]; state = now; }
          } put();
        };
        if (!full) { if (!panes) list(s[1], Infinity); continue; } if (panes) { if (near < rooms) list(s[3], rooms); continue; } list(s[0], Infinity); if (near < rooms) list(s[2], rooms); list(s[3], Infinity, near < rooms ? rooms : -1);
      }
      // One program after the other, the one for rooms first, because rooms are what the camera stands in.
      let bound = false; for (let g = runs.length - 1; g >= 0; g--) { const r = runs[g]; let state = -1, X = NaN, Z = NaN; for (let i = 0; i < r.length; i += 5) {
        if (!bound) { bound = true; gl.bindVertexArray(source.vao); } if (touch && r[i + 2] !== state) { const q = touch.set(p, state = r[i + 2]); if (q !== p) { p = q; X = NaN; } } if (r[i + 3] !== X || r[i + 4] !== Z) p.vec('uCorner', X = r[i + 3], 0, Z = r[i + 4]); pass([r[i], r[i + 1]]);
      } }
    }
  }
  private readonly squares: [number, Head['squares'][number]][] = []; /** First index, how many, what reaches it, corner. One list for each program. */ private readonly runs: number[][] = [[], [], []];
  /** Tiles in reach, the nearest first, for the camera at `sorted`. */ private readonly order: [number, Tile][] = []; private sorted = [NaN, NaN];
  get bytes(): number { let n = 0; for (const t of this.tiles) n += (t.plain?.bytes ?? 0) + (t.full?.bytes ?? 0); return n; }
}
let ZERO = new Uint32Array(4096);

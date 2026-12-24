import type { AssetStore } from '../core/context.ts';
import type { CityIndex } from '../../shared/city.ts';
import type { Unpacked } from './unpack.ts';
import { sees, vertexArray, type Attribute, type GL, type Program } from './gl.ts';

type Range = [first: number, count: number];
interface Head { vertices: number; indices: number; runs: number; clusters: number; buildings: number[]; squares: { i: number; j: number; y: [number, number]; /** Walls, the plain shape for far out, rooms, panes: which clusters. */ sections: [Range, Range, Range, Range] }[] }
interface Loaded { head: Head; vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; bytes: number; /** Sorted: building * 65536 + panel, first index, how many. */ runs: Uint32Array; /** First index, how many, and the box in the square. */ clusters: Float32Array; indices: Uint32Array | null }
interface Tile { name: string; x0: number; z0: number; x1: number; z1: number; ids: number[]; plain: Loaded | null; full: Loaded | null; asked: { plain: boolean; full: boolean } }
export const TOWN_VERTEX = (gl: GL): Attribute[] => [[0, 3, gl.SHORT, 0], [1, 2, gl.UNSIGNED_BYTE, 6, false, true], [2, 3, gl.BYTE, 8, true], [3, 1, gl.UNSIGNED_BYTE, 11, true], [4, 2, gl.UNSIGNED_SHORT, 12], [5, 4, gl.UNSIGNED_BYTE, 16, true]];
/** Asks which lamps and rooms reach a box, and tells the program. */
export interface Touch { of(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number; set(p: Program, state: number): void }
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
  constructor(gl: GL, assets: AssetStore, index: CityIndex, reach: Town['reach']) {
    this.gl = gl; this.assets = assets; this.index = index; this.reach = reach; const by = new Map<string, Tile>();
    index.buildings.forEach((b, id) => { let t = by.get(b.tile); if (!t) { by.set(b.tile, t = { name: b.tile, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity, ids: [], plain: null, full: null, asked: { plain: false, full: false } }); this.tiles.push(t); } t.ids.push(id); t.x0 = Math.min(t.x0, b.min[0]); t.z0 = Math.min(t.z0, b.min[2]); t.x1 = Math.max(t.x1, b.max[0]); t.z1 = Math.max(t.z1, b.max[2]); this.byBuilding.set(id, t); });
  }
  private away(t: Tile, x: number, z: number): number { return Math.hypot(Math.max(t.x0 - x, 0, x - t.x1), Math.max(t.z0 - z, 0, z - t.z1)); }
  get settled(): boolean { return this.busy === 0 && this.started; }
  private started = false;

  /** Loads what comes near and lets go of what is left behind. Two files at a time, nearest first. */
  stream(x: number, z: number, most = 2): void {
    this.started = true; this.upload(); const { reach } = this, want: [number, Tile, 'plain' | 'full'][] = [];
    for (const t of this.tiles) {
      const d = this.away(t, x, z);
      if (d < reach.full && !t.asked.full) want.push([d, t, 'full']); if (d < reach.plain && !t.asked.plain) want.push([d + reach.full, t, 'plain']);
      if (d > reach.full * 1.5 && t.full) { this.drop(t.full); t.full = null; t.asked.full = false; } if (d > reach.plain * 1.3 && t.plain) { this.drop(t.plain); t.plain = null; t.asked.plain = false; }
    }
    want.sort((a, b) => a[0] - b[0]); for (const [, t, kind] of want) { if (this.busy >= most) break; void this.load(t, kind); }
  }
  async near(x: number, z: number): Promise<void> { do { this.stream(x, z, 6); await new Promise((r) => setTimeout(r, 15)); } while (this.busy); }
  private readonly worker = new Worker(new URL('./unpack.ts', import.meta.url), { type: 'module' }); private readonly waiting = new Map<number, (u: Unpacked | null) => void>(); private asks = 0; private readonly feed: (() => boolean)[] = [];
  private unpack(data: ArrayBuffer): Promise<Unpacked | null> {
    this.worker.onmessage ??= ({ data: m }: MessageEvent<{ id: number; out?: Unpacked; error?: string }>) => { if (m.error) console.warn('A tile of the town is broken:', m.error); this.waiting.get(m.id)?.(m.out ?? null); this.waiting.delete(m.id); };
    const id = ++this.asks; this.worker.postMessage({ id, data }, [data]); return new Promise((done) => this.waiting.set(id, done));
  }
  /** Sends the next bite of whatever has arrived. */
  private upload(): void { const next = this.feed[0]; if (next && next()) this.feed.shift(); }
  private async load(t: Tile, kind: 'plain' | 'full'): Promise<void> {
    t.asked[kind] = true; this.busy++;
    try {
      const data = await this.assets.buffer(`lean/town/${t.name}${kind === 'plain' ? '-far' : ''}.bin`), u = await this.unpack(data); if (!u) return; const { gl } = this, head = JSON.parse(u.head) as Head, vb = gl.createBuffer()!, ib = gl.createBuffer()!, { vertices, indices, runs, clusters } = u, loaded: Loaded = { head, vao: null as never, buffers: [vb, ib], bytes: vertices.length + indices.length * 4, runs, clusters, indices: kind === 'full' ? indices : null };
      const parts: [number, WebGLBuffer, Uint8Array][] = [[gl.ARRAY_BUFFER, vb, vertices], [gl.ELEMENT_ARRAY_BUFFER, ib, new Uint8Array(indices.buffer)]]; let part = 0, at = -1;
      await new Promise<void>((done) => this.feed.push(() => {
        for (let left = BITE; left > 0 && part < 2;) { const [target, b, bytes] = parts[part]; gl.bindVertexArray(null); gl.bindBuffer(target, b); if (at < 0) { gl.bufferData(target, bytes.length, gl.STATIC_DRAW); at = 0; } const n = Math.min(left, bytes.length - at); if (n) gl.bufferSubData(target, at, bytes, at, n); at += n; left -= Math.max(n, 1); if (at >= bytes.length) { part++; at = -1; } }
        if (part < 2) return false; done(); return true;
      }));
      loaded.vao = vertexArray(gl, vb, 20, TOWN_VERTEX(gl), ib); if (!t.asked[kind]) { this.drop(loaded); return; } t[kind] = loaded;
      // Whatever broke while it was on its way.
      if (kind === 'full') for (const id of t.ids) { const gone = this.gone.get(id); if (gone?.size) { gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); for (const p of gone) this.stretches(loaded, id * 65536 + p, (first, count) => this.blank(first, count)); } }
      this.changed((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2);
    } catch (error) { if (kind === 'full') console.warn('No houses for', t.name, (error as Error).message); } finally { this.busy--; }
  }
  /** Finds a panel's stretches of the index. */
  private stretches(l: Loaded, key: number, each: (first: number, count: number) => void): void { const r = l.runs; let lo = 0, hi = r.length / 3; while (lo < hi) { const m = (lo + hi) >> 1; if (r[m * 3] < key) lo = m + 1; else hi = m; } for (; lo < r.length / 3 && r[lo * 3] === key; lo++) each(r[lo * 3 + 1], r[lo * 3 + 2]); }
  private blank(first: number, count: number): void { if (ZERO.length < count) ZERO = new Uint32Array(count * 2); this.gl.bufferSubData(this.gl.ELEMENT_ARRAY_BUFFER, first * 4, ZERO, 0, count); }
  private drop(l: Loaded): void { for (const b of l.buffers) this.gl.deleteBuffer(b); this.gl.deleteVertexArray(l.vao); }

  /** Takes panels away or puts them back. */
  show(building: number, panels: Iterable<number>, on: boolean): void {
    const t = this.byBuilding.get(building); let set = this.gone.get(building); if (!set) this.gone.set(building, set = new Set()); const { gl } = this, full = t?.full; if (full) { gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, full.buffers[1]); }
    for (const p of panels) {
      if (on ? !set.delete(p) : set.has(p)) continue; if (!on) set.add(p);
      if (full) this.stretches(full, building * 65536 + p, (first, count) => { if (on) gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, first * 4, full.indices!, first, count); else this.blank(first, count); });
    }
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
    const { gl } = this, order = this.order; order.length = 0; let state = -1;
    for (const t of this.tiles) if ((t.plain || t.full) && this.away(t, x, z) < this.reach.plain * 1.3) order.push([this.away(t, x, z), t]); order.sort((a, b) => a[0] - b[0]);
    for (const [away, t] of order) for (const source of [t.full, t.plain]) {
      if (!source) continue; const full = source === t.full; if (full && away > detail) continue; let bound = false;
      for (const q of source.head.squares) {
        const X = q.i * 64, Z = q.j * 64, near = Math.hypot(Math.max(X - x, 0, x - X - 64), Math.max(Z - z, 0, z - Z - 64)); if (full ? near > detail : only || near <= detail && t.full) continue;
        if (!sees(seen, X - 8, q.y[0], Z - 8, X + 72, q.y[1], Z + 72)) continue; const first = !bound, s = q.sections, c = source.clusters; let begun = false;
        const draw = ([from, n]: Range, reach: number, least = -1): void => {
          // Clusters that lie next to each other in the index and are both in view become one call.
          let at = 0, count = 0; for (let i = from; i < from + n; i++) {
            const o = i * 8, x0 = X + c[o + 2], y0 = c[o + 3], z0 = Z + c[o + 4], x1 = X + c[o + 5], y1 = c[o + 6], z1 = Z + c[o + 7]; const ax = x0 > x ? x0 - x : x > x1 ? x - x1 : 0, az = z0 > z ? z0 - z : z > z1 ? z - z1 : 0, d = Math.sqrt(ax * ax + az * az); if (d > reach || d <= least || !sees(seen, x0, y0, z0, x1, y1, z1)) continue;
            if (!begun) { begun = true; if (first && !bound) { bound = true; gl.bindVertexArray(source.vao); } p.vec('uCorner', X, 0, Z); } const s_ = touch ? touch.of(x0, y0, z0, x1, y1, z1) : state; if (s_ !== state) { if (count) pass([at, count]); count = 0; state = s_; touch!.set(p, state); }
            if (count && at + count === c[o]) count += c[o + 1]; else { if (count) pass([at, count]); at = c[o]; count = c[o + 1]; }
          } if (count) pass([at, count]);
        };
        if (!full) { if (!panes) draw(s[1], Infinity); continue; } if (panes) { if (near < rooms) draw(s[3], rooms); continue; } draw(s[0], Infinity); if (near < rooms) draw(s[2], rooms); draw(s[3], Infinity, near < rooms ? rooms : -1);
      }
    }
  }
  private readonly order: [number, Tile][] = [];
  get bytes(): number { let n = 0; for (const t of this.tiles) n += (t.plain?.bytes ?? 0) + (t.full?.bytes ?? 0); return n; }
}
let ZERO = new Uint32Array(4096);

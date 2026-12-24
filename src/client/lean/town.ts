import type { AssetStore } from '../core/context.ts';
import type { CityIndex } from '../../shared/city.ts';
import { sees, vertexArray, type Attribute, type GL, type Program } from './gl.ts';

type Range = [first: number, count: number];
interface Head { vertices: number; indices: number; runs: number; clusters: number; buildings: number[]; squares: { i: number; j: number; y: [number, number]; /** Walls, the plain shape for far out, rooms, panes: which clusters. */ sections: [Range, Range, Range, Range] }[] }
interface Loaded { head: Head; vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; bytes: number; /** First run and number of runs of a panel, by building * 65536 + panel. */ runs: Map<number, number[]>; /** First index, how many, and the box in the square. */ clusters: Float32Array; indices: Uint32Array | null }
interface Tile { name: string; x0: number; z0: number; x1: number; z1: number; ids: number[]; plain: Loaded | null; full: Loaded | null; asked: { plain: boolean; full: boolean } }
export const TOWN_VERTEX = (gl: GL): Attribute[] => [[0, 3, gl.SHORT, 0], [1, 2, gl.UNSIGNED_BYTE, 6, false, true], [2, 3, gl.BYTE, 8, true], [3, 1, gl.UNSIGNED_BYTE, 11, true], [4, 2, gl.UNSIGNED_SHORT, 12], [5, 4, gl.UNSIGNED_BYTE, 16, true]];
const unzip = async (data: ArrayBuffer): Promise<ArrayBuffer> => { const h = new Uint8Array(data, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : data; };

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
    this.started = true; const { reach } = this, want: [number, Tile, 'plain' | 'full'][] = [];
    for (const t of this.tiles) {
      const d = this.away(t, x, z);
      if (d < reach.full && !t.asked.full) want.push([d, t, 'full']); if (d < reach.plain && !t.asked.plain) want.push([d + reach.full, t, 'plain']);
      if (d > reach.full * 1.5 && t.full) { this.drop(t.full); t.full = null; t.asked.full = false; } if (d > reach.plain * 1.3 && t.plain) { this.drop(t.plain); t.plain = null; t.asked.plain = false; }
    }
    want.sort((a, b) => a[0] - b[0]); for (const [, t, kind] of want) { if (this.busy >= most) break; void this.load(t, kind); }
  }
  async near(x: number, z: number): Promise<void> { do { this.stream(x, z, 6); await new Promise((r) => setTimeout(r, 15)); } while (this.busy); }
  private async load(t: Tile, kind: 'plain' | 'full'): Promise<void> {
    t.asked[kind] = true; this.busy++;
    try {
      const data = await unzip(await this.assets.buffer(`lean/town/${t.name}${kind === 'plain' ? '-far' : ''}.bin`)), { gl } = this, n = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as Head, at = 4 + n, vb = gl.createBuffer()!, ib = gl.createBuffer()!, indices = new Uint32Array(data, at + head.vertices * 20, head.indices), list = new Uint32Array(data, at + head.vertices * 20 + head.indices * 4, head.runs * 3), runs = new Map<number, number[]>();
      for (let i = 0; i < list.length; i += 3) { const k = head.buildings[list[i] >>> 16] * 65536 + (list[i] & 65535), l = runs.get(k); if (l) l.push(list[i + 1], list[i + 2]); else runs.set(k, [list[i + 1], list[i + 2]]); }
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, at, head.vertices * 20), gl.STATIC_DRAW);
      const loaded: Loaded = { clusters: new Float32Array(data, at + head.vertices * 20 + head.indices * 4 + head.runs * 12, head.clusters * 8), head, vao: null as never, buffers: [vb, ib], bytes: head.vertices * 20 + head.indices * 4, runs, indices: kind === 'full' ? indices.slice() : null };
      if (loaded.indices) for (const id of t.ids) for (const p of this.gone.get(id) ?? []) { const l = runs.get(id * 65536 + p); if (l) for (let i = 0; i < l.length; i += 2) loaded.indices.fill(0, l[i], l[i] + l[i + 1]); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, loaded.indices ?? indices, gl.STATIC_DRAW); loaded.vao = vertexArray(gl, vb, 20, TOWN_VERTEX(gl), ib);
      if (t.asked[kind]) t[kind] = loaded; else this.drop(loaded); this.changed((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2);
    } catch (error) { if (kind === 'full') console.warn('No houses for', t.name, (error as Error).message); } finally { this.busy--; }
  }
  private drop(l: Loaded): void { for (const b of l.buffers) this.gl.deleteBuffer(b); this.gl.deleteVertexArray(l.vao); }

  /** Takes panels away or puts them back. */
  show(building: number, panels: Iterable<number>, on: boolean): void {
    const t = this.byBuilding.get(building); let set = this.gone.get(building); if (!set) this.gone.set(building, set = new Set()); const { gl } = this, full = t?.full; if (full) { gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, full.buffers[1]); }
    for (const p of panels) {
      if (on ? !set.delete(p) : set.has(p)) continue; if (!on) set.add(p); const l = full?.runs.get(building * 65536 + p); if (!l) continue;
      for (let i = 0; i < l.length; i += 2) gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, l[i] * 4, on ? full!.indices! : ZERO.length >= l[i + 1] ? ZERO : (ZERO = new Uint32Array(l[i + 1] * 2)), on ? l[i] : 0, l[i + 1]);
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
  draw(p: Program, seen: Float32Array, x: number, z: number, detail: number, rooms: number, pass: (range: Range) => void, panes = false, only = false): void {
    const { gl } = this, order = this.order; order.length = 0;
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
            if (!begun) { begun = true; if (first && !bound) { bound = true; gl.bindVertexArray(source.vao); } p.vec('uCorner', X, 0, Z); } if (count && at + count === c[o]) count += c[o + 1]; else { if (count) pass([at, count]); at = c[o]; count = c[o + 1]; }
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

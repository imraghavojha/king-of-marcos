import * as THREE from 'three/webgpu';
import type { CityIndex } from '../../shared/city.ts';
import { heroId, INDEX_PATH, loadCityIndex, placePanels, setPanels, tilePath } from '../../shared/city-load.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { city, type CityHost, type Part, type Zone } from '../world/buildings/api.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import type { MeshData } from '../world/buildings/mesh.ts';
import { Debris } from '../world/buildings/debris.ts';
import type { Ask, Reply } from '../world/buildings/worker.ts';
import type { GL } from './gl.ts';
import { KNOBS } from './renderer.ts';
import { Town } from './town.ts';

/** The worker leaves empty triangles where other panels were. A piece that moves is drawn every frame, so it keeps only what is its own. */
function compact(m: MeshData, slots: Uint16Array): [MeshData, Uint16Array] {
  const { index } = m, to = new Int32Array(m.position.length / 3).fill(-1), out: number[] = [], from: number[] = [], each = slots.length / to.length, moved = new Uint32Array(index.length / 3 + 1);
  for (let i = 0; i < index.length; i += 3) { moved[i / 3] = out.length; const a = index[i], b = index[i + 1], c = index[i + 2]; if (a === b || b === c || a === c) continue; for (const v of [a, b, c]) { if (to[v] < 0) { to[v] = from.length; from.push(v); } out.push(to[v]); } }
  moved[index.length / 3] = out.length; const ranges = m.ranges.map((v, i) => (i % 2 ? moved[Math.round((m.ranges[i - 1] + v) / 3)] - moved[Math.round(m.ranges[i - 1] / 3)] : moved[Math.round(v / 3)]));
  const pick = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(a: T, n: number): T => { const r = new (a.constructor as new (n: number) => T)(from.length * n); from.forEach((v, i) => { for (let k = 0; k < n; k++) r[i * n + k] = a[v * n + k]; }); return r; };
  return [{ ...m, position: pick(m.position, 3), normal: pick(m.normal, 4), uv: pick(m.uv, 2), tint: pick(m.tint, 4), info: pick(m.info, 4), index: Uint32Array.from(out), ranges }, pick(slots, each)];
}

type Built = Extract<Reply, { solid: unknown }>;

/** What missions may ask of the city, on the lean renderer's ready-made houses. Loose pieces and moving parts come from the game's own worker. */
export class LeanBuildings implements CityHost {
  readonly moving = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, name: 'moving walls' }); readonly glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3, name: 'moving glass' });
  readonly town: Town; private readonly index: CityIndex; private readonly ctx: ClientContext; private readonly heroes = new Map<string, string>(); private readonly debris: Debris;
  private readonly broken = new Map<number, Set<number>>(); private readonly hidden = new Map<number, Set<number>>(); private readonly lent = new Map<number, Set<number>>();
  private worker: Worker | null = null; private readonly waiting = new Map<number, (r: Reply | null) => void>(); private asks = 0; private readonly loaded = new Set<string>();
  private constructor(gl: GL, ctx: ClientContext, index: CityIndex) {
    this.ctx = ctx; this.index = index; this.town = new Town(gl, ctx.assets, index, { detail: KNOBS.detail, full: 150, plain: 620 }); for (const [id, slug] of Object.entries(index.heroes ?? {})) this.heroes.set(id, slug);
    this.moving.userData.lean = { kind: 'wall' }; this.glass.userData.lean = { kind: 'wall' };
    const loose = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, name: 'loose pieces' }); this.debris = new Debris(ctx.scene, loose, 'low', () => ctx.world, (b, p) => this.broken.get(b)?.has(p) ?? false); city.attach(this);
  }
  static async open(gl: GL, ctx: ClientContext): Promise<LeanBuildings> { return new LeanBuildings(gl, ctx, loadCityIndex(ctx.level?.cityIndex ?? await ctx.assets.json<CityIndex>(INDEX_PATH))); }

  private mark(map: Map<number, Set<number>>, id: number, panels: readonly number[], on: boolean): void { let s = map.get(id); if (!s) map.set(id, s = new Set()); for (const p of panels) if (on) s.add(p); else s.delete(p); }
  /** A panel shows when nothing speaks against it. */
  private refresh(id: number, panels: readonly number[]): void { const gone = (p: number): boolean => !!(this.broken.get(id)?.has(p) || this.hidden.get(id)?.has(p) || this.lent.get(id)?.has(p)); this.town.show(id, panels.filter(gone), false); this.town.show(id, panels.filter((p) => !gone(p)), true); }
  set(slug: string, set: string, shown: boolean): void { const id = heroId(this.index, slug), panels = setPanels(this.index, slug, set); this.mark(this.hidden, id, panels, !shown); if (this.ctx.level) placePanels(this.ctx.level.world, id, panels.filter((p) => !this.broken.get(id)?.has(p)), shown); this.refresh(id, panels); }
  lend(id: number, panels: readonly number[], away: boolean): void { this.mark(this.lent, id, panels, away); this.refresh(id, panels); }
  /** Banners and dark windows of the army are not in the ready-made houses yet. */
  zones(_zones: readonly Zone[]): void {}
  light(_building: string | number, _share: number): void {}
  rubble(specs: PanelSpec[], seed: number, push: Vec3, dusty = true): void { this.debris.spawn(specs, seed, push, null, dusty); }

  private ask(body: Ask): Promise<Reply | null> {
    if (!this.worker) {
      this.worker = new Worker(new URL('../world/buildings/worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }: MessageEvent<Reply>) => { const done = this.waiting.get(data.ask); this.waiting.delete(data.ask); if ('error' in data) console.error('City worker:', data.error); done?.('error' in data ? null : data); }; this.worker.onerror = (e) => console.error('City worker failed:', e.message);
    }
    const ask = ++this.asks; this.worker.postMessage({ ask, body }); return new Promise((done) => this.waiting.set(ask, done));
  }
  private async heroOf(id: number): Promise<[string, ArrayBuffer][]> { const b = this.index.buildings[id], slug = b.hero ? this.heroes.get(b.source) : undefined; return slug ? [[slug, await this.ctx.assets.buffer(`city/buildings/heroes/${slug}.mesh`)]] : []; }
  async part(id: number, panels: readonly number[]): Promise<Part | null> {
    const b = this.index.buildings[id]; if (!b?.panels || !panels.length) return null;
    const wanted = new Set(panels), others: number[] = []; for (let p = 0; p < b.panels; p++) if (!wanted.has(p)) others.push(p); const middle = [0, 1, 2].map((n) => (b.min[n] + b.max[n]) / 2) as Vec3, radius = Math.hypot(...b.max.map((v, n) => v - b.min[n])), data = (): Promise<ArrayBuffer> => this.ctx.assets.buffer(tilePath(b.tile));
    const made = await this.ask({ kind: 'near', tile: b.tile, id, around: [{ at: middle, radius }], broken: others, data: await data(), heroes: await this.heroOf(id) }) as Built | null, list = await this.ask({ kind: 'panels', tile: b.tile, id, panels: [...panels], data: await data() }); if (!made || !('solid' in made)) return null;
    const out: Part = { solid: [], glass: [], slots: [], specs: list && 'specs' in list ? list.specs : [] };
    for (const [sent, into] of [[made.solid, out.solid], [made.inside, out.solid], [made.glass, out.glass]] as const) { if (!sent?.index.length) continue; for (let v = 0; v < sent.position.length; v++) sent.position[v] += made.origin[v % 3]; const [mesh, slots] = compact(sent, sent.slots); if (!mesh.index.length) continue; if (into === out.glass) out.slots.push(slots); into.push(mesh); }
    return out;
  }
  private async shatter(id: number, panels: number[], e: Extract<SimEvent, { type: 'panelBreak' | 'collapse' }>): Promise<void> {
    const { tile } = this.index.buildings[id], fresh = !this.loaded.has(tile); this.loaded.add(tile); let reply = await this.ask({ kind: 'panels', tile, id, panels, data: fresh ? await this.ctx.assets.buffer(tilePath(tile)) : null }); if (reply && 'missing' in reply) reply = await this.ask({ kind: 'panels', tile, id, panels, data: await this.ctx.assets.buffer(tilePath(tile)) });
    if (reply && 'specs' in reply && reply.specs.length) this.debris.spawn(reply.specs, e.seed, e.type === 'panelBreak' ? e.impulse : [0, -1, 0], e.type === 'panelBreak' ? e.point : null);
  }
  events(events: SimEvent[]): void {
    for (const e of events) {
      if (e.type !== 'panelBreak' && e.type !== 'collapse') continue; const id = e.building; if (!this.index.buildings[id]?.panels) continue;
      const fresh = (e.type === 'panelBreak' ? [e.panel] : e.panels).filter((p) => !this.broken.get(id)?.has(p)); if (!fresh.length) continue; this.mark(this.broken, id, fresh, true); this.refresh(id, fresh); void this.shatter(id, fresh, e);
    }
  }
  /** Back to a checkpoint: every wall stands again except those listed. */
  reset(broken: Record<number, number[]>): void {
    this.debris.clear(); const before = [...this.broken]; this.broken.clear(); for (const [id, panels] of Object.entries(broken)) if (this.index.buildings[Number(id)]?.panels) this.mark(this.broken, Number(id), panels, true);
    for (const [id, panels] of before) this.refresh(id, [...panels]); for (const [id, panels] of this.broken) this.refresh(id, [...panels]);
  }
  update(dt: number): void { this.debris.update(dt); }
}

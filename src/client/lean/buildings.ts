import * as THREE from 'three/webgpu';
import type { CityIndex } from '../../shared/city.ts';
import { heroId, INDEX_PATH, loadCityIndex, placePanels, setPanels, tilePath } from '../../shared/city-load.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { city, type CityHost, type Part, type Zone } from '../world/buildings/api.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import type { MeshData } from '../world/buildings/mesh.ts';
import { CourseBed, drawnAt } from '../world/buildings/carry.ts';
import { Debris } from '../world/buildings/debris.ts';
import type { Ask, Reply } from '../world/buildings/worker.ts';
import type { Dress } from '../world/buildings/occupation.ts';
import type { GL } from './gl.ts';
import { KNOBS } from './renderer.ts';
import { leanFiles } from './files.ts';
import { StoneWall } from '../world/buildings/stone.ts';
import { prepared, strikes } from '../world/buildings/strike.ts';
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
  readonly town: Town; private readonly index: CityIndex; private readonly ctx: ClientContext; private readonly heroes = new Map<string, string>(); private readonly debris: Debris; private readonly bed: CourseBed | null = null;
  private readonly broken = new Map<number, Set<number>>(); private readonly hidden = new Map<number, Set<number>>(); private readonly lent = new Map<number, Set<number>>();
  private worker: Worker | null = null; private readonly waiting = new Map<number, (r: Reply | null) => void>(); private asks = 0; private readonly loaded = new Set<string>();
  private constructor(gl: GL, ctx: ClientContext, index: CityIndex) {
    this.ctx = ctx; this.index = index; this.town = new Town(gl, leanFiles(ctx.assets), index, { detail: KNOBS.detail, full: 150, plain: 620 }); for (const [id, slug] of Object.entries(index.heroes ?? {})) this.heroes.set(id, slug);
    this.moving.userData.lean = { kind: 'wall' }; this.glass.userData.lean = { kind: 'wall' };
    const loose = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, name: 'loose pieces' }); const course = ctx.level?.world.course; if (course?.def.pieces?.length) this.bed = new CourseBed(course); this.debris = new Debris(ctx.scene, loose, 'low', () => ctx.world, (b, p) => this.broken.get(b)?.has(p) ?? false, this.bed); city.attach(this);
  }
  private readonly walls = new Map<number, StoneWall>();
  private readonly falling = new Set<StoneWall>();
  private pending = new Set<number>();

  static async open(gl: GL, ctx: ClientContext): Promise<LeanBuildings> {
    const city = new LeanBuildings(gl, ctx, loadCityIndex(ctx.level?.cityIndex ?? await ctx.assets.json<CityIndex>(INDEX_PATH)));
    // Keep the live context for the player's clock. Town supplies the static
    // walls. The worker sends only the pieces cut out of the matching facade.
    const sites: Record<string, string[]> = {
      '10': ['square-ne', 'courthouse'], '13': ['lbj-garage'],
      '14': ['landmark-ingram'], '15': ['landmark-rec'],
    };
    if (city.bed) for (const slug of sites[ctx.level!.mission.id.slice(0,2)] ?? []) {
      const id = heroId(city.index, slug);
      if (id < 0) continue;
      try { await city.preload(id); }
      catch (e) { console.warn('Using ordinary debris for', slug, (e as Error).message); }
    }
    return city;
  }

  private async preload(id: number) {
    const { tile } = this.index.buildings[id];
    const base = this.ctx.level!.world.panelBase(id);
    if (base === undefined) return;
    const reply = await this.ask({ kind: 'near', id, tile, heroes: await this.heroOf(id),
      data: await this.ctx.assets.buffer(tilePath(tile)), around: null, broken: [], precut: 'low', cutsOnly: true });
    if (!reply || !('cuts' in reply)) return;
    for (const cut of reply.cuts ?? []) {
      const panel = this.ctx.level!.world.boxes[base + cut.panel].panel;
      const wall = new StoneWall(id, cut, panel, this.moving);
      this.walls.set(id * 65536 + cut.panel, wall);
      this.ctx.scene.add(wall.mesh);
      prepared(this.ctx, id, cut.panel);
    }
  }

  private mark(map: Map<number, Set<number>>, id: number, panels: readonly number[], on: boolean): void { let s = map.get(id); if (!s) map.set(id, s = new Set()); for (const p of panels) if (on) s.add(p); else s.delete(p); }
  /** A panel shows when nothing speaks against it. */
  private refresh(id: number, panels: readonly number[]): void { const gone = (p: number): boolean => !!(this.broken.get(id)?.has(p) || this.hidden.get(id)?.has(p) || this.lent.get(id)?.has(p)); this.town.show(id, panels.filter(gone), false); this.town.show(id, panels.filter((p) => !gone(p)), true); }
  set(slug: string, set: string, shown: boolean): void { const id = heroId(this.index, slug), panels = setPanels(this.index, slug, set); this.mark(this.hidden, id, panels, !shown); if (this.ctx.level) placePanels(this.ctx.level.world, id, panels.filter((p) => !this.broken.get(id)?.has(p)), shown); this.refresh(id, panels); }
  lend(id: number, panels: readonly number[], away: boolean): void { this.mark(this.lent, id, panels, away); this.refresh(id, panels); }
  private readonly army = new Map<number, Dress>(); /** What hangs on each tile now, as text, and which one is being made. */ private readonly worn = new Map<string, string>(); private making = false; private rest = Infinity;
  /** Whatever the army leaves is made for the houses near the camera when they come into view, one tile after the other. */
  zones(zones: readonly Zone[]): void {
    this.rest = 0; this.index.buildings.forEach((b, id) => {
      if (!b.panels || b.hero) return; const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2; let now: Dress | undefined;
      for (const zone of zones) { const [cx, cz] = zone.center.length === 2 ? zone.center : [zone.center[0], zone.center[2]]; if (Math.hypot(x - cx, z - cz) <= zone.radius) now = zone.level ? { level: zone.level, contingent: zone.contingent } : undefined; }
      if (now) this.army.set(id, now); else this.army.delete(id); this.town.light(id, now ? [0.45, 0.3, 0.1, 0.05][now.level] : 0.45);
    });
  }
  private async dress(dt: number): Promise<void> {
    if (this.making || (this.rest -= dt) > 0) return; this.rest = 0.5; const e = this.ctx.camera.position;
    for (const t of this.town.close(e.x, e.z, KNOBS.detail + 30)) {
      const list = t.ids.flatMap((id): [number, Dress][] => { const d = this.army.get(id); return d ? [[id, d]] : []; }), text = list.map(([id, d]) => `${id}${d.level}${d.contingent}`).join(); if ((this.worn.get(t.name) ?? '') === text) continue;
      this.making = true; try {
        const body = { kind: 'dress', tile: t.name, army: list } as const; let made = list.length ? await this.ask({ ...body, data: this.loaded.has(t.name) ? null : await this.ctx.assets.buffer(tilePath(t.name)) }) : null; if (made && 'missing' in made) made = await this.ask({ ...body, data: await this.ctx.assets.buffer(tilePath(t.name)) });
        this.loaded.add(t.name); this.worn.set(t.name, text); await (made && 'dress' in made ? this.town.wear(t.name, made.dress, made.away) : this.town.wear(t.name, null));
      } catch (error) { this.worn.set(t.name, text); console.warn('Nothing hangs on the houses of', t.name, (error as Error).message); } finally { this.making = false; this.rest = 0; } return;
    }
  }
  light(building: string | number, share: number): void { this.town.light(typeof building === 'string' ? heroId(this.index, building) : building, share); }
  rubble(specs: PanelSpec[], seed: number, push: Vec3, dusty = true): void { this.debris.spawn(specs, seed, push, null, dusty, true); }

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
  private async shatter(id: number, panels: number[], e: Extract<SimEvent, { type: 'panelBreak' | 'collapse' }>, reveal: (i: number) => void): Promise<void> {
    const pending = this.pending, { tile } = this.index.buildings[id];
    let reply = await this.ask({ kind: 'panels', tile, id, panels, data: this.loaded.has(tile) ? null : await this.ctx.assets.buffer(tilePath(tile)) });
    if (reply && 'missing' in reply) reply = await this.ask({ kind: 'panels', tile, id, panels, data: await this.ctx.assets.buffer(tilePath(tile)) });
    if (pending !== this.pending) return;
    if (reply && 'specs' in reply && reply.specs.length) {
      this.loaded.add(tile);
      this.debris.spawn(reply.specs, e.seed, e.type === 'panelBreak' ? e.impulse : [0, -1, 0], e.type === 'panelBreak' ? e.point : null, true, false, reveal);
    } else panels.forEach((_, i) => reveal(i));
  }
  events(events: SimEvent[]): void {
    const hits = strikes(events, this.ctx);
    for (const e of events) {
      if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
      const id = e.building, pending = this.pending;
      if (!this.index.buildings[id]?.panels) continue;
      const fresh = (e.type === 'panelBreak' ? [e.panel] : e.panels).filter((p) => !this.broken.get(id)?.has(p) && !pending.has(id * 65536 + p));
      if (!fresh.length) continue;
      for (const p of fresh) pending.add(id * 65536 + p);
      const reveal = (i: number) => {
        const panel = fresh[i];
        if (pending !== this.pending || !pending.delete(id * 65536 + panel)) return;
        this.mark(this.broken, id, [panel], true);
        this.refresh(id, [panel]);
      };
      const hit = hits.get(e), wall = hit?.seam !== undefined && this.walls.get(id * 65536 + fresh[0]);
      if (hit && wall) {
        wall.start(hit, () => {
          reveal(0);
          if (hit.seam !== undefined) {
            this.debris.seam(hit.at, hit.seam);
            hit.seam = undefined;
          }
        }, this.ctx);
        this.falling.add(wall);
      } else void this.shatter(id, fresh, e, reveal);
    }
  }
  /** Back to a checkpoint: every wall stands again except those listed. */
  reset(broken: Record<number, number[]>): void {
    this.pending = new Set();
    this.falling.clear();
    for (const wall of this.walls.values()) wall.reset();
    this.debris.clear(); const before = [...this.broken]; this.broken.clear(); for (const [id, panels] of Object.entries(broken)) if (this.index.buildings[Number(id)]?.panels) this.mark(this.broken, Number(id), panels, true);
    for (const [id, panels] of before) this.refresh(id, [...panels]); for (const [id, panels] of this.broken) this.refresh(id, [...panels]);
  }
  update(dt: number): void { const { bed, ctx } = this; if (bed) { bed.clock = drawnAt(ctx, bed.course); bed.gone = (ctx.snapshot?.course ?? bed.course.state).gone;
      for (const wall of this.falling) if (!wall.update(bed.clock, ctx, at => this.debris.stoneDust(at))) this.falling.delete(wall);
    }
    this.debris.update(dt);
    void this.dress(dt);
  }
}

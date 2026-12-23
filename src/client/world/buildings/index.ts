import * as THREE from 'three/webgpu';
import type { CityIndex } from '../../../shared/city.ts';
import { INDEX_PATH, loadCityIndex, tilePath } from '../../../shared/city-load.ts';
import type { SimEvent, TierName, Vec3 } from '../../../shared/types.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { Layer, render } from '../../render/api.ts';
import { createMaterials, type Materials } from './material.ts';
import type { Ask, Reply, Sent } from './worker.ts';

type Built = Extract<Reply, { solid: Sent }>;
/** Metres: full detail, and the middle level. The skyline covers everything beyond. */
const RANGE: Record<TierName, { near: number; mid: number }> = { low: { near: 48, mid: 210 }, medium: { near: 70, mid: 300 }, high: { near: 95, mid: 420 } };
const BLOCK = 4, FADE = 0.35, INSIDE = 7;

interface Piece { solid: THREE.Mesh; glass: THREE.Mesh; inside: THREE.Mesh | null }
interface Spot { piece: Piece | null; asked: boolean; around: Vec3 | null; broken: Set<number>; stale: boolean; fade: number }
interface Tile { name: string; ids: number[]; min: Vec3; max: Vec3; piece: Piece | null; asked: boolean; fade: number }

const gap = (min: Vec3, max: Vec3, p: THREE.Vector3) => Math.hypot(Math.max(min[0] - p.x, 0, p.x - max[0]), Math.max(min[2] - p.z, 0, p.z - max[2]));

/** Draws the city. Other world modules may use `buildings` to dress an area or read what is loaded. */
class Buildings implements ClientModule {
  readonly name = 'buildings';
  private readonly root = new THREE.Group();
  private index!: CityIndex;
  private materials!: Materials;
  private readonly tiles = new Map<string, Tile>();
  private readonly spots = new Map<number, Spot>();
  private readonly heroes = new Map<string, string>();
  private readonly workers: { worker: Worker; busy: number }[] = [];
  private readonly waiting = new Map<number, { done: (r: Built | null) => void; worker: number }>();
  private asks = 0;
  private ctx!: ClientContext;
  private skylineLeft = 1;
  private readonly changed = new THREE.Box3();

  async init(ctx: ClientContext) {
    this.ctx = ctx;
    ctx.scene.add(this.root);
    const [index, materials] = await Promise.all([ctx.assets.json<CityIndex & { heroes?: Record<string, string> }>(INDEX_PATH), createMaterials(ctx.assets, ctx.tier, ctx.renderer)]);
    this.index = loadCityIndex(index); this.materials = materials;
    for (const [id, slug] of Object.entries(index.heroes ?? {})) this.heroes.set(id, slug);
    this.index.buildings.forEach((b, id) => {
      if (!b.panels) return;
      let t = this.tiles.get(b.tile);
      if (!t) this.tiles.set(b.tile, (t = { name: b.tile, ids: [], min: [...b.min], max: [...b.max], piece: null, asked: false, fade: 0 }));
      t.ids.push(id);
      for (let i = 0; i < 3; i++) { t.min[i] = Math.min(t.min[i], b.min[i]); t.max[i] = Math.max(t.max[i], b.max[i]); }
    });
    for (let i = 0; i < 2; i++) {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        const entry = this.waiting.get(data.ask);
        this.waiting.delete(data.ask);
        if (entry) this.workers[entry.worker].busy--;
        if ('error' in data) console.error('City worker:', data.error);
        entry?.done('solid' in data ? data : null);
      };
      worker.onerror = (e) => console.error('City worker failed:', e.message);
      this.workers.push({ worker, busy: 0 });
    }
    void this.skyline();
  }

  /** True once everything around the camera is drawn at its final level. For screenshots and mission starts. */
  get settled(): boolean {
    const { near, mid } = RANGE[this.ctx.tier], eye = this.ctx.camera.position;
    if (this.waiting.size || this.skylineLeft) return false;
    for (const t of this.tiles.values()) {
      if (gap(t.min, t.max, eye) > mid) continue;
      if (t.fade < 1) return false;
      for (const id of t.ids) { const b = this.index.buildings[id]; if (gap(b.min, b.max, eye) < near && (this.spots.get(id)?.fade ?? 0) < 1) return false; }
    }
    return true;
  }

  private ask(body: Ask, lane?: number): Promise<Built | null> {
    // A tile always goes to the same worker, so it is parsed once.
    const worker = lane ?? this.workers.reduce((best, w, i) => (w.busy < this.workers[best].busy ? i : best), 0), ask = ++this.asks;
    this.workers[worker].busy++;
    this.workers[worker].worker.postMessage({ ask, body });
    return new Promise((done) => this.waiting.set(ask, { done, worker }));
  }
  private lane(tile: string) { let h = 0; for (const c of tile) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % this.workers.length; }

  private heroFiles(ids: number[]): Promise<[string, ArrayBuffer][]> {
    const slugs = ids.filter((id) => this.index.buildings[id].hero).map((id) => this.heroes.get(this.index.buildings[id].source)).filter((s): s is string => Boolean(s));
    return Promise.all([...new Set(slugs)].map(async (slug): Promise<[string, ArrayBuffer]> => [slug, await this.ctx.assets.buffer(`city/buildings/heroes/${slug}.mesh`)]));
  }

  /** Every building in the city as a plain shape, in blocks of tiles, nearest first. */
  private async skyline() {
    const blocks = new Map<string, Tile[]>();
    for (const t of this.tiles.values()) { const [x, z] = t.name.split('_').map(Number), key = `${Math.floor(x / BLOCK)}_${Math.floor(z / BLOCK)}`, list = blocks.get(key); if (list) list.push(t); else blocks.set(key, [t]); }
    const eye = this.ctx.camera.position, order = [...blocks.values()].map((list) => ({ list, d: Math.min(...list.map((t) => gap(t.min, t.max, eye))) })).sort((a, b) => a.d - b.d);
    this.skylineLeft = order.length;
    const next = async (): Promise<void> => {
      const block = order.shift();
      if (!block) return;
      const { list } = block, origin: Vec3 = [list[0].min[0], 0, list[0].min[2]].map(Math.round) as Vec3;
      const [tiles, heroes] = await Promise.all([Promise.all(list.map(async (t): Promise<[string, ArrayBuffer]> => [t.name, await this.ctx.assets.buffer(tilePath(t.name))])), this.heroFiles(list.flatMap((t) => t.ids))]);
      const made = await this.ask({ kind: 'far', tiles, heroes, origin });
      if (made) this.show(made, true);
      this.skylineLeft--;
      return next();
    };
    await Promise.all([next(), next()]);
  }

  private mesh(data: Sent, origin: Vec3, material: THREE.Material, shadow: boolean): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    for (const [v, text] of data.signs) { const row = this.materials.signs.row(text); for (let i = 0; i < 4; i++) data.info[(v + i) * 4 + 3] = row; }
    g.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(data.normal, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(data.uv, 2, true));
    g.setAttribute('tint', new THREE.BufferAttribute(data.tint, 4, true));
    g.setAttribute('info', new THREE.BufferAttribute(data.info, 4, true));
    g.setAttribute('slot', new THREE.BufferAttribute(data.slots, 2, true));
    g.setIndex(new THREE.BufferAttribute(data.index, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.ranges = data.ranges;
    const mesh = new THREE.Mesh(g, material);
    mesh.position.set(...origin);
    mesh.visible = data.index.length > 0;
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.layers.set(Layer.fixed);
    this.root.add(mesh);
    if (shadow) this.changed.union(g.boundingBox!.clone().translate(mesh.position));
    return mesh;
  }
  private show(made: Built, far = false): Piece {
    const { solidFading, glassFading } = this.materials;
    return { solid: this.mesh(made.solid, made.origin, solidFading, !far), glass: this.mesh(made.glass, made.origin, glassFading, false), inside: made.inside && this.mesh(made.inside, made.origin, this.materials.solid, false) };
  }
  private drop(piece: Piece | null) {
    for (const m of piece ? [piece.solid, piece.glass, piece.inside] : []) if (m) { this.root.remove(m); m.geometry.dispose(); }
  }

  private async loadMid(t: Tile) {
    t.asked = true;
    const [data, heroes] = await Promise.all([this.ctx.assets.buffer(tilePath(t.name)), this.heroFiles(t.ids)]);
    const made = await this.ask({ kind: 'mid', tile: t.name, data, heroes, origin: [t.min[0], t.min[1], t.min[2]].map(Math.round) as Vec3 }, this.lane(t.name));
    if (made) { this.drop(t.piece); t.piece = this.show(made); }
    t.asked = false;
  }
  private async loadNear(id: number, spot: Spot, around: Vec3 | null) {
    spot.asked = true; spot.stale = false; spot.around = around;
    const { tile } = this.index.buildings[id], body = { kind: 'near', tile, data: null, heroes: await this.heroFiles([id]), id, around: around && { at: around, radius: 20 }, broken: [...spot.broken] } satisfies Ask;
    const made = await this.ask(body, this.lane(tile)) ?? await this.ask({ ...body, data: await this.ctx.assets.buffer(tilePath(tile)) }, this.lane(tile));
    if (made && this.spots.get(id) === spot) { this.drop(spot.piece); spot.piece = this.show(made); this.blank(spot, [...spot.broken]); }
    spot.asked = false;
  }

  /** Removes panels at once by emptying their triangles, before the worker has the finished wound ready. */
  private blank(spot: Spot, panels: readonly number[]) {
    for (const m of spot.piece ? [spot.piece.solid, spot.piece.glass, spot.piece.inside] : []) {
      if (!m) continue;
      const index = m.geometry.index!, ranges = m.geometry.userData.ranges as Uint32Array;
      for (const p of panels) { const at = ranges[p * 2], n = ranges[p * 2 + 1]; if (n) { (index.array as Uint32Array).fill(0, at, at + n); index.addUpdateRange(at, n); index.needsUpdate = true; } }
    }
  }

  update(dt: number, ctx: ClientContext) {
    const eye = ctx.camera.position, { near, mid } = RANGE[ctx.tier], { states } = this.materials, hour = ctx.environment.hour;
    this.materials.night.value = THREE.MathUtils.smoothstep(Math.abs(hour - 12.4), 4.6, 6);
    let budget = 3 - Math.min(this.waiting.size, 3);
    const wanted: { d: number; run: () => void }[] = [];
    for (const t of this.tiles.values()) {
      const d = gap(t.min, t.max, eye), use = d < mid;
      if (use && !t.piece && !t.asked) wanted.push({ d: d + 20, run: () => void this.loadMid(t) });
      const goal = use && t.piece ? 1 : 0;
      if (t.fade !== goal) {
        t.fade = goal > t.fade ? Math.min(1, t.fade + dt / FADE) : Math.max(0, t.fade - dt / FADE);
        for (const id of t.ids) states.set(id, 1, t.fade);
      } else if (!use && t.piece && !t.asked && d > mid * 1.15) { this.drop(t.piece); t.piece = null; }
      if (d > near + 60) { for (const id of t.ids) if (this.spots.has(id)) this.leave(id, dt); continue; }
      for (const id of t.ids) {
        const b = this.index.buildings[id], e = gap(b.min, b.max, eye);
        let spot = this.spots.get(id);
        if (e < near) {
          if (!spot) this.spots.set(id, (spot = { piece: null, asked: false, around: null, broken: new Set(), stale: false, fade: 0 }));
          const step = (n: number, s: number) => Math.round(n / s) * s, inside: Vec3 | null = e < INSIDE || spot.broken.size ? [step(eye.x, 6), step(eye.y, 3), step(eye.z, 6)] : null;
          const moved = inside ? !spot.around || inside.some((v, i) => v !== spot!.around![i]) : spot.around !== null && e > INSIDE * 2;
          if (!spot.asked && (!spot.piece || spot.stale || moved)) { const s = spot; wanted.push({ d: spot.stale ? -1 : e, run: () => void this.loadNear(id, s, inside) }); }
          if (spot.piece && spot.fade < 1) { spot.fade = Math.min(1, spot.fade + dt / FADE); states.set(id, 0, spot.fade); }
        } else if (spot && e > near + 8) this.leave(id, dt);
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    for (const w of wanted) { if (budget-- <= 0) break; w.run(); }
    this.swapMaterials();
    if (!this.changed.isEmpty()) { render.staticChanged(this.changed.clone()); this.changed.makeEmpty(); }
  }
  private leave(id: number, dt: number) {
    const spot = this.spots.get(id)!;
    if (spot.broken.size && this.materials.states.get(id, 1) > 0) return;
    spot.fade = Math.max(0, spot.fade - dt / FADE);
    this.materials.states.set(id, 0, spot.fade);
    if (spot.fade > 0 || spot.asked) return;
    this.drop(spot.piece); spot.piece = null;
    if (!spot.broken.size) this.spots.delete(id);
  }
  /** Dissolving costs early depth rejection, so only pieces in transition use that material. */
  private swapMaterials() {
    const { solid, solidFading, glass, glassFading } = this.materials, set = (p: Piece, fading: boolean) => { p.solid.material = fading ? solidFading : solid; p.glass.material = fading ? glassFading : glass; };
    for (const s of this.spots.values()) if (s.piece) set(s.piece, s.fade < 1);
    for (const t of this.tiles.values()) if (t.piece) set(t.piece, t.fade < 1 || t.ids.some((id) => { const f = this.spots.get(id)?.fade ?? 0; return f > 0 && f < 1; }));
  }

  /** Share of rooms with the light on, 0 to 1, for one building. */
  light(id: number, share: number) { this.materials.states.set(id, 2, share); }

  events(events: SimEvent[]) {
    for (const e of events) {
      if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
      const id = e.building, panels = e.type === 'panelBreak' ? [e.panel] : e.panels;
      if (!this.index.buildings[id]?.panels) continue;
      let spot = this.spots.get(id);
      if (!spot) this.spots.set(id, (spot = { piece: null, asked: false, around: null, broken: new Set(), stale: false, fade: 0 }));
      for (const p of panels) spot.broken.add(p);
      this.blank(spot, panels);
      spot.stale = true;
      const b = this.index.buildings[id];
      this.changed.union(new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max)));
    }
  }
}

export function create(): ClientModule { return new Buildings(); }

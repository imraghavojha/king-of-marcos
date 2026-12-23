import * as THREE from 'three/webgpu';
import type { CityIndex } from '../../../shared/city.ts';
import { INDEX_PATH, loadCityIndex, tilePath } from '../../../shared/city-load.ts';
import type { SimEvent, TierName, Vec3 } from '../../../shared/types.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { Layer, render } from '../../render/api.ts';
import { heroId, placePanels, setPanels } from '../../../shared/city-load.ts';
import { city, type CityHost, type Zone } from './api.ts';
import { isBurnt, type Dress } from './occupation.ts';
import type { PanelSpec } from './chunks.ts';
import { Debris } from './debris.ts';
import { createMaterials, type Materials } from './material.ts';
import { discardUploaded } from '../immutable.ts';
import { readSky, skyBlock, skyPath } from './skyline.ts';
import type { Ask, Reply, Sent } from './worker.ts';

type Built = Extract<Reply, { solid: Sent }>;
/** Metres: full detail, and the middle level. The skyline covers everything beyond. */
const RANGE: Record<TierName, { near: number; mid: number }> = { low: { near: 48, mid: 210 }, medium: { near: 70, mid: 300 }, high: { near: 95, mid: 420 } };
const FADE = 0.35, INSIDE = 7;

interface Piece { solid: THREE.Mesh; glass: THREE.Mesh; inside: THREE.Mesh | null }
interface Spot { holes: Vec3[]; piece: Piece | null; asked: boolean; around: Vec3 | null; broken: Set<number>; stale: boolean; fade: number }
interface Skyline { piece: Piece; tiles: Tile[] }
interface Tile { skyline?: Skyline; stale: number; name: string; ids: number[]; min: Vec3; max: Vec3; piece: Piece | null; asked: boolean; fade: number }

/** Rooms are built around a point on this grid, so small steps do not rebuild them. */
const roomSpot = (eye: THREE.Vector3): Vec3 => [Math.round(eye.x / 6) * 6, Math.round(eye.y / 3) * 3, Math.round(eye.z / 6) * 6];
const gap = (min: Vec3, max: Vec3, p: THREE.Vector3) => Math.hypot(Math.max(min[0] - p.x, 0, p.x - max[0]), Math.max(min[2] - p.z, 0, p.z - max[2]));

/** Draws the city. Other world modules may use `buildings` to dress an area or read what is loaded. */
class Buildings implements ClientModule, CityHost {
  readonly name = 'buildings';
  private readonly root = new THREE.Group();
  private index!: CityIndex;
  private materials!: Materials;
  private readonly tiles = new Map<string, Tile>();
  private readonly nearby: Tile[] = [];
  private readonly centre = new THREE.Vector3(Infinity, 0, Infinity);
  private readonly spots = new Map<number, Spot>();
  private readonly heroes = new Map<string, string>();
  private readonly workers: { worker: Worker; busy: number; loaded: Set<string> }[] = [];
  private readonly waiting = new Map<number, { done: (r: Reply | null) => void; worker: number }>();
  /** Panels of hidden sets, by building. */
  private readonly hidden = new Map<number, Set<number>>();
  private readonly army = new Map<number, Dress>();
  private asks = 0;
  private ctx!: ClientContext;
  private skylineLeft = 1;
  private readonly changedSky = new Set<Skyline>();
  debris!: Debris;
  private readonly changed = new THREE.Box3();

  async init(ctx: ClientContext) {
    this.ctx = ctx;
    ctx.scene.add(this.root);
    const [index, materials] = await Promise.all([ctx.level?.cityIndex ?? ctx.assets.json<CityIndex>(INDEX_PATH), createMaterials(ctx.assets, ctx.tier, ctx.renderer)]);
    this.index = loadCityIndex(index); this.materials = materials;
    for (const [id, slug] of Object.entries(index.heroes ?? {})) this.heroes.set(id, slug);
    this.index.buildings.forEach((b, id) => {
      if (!b.panels) return;
      let t = this.tiles.get(b.tile);
      if (!t) this.tiles.set(b.tile, (t = { name: b.tile, ids: [], min: [...b.min], max: [...b.max], piece: null, asked: false, fade: 0, stale: 0 }));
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
        entry?.done('error' in data ? null : data);
      };
      worker.onerror = (e) => console.error('City worker failed:', e.message);
      this.workers.push({ worker, busy: 0, loaded: new Set() });
    }
    this.debris = new Debris(ctx.scene, materials.loose, ctx.tier, () => ctx.world, (building, panel) => this.spots.get(building)?.broken.has(panel) ?? false);
    this.index.buildings.forEach((_, id) => materials.states.set(id, 2, 0.45));
    city.attach(this);
    void this.skyline();
  }

  /**
   * True once everything around the camera is drawn at its final level: ordinary buildings and heroes, their rooms when
   * the camera is inside or at the door, and the skyline as far as it reads as a city. For mission starts and pictures.
   */
  get settled(): boolean {
    const { near, mid } = RANGE[this.ctx.tier], eye = this.ctx.camera.position;
    if (this.skylineLeft) return false;
    for (const t of this.tiles.values()) {
      if (gap(t.min, t.max, eye) > mid) continue;
      if (t.fade < 1) return false;
      for (const id of t.ids) {
        const b = this.index.buildings[id], away = gap(b.min, b.max, eye);
        if (away >= near) continue;
        const spot = this.spots.get(id);
        if (!spot?.piece || spot.fade < 1 || spot.stale) return false;
        // Close enough for rooms: the ones on show must be the ones around this spot, not where the camera was before.
        if (away < INSIDE && (!spot.piece.inside || spot.asked || !spot.around || spot.around.some((v, i) => v !== roomSpot(eye)[i]))) return false;
      }
    }
    return true;
  }

  private async build(body: Ask, lane?: number): Promise<Built | null> { const r = await this.ask(body, lane); return r && 'solid' in r ? r : null; }
  private ask(body: Ask, lane?: number): Promise<Reply | null> {
    // A tile always goes to the same worker, so it is parsed once.
    const worker = lane ?? this.workers.reduce((best, w, i) => (w.busy < this.workers[best].busy ? i : best), 0), ask = ++this.asks;
    this.workers[worker].busy++;
    // Each asset read owns its buffers. The worker caches all detailed heroes
    // before checking whether it also needs the tile.
    const transfer = body.kind === 'far' ? body.tiles.map(([, data]) => data) : body.data ? [body.data] : [];
    if (body.kind !== 'panels') for (const [, bytes] of body.heroes) transfer.push(bytes);
    const target = this.workers[worker];
    target.worker.postMessage({ ask, body }, transfer);
    return new Promise((resolve) => this.waiting.set(ask, { worker, done(reply) {
      if (reply && (body.kind === 'near' || body.kind === 'mid')) {
        for (const [name] of body.heroes) {
          target.loaded.add(name);
          if (body.kind === 'near' && body.around) target.loaded.add(name + '/inside');
        }
      }
      resolve(reply);
    } }));
  }
  private lane(tile: string) { let h = 0; for (const c of tile) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % this.workers.length; }

  private heroFiles(ids: number[], lane?: number, inside = false): Promise<[string, ArrayBuffer][]> {
    const slugs = ids.filter((id) => this.index.buildings[id].hero).map((id) => this.heroes.get(this.index.buildings[id].source)).filter((s): s is string => Boolean(s));
    return Promise.all([...new Set(slugs)].filter(slug => lane === undefined || !this.workers[lane].loaded.has(inside ? slug + '/inside' : slug)).map(async (slug): Promise<[string, ArrayBuffer]> => [slug, await this.ctx.assets.buffer(`city/buildings/heroes/${slug}.mesh`)]));
  }

  /** Every building in the city as a plain shape, in blocks of tiles, nearest first. */
  private async skyline() {
    const blocks = new Map<string, Tile[]>();
    for (const t of this.tiles.values()) { const key = skyBlock(t.name), list = blocks.get(key); if (list) list.push(t); else blocks.set(key, [t]); }
    const eye = this.ctx.level ? new THREE.Vector3(...this.ctx.level.mission.start) : this.ctx.camera.position, order = [...blocks.values()].map((list) => ({ list, d: Math.min(...list.map((t) => gap(t.min, t.max, eye))) })).sort((a, b) => a.d - b.d);
    // The far edge of town may still be arriving when a mission starts.
    this.skylineLeft = order.filter((b) => b.d < 900).length;
    const next = async (): Promise<void> => {
      const block = order.shift();
      if (!block) return;
      if (block.d >= 900 && this.ctx.assets.afterStart) await this.ctx.assets.afterStart;
      const { list } = block, origin: Vec3 = [list[0].min[0], 0, list[0].min[2]].map(Math.round) as Vec3;
      const path = skyPath(skyBlock(list[0].name));
      if (this.ctx.assets.has?.(path)) {
        this.addSkyline(this.show(await readSky(await this.ctx.assets.buffer(path)), true), list);
        if (block.d < 900) this.skylineLeft--;
        return next();
      }
      const [tiles, heroes] = await Promise.all([Promise.all(list.map(async (t): Promise<[string, ArrayBuffer]> => [t.name, await this.ctx.assets.buffer(tilePath(t.name))])), this.heroFiles(list.flatMap((t) => t.ids))]);
      const made = await this.build({ kind: 'far', tiles, heroes, origin });
      if (made) this.addSkyline(this.show(made, true), list);
      if (block.d < 900) this.skylineLeft--;
      return next();
    };
    await Promise.all([next(), next()]);
  }

  private addSkyline(piece: Piece, tiles: Tile[]) {
    const skyline = { piece, tiles };
    for (const t of tiles) t.skyline = skyline;
    this.changedSky.add(skyline);
  }

  private mesh(data: Sent, origin: Vec3, material: THREE.Material, shadow: boolean, far = false): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    for (const [v, text] of data.signs) { const row = this.materials.signs.take(text); for (let i = 0; i < 4; i++) data.info[(v + i) * 4 + 3] = row; }
    g.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(data.normal, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(data.uv, 2, true));
    g.setAttribute('tint', new THREE.BufferAttribute(data.tint, 4, true));
    g.setAttribute('info', new THREE.BufferAttribute(data.info, 4, true));
    g.setAttribute('slot', new THREE.BufferAttribute(data.slots, 2, true));
    g.setIndex(new THREE.BufferAttribute(data.index, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.ranges = data.ranges; g.userData.signs = data.signs.map(([, text]) => text);
    const mesh = new THREE.Mesh(g, material);
    mesh.position.set(...origin);
    mesh.visible = data.index.length > 0;
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    if (far) mesh.renderOrder = 1;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.layers.set(Layer.fixed);
    // Near pieces still edit their index when a panel breaks.
    discardUploaded(mesh, !far);
    this.root.add(mesh);
    if (shadow) this.changed.union(g.boundingBox!.clone().translate(mesh.position));
    return mesh;
  }
  private show(made: Omit<Built, 'ask'>, far = false): Piece {
    const { solidFading, glassFading } = this.materials;
    return { solid: this.mesh(made.solid, made.origin, solidFading, !far, far), glass: this.mesh(made.glass, made.origin, glassFading, false, far), inside: made.inside && this.mesh(made.inside, made.origin, this.materials.solid, false) };
  }
  private drop(piece: Piece | null) {
    for (const m of piece ? [piece.solid, piece.glass, piece.inside] : []) if (m) { for (const text of m.geometry.userData.signs as string[]) this.materials.signs.release(text); this.root.remove(m); m.geometry.dispose(); }
  }

  private async loadMid(t: Tile) {
    t.asked = true; t.stale = 0;
    const [data, heroes] = await Promise.all([this.ctx.assets.buffer(tilePath(t.name)), this.heroFiles(t.ids, this.lane(t.name))]);
    const made = await this.build({ kind: 'mid', tile: t.name, data, heroes, origin: [t.min[0], t.min[1], t.min[2]].map(Math.round) as Vec3, gone: t.ids.flatMap((id): [number, number[]][] => { const gone = this.gone(id); return gone.length ? [[id, gone]] : []; }), army: t.ids.flatMap((id): [number, Dress][] => { const a = this.army.get(id); return a ? [[id, a]] : []; }) }, this.lane(t.name));
    if (made) { this.drop(t.piece); t.piece = this.show(made); }
    t.asked = false;
  }
  private async loadNear(id: number, spot: Spot, around: Vec3 | null) {
    spot.asked = true; spot.stale = false; spot.around = around;
    const { tile } = this.index.buildings[id];
    const rooms = around || spot.holes.length ? [...(around ? [{ at: around, radius: 20 }] : []), ...spot.holes.map((at) => ({ at, radius: 8 }))] : null;
    const body = { kind: 'near', tile, data: null, heroes: await this.heroFiles([id], this.lane(tile), !!rooms), id, around: rooms, broken: this.gone(id), army: this.army.get(id) } satisfies Ask;
    const made = await this.build(body, this.lane(tile)) ?? await this.build({ ...body, heroes: await this.heroFiles([id], this.lane(tile)), data: await this.ctx.assets.buffer(tilePath(tile)) }, this.lane(tile));
    if (made && this.spots.get(id) === spot) { this.drop(spot.piece); spot.piece = this.show(made); this.blank(spot, this.gone(id)); }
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
    // Keep everything that may enter range before the next refresh. Retain
    // outstanding jobs and old pieces until they have finished fading out.
    if (eye.distanceToSquared(this.centre) >= 24 * 24) {
      this.centre.copy(eye); this.nearby.length = 0;
      for (const t of this.tiles.values()) {
        if (t.asked || t.piece || gap(t.min,t.max,eye) <= mid + 24 || t.ids.some(id => this.spots.get(id)?.piece || this.spots.get(id)?.asked)) this.nearby.push(t);
      }
    }
    for (const t of this.nearby) {
      const d = gap(t.min, t.max, eye), use = d < mid;
      if (t.stale > 0) t.stale += dt;
      if (use && !t.asked && (!t.piece || t.stale > 1.5)) wanted.push({ d: d + 20, run: () => void this.loadMid(t) });
      const goal = use && t.piece ? 1 : 0;
      if (t.fade !== goal) {
        t.fade = goal > t.fade ? Math.min(1, t.fade + dt / FADE) : Math.max(0, t.fade - dt / FADE);
        for (const id of t.ids) states.set(id, 1, t.fade);
        if (t.skyline) this.changedSky.add(t.skyline);
      } else if (!use && t.piece && !t.asked && d > mid * 1.15) { this.drop(t.piece); t.piece = null; }
      if (d > near + 60) { for (const id of t.ids) if (this.spots.has(id)) this.leave(id, dt); continue; }
      for (const id of t.ids) {
        const b = this.index.buildings[id], e = gap(b.min, b.max, eye);
        let spot = this.spots.get(id);
        if (e < near) {
          if (!spot) this.spots.set(id, (spot = { holes: [], piece: null, asked: false, around: null, broken: new Set(), stale: false, fade: 0 }));
          const inside = e < INSIDE ? roomSpot(eye) : null;
          const moved = inside ? !spot.around || inside.some((v, i) => v !== spot!.around![i]) : spot.around !== null && e > INSIDE * 2;
          if (!spot.asked && (!spot.piece || spot.stale || moved)) { const s = spot; wanted.push({ d: spot.stale ? -1 : e, run: () => void this.loadNear(id, s, inside) }); }
          if (spot.piece && spot.fade < 1) { spot.fade = Math.min(1, spot.fade + dt / FADE); states.set(id, 0, spot.fade); }
        } else if (spot && e > near + 8) this.leave(id, dt);
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    for (const w of wanted) { if (budget-- <= 0) break; w.run(); }
    this.debris.update(dt);
    this.swapMaterials();
    if (!this.changed.isEmpty()) { render.staticChanged(this.changed.clone()); this.changed.makeEmpty(); }
  }
  private leave(id: number, dt: number) {
    const spot = this.spots.get(id)!;
    spot.fade = Math.max(0, spot.fade - dt / FADE);
    this.materials.states.set(id, 0, spot.fade);
    if (spot.fade > 0 || spot.asked) return;
    this.drop(spot.piece); spot.piece = null;
    if (!spot.broken.size) this.spots.delete(id);
  }
  /** Dissolving costs early depth rejection, so only pieces in transition use that material. */
  private swapMaterials() {
    const { solid, solidFading, glass, glassFading } = this.materials, set = (p: Piece, fading: boolean) => { p.solid.material = fading ? solidFading : solid; p.glass.material = fading ? glassFading : glass; };
    // Avoid a permanent fragment discard on every far building. At either
    // endpoint the vertex stage already hides the inactive detail level.
    for (const sky of this.changedSky) set(sky.piece, sky.tiles.some(t => t.fade > 0 && t.fade < 1));
    this.changedSky.clear();
    for (const s of this.spots.values()) if (s.piece) set(s.piece, s.fade < 1);
    for (const t of this.nearby) if (t.piece) set(t.piece, t.fade < 1 || t.ids.some((id) => { const f = this.spots.get(id)?.fade ?? 0; return f > 0 && f < 1; }));
  }

  /** Panels that must not be drawn: broken ones and those of hidden sets. */
  private gone(id: number): number[] { return [...new Set([...(this.spots.get(id)?.broken ?? []), ...(this.hidden.get(id) ?? [])])]; }
  /** Rebuilds a building's meshes soon: near at once, the middle level once things calm down. */
  private touch(id: number) { const spot = this.spots.get(id), t = this.tiles.get(this.index.buildings[id].tile); if (spot) spot.stale = true; if (t) t.stale ||= 0.001; const b = this.index.buildings[id]; this.changed.union(new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max))); }

  set(slug: string, set: string, shown: boolean) {
    const id = heroId(this.index, slug), panels = setPanels(this.index, slug, set), hidden = this.hidden.get(id) ?? new Set<number>();
    for (const p of panels) if (shown) hidden.delete(p); else hidden.add(p);
    this.hidden.set(id, hidden);
    const broken = this.spots.get(id)?.broken;
    if (this.ctx.level) placePanels(this.ctx.level.world, id, panels.filter((p) => !broken?.has(p)), shown);
    const spot = this.spots.get(id);
    if (spot && !shown) this.blank(spot, panels);
    this.touch(id);
  }
  light(building: string | number, share: number) { this.materials.states.set(typeof building === 'string' ? heroId(this.index, building) : building, 2, share); }
  zones(zones: readonly Zone[]) {
    this.index.buildings.forEach((b, id) => {
      if (!b.panels || b.hero) return;
      const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2;
      let now: Dress | undefined;
      for (const zone of zones) { const [cx, cz] = zone.center.length === 2 ? zone.center : [zone.center[0], zone.center[2]]; if (Math.hypot(x - cx, z - cz) <= zone.radius) now = zone.level ? { level: zone.level, contingent: zone.contingent } : undefined; }
      const was = this.army.get(id);
      if (was?.level === now?.level && was?.contingent === now?.contingent) return;
      if (now) this.army.set(id, now); else this.army.delete(id);
      // Some houses burned when the army came. The power is off where it holds the street.
      const burnt = now && isBurnt(id, now.level);
      this.materials.states.set(id, 3, burnt ? 0.6 : 0);
      this.materials.states.set(id, 2, now ? [0.45, 0.3, 0.1, 0.05][now.level] : 0.45);
      this.touch(id);
    });
  }
  /** Back to a checkpoint: every wall stands again except those listed. */
  reset(broken: Record<number, number[]>) {
    this.debris.clear();
    for (const [id, spot] of this.spots) if (spot.broken.size) { spot.broken.clear(); spot.holes.length = 0; this.touch(id); }
    for (const [key, panels] of Object.entries(broken)) {
      const id = Number(key), spot = this.spots.get(id) ?? this.spots.set(id, { holes: [], piece: null, asked: false, around: null, broken: new Set(), stale: true, fade: 0 }).get(id)!;
      for (const p of panels) spot.broken.add(p);
      this.touch(id);
    }
  }

  /** Asks what broke, then lets the pieces go. */
  private async shatter(id: number, spot: Spot, panels: number[], e: Extract<SimEvent, { type: 'panelBreak' | 'collapse' }>) {
    const { tile } = this.index.buildings[id], body = { kind: 'panels', tile, data: null, id, panels } satisfies Ask;
    let reply = await this.ask(body, this.lane(tile));
    if (reply && 'missing' in reply) reply = await this.ask({ ...body, data: await this.ctx.assets.buffer(tilePath(tile)) }, this.lane(tile));
    if (!reply || !('specs' in reply)) return;
    const specs: PanelSpec[] = reply.specs;
    for (const s of specs) if (spot.holes.length < 8 && !spot.holes.some((h) => Math.hypot(h[0] - s.center[0], h[1] - s.center[1], h[2] - s.center[2]) < 6)) spot.holes.push(s.center);
    spot.stale = true;
    if (specs.length) this.debris.spawn(specs, e.seed, e.type === 'panelBreak' ? e.impulse : [0, -1, 0], e.type === 'panelBreak' ? e.point : null);
  }

  events(events: SimEvent[]) {
    for (const e of events) {
      if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
      const id = e.building, panels = e.type === 'panelBreak' ? [e.panel] : e.panels;
      if (!this.index.buildings[id]?.panels) continue;
      let spot = this.spots.get(id);
      if (!spot) this.spots.set(id, (spot = { holes: [], piece: null, asked: false, around: null, broken: new Set(), stale: false, fade: 0 }));
      const fresh = panels.filter((p) => !spot!.broken.has(p));
      for (const p of fresh) spot.broken.add(p);
      void this.shatter(id, spot, fresh, e);
      this.blank(spot, panels);
      this.touch(id);
      const b = this.index.buildings[id];
      this.changed.union(new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max)));
    }
  }
}

export function create(): ClientModule { return new Buildings(); }

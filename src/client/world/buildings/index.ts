import { skyFacing } from './sky-facing.ts';
import { detailRange } from './detail-range.ts';
import * as THREE from 'three/webgpu';
import type { CityIndex } from '../../../shared/city.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import { INDEX_PATH, loadCityIndex, tilePath } from '../../../shared/city-load.ts';
import type { SimEvent, TierName, Vec3 } from '../../../shared/types.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { Layer, render } from '../../render/api.ts';
import { heroId, placePanels, setPanels } from '../../../shared/city-load.ts';
import { city, type CityHost, type Part, type Zone } from './api.ts';
import { isBurnt, type Dress } from './occupation.ts';
import type { PanelSpec } from './chunks.ts';
import { CourseBed, drawnAt } from './carry.ts';
import { StoneWall } from './stone.ts';
import { prepared, strikes, type Strike } from './strike.ts';
import { Debris, HELPED } from './debris.ts';
import { createMaterials, type Materials } from './material.ts';
import { Arena, type Field, type Lane, type Piece as ArenaPiece } from '../arena.ts';
import { readSky, skyBlock, skyPath } from './skyline.ts';
import type { Ask, Reply, Sent } from './worker.ts';

type Built = Extract<Reply, { solid: Sent }>;
/** Metres: full detail, and the middle level. The skyline covers everything beyond. */
const RANGE: Record<TierName, { near: number; mid: number }> = { low: { near: 48, mid: 210 }, medium: { near: 70, mid: 300 }, high: { near: 95, mid: 420 } };
const FADE = 0.35, INSIDE = 7;

interface Piece { solid: ArenaPiece | null; glass: ArenaPiece | null; inside: ArenaPiece | null; far: boolean; rooms: boolean; signs: string[]; ranges: (Uint32Array | undefined)[]; parts: (Map<number, Uint32Array> | undefined)[] }
/** Must match the names in material.ts. */
const FIELDS: Field[] = [{ name: 'position', type: Float32Array, size: 3 }, { name: 'normal', type: Int8Array, size: 4, normalized: true }, { name: 'uv', type: Uint16Array, size: 2, normalized: true }, { name: 'tint', type: Uint8Array, size: 4, normalized: true }, { name: 'info', type: Uint8Array, size: 4, normalized: true }, { name: 'slot', type: Uint16Array, size: 2, normalized: true }];
interface Spot { holes: Vec3[]; piece: Piece | null; asked: boolean; around: Vec3 | null; broken: Set<number>; pending?: Set<number>; stale: boolean; fade: number }
interface Skyline { piece: Piece; tiles: Tile[] }
interface Tile { skyline?: Skyline; stale: number; name: string; ids: number[]; min: Vec3; max: Vec3; piece: Piece | null; asked: boolean; fade: number }

/** Rooms are built around a point on this grid, so small steps do not rebuild them. */
const roomSpot = (eye: THREE.Vector3): Vec3 => [Math.round(eye.x / 6) * 6, Math.round(eye.y / 3) * 3, Math.round(eye.z / 6) * 6];
const gap = (min: Vec3, max: Vec3, p: THREE.Vector3) => Math.hypot(Math.max(min[0] - p.x, 0, p.x - max[0]), Math.max(min[2] - p.z, 0, p.z - max[2]));

/** Draws the city. Other world modules may use `buildings` to dress an area or read what is loaded. */
/** Where mirrors with bulbs hang at the height of the lens, by house: the dressing rooms of the theatre. There the dissolving material is used, in which a lamp right at the lens goes away. */
const BULBS: Record<string, Vec3[]> = { c25905: [[135.6, -34, 270.6], [141.8, -34, 274.7]] };

class Buildings implements ClientModule, CityHost {
  readonly name = 'buildings';
  private readonly root = new THREE.Group();
  private index!: CityIndex;
  private materials!: Materials;
  /** Every building's meshes, drawn together. */
  private arena!: Arena; private lanes!: Record<'solid' | 'solidFading' | 'inside' | 'insideFading' | 'glass' | 'glassFading' | 'sky' | 'skyFading' | 'skyGlass' | 'skyGlassFading', Lane>;
  private readonly tiles = new Map<string, Tile>();
  private readonly nearby: Tile[] = [];
  private readonly centre = new THREE.Vector3(Infinity, 0, Infinity);
  private readonly spots = new Map<number, Spot>();
  private readonly heroes = new Map<string, string>();
  private readonly workers: { worker: Worker; busy: number; loaded: Set<string> }[] = [];
  private readonly waiting = new Map<number, { done: (r: Reply | null) => void; worker: number }>();
  /** Panels of hidden sets, by building. */
  private readonly hidden = new Map<number, Set<number>>();
  /** Panels that moving pieces have taken along, by building. */
  private readonly lent = new Map<number, Set<number>>();
  private readonly army = new Map<number, Dress>();
  private asks = 0;
  private ctx!: ClientContext;
  private skylineLeft = 1;
  private readonly changedSky = new Set<Skyline>();
  debris!: Debris;
  // This landmark is on both ends of the crane ride. Keep its interior and cut faces
  // ready throughout, even when the camera swings outside the near radius.
  private craneHouse = -1;
  private readonly walls = new Map<number, StoneWall>();
  private readonly cut = new Set<number>();
  private readonly falling = new Set<StoneWall>();
  /** The big moving pieces, for the rubble that lies on them. */
  private bed: CourseBed | null = null;
  private readonly changed = new THREE.Box3();

  async init(ctx: ClientContext) {
    this.ctx = ctx;
    ctx.scene.add(this.root);
    const [index, materials] = await Promise.all([ctx.level?.cityIndex ?? ctx.assets.json<CityIndex>(INDEX_PATH), createMaterials(ctx.assets, ctx.tier, ctx.renderer)]);
    this.index = loadCityIndex(index); this.materials = materials;
    const { solid, solidFading, glass, glassFading } = materials, layer = Layer.fixed;
    this.arena = new Arena(ctx.renderer, FIELDS, 'Buildings'); this.root.add(this.arena.group);
    this.lanes = {
      solid: this.arena.lane({ material: solid, casts: true, layer, name: 'Walls' }), solidFading: this.arena.lane({ material: solidFading, casts: true, layer, name: 'Walls, changing' }), inside: this.arena.lane({ material: solid, layer, name: 'Rooms' }), insideFading: this.arena.lane({ material: solidFading, layer, name: 'Rooms with bulbs at the lens' }),
      glass: this.arena.lane({ material: glass, layer, name: 'Windows' }), glassFading: this.arena.lane({ material: glassFading, layer, name: 'Windows, changing' }),
      sky: this.arena.lane({ material: solid, layer, order: 1, name: 'Skyline' }), skyFading: this.arena.lane({ material: solidFading, layer, order: 1, name: 'Skyline, changing' }), skyGlass: this.arena.lane({ material: glass, layer, order: 1, name: 'Far windows' }), skyGlassFading: this.arena.lane({ material: glassFading, layer, order: 1, name: 'Far windows, changing' }),
    };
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
      worker.onerror = (e) => {
        console.error('City worker failed:', e.message);
        // Nobody answers these any more. Whoever waits for them would wait for ever, and the street would stay a rough drawing.
        for (const [ask, entry] of this.waiting) if (entry.worker === i) { this.waiting.delete(ask); this.workers[i].busy--; entry.done(null); }
      };
      this.workers.push({ worker, busy: 0, loaded: new Set() });
    }
    const course = ctx.level?.world.course;
    if (course?.def.pieces?.length) this.bed = new CourseBed(course);
    this.debris = new Debris(ctx.scene, materials.loose, ctx.tier, () => ctx.world, (building, panel) => this.spots.get(building)?.broken.has(panel) ?? false, this.bed);
    // Where somebody of the story kneels and pulls a player up nothing lies about. An edge on a piece that moves has no rubble of a house on it.
    this.debris.keep = (course?.def.edges ?? []).flatMap((e, i) => (e.hand && e.on === undefined ? [{ edge: course!.edge(i), ...HELPED }] : []));
    this.index.buildings.forEach((_, id) => materials.states.set(id, 2, 0.45));
    city.attach(this);
    void this.skyline();
    if (this.bed && ctx.level?.mission.id === '14-office-hours') {
      const id = heroId(this.index, 'landmark-ingram');
      if (id >= 0) {
        this.craneHouse = id;
        const spot: Spot = { holes: [], piece: null, asked: false, around: null, broken: new Set(), stale: false, fade: 0 };
        this.spots.set(id, spot);
        // Let the normal loading parade see the actual meshes, including their shadow passes.
        await this.late(this.loadNear(id, spot, null), spot);
      }
    }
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
        if (away < INSIDE && (!spot.piece.rooms || spot.asked || !spot.around || spot.around.some((v, i) => v !== roomSpot(eye)[i]))) return false;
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
    if (body.kind !== 'panels' && body.kind !== 'dress') for (const [, bytes] of body.heroes) transfer.push(bytes);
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
    const eye = this.ctx.level ? new THREE.Vector3(...this.ctx.level.mission.start) : this.ctx.camera.position, order: { list: Tile[]; d: number; tries?: number }[] = [...blocks.values()].map((list) => ({ list, d: Math.min(...list.map((t) => gap(t.min, t.max, eye))) })).sort((a, b) => a.d - b.d);
    // The far edge of town may still be arriving when a mission starts.
    this.skylineLeft = order.filter((b) => b.d < 900).length;
    const next = async (): Promise<void> => {
      const block = order.shift();
      if (!block) return;
      try { await one(block); } catch (error) {
        console.error('A part of the skyline did not come:', error);
        // Three times, a little later each. The start of the mission does not wait for it.
        if (!block.tries && block.d < 900) this.skylineLeft--;
        if ((block.tries = (block.tries ?? 0) + 1) < 3) { await new Promise((r) => setTimeout(r, 4000)); order.push(block); }
      }
      return next();
    };
    const one = async (block: (typeof order)[number]): Promise<void> => {
      if (block.d >= 900 && this.ctx.assets.afterStart) await this.ctx.assets.afterStart;
      const { list } = block, origin: Vec3 = [list[0].min[0], 0, list[0].min[2]].map(Math.round) as Vec3;
      const path = skyPath(skyBlock(list[0].name));
      if (this.ctx.assets.has?.(path)) {
        this.addSkyline(this.show(await readSky(await this.ctx.assets.buffer(path)), true), list);
        if (block.d < 900 && !block.tries) this.skylineLeft--;
        return;
      }
      const [tiles, heroes] = await Promise.all([Promise.all(list.map(async (t): Promise<[string, ArrayBuffer]> => [t.name, await this.ctx.assets.buffer(tilePath(t.name))])), this.heroFiles(list.flatMap((t) => t.ids))]);
      const made = await this.build({ kind: 'far', tiles, heroes, origin });
      if (made) this.addSkyline(this.show(made, true), list);
      if (block.d < 900 && !block.tries) this.skylineLeft--;
    };
    await Promise.all([next(), next()]);
  }

  private addSkyline(piece: Piece, tiles: Tile[]) {
    const skyline = { piece, tiles };
    for (const t of tiles) t.skyline = skyline;
    this.changedSky.add(skyline);
  }

  private mesh(data: Sent, origin: Vec3, lane: Lane): ArenaPiece | null {
    for (const [v, text] of data.signs) { const row = this.materials.signs.take(text); for (let i = 0; i < 4; i++) data.info[(v + i) * 4 + 3] = row; }
    const { position, normal, uv, tint, info, slots, index } = data;
    // Only the skyline is immutable. Near and middle panel indices must
    // remain addressable when a wall comes down.
    const facing = (lane === this.lanes.skyFading || lane === this.lanes.skyGlassFading) && lane.options.material.side === THREE.FrontSide
      ? skyFacing(this.ctx.camera, origin, position, index) : undefined;
    const piece = this.arena.add(lane, { position, normal, uv, tint, info, slot: slots, index }, { x: origin[0], y: origin[1], z: origin[2] }, true);
    if (piece) {
      const trim = detailRange(this.ctx.camera, this.materials.states.data, slots, index);
      piece.trim = facing ? facing(trim) : trim;
    }
    if (piece && lane.options.casts) this.changed.union(this.arena.bounds(piece));
    return piece;
  }
  private show(made: Omit<Built, 'ask'>, far = false): Piece {
    const { lanes } = this, all = [made.solid, made.glass, made.inside].filter((d) => d !== null);
    return {
      far, rooms: !!made.inside, signs: all.flatMap((d) => d.signs.map(([, text]) => text)),
      solid: this.mesh(made.solid, made.origin, far ? lanes.skyFading : lanes.solidFading), glass: this.mesh(made.glass, made.origin, far ? lanes.skyGlassFading : lanes.glassFading), inside: made.inside && this.mesh(made.inside, made.origin, lanes.inside),
      ranges: [made.solid.ranges, made.glass.ranges, made.inside?.ranges], parts: [made.solid.parts, made.glass.parts],
    };
  }
  private drop(piece: Piece | null) {
    if (!piece) return;
    for (const text of piece.signs) this.materials.signs.release(text);
    for (const m of [piece.solid, piece.glass, piece.inside]) this.arena.remove(m);
  }

  /** A file that does not come, or a worker that cannot build it, is asked again after a while: neither at once in every picture nor never. */
  private late(job: Promise<void>, who: { asked: boolean }) {
    return job.catch((error) => { console.error('A part of town did not come, it is asked again:', error); setTimeout(() => { who.asked = false; }, 5000); });
  }
  // A group of worker replies can otherwise install three tiles in one frame.
  private readonly midReady: (() => void)[] = [];
  private async loadMid(t: Tile) {
    t.asked = true; t.stale = 0;
    const [data, heroes] = await Promise.all([this.ctx.assets.buffer(tilePath(t.name)), this.heroFiles(t.ids, this.lane(t.name))]);
    const made = await this.build({ kind: 'mid', tile: t.name, data, heroes, origin: [t.min[0], t.min[1], t.min[2]].map(Math.round) as Vec3, gone: t.ids.flatMap((id): [number, number[]][] => { const gone = this.gone(id); return gone.length ? [[id, gone]] : []; }), army: t.ids.flatMap((id): [number, Dress][] => { const a = this.army.get(id); return a ? [[id, a]] : []; }) }, this.lane(t.name));
    // Whatever broke while the worker was busy is not in its answer.
    if (made) {
      if (render.playing) await new Promise<void>(resolve => this.midReady.push(resolve));
      this.drop(t.piece); t.piece = this.show(made);
      for (const id of t.ids) this.blankFar(t, id, this.gone(id));
    } else throw new Error(`Tile ${t.name} was not built`);
    t.asked = false;
  }
  private async loadNear(id: number, spot: Spot, around: Vec3 | null) {
    spot.asked = true; spot.stale = false; spot.around = around;
    const { tile } = this.index.buildings[id];
    const rooms = id === this.craneHouse ? [] : around || spot.holes.length ? [...(around ? [{ at: around, radius: 20 }] : []), ...spot.holes.map((at) => ({ at, radius: 8 }))] : null;
    const body = { kind: 'near', low: this.ctx.tier === 'low', tile, data: null, precut: this.bed && !this.cut.has(id) ? this.ctx.tier : undefined, heroes: await this.heroFiles([id], this.lane(tile), !!rooms), id, around: rooms, broken: this.gone(id), army: this.army.get(id) } satisfies Ask;
    const made = await this.build(body, this.lane(tile)) ?? await this.build({ ...body, heroes: await this.heroFiles([id], this.lane(tile)), data: await this.ctx.assets.buffer(tilePath(tile)) }, this.lane(tile));
    if (!made) throw new Error(`Building ${id} was not built`);
    if (made.cuts?.length && this.ctx.level) {
      const world = this.ctx.level.world, base = world.panelBase(id);
      if (base !== undefined) for (const cut of made.cuts) {
        const wall = new StoneWall(id, cut, world.boxes[base + cut.panel].panel, this.materials.solid);
        this.walls.set(id * 65536 + cut.panel, wall);
        this.ctx.scene.add(wall.mesh);
        prepared(this.ctx, id, cut.panel);
      }
      this.cut.add(id);
    }
    if (this.spots.get(id) === spot) { this.drop(spot.piece); spot.piece = this.show(made); this.blank(spot, this.gone(id)); }
    spot.asked = false;
  }

  /** Removes panels at once by emptying their triangles, before the worker has the finished wound ready. */
  private blank(spot: Spot, panels: readonly number[]) {
    const { piece } = spot;
    if (!piece) return;
    [piece.solid, piece.glass, piece.inside].forEach((m, i) => { const ranges = piece.ranges[i]; if (m && ranges) for (const p of panels) this.arena.blank(m, ranges[p * 2], ranges[p * 2 + 1]); });
  }

  /** The same for the middle level, which is what stands there from about 50 to 100 m on, depending on the tier. */
  private blankFar(t: Tile | undefined, id: number, panels: readonly number[]) {
    const { piece } = t ?? {};
    if (!piece || !panels.length) return;
    [piece.solid, piece.glass].forEach((m, i) => { const ranges = piece.parts[i]?.get(id); if (m && ranges) for (const p of panels) this.arena.blank(m, ranges[p * 2], ranges[p * 2 + 1]); });
  }

  update(dt: number, ctx: ClientContext) {
    const eye = ctx.camera.position, { near, mid } = RANGE[ctx.tier], { states } = this.materials, hour = ctx.environment.hour;
    this.materials.night.value = THREE.MathUtils.smoothstep(Math.abs(hour - 12.4), 4.6, 6);
    this.midReady.shift()?.();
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
      if (use && this.midReady.length < 3 && !t.asked && (!t.piece || t.stale > 1.5)) wanted.push({ d: d + 20, run: () => void this.late(this.loadMid(t), t) });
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
          // A landmark supplies its entire interior in one mesh. Update the
          // ready position without uploading it again at each grid crossing.
          // Keep the exit margin unless the interior must stay after a breach.
          if (b.hero && spot.piece?.rooms && (inside || id === this.craneHouse || spot.holes.length)) spot.around = inside;
          const moved = inside ? !spot.around || inside.some((v, i) => v !== spot!.around![i]) : spot.around !== null && e > INSIDE * 2;
          if (!spot.asked && (!spot.piece || spot.stale || moved)) { const s = spot; wanted.push({ d: spot.stale ? -1 : e, run: () => void this.late(this.loadNear(id, s, inside), s) }); }
          if (spot.piece && spot.fade < 1) { spot.fade = Math.min(1, spot.fade + dt / FADE); states.set(id, 0, spot.fade); }
        } else if (spot && e > near + 8) this.leave(id, dt);
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    for (const w of wanted) { if (budget-- <= 0) break; w.run(); }
    if (this.bed) { this.bed.clock = drawnAt(ctx, this.bed.course); this.bed.gone = (ctx.snapshot?.course ?? this.bed.course.state).gone; }
    if (this.bed) for (const wall of this.falling) {
      if (!wall.update(this.bed.clock, ctx, (at, drift) => this.debris.stoneDust(at, drift))) this.falling.delete(wall);
    }
    // The moving pieces stay put throughout this picture's rubble probes.
    if (this.bed && this.debris.moving) this.bed.course.sampleTops(() => this.debris.update(dt));
    else this.debris.update(dt);
    this.swapMaterials(); this.arena.update();
    if (!this.changed.isEmpty()) { render.staticChanged(this.changed.clone()); this.changed.makeEmpty(); }
  }
  private leave(id: number, dt: number) {
    const spot = this.spots.get(id)!;
    spot.fade = Math.max(0, spot.fade - dt / FADE);
    this.materials.states.set(id, 0, spot.fade);
    if (spot.fade > 0 || spot.asked || id === this.craneHouse) return;
    this.drop(spot.piece); spot.piece = null;
    if (!spot.broken.size && !spot.pending?.size) this.spots.delete(id);
  }
  /** Dissolving costs early depth rejection, so only pieces in transition use that material. */
  private swapMaterials() {
    const { lanes, arena } = this, set = (p: Piece, fading: boolean) => {
      arena.move(p.solid, p.far ? fading ? lanes.skyFading : lanes.sky : fading ? lanes.solidFading : lanes.solid);
      arena.move(p.glass, p.far ? fading ? lanes.skyGlassFading : lanes.skyGlass : fading ? lanes.glassFading : lanes.glass);
    };
    // Avoid a permanent fragment discard on every far building. At either
    // endpoint the vertex stage already hides the inactive detail level.
    for (const sky of this.changedSky) set(sky.piece, sky.tiles.some(t => t.fade > 0 && t.fade < 1));
    this.changedSky.clear();
    const eye = this.ctx.camera.position;
    for (const [id, s] of this.spots) if (s.piece) {
      set(s.piece, s.fade < 1);
      if (s.piece.inside) arena.move(s.piece.inside, BULBS[this.index.buildings[id].source]?.some(([x, y, z]) => Math.abs(eye.y - y) < 4 && Math.hypot(eye.x - x, eye.z - z) < 7) ? lanes.insideFading : lanes.inside);
    }
    for (const t of this.nearby) if (t.piece) set(t.piece, t.fade < 1 || t.ids.some((id) => { const f = this.spots.get(id)?.fade ?? 0; return f > 0 && f < 1; }));
  }

  /** Panels that must not be drawn: broken ones and those of hidden sets. */
  private gone(id: number): number[] { return [...new Set([...(this.spots.get(id)?.broken ?? []), ...(this.hidden.get(id) ?? []), ...(this.lent.get(id) ?? [])])]; }
  /** A landmark's middle mesh consists only of the indexed panels.
   * Blanking their ranges already removes them. Restoring a panel or
   * changing a generated facade still requires rebuilding the tile. */
  private touch(id: number, removed = false) {
    const b = this.index.buildings[id], spot = this.spots.get(id), tile = this.tiles.get(b.tile);
    const blanked = removed && b.hero;
    if (spot && (!blanked || !spot.piece?.rooms || spot.asked)) spot.stale = true;
    if (tile && !blanked) tile.stale ||= 0.001;
    this.changed.union(new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max)));
  }

  set(slug: string, set: string, shown: boolean) {
    const id = heroId(this.index, slug), panels = setPanels(this.index, slug, set), hidden = this.hidden.get(id) ?? new Set<number>();
    for (const p of panels) if (shown) hidden.delete(p); else hidden.add(p);
    this.hidden.set(id, hidden);
    const broken = this.spots.get(id)?.broken;
    if (this.ctx.level) placePanels(this.ctx.level.world, id, panels.filter((p) => !broken?.has(p)), shown);
    const spot = this.spots.get(id);
    if (spot && !shown) this.blank(spot, panels);
    if (!shown) this.blankFar(this.tiles.get(this.index.buildings[id].tile), id, panels);
    this.touch(id);
  }
  get moving() { return this.materials.moving; }
  get glass() { return this.materials.glass; }
  async part(id: number, panels: readonly number[]): Promise<Part | null> {
    const b = this.index.buildings[id];
    if (!b?.panels || !panels.length) return null;
    const { tile } = b, lane = this.lane(tile), wanted = new Set(panels), others: number[] = [];
    for (let p = 0; p < b.panels; p++) if (!wanted.has(p)) others.push(p);
    const middle = [0, 1, 2].map((n) => (b.min[n] + b.max[n]) / 2) as Vec3, radius = Math.hypot(...b.max.map((v, n) => v - b.min[n]));
    const data = () => this.ctx.assets.buffer(tilePath(tile));
    const near = { kind: 'near', low: this.ctx.tier === 'low', tile, id, around: [{ at: middle, radius }], broken: others, army: this.army.get(id) } satisfies Partial<Ask>;
    const made = await this.build({ ...near, data: await data(), heroes: await this.heroFiles([id], lane, true) }, lane);
    const list = await this.ask({ kind: 'panels', tile, id, panels: [...panels], data: await data() }, lane);
    if (!made) return null;
    const out: Part = { solid: [], glass: [], slots: [], specs: list && 'specs' in list ? list.specs : [] };
    for (const [sent, into] of [[made.solid, out.solid], [made.inside, out.solid], [made.glass, out.glass]] as const) {
      if (!sent?.index.length) continue;
      for (const [v, text] of sent.signs) { const row = this.materials.signs.take(text); for (let i = 0; i < 4; i++) sent.info[(v + i) * 4 + 3] = row; }
      for (let v = 0; v < sent.position.length; v++) sent.position[v] += made.origin[v % 3];
      if (into === out.glass) { for (let v = 1; v < sent.slots.length; v += 2) sent.slots[v] = 3; out.slots.push(sent.slots); }
      into.push(sent);
    }
    return out;
  }
  lend(id: number, panels: readonly number[], away: boolean) {
    const lent = this.lent.get(id) ?? new Set<number>();
    for (const p of panels) if (away) lent.add(p); else lent.delete(p);
    this.lent.set(id, lent);
    const spot = this.spots.get(id);
    // Whoever stands outside now looks into the rooms behind.
    const world = this.ctx.level?.world, base = world?.panelBase(id);
    if (spot && !away && !spot.broken.size) spot.holes.length = 0;
    if (spot && away && world && base !== undefined) for (const p of panels) { const c = world.boxes[base + p].panel.center; if (spot.holes.length < 8 && !spot.holes.some((h) => Math.hypot(h[0] - c[0], h[1] - c[1], h[2] - c[2]) < 6)) spot.holes.push([...c]); }
    if (away) { if (spot) this.blank(spot, panels); this.blankFar(this.tiles.get(this.index.buildings[id].tile), id, panels); }
    this.touch(id, away);
  }
  rubble(specs: PanelSpec[], seed: number, push: Vec3, dusty = true) { this.debris.spawn(specs, seed, push, null, dusty, true); }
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
    this.falling.clear();
    for (const wall of this.walls.values()) wall.reset();
    for (const [id, spot] of this.spots) {
      spot.pending = undefined; // Also invalidate worker replies from before the checkpoint.
      if (spot.broken.size) { spot.broken.clear(); spot.holes.length = 0; this.touch(id); }
    }
    for (const [key, panels] of Object.entries(broken)) {
      const id = Number(key);
      // A mission's own doors and barriers are not in the city index, and are drawn elsewhere.
      if (!this.index.buildings[id]?.panels) continue;
      const spot = this.spots.get(id) ?? this.spots.set(id, { holes: [], piece: null, asked: false, around: null, broken: new Set(), stale: true, fade: 0 }).get(id)!;
      for (const p of panels) spot.broken.add(p);
      this.touch(id);
    }
  }

  // The spreader tears through the porch cover when it takes out the arches.
  // Only this roof loses its supports to the same blow. Keep the normal
  // countdown for other collapses, even at the same building.
  private porch(e: Extract<SimEvent, { type: 'collapseWarning' }>, hits: Map<SimEvent, Strike>) {
    if (e.building !== this.craneHouse || e.panels.length !== 1 || !this.bed) return;
    const world = this.ctx.level?.world, base = world?.panelBase(e.building);
    const roof = base === undefined ? undefined : world?.boxes[base + e.panels[0]]?.panel;
    if (roof?.kind !== 'roof' || roof.build !== 'slab') return;
    const course = this.bed.course, load = course.piece('load'), deck = course.def.pieces?.[load]?.blocks[0];
    if (!deck) return;
    for (const [event, hit] of hits) {
      if (event.type !== 'panelBreak' || event.building !== e.building || !roof.supports.includes(event.panel)) continue;
      const delay = Math.max(0, (hit.tick - drawnAt(this.ctx, course)) / TICK_RATE);
      return { roof, deck, delay, stop: course.poseAt(load, hit.tick + TICK_RATE) };
    }
  }

  /** Asks what broke, then lets the pieces go. */
  private async shatter(id: number, spot: Spot, panels: number[], e: Extract<SimEvent, { type: 'panelBreak' | 'collapse' | 'collapseWarning' }>, hit?: Strike, porch?: ReturnType<Buildings['porch']>) {
    // Keep the panel in both levels (including rebuilds) until its replacement is actually drawn.
    const pending = spot.pending!, { tile } = this.index.buildings[id];
    const reveal = (i: number) => {
      const p = panels[i];
      if (pending !== spot.pending || !pending.delete(p)) return;
      spot.broken.add(p);
      this.blank(spot, [p]);
      this.blankFar(this.tiles.get(tile), id, [p]);
      this.touch(id, true);
    };
    if (e.type === 'collapseWarning') {
      if (porch) this.debris.porch(porch.roof, porch.deck, porch.stop, e.seed, porch.delay, () => reveal(0));
      return;
    }
    const breach = id === this.craneHouse && e.type === 'panelBreak' && e.impulse[1] === -10 && !e.impulse[0] && !e.impulse[2];
    const body = { kind: 'panels', tile, data: null, id, panels, breachSeed: breach ? e.seed : undefined } satisfies Ask;
    const wall = hit?.seam !== undefined && this.walls.get(id * 65536 + panels[0]);
    if (hit && wall) {
      if (spot.holes.length < 8) spot.holes.push(hit.at);
      wall.start(hit, () => {
        reveal(0);
        if (hit.seam !== undefined) {
          this.debris.seam(hit.at, hit.seam);
          hit.seam = undefined;
        }
      }, this.ctx, this.debris.keep);
      this.falling.add(wall);
      return;
    }
    let reply = await this.ask(body, this.lane(tile));
    if (reply && 'missing' in reply) reply = await this.ask({ ...body, data: await this.ctx.assets.buffer(tilePath(tile)) }, this.lane(tile));
    if (pending !== spot.pending) return;
    if (!reply || !('specs' in reply) || !reply.specs.length) {
      panels.forEach((_, i) => reveal(i));
      return;
    }
    const specs: PanelSpec[] = reply.specs;
    for (const s of specs) if (spot.holes.length < 8 && !spot.holes.some((h) => Math.hypot(h[0] - s.center[0], h[1] - s.center[1], h[2] - s.center[2]) < 6)) spot.holes.push(s.center);
    this.debris.spawn(specs, e.seed, e.type === 'panelBreak' ? e.impulse : [0, -1, 0], e.type === 'panelBreak' ? e.point : null, !breach, false, reveal, reply.chunks);
  }

  events(events: SimEvent[]) {
    const hits = strikes(events, this.ctx);
    for (const e of events) {
      if (e.type !== 'panelBreak' && e.type !== 'collapse' && e.type !== 'collapseWarning' && e.type !== 'walls') continue;
      const porch = e.type === 'collapseWarning' ? this.porch(e, hits) : undefined;
      if (e.type === 'collapseWarning' && !porch) continue;
      const id = e.building, panels = e.type === 'panelBreak' ? [e.panel] : e.type === 'walls' ? e.gone : e.panels;
      if (!this.index.buildings[id]?.panels) continue;
      let spot = this.spots.get(id);
      if (!spot) this.spots.set(id, (spot = { holes: [], piece: null, asked: false, around: null, broken: new Set(), stale: false, fade: 0 }));
      // State synchronisation, including openings present at mission start.
      // Only a break during play needs the fracture worker and debris.
      if (e.type === 'walls') {
        for (const p of e.back) { spot.pending?.delete(p); spot.broken.delete(p); }
        for (const p of e.gone) { spot.pending?.delete(p); spot.broken.add(p); }
        this.blank(spot, e.gone);
        this.blankFar(this.tiles.get(this.index.buildings[id].tile), id, e.gone);
        this.touch(id, !e.back.length);
        continue;
      }
      const pending = spot.pending ??= new Set<number>();
      const fresh = panels.filter((p) => !spot.broken.has(p) && !pending.has(p));
      if (!fresh.length) continue;
      for (const p of fresh) pending.add(p);
      void this.shatter(id, spot, fresh, e, hits.get(e), porch);
    }
  }
}

export function create(): ClientModule { return new Buildings(); }

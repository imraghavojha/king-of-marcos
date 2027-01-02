import { manned } from '../shared/solid.ts';
import { STEP } from '../shared/over.ts';
import { SET_ID } from '../shared/stage-set.ts';
import { inPool, poolLevel } from './pool.ts';
import type { ParkedChange, ParkedFile, ParkingArea } from '../shared/parked.ts';
import { Parking } from './parking.ts';
import { Trees, roundThings } from '../shared/trunks.ts';
import type { VehicleState } from '../shared/types.ts';
import { vehicleHeight, withinVehicle, type Motion } from '../shared/vehicle.ts';
import { onDeck } from './water.ts';
import { Driver } from '../physics/driver.ts';
import { Walker } from '../physics/walker.ts';
import { Columns, STRIDE } from './floors.ts';
import type { CompiledBuilding, Panel } from '../shared/city.ts';
import { faceCovers, panelCovers } from '../shared/city-load.ts';
import { isFlat } from '../shared/city.ts';
import type { HeightField } from '../shared/height.ts';
import type { MovementWorld } from '../shared/movement.ts';
import type { PlayerState, SimEvent, Vec3 } from '../shared/types.ts';
import type { Mission } from './mission.ts';

export interface Effects {
  events: SimEvent[];
  random(): number;
  crush(p: Panel, building?: number, panel?: number): void;
  warnFall?(building: number, panels: number[], position: Vec3, seed: number, staged?: boolean): void;
}
interface Box {
  owner: number;
  b: number;
  id: number;
  panel: Panel;
  base: number;
  c: number;
  s: number;
  cp: number;
  sp: number;
  above: number[];
  minY: number;
  maxY: number;
  /** A rail beside a flight of stairs: solid for bodies. */
  rail: boolean;
  /** Bars with air between them: sight and shots meet only the handrail. */
  open: boolean;
}
/** Thickness of a handrail, half of it. */
const HAND = 0.035;
/** Side of the cells rays are traced through, and numbers kept per box. */
const CELL = 4;
const cell = (x: number, z: number) => Math.floor(x / 8) + 65536 * Math.floor(z / 8);
const footCell = (x: number, z: number) => Math.floor(x * 0.5) + 65536 * Math.floor(z * 0.5);
const empty: number[] = [];
/** Lists that have stopped growing, as long as they are. An array that is filled one by one keeps room for sixteen more: with the 315,000 panels of mission 11 that was 80 MB of nothing. */
export const slim = (lists: Map<number, number[]>) => { for (const [k, list] of lists) lists.set(k, list.slice()); };
/** For all that carry nothing. Never written to. */
const NOTHING: number[] = [];
/** Life of a panel that a moving piece has taken along. Less than nothing, but not broken. */
export const TAKEN = -1;
/** What rests on others. Everything else hangs on them. */
const BUILT = new Set<Panel['kind']>(['floor', 'roof', 'wall', 'partition', 'column', 'parapet', 'stair']);
/** Health of a thin wall of which not even the studs are left. Under nought like TAKEN, but broken for everybody. */
const BARE = -0.5;
/** Kilograms from which a fall is announced, however few pieces it is. */
const HEAVY = 100;
/** And if the mission brings it down, which has told them in its own way. */
const STAGED = 800;

/** Static broad phase. Death only changes the HP mask, so restores need no spatial rebuild. */
export class World implements MovementWorld {
  boxes: Box[] = [];
  columns?: Columns;
  /** The map of a mission made of acts. It is told about everything that breaks or moves. */
  land?: import('./land.ts').Land;
  private changed(i: number) {
    this.columns?.invalidate(this, i);
    if (!this.land) return;
    this.land.columns.invalidate(this, i);
    this.markStale(i);
  }
  markStale(i: number) {
    const { panel: p, c, s, cp, sp } = this.boxes[i],
      depth = Math.abs(cp) * p.half[2] + Math.abs(sp) * p.half[1],
      rx = Math.abs(c) * p.half[0] + Math.abs(s) * depth + (p.furniture ? 1.5 : 0.4),
      rz = Math.abs(s) * p.half[0] + Math.abs(c) * depth + (p.furniture ? 1.5 : 0.4);
    this.stale.push([p.center[0] - rx, p.center[2] - rz, p.center[0] + rx, p.center[2] + rz]);
  }
  /** A thing of the stage comes or goes (stage-set.ts). Nobody hears it break, and nothing hangs on it. */
  setPanel(i: number, up: boolean) {
    this.hp[i] = up ? this.boxes[i].panel.health : 0;
    this.revision++;
    this.changed(i);
    this.staleThing(i);
  }
  /** The ground under all boxes of a thing of the stage. A cart is several, and they reach further than what a cupboard has standing on it. */
  staleThing(i: number) {
    if (this.land) for (const f of this.boxes[i].panel.furniture ?? []) {
      const r = Math.hypot(f.half[0], f.half[2], f.pitch ? f.half[1] : 0) + 0.4;
      this.stale.push([f.center[0] - r, f.center[2] - r, f.center[0] + r, f.center[2] + r]);
    }
  }
  /** Pieces of ground the map has to look at again. */
  stale: [number, number, number, number][] = [];
  hp: Float32Array;
  revision = 0;
  hiddenHp = new Map<number, number>();
  broken(i: number) {
    return this.hp[i] !== TAKEN && (this.hiddenHp.get(i) ?? this.hp[i]) <= 0;
  }
  /** By panel: the piece that takes it along, plus one. */
  private lent?: Uint8Array;
  /** And a second piece that may take it, whichever begins first: `from.shared`. */
  private shared = new Map<number, number>();
  /** Gives the world its moving ground, and finds the panels each piece takes from its building. */
  install(course: import('../shared/course.ts').Course) {
    this.course = course;
    course.def.pieces?.forEach((def, n) => {
      const list: number[] = (course.taken[n] = []),
        base = def.from && this.panelBase(def.from.building);
      // Isolated tests may leave the town out.
      if (!def.from || base === undefined) return;
      this.lent ??= new Uint8Array(this.boxes.length);
      for (let i = base; i < this.boxes.length && this.boxes[i].b === def.from.building && this.boxes[i].owner === i; i++) {
        const [x, y, z] = this.boxes[i].panel.center;
        if ((this.lent[i] && !def.from.shared) || !def.from.boxes.some(({ at, half, yaw = 0 }) => {
          const u = x - at[0], v = z - at[2], c = Math.cos(yaw), s = Math.sin(yaw);
          return Math.abs(u * c - v * s) <= half[0] && Math.abs(y - at[1]) <= half[1] && Math.abs(u * s + v * c) <= half[2];
        })) continue;
        // Keep the panel id for the renderer even when only the seats
        // come off and the original supporting floor stays in the map.
        if (!def.from.keepFloor) { if (this.lent[i]) this.shared.set(i, n); else this.lent[i] = n + 1; }
        list.push(i - base);
      }
      if (!list.length) throw new Error(`${def.id} takes no panel of building ${def.from.building}`);
    });
  }
  private standing(i: number) {
    if (!(this.hp[i] > 0)) return false;
    if (!this.lent?.[i]) return true;
    const other = this.shared.get(i);
    return !this.course!.begun(this.lent[i] - 1) && (other === undefined || !this.course!.begun(other));
  }
  /** The panels of piece n have left. Not broken: nobody hears it, and nothing that hung on them follows by itself. */
  take(n: number) {
    const base = this.panelBase(this.course!.def.pieces![n].from!.building);
    let any = false;
    if (base !== undefined)
      for (const id of this.course!.taken[n]) {
        const i = base + id;
        if (!(this.hp[i] > 0)) continue;
        this.hp[i] = TAKEN;
        this.pending.delete(i);
        this.changed(i);
        any = true;
      }
    if (any) this.revision++;
  }
  ground?: HeightField;
  /** 0 to 1: how wet the roads are. */
  rain = 0;
  ladders: Mission['ladders'];
  ladderState: number[] = [];
  private buckets = new Map<number, number[]>();
  private entries = new Map<number, number[]>();
  private feet = new Map<number, number[]>();
  private sills = new Map<number, number[]>();
  private decks = new Map<number, number[]>();
  private offsets = new Map<number, number>();
  private queue: number[] = [];
  private pending = new Set<number>();
  private navCache?: Float64Array;
  private navRevision = -1;
  /** Shared by all four fields. Reuse samples across moves, including at cell edges. */
  navBlocked(x: number, y: number, z: number, edge: boolean) {
    const cache = (this.navCache ??= new Float64Array(65536));
    if (this.navRevision !== this.revision) {
      cache.fill(0);
      this.navRevision = this.revision;
    }
    const ix = x * 2,
      iz = z * 2,
      i = (ix & 255) | ((iz & 255) << 8);
    const key = ix + iz * 65536 + (y + 65536) * 4294967296;
    if (cache[i] === key) return false;
    if (cache[i] === -key) return true;
    const ground = this.groundHeight(x, z, y + 0.5);
    const closed =
      this.blocked(x, ground, z, edge ? 0.26 : 0.33, 1.74, true) ||
      !!this.lot?.overlap(x, ground, z, edge ? 0.26 : 0.33, 1.74);
    cache[i] = closed ? -key : key;
    return closed;
  }
  private candidates: number[] = [];
  private seen = new Uint32Array(0);
  private stamp = 0;
  private tight = new Map<number, number[]>();
  /** Per box: centre x and z, squared reach seen from above, lowest and highest point, cosine and sine, half width,
   * depth of its top (-1 for walls that lean over), depth if it stands upright. Side by side, so that most can be passed over quickly. */
  bounds: Float64Array;
  distance = 0;
  normal: Vec3 = [0, 0, 0];
  constructor(buildings: readonly CompiledBuilding[] = [], ground?: HeightField, ladders?: Mission['ladders']) {
    this.ground = ground;
    this.ladders = ladders;
    for (const b of buildings) {
      const base = this.boxes.length;
      this.offsets.set(b.id, base);
      b.panels.forEach((p, id) => this.insertBox(p, b.id, base, id));
      b.panels.forEach((p, id) => {
        for (const j of p.supports) { const under = this.boxes[base + j]; if (!under) continue; if (under.above === NOTHING) under.above = [base + id]; else under.above.push(base + id); }
      });
    }
    // Keep all real panel indices stable. A child volume participates in
    // the same broad phase, but reads its owner's life and has no HP of its own.
    const panelCount = this.boxes.length;
    for (let i = 0; i < panelCount; i++) {
      const box = this.boxes[i],
        panel = box.panel;
      if (!panel.furniture) continue;
      for (const piece of panel.furniture) {
        this.insertBox(
          {
            ...piece,
            kind: piece.rail ? 'rail' : 'partition',
            furnishing: true,
            build: piece.rail ? 'railing' : piece.surface === 'metal' ? 'metalSheet' : 'woodPost',
            pitch: piece.pitch ?? 0,
            storey: panel.storey,
            health: Infinity,
            mass: 0,
            supports: [],
            need: 0,
            outline: null,
            opening: null,
          },
          box.b,
          box.base,
          box.id,
          piece.rail,
          piece.open,
        );
      }
    }
    for (const b of this.boxes) if (b.above.length > 1) b.above = b.above.slice();
    for (const lists of [this.feet, this.buckets, this.decks, this.entries, this.sills]) slim(lists);
    if (this.boxes.some((b) => b.panel.kind === 'stair' || b.panel.kind === 'floor')) this.columns = new Columns();
    this.hp = Float32Array.from(this.boxes, (b) => b.panel.health);
    this.bounds = new Float64Array(this.boxes.length * STRIDE);
    this.boxes.forEach(({ panel: p, c, s, cp, sp, minY, maxY }, i) => {
      const depth = Math.abs(cp) * p.half[2] + Math.abs(sp) * p.half[1],
        [x, , z] = p.center;
      this.bounds.set(
        // prettier-ignore
        [x, z, p.half[0] ** 2 + depth ** 2 + 1e-4, minY, maxY, c, s, p.half[0], cp < 0.1 ? -1 : depth + 0.03, sp === 0 ? p.half[2] : Infinity],
        i * STRIDE,
      );
      // For rays every box goes only into the cells it really touches.
      const u = Math.abs(c) * p.half[0] + Math.abs(s) * depth + 0.01,
        v = Math.abs(s) * p.half[0] + Math.abs(c) * depth + 0.01;
      for (let a = Math.floor((x - u) / CELL); a <= Math.floor((x + u) / CELL); a++)
        for (let b = Math.floor((z - v) / CELL); b <= Math.floor((z + v) / CELL); b++) {
          const key = a + b * 65536,
            list = this.tight.get(key);
          if (list) list.push(i);
          else this.tight.set(key, [i]);
        }
    });
    slim(this.tight);
  }
  active(i: number) {
    return this.standing(this.boxes[i].owner);
  }
  private insertBox(p: Panel, building: number, base: number, id: number, rail = false, open = false) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      cp = Math.cos(p.pitch),
      sp = Math.sin(p.pitch);
    const vertical = (rail ? p.half[1] / cp : Math.abs(cp) * p.half[1]) + Math.abs(sp) * p.half[2];
    const i =
      this.boxes.push({
        b: building,
        owner: base + id,
        id,
        panel: p,
        base,
        c,
        s,
        cp,
        sp,
        above: NOTHING,
        minY: p.center[1] - vertical,
        maxY: p.center[1] + vertical,
        rail,
        open,
      }) - 1;
    const [x, , z] = p.center,
      [w, h, d] = p.half;
    const depth = Math.abs(cp) * d + Math.abs(sp) * h;
    const dx = Math.abs(c) * w + Math.abs(s) * depth + 2,
      dz = Math.abs(s) * w + Math.abs(c) * depth + 2;
    // Walking and nav probes need neither ray padding nor an entire
    // street block. Expand by a rotated .4 m capsule on both axes.
    const rx = dx - 1.4,
      rz = dz - 1.4;
    for (let u = Math.floor((x - rx) / 2); u <= Math.floor((x + rx) / 2); u++)
      for (let v = Math.floor((z - rz) / 2); v <= Math.floor((z + rz) / 2); v++) {
        const key = u + v * 65536;
        let list = this.feet.get(key);
        if (!list) this.feet.set(key, (list = []));
        list.push(i);
        // The second floor pass needs only openings tall enough to stand in.
        // Preserve the same cell padding and panel order as the full foot list.
        if (p.kind === 'wall' && p.opening && p.opening[3] - p.opening[1] >= 1.75) {
          const sills = this.sills.get(key);
          if (sills) sills.push(i);
          else this.sills.set(key, [i]);
        }
        // Keep the climb query cheap for crowds under tall buildings.
        if (p.kind === 'floor' && p.pitch === 0 && h >= 0.35 && w <= 1.6 && d <= 1.6) {
          let deck = this.decks.get(key);
          if (!deck) this.decks.set(key, (deck = []));
          deck.push(i);
        }
      }
    for (let u = Math.floor((x - dx) / 8); u <= Math.floor((x + dx) / 8); u++)
      for (let v = Math.floor((z - dz) / 8); v <= Math.floor((z + dz) / 8); v++) {
        const key = u + v * 65536;
        // Low door sills often meet a lowered terrain cut at the
        // outside wall. Blend the last stride up to the surveyed sill.
        if (
          p.opening &&
          p.opening[1] + p.half[1] < 0.35 &&
          p.opening[3] - p.opening[1] > 1.8 &&
          p.opening[2] - p.opening[0] > 1.05
        ) {
          let doors = this.entries.get(key);
          if (!doors) this.entries.set(key, (doors = []));
          doors.push(i);
        }
        let list = this.buckets.get(key);
        if (!list) this.buckets.set(key, (list = []));
        list.push(i);
      }
  }
  /** Pieces that move, lips and lines. Only in missions that have some. */
  course?: import('../shared/course.ts').Course;
  lot?: Parking;
  installParked(file: ParkedFile | null, mission: ParkingArea) {
    const lot = new Parking(file, mission, this);
    this.lot = lot.bodies.size ? lot : undefined;
    this.revision++;
  }
  syncParked(changes: readonly ParkedChange[]) {
    this.lot?.sync(changes);
  }
  /** Every tree of the town, and every post in its streets. Solid as long as it stands. */
  trees?: Trees;
  /** `ghosts`: trunks that have no body in this mission (ghost-trunks.ts). */
  installTrees(file: ArrayBufferLike, props?: ArrayBufferLike, ghosts: readonly number[] = [], gone?: Mission['felled']) {
    const trees = (this.trees = new Trees(roundThings(file, props), gone));
    trees.onFell = () => this.syncTrees(trees.felled);
    for (const id of ghosts) this.trees.ghosts.add(id);
    this.revision++;
  }
  /** Exactly these stems lie. The map looks again at the places that have changed. */
  syncTrees(felled: number[]) {
    const t = this.trees;
    if (!t) return;
    const changed = t.sync(felled);
    if (!changed.length) return;
    this.revision++;
    for (const i of changed) {
      const x = t.data[i * 6], z = t.data[i * 6 + 2], r = t.data[i * 6 + 3] + 0.4 + t.leans;
      this.columns?.forget(this, x, z, r);
      if (this.land) { this.land.columns.forget(this, x, z, r); this.stale.push([x - r, z - r, x + r, z + r]); }
    }
  }
  parkedAt(x: number, y: number, z: number, r: number) {
    return this.lot?.overlap(x, y, z, r, 1.5)?.home.id ?? -1;
  }
  private walker?: Walker;
  /** What a player walks on: the engine's town around him, as it is at this tick. */
  walk(p: PlayerState) { return (this.walker ??= new Walker(this)).at(p); }
  /** The shortest way out of whatever he is in, cars with somebody at the wheel included. Null: there is none, he is wedged. */
  clear(p: PlayerState, r: number, h: number) { return (this.walker ??= new Walker(this)).clear(p, r, h); }
  private driver?: Driver;
  /** One step of the body of a vehicle, past everything that is solid. */
  drive(v: VehicleState, at: Motion, mass: number, inertia: number, ahead = 0, strikes?: (panels: readonly number[], stems: readonly number[]) => boolean) {
    return (this.driver ??= new Driver((this.walker ??= new Walker(this)).space)).go(v, at, mass, inertia, ahead, strikes);
  }
  /** One tick of a parked car that has been run into. */
  coast(id: number, v: [number, number, number]) {
    return (this.driver ??= new Driver((this.walker ??= new Walker(this)).space)).coast(id, v);
  }
  /** After a restart it is loaded anew, so that the same save always goes on in the same way. */
  rest() { this.walker?.free(); this.walker = this.driver = undefined; }
  boats?: readonly VehicleState[];
  steerCrew?: boolean;
  crew?: MovementWorld['crew'];
  people?: MovementWorld['people'];
  soldiers?: MovementWorld['soldiers'];
  deckAt(x: number, y: number, z: number) {
    if (this.boats)
      for (const v of this.boats) {
        if (
          v.kind === 'glassBoat' &&
          v.health &&
          y >= v.position[1] - 0.12 &&
          y <= v.position[1] + 0.54 &&
          onDeck(v, x, z)
        )
          return v.id;
      }
    return -1;
  }
  deckHeight(id: number) {
    return (this.boats?.[id]?.position[1] ?? -Infinity) + 0.45;
  }
  overDeck(id: number, x: number, z: number) {
    const v = this.boats?.[id];
    return !!v && v.health > 0 && onDeck(v, x, z);
  }
  deckSpeed(id: number) {
    return this.boats?.[id]?.velocity;
  }
  wavePush(x: number, y: number, z: number) {
    return this.ground?.wavePush(x, y, z) ?? 0;
  }
  waterHeight(x: number, z: number) {
    return inPool(x, z) ? poolLevel : (this.ground?.waterLevel(x, z) ?? -Infinity);
  }
  swimDepth(x: number, z: number) {
    // The level portion is 1.10 m deep. The sloping beach stays walkable.
    return inPool(x, z) ? 1.05 : 1.35;
  }
  ladder(x: number, y: number, z: number) {
    return !!this.ladderAt(x, y, z);
  }
  ladderAt(x: number, y: number, z: number) {
    if (this.ladders)
      for (let i = 0; i < this.ladders.length; i++) {
        if (this.ladderState[i]) continue;
        const l = this.ladders[i];
        const f = l.foot;
        if (y >= f[1] - 0.2 && y < f[1] + l.height && (x - f[0]) ** 2 + (z - f[2]) ** 2 < 0.36) return l;
      }
    return undefined;
  }
  surfaceBelow(x: number, y: number, z: number) {
    if (this.course && this.course.top(x, z, y + 0.1) > y - 0.1) return this.course.surface;
    const hit = this.boxes.length ? this.ray(x, y + 0.3, z, 0, -1, 0, 0.6) : -1;
    return hit >= 0 ? this.boxes[hit].panel.surface : this.ground?.surfaceAt(x, z, y + 0.4);
  }
  vehicleTop(x: number, z: number, limit: number, radius = 0) {
    let h = -Infinity;
    if (this.boats)
      for (const v of this.boats) {
        const top = v.position[1] + vehicleHeight[v.kind];
        // Nobody climbs onto an animal as onto a wall: he did, from every side, stood on its back and jumped off beyond it (mission 10).
        if (v.kind !== 'horse' && v.held === undefined && !manned(v) && top <= limit && top > h && withinVehicle(v, x, z, radius)) h = top;
      }
    return h;
  }
  underfoot(x: number, z: number) {
    return this.feet.get(footCell(x, z)) ?? empty;
  }
  nearby(x: number, z: number) {
    return this.buckets.get(cell(x, z)) ?? empty;
  }
  /** Borrowed list of candidate panels, deduplicated even across bucket seams. */
  around(x: number, z: number, r: number) {
    if (this.seen.length !== this.boxes.length) this.seen = new Uint32Array(this.boxes.length);
    if (++this.stamp > 0xffffffff) {
      this.stamp = 1;
      this.seen.fill(0);
    }
    const result = this.candidates;
    result.length = 0;
    for (let u = Math.floor((x - r) / 8); u <= Math.floor((x + r) / 8); u++)
      for (let v = Math.floor((z - r) / 8); v <= Math.floor((z + r) / 8); v++) {
        const list = this.buckets.get(u + 65536 * v);
        if (list)
          for (const i of list)
            if (this.seen[i] !== this.stamp) {
              this.seen[i] = this.stamp;
              result.push(i);
            }
      }
    return result;
  }
  /** First terrain crossing. Panels use a separate, exact slab test. */
  terrainRay(o: Vec3, d: Vec3, end: number) {
    const g = this.ground;
    if (!g) return d[1] < 0 && o[1] >= 0 ? -o[1] / d[1] : Infinity;
    for (let t = 0; t <= end + 1; t++) {
      const far = Math.min(t, end);
      if (o[1] + d[1] * far <= g.terrainHeight(o[0] + d[0] * far, o[2] + d[2] * far)) {
        if (
          this.columns &&
          this.groundHeight(o[0] + d[0] * far, o[2] + d[2] * far, o[1] + d[1] * far) < o[1] + d[1] * far - 0.03
        )
          continue;
        let lo = Math.max(0, far - 1),
          hi = far;
        for (let j = 0; j < 6; j++) {
          const mid = (lo + hi) * 0.5;
          if (o[1] + d[1] * mid < g.terrainHeight(o[0] + d[0] * mid, o[2] + d[2] * mid)) hi = mid;
          else lo = mid;
        }
        return hi;
      }
    }
    return Infinity;
  }
  private climbPoint: Vec3 = [0, 0, 0];
  /** A missing square of a raised deck leaves four possible handholds.
   * Check the current collision mask for support and headroom. The returned
   * vector is scratch space and must be copied before the next lookup. */
  climbExit(x: number, y: number, z: number, dx: number, dz: number) {
    if (!this.decks.size) return;
    const list = this.decks.get(Math.floor(x / 2) + 65536 * Math.floor(z / 2));
    if (!list) return;
    let best = -Infinity;
    for (const i of list) {
      if (this.standing(i) || this.hiddenHp.has(i)) continue;
      const { panel: p, c, s } = this.boxes[i];
      const height = p.center[1] + p.half[1];
      if (height - y < 0.6 || height - y > 1.94) continue;
      const ux = (x - p.center[0]) * c - (z - p.center[2]) * s,
        uz = (x - p.center[0]) * s + (z - p.center[2]) * c;
      if (Math.abs(ux) > p.half[0] + 0.03 || Math.abs(uz) > p.half[2] + 0.03) continue;
      for (let j = 0; j < 4; j++) {
        const u = j < 2 ? (j === 0 ? 1 : -1) * c : (j === 2 ? 1 : -1) * s,
          v = j < 2 ? (j === 0 ? -1 : 1) * s : (j === 2 ? 1 : -1) * c;
        const span = (j < 2 ? p.half[0] : p.half[2]) + 0.42 - (x - p.center[0]) * u - (z - p.center[2]) * v;
        const score = dx * u + dz * v - 0.2 * span;
        if (span > 1.95 || score <= best) continue;
        const X = x + u * span,
          Z = z + v * span,
          Y = this.groundHeight(X, Z, height + 0.16);
        if (Math.abs(Y - height) > 0.16 || this.blocked(X, Y, Z, 0.33, 1.75) || this.blocked(x, Y, z, 0.33, 1.75))
          continue;
        let clear = true;
        for (let k = 1; k < 6; k++)
          if (
            this.blocked(x + ((X - x) * k) / 6, Y, z + ((Z - z) * k) / 6, 0.31, 1.75) ||
            this.blocked(x, y + ((Y - y) * k) / 6, z, 0.31, 1.75)
          ) {
            clear = false;
            break;
          }
        if (!clear) continue;
        best = score;
        this.climbPoint[0] = X;
        this.climbPoint[1] = Y;
        this.climbPoint[2] = Z;
      }
    }
    if (best !== -Infinity) return this.climbPoint;
  }
  missingRoof(x: number, y: number, z: number) {
    for (const i of this.underfoot(x, z)) {
      if (this.standing(i)) continue;
      const { panel: p, c, s, cp, sp } = this.boxes[i];
      if (p.kind !== 'roof' || cp < 0.1) continue;
      const dx = x - p.center[0],
        dz = z - p.center[2],
        v = dx * s + dz * c,
        dy = (p.half[1] - v * sp) / cp;
      if (Math.abs(y - p.center[1] - dy) < 0.75 && panelCovers(p, dx * c - dz * s, v * cp - dy * sp)) return true;
    }
    return false;
  }
  threshold(x: number, z: number, ground: number) {
    const list = this.entries.get(cell(x, z));
    if (!list) return ground;
    for (const i of list) {
      if (!this.standing(i)) continue;
      const { panel: p, c, s } = this.boxes[i],
        hole = p.opening!,
        sill = p.center[1] + hole[1];
      const rise = sill - ground;
      if (rise <= 0 || rise > 1.04) continue;
      const dx = x - p.center[0],
        dz = z - p.center[2],
        side = dx * c - dz * s;
      if (side < hole[0] || side > hole[2]) continue;
      const gap = Math.abs(dx * s + dz * c) - p.half[2] - 0.36;
      if (gap < 1.28) ground = Math.max(ground, sill - (rise * Math.max(0, gap)) / 1.28);
    }
    return ground;
  }
  /** Every board is a centimetre longer here than it is: between two of them there may be a gap of two millimetres, and no foot fits into that. */
  groundHeight(x: number, z: number, maxY = Infinity, sceneryOnly = false, sillReach = 0.4, without = -1) {
    const { bounds } = this;
    let best = -Infinity,
      interior = -Infinity;
    const list = this.underfoot(x, z);
    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      const o = i * STRIDE;
      if (bounds[o + 3] > maxY + 0.01 || bounds[o + 4] < interior - 0.01) continue;
      const du = x - bounds[o],
        dv = z - bounds[o + 1];
      if (
        Math.abs(du * bounds[o + 5] - dv * bounds[o + 6]) > bounds[o + 7] + 0.01 ||
        Math.abs(du * bounds[o + 6] + dv * bounds[o + 5]) > bounds[o + 8] + 0.01 ||
        !this.active(i)
      )
        continue;
      const { b, panel: p, c, s, cp, sp } = this.boxes[i];
      if (b === without) continue;
      const dx = x - p.center[0],
        dz = z - p.center[2],
        v = dx * s + dz * c;
      if (Math.abs(dx * c - dz * s) > p.half[0] + 0.01 || cp < 0.1) continue;
      const dy = (p.half[1] - v * sp) / cp;
      if (Math.abs(v * cp - dy * sp) > p.half[2] + 0.02) continue;
      if (isFlat(p.kind)) {
        const [a, , b] = p.half, u = dx * c - dz * s, w = v * cp - dy * sp;
        if (!panelCovers(p, u > a ? a : u < -a ? -a : u, w > b ? b : w < -b ? -b : w)) continue;
      }
      const top = p.center[1] + dy;
      if (top <= maxY && top > best) best = top;
      if (top <= maxY && (p.kind === 'floor' || p.kind === 'stair')) interior = Math.max(interior, top);
    }
    // A standing floor or stair replaces the survey. Do not sample the
    // terrain under every point of a falling body's contact grid indoors.
    let base = interior > -Infinity ? best : this.threshold(x, z, Math.max(this.ground?.heightAt(x, z, maxY - 0.4) ?? 0, best));
    // At the edge of a landing the centre may briefly be over the
    // lower floor while the leading boot is already on the door sill.
    if (interior > -Infinity && Number.isFinite(maxY) && maxY - base > 0.79) {
      const doors = this.entries.get(cell(x, z));
      if (doors) for (const i of doors) {
        const { panel: p, c, s } = this.boxes[i], hole = p.opening!, sill = p.center[1] + hole[1];
        if (sill - base > 1.2 || sill > maxY || maxY - sill > 0.45 || !this.standing(i)) continue;
        const dx = x - p.center[0], dz = z - p.center[2], side = dx * c - dz * s;
        if (side >= hole[0] && side <= hole[2] && Math.abs(dx * s + dz * c) <= p.half[2] + 0.2) base = sill;
      }
    }
    // A broken window still has a sill. Support a crossing until the
    // capsule clears the wall. Unlike a doorway, there is no ramp up to it.
    // It carries him however deep it is outside and wherever the floor ends: he used to come down inside the wall of an upper floor.
    if (list.length && Number.isFinite(maxY)) for (const i of this.sills.get(footCell(x, z)) ?? empty) {
      const { panel: p, c, s } = this.boxes[i], hole = p.opening!;
      const sill = p.center[1] + hole[1];
      if (sill <= base || sill > maxY || maxY - sill > 0.45 || !this.standing(i)) continue;
      const dx = x - p.center[0], dz = z - p.center[2], side = dx * c - dz * s;
      // Feet can straddle this edge. A point probe for penetration
      // needs the actual face, without the support past its edge.
      // A low one is a step up and down again, as thick as its wall.
      if (side >= hole[0] + 0.3 && side <= hole[2] - 0.3 && Math.abs(dx * s + dz * c) <= p.half[2] + (hole[1] + p.half[1] < 0.35 ? Math.min(0.05, sillReach) : sillReach)) base = sill;
    }
    if (this.course && !sceneryOnly) base = Math.max(base, this.course.top(x, z, maxY));
    return this.lot && !sceneryOnly ? Math.max(base, this.lot.top(x, z, maxY, 0.31)) : base;
  }
  /** Where a thing of the stage is drawn that lies on the ground. Its own body (stage-set.ts) is not that ground: it would lie on top of itself. */
  thingFloor(x: number, y: number, z: number) {
    const floor = this.groundHeight(x, z, y + 0.65, false, 0.4, SET_ID);
    return Math.abs(floor - y) < 2.5 ? floor + 0.015 : y;
  }
/** The box that blocked() found last, or -1 when it was a car, a boat, the ground or nothing. */
  stopped = -1;
  /** The trunk that blocked() found last, or -1. */
  post = -1;
  /** Handholds only. Keep the narrow bars out of groundHeight. */
  railTop(x: number, y: number, z: number, height: number) {
    const g = this.ground;
    let top = -Infinity;
    if (g) for (const p of g.nearby(x,z)) {
      const kind = g.solids[p+13];
      if (kind !== 4 && kind !== 6 && kind !== 8) continue;
      const h = g.solidHeight(p,x,z);
      if (h > top && h-g.solids[p+12] < y+height) top = h;
    }
    return top;
  }

  /** The horse or the bike he is falling off, see `lets` in shared/movement.ts. Told by where he is and by nothing else, so the host and his own machine know the same. */
  own: VehicleState | undefined;
  lets(p: Parameters<NonNullable<MovementWorld['lets']>>[0]) {
    this.own = p?.floored ? this.boats?.find((v) => (v.kind === 'horse' || v.kind === 'dirtBike') && Math.abs(p.position[1] - v.position[1]) < vehicleHeight[v.kind] && withinVehicle(v, p.position[0], p.position[2], 0.6)) : undefined;
  }
  /** `eye`: for the lens, which does not mind a rail. */
  blocked(x: number, y: number, z: number, r: number, h: number, sceneryOnly = false, eye = false, ownMount?: VehicleState) {
    this.stopped = this.post = -1;
    // The lens looks past trunks: the picture takes them away before it.
    if (this.trees && !eye && (this.post = this.trees.hit(x, y, z, r, h)) >= 0) return true;
    if (!sceneryOnly && this.lot?.overlap(x, y, z, r, h)) return true;
    if (this.course && !sceneryOnly && this.course.overlap(x, y, z, r, h, eye) > 0.03) return true;
    if (!sceneryOnly && this.boats)
      for (const v of this.boats) {
        if (v === ownMount || v === this.own || v.held !== undefined || manned(v) || y + h <= v.position[1] || y >= v.position[1] + vehicleHeight[v.kind] - 0.01) continue;
        if (withinVehicle(v, x, z, r)) return true;
      }
    const list = r <= 0.4 ? this.underfoot(x, z) : this.nearby(x, z),
      { bounds } = this;
    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      const o = i * STRIDE;
      if (bounds[o + 3] > y + h || bounds[o + 4] < y) continue;
      const du = x - bounds[o],
        dv = z - bounds[o + 1];
      if (
        Math.abs(du * bounds[o + 5] - dv * bounds[o + 6]) >= bounds[o + 7] + r + 0.02 ||
        Math.abs(du * bounds[o + 6] + dv * bounds[o + 5]) >= bounds[o + 9] + r + 0.02 ||
        !this.active(i)
      )
        continue;
      const { panel: p, c, s, cp, sp } = this.boxes[i];
      const dx = x - p.center[0],
        dz = z - p.center[2],
        v = dx * s + dz * c;
      // Walkable surfaces support the feet at the centre. Inflating an
      // adjacent return flight to the capsule radius pins actors at landings.
      if (isFlat(p.kind) && cp > 0.1) {
        const top = (p.half[1] - v * sp) / cp;
        // The outside shoulder can be in a return flight even when his
        // centre is alongside it. Extend only across the slope, never
        // along it: the top and bottom landings must remain passable.
        const u = dx * c - dz * s;
        const across = p.kind === 'stair' && r >= 0.35 && h >= 1.29 && !eye
          ? Math.max(-p.half[0], Math.min(p.half[0], u)) : u;
        if (!panelCovers(p, across, v * cp - top * sp)) continue;
        if (p.center[1] + top > y + STEP && p.center[1] + top - (2 * p.half[1]) / cp < y + h - 0.025) {
          this.stopped = i;
          return true;
        }
        continue;
      }
      if (Math.abs(dx * c - dz * s) >= p.half[0] + r) continue;
      // The end post is a corner. A round capsule can slide around
      // it without losing its clearance along either side of the rail.
      if (p.kind === 'rail' && r >= 0.35 && !eye && (cp === 1 || this.boxes[i].rail)) {
        const across = Math.max(0, Math.abs(dx * c - dz * s) - p.half[0]);
        const along = Math.max(0, Math.abs(v) - p.half[2] * cp);
        if (across * across + along * along >= r * r) continue;
      }
      if (this.boxes[i].rail) {
        // Its posts stand upright and end where the flight ends, so it is no tilted box: that would reach half a metre out over the foot.
        const long = p.half[2] * cp;
        if (Math.abs(v) >= long + r || Math.abs(y + h * 0.5 - p.center[1] + (Math.max(-long, Math.min(long, v)) * sp) / cp) >= p.half[1] / cp + h * 0.5 - 0.025) continue;
        this.stopped = i;
        return true;
      }
      const dy = y + h * 0.5 - p.center[1];
      if (
        Math.abs(dy * cp + v * sp) >= p.half[1] + h * 0.5 * Math.abs(cp) - 0.025 ||
        Math.abs(v * cp - dy * sp) >= p.half[2] + r + h * 0.5 * Math.abs(sp)
      )
        continue;
      const side = dx * c - dz * s;
      if (
        p.opening &&
        side - r >= p.opening[0] &&
        side + r <= p.opening[2] &&
        // Over a low sill he steps, as over anything else of that height. Beside it he stood fast in the wall.
        y - p.center[1] >= p.opening[1] - (p.opening[1] + p.half[1] < 0.35 ? STEP : 0.04) &&
        y + h - p.center[1] <= p.opening[3]
      )
        continue;
      if (p.outline && !faceCovers(p, side, isFlat(p.kind) ? v * cp - dy * sp : dy)) continue;
      if (cp > 0.1 && p.center[1] + (p.half[1] - v * sp) / cp <= y + STEP) continue;
      this.stopped = i;
      return true;
    }
    const g = this.ground;
    if (g)
      for (const o of g.nearby(x, z)) {
        const top = g.solidHeight(o, x, z);
        if (top > y + STEP && top - g.solids[o + 12] < y + h && g.solids[o + 13] !== 7) return true;
      }
    return false;
  }

  /** Slab test in panel-local coordinates. The ray direction must be normalized. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number, ignore = -1) {
    this.distance = limit;
    let hit = -1;
    if (!this.boxes.length) return hit;
    const across = dx * dx + dz * dz,
      { bounds, tight } = this,
      // Cell by cell along the ray, nearest first.
      right = dx > 0 ? 1 : -1,
      down = dz > 0 ? 1 : -1,
      stepX = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : Infinity,
      stepZ = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : Infinity;
    let u = Math.floor(x / CELL),
      v = Math.floor(z / CELL),
      nextX = stepX === Infinity ? Infinity : ((dx > 0 ? u + 1 : u) * CELL - x) / dx,
      nextZ = stepZ === Infinity ? Infinity : ((dz > 0 ? v + 1 : v) * CELL - z) / dz;
    for (let t = 0; t <= this.distance; ) {
      const list = tight.get(u + v * 65536);
      if (nextX < nextZ) {
        t = nextX;
        nextX += stepX;
        u += right;
      } else {
        t = nextZ;
        nextZ += stepZ;
        v += down;
      }
      if (!list) continue;
      for (let j = 0; j < list.length; j++) {
        const i = list[j];
        // Most panels in a cell are nowhere near the line. Say so before any real work.
        const o = i * STRIDE,
          cross = (x - bounds[o]) * dz - (z - bounds[o + 1]) * dx;
        if (cross * cross > bounds[o + 2] * across) continue;
        const endY = y + dy * this.distance;
        if (bounds[o + 3] > Math.max(y, endY) || bounds[o + 4] < Math.min(y, endY)) continue;
        if (i === ignore || i === hit || !this.active(i)) continue;
        const { panel: p, c, s, cp, sp, open, rail } = this.boxes[i];
        const a = x - p.center[0],
          b = y - p.center[1],
          f = z - p.center[2],
          v = a * s + f * c,
          w = dx * s + dz * c;
        let near = 0,
          far = this.distance,
          axis = 0,
          sign = 1;
        for (let k = 0; k < 3; k++) {
          // A rail ends upright, not square to its slope. Of an open one only the handrail is met.
          const u = k === 0 ? a * c - f * s : k === 1 ? b * cp + v * sp - (open ? p.half[1] - HAND : 0) : rail ? v / cp : v * cp - b * sp;
          const d = k === 0 ? dx * c - dz * s : k === 1 ? dy * cp + w * sp : rail ? w / cp : w * cp - dy * sp;
          const half = open && k === 1 ? HAND : p.half[k];
          if (Math.abs(d) < 1e-8) {
            if (Math.abs(u) > half) {
              far = -1;
              break;
            }
            continue;
          }
          const q = -u / d,
            e = half / Math.abs(d);
          if (q - e > near) {
            near = q - e;
            axis = k;
            sign = d < 0 ? 1 : -1;
          }
          far = Math.min(far, q + e);
          if (far < near) break;
        }
        if (far < near || near >= this.distance) continue;
        if (p.outline || p.opening) {
          const side = (a + dx * near) * c - (f + dz * near) * s;
          const h = b + dy * near,
            depth = v + w * near;
          if (!faceCovers(p, side, isFlat(p.kind) ? depth * cp - h * sp : h * cp + depth * sp)) continue;
        }
        hit = i;
        this.distance = near;
        this.normal[0] = sign * (axis === 0 ? c : axis === 1 ? s * sp : rail ? s : s * cp);
        this.normal[1] = sign * (axis === 0 ? 0 : axis === 1 ? cp : rail ? 0 : -sp);
        this.normal[2] = sign * (axis === 0 ? -s : axis === 1 ? c * sp : rail ? c : c * cp);
      }
    }
    return hit;
  }
  /**
   * Does something stop a shot or a blast on its way? covered(), and trunks and posts as well, from this radius on. Only for what flies: a trunk hides nobody from
   * anybody's eyes, and whoever sees somebody past a trunk needs no other way to him, or he would change his mind with every step.
   */
  stops(x: number, y: number, z: number, X: number, Y: number, Z: number, ignore = -1, source = -1, thick = 0) {
    if (this.trees) {
      const dx = X - x, dy = Y - y, dz = Z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), i = d > 0.01 ? this.trees.ray(x, y, z, dx / d, dy / d, dz / d, d) : -1;
      if (i >= 0 && this.trees.data[i * 6 + 3] >= thick) return true;
    }
    return this.covered(x, y, z, X, Y, Z, ignore, -1, source);
  }
  covered(x: number, y: number, z: number, X: number, Y: number, Z: number, ignore = -1, ignoreCar = -1, source = -1) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d <= 0.01) return false;
    if (this.lot?.ray(x, y, z, dx / d, dy / d, dz / d, d, ignoreCar, source)) return true;
    if (this.course) {
      const i = this.course.ray(x, y, z, dx / d, dy / d, dz / d, d - 0.05);
      // What one takes hold of can sit inside the thing itself: a buoy's bell, a lashing in a wreck. A hand on its face reaches it.
      if (i >= 0 && !(d - this.course.distance <= 1 && this.course.within(i, X, Y, Z))) return true;
    }
    const j = this.ray(x, y, z, dx / d, dy / d, dz / d, d, ignore);
    if (j < 0) return false;
    // The same for a thing of the stage: the switch in its box, the basket one lights. See the course above.
    if (this.boxes[j].b === SET_ID && d - this.distance <= 1 && this.within(this.boxes[j].owner, X, Y, Z)) return false;
    // An interaction mark can sit in the near skin of the very wall it
    // operates. A hand can reach that face, never the far face or beyond.
    if (d <= 3.5 && this.distance > 0.01) {
      const box = this.boxes[j],
        p = box.panel;
      if (p.kind === 'wall' || p.kind === 'partition' || p.kind === 'door') {
        const depth = ((X - p.center[0]) * box.s + (Z - p.center[2]) * box.c) * box.cp - (Y - p.center[1]) * box.sp;
        const side = (this.normal[0] * box.s + this.normal[2] * box.c) * box.cp - this.normal[1] * box.sp;
        if (Math.abs(side) > 0.99 && depth * side >= 0 && depth * side <= p.half[2] && p.half[2] - depth * side <= 0.15)
          return false;
      }
    }
    return true;
  }
  /** Does this place lie in a thing that stands on the stage now? */
  inThing(x: number, y: number, z: number) {
    const base = this.panelBase(SET_ID);
    if (base === undefined) return false;
    for (let i = base; i < this.boxes.length && this.boxes[i].b === SET_ID; i++)
      if (this.boxes[i].owner === i && this.active(i) && this.within(i, x, y, z)) return true;
    return false;
  }
  /** Is box i of a thing of the stage in which this place lies? So a man may step onto the chair he is to sit on, and through no other. */
  holds(i: number, x: number, y: number, z: number) {
    return i >= 0 && this.boxes[i].b === SET_ID && this.within(this.boxes[i].owner, x, y, z);
  }
  /** Does this place lie in a thing of the stage? Between its feet as well: the mark of a rail with a rope on it lies on the floor under it. */
  private within(owner: number, x: number, y: number, z: number) {
    if (!this.things) {
      this.things = new Map();
      for (const { b, owner: o, panel: p } of this.boxes) {
        if (b !== SET_ID) continue;
        const t = this.things.get(o) ?? [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
          c = Math.abs(Math.cos(p.yaw)),
          s = Math.abs(Math.sin(p.yaw)),
          cp = Math.abs(Math.cos(p.pitch)),
          sp = Math.abs(Math.sin(p.pitch)),
          deep = p.half[2] * cp + p.half[1] * sp,
          half = [p.half[0] * c + deep * s, p.half[1] * cp + p.half[2] * sp, p.half[0] * s + deep * c];
        for (let k = 0; k < 3; k++) (t[k] = Math.min(t[k], p.center[k] - half[k])), (t[k + 3] = Math.max(t[k + 3], p.center[k] + half[k]));
        this.things.set(o, t);
      }
    }
    const t = this.things.get(owner);
    return !!t && [x, y, z].every((v, k) => v > t[k] - 0.15 && v < t[k + 3] + 0.15);
  }
  private things?: Map<number, number[]>;
  /** First panel in this building, or undefined for absent or empty footprints. */
  panelBase(building: number) {
    const base = this.offsets.get(building);
    return base !== undefined && this.boxes[base]?.b === building ? base : undefined;
  }
  collapse(fx: Effects, b: number, ids?: number[], alone = false) {
    const base = this.offsets.get(b);
    if (base === undefined) return;
    for (let i = base; i < this.boxes.length && this.boxes[i].b === b && this.boxes[i].owner === i; i++)
      if (!ids || ids.includes(i - base)) this.damage(fx, i, Infinity, [0, -10, 0], this.boxes[i].panel.center, alone);
  }
  /** Stop a vertical fall at the first solid floor, stair or roof. */
  sheltered(x: number, y: number, z: number, from: number) {
    for (const i of this.underfoot(x, z)) {
      const { panel: p, c, s, cp, sp } = this.boxes[i];
      if (this.hp[i] <= 0 || !isFlat(p.kind) || cp < 0.1) continue;
      const dx = x - p.center[0],
        dz = z - p.center[2],
        v = dx * s + dz * c;
      const dy = (p.half[1] - v * sp) / cp,
        top = p.center[1] + dy;
      if (top > y + 0.25 && top < from && panelCovers(p, dx * c - dz * s, v * cp - dy * sp)) return true;
    }
    return false;
  }
  restoreFalls(falls: readonly { building: number; panels: number[] }[]) {
    this.pending.clear();
    for (const fall of falls) {
      const base = this.panelBase(fall.building);
      if (base !== undefined) for (const id of fall.panels) this.pending.add(base + id);
    }
  }
  settle(fx: Effects, building: number, panels: number[], seed: number, staged = false) {
    const base = this.panelBase(building);
    if (base === undefined) return;
    this.revision++;
    // No panel falling in the same group can catch its neighbours.
    for (const id of panels) {
      const i = base + id;
      this.pending.delete(i);
      if (this.hiddenHp.has(i)) this.hiddenHp.set(i, 0);
      this.hp[i] = 0;
      this.changed(i);
    }
    for (const id of panels) if (!this.hiddenHp.has(base + id)) staged ? fx.crush(this.boxes[base + id].panel) : fx.crush(this.boxes[base + id].panel, building, id);
    fx.events.push({ type: 'collapse', building, panels, seed });
  }
  /**
   * Does this one still carry what lies on it? Whoever shoots at a soldier in a room hits the plasterboard behind him. Two shots, and the ceiling came
   * down on a friend. Now the board breaks and its studs go on carrying, until the floor they stand on is gone. Real walls carry only as long as they stand.
   */
  private carries(i: number): boolean {
    if (this.hp[i] > 0) return !this.pending.has(i);
    if (!this.studs(i)) return false;
    const { panel: p, base } = this.boxes[i];
    return !p.supports.length || p.supports.some((s) => this.carries(base + s));
  }
  /** A thin inner wall whose board is broken. */
  private studs(i: number): boolean {
    const p = this.boxes[i].panel;
    return this.hp[i] === 0 && p.kind === 'partition' && p.surface === 'drywall' && !this.hiddenHp.has(i);
  }
  damage(fx: Effects, i: number, amount: number, impulse: Vec3, point: Vec3, alone = false) {
    if (this.boxes[i].owner !== i) {
      const owner = this.boxes[i].owner;
      if (!this.boxes[owner].panel.furnishing) return false;
      i = owner;
    }
    // A mission that brings something down wants all of it: no studs stay, and the board may have been shot before.
    const all = amount === Infinity, shot = all && this.studs(i);
    if (this.pending.has(i) || (!shot && (this.hp[i] <= 0 || (this.hp[i] -= amount) > 0))) return false;
    this.hp[i] = 0;
    if (all && this.studs(i)) this.hp[i] = BARE;
    this.revision++;
    const box = this.boxes[i];
    if (!shot) fx.events.push({ type: 'panelBreak', building: box.b, panel: box.id, point, impulse, seed: fx.random() });
    const queue = this.queue;
    queue.length = 0;
    if (!alone) queue.push(i);
    const panels: number[] = [];
    let mass = 0;
    for (let j = 0; j < queue.length; j++) {
      for (const above of this.boxes[queue[j]].above) {
        if (this.hp[above] <= 0 || this.pending.has(above)) {
          // Its studs may have lost the floor they stood on, and what they carried has to be asked again.
          if (this.studs(above) && !queue.includes(above) && !this.carries(above)) queue.push(above);
          continue;
        }
        const upper = this.boxes[above],
          links = upper.panel.supports,
          // A door or a picture goes with the board it hangs on.
          rests = BUILT.has(upper.panel.kind);
        let live = 0;
        for (const link of links) {
          const k = upper.base + link;
          if (rests ? this.carries(k) : this.hp[k] > 0 && !this.pending.has(k)) live++;
        }
        if (live > 0 && live >= upper.panel.need * links.length - 1e-3) continue;
        this.pending.add(above);
        mass += upper.panel.mass;
        queue.push(above);
        panels.push(upper.id);
      }
    }
    this.changed(i);
    if (panels.length) {
      const seed = fx.random();
      if ((panels.length >= 3 || mass >= (all ? STAGED : HEAVY)) && fx.warnFall)
        fx.warnFall(box.b, panels, this.boxes[box.base + panels[0]].panel.center, seed, all);
      else this.settle(fx, box.b, panels, seed, all);
    }
    return true;
  }
}

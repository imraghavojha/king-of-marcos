import * as THREE from 'three/webgpu';
import { PARKED_PATH, parkedForMission, type ParkedChange, type ParkedFile, type ParkingArea } from '../../shared/parked.ts';
import { render, type LocalLight } from '../render/api.ts';
import type { ClientContext } from '../core/context.ts';
import type { Library, Model } from './library.ts';
import { GONE, LIVE, STILL } from './material.ts';
import type { Marks } from './marks.ts';
import { linear, random } from './paint.ts';
import type { Pool } from './pool.ts';
import type { LeftCar } from './api.ts';
import type { Blaze, Puffs } from './puffs.ts';
import { outline, paneAt } from './shape.ts';
import { Spring } from './spring.ts';

export const Mood = { looted: 1, roof: 2, side: 4, burnt: 8, crashed: 16 } as const;
/** Rows kept free for cars that a mission leaves somewhere. */
export const LEFT = 16;
const CELL = 16, MOST = 40, UP = new THREE.Vector3(0, 1, 0), LEAST = new THREE.Vector3(0.88, 0.88, 0.86), MOSTLY = new THREE.Vector3(1.16, 1.2, 1.24), v = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), m = new THREE.Matrix4(), n = new THREE.Matrix4(), euler = new THREE.Euler();
/** What drives around a Texas college town: share, sRGB, metallic. */
const COLOURS: [number, number, number][] = [[25, 0xdcdcd8, 0], [6, 0xd9d5c8, 0.2], [18, 0x141517, 0.4], [15, 0x55585b, 0.9], [14, 0x9fa3a5, 1], [4, 0x23344f, 0.8], [3, 0x3d5f86, 0.8], [4, 0x7a1a1c, 0.6], [3, 0x9c2420, 0], [3, 0x8a7c62, 0.8], [2, 0x2d4034, 0.7], [1, 0x5b2a36, 0.7], [1, 0x7e4a20, 0.7], [1, 0xb8a135, 0]];
const total = COLOURS.reduce((s, c) => s + c[0], 0);

interface Pose { x: number; y: number; z: number; yaw: number }
/** A car the host is pushing. It lives in the pool that knows where things were a frame ago. */
interface Slide { row: number; fresh: boolean; swing: Float32Array; pitch: Spring; roll: Spring; hop: number; up: number; speed: THREE.Vector3; quiet: number }
export interface Spot {
  /** Row in parked.json. The same car on every machine in the room. */
  id: number; row: number; model: Model; body: THREE.Matrix4; home: Pose; at: Pose; seed: number; mood: number;
  /** The simulation owns this one. Others are scenery beyond the mission. */
  /** The car it was before it burnt, and how far the wreck is stretched to its size. */
  born: Model; scale: THREE.Vector3;
  hosted: boolean; health: number; burn: number; blown: number; slide: Slide | null; fire: LocalLight | null; due: number;
}

/** A wreck takes the size of the car it was, so that what one sees is what one bumps into. */
const stretch = (born: Model, model: Model): THREE.Vector3 => (born === model ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3((born.max.x - 0.143) / model.max.x, (born.max.y - 0.17) / model.max.y, (born.max.z - born.min.z) / (model.max.z - model.min.z)).clamp(LEAST, MOSTLY));

/** Height of the ground at the four sides of every car, by its number in the file. */
const grounds = new WeakMap<ParkedFile, [front: number, back: number, left: number, right: number][]>();

/** True where the mission can take the player. Same reach as `parkedForMission`. */
const inPlay = (mission: ParkingArea, x: number, z: number): boolean => Math.hypot(x - mission.start[0], z - mission.start[2]) <= 160 || Object.values(mission.areas).some(({ center, radius }) => Math.hypot(x - center[0], z - center[2]) <= 120 + radius);

/**
 * Every ordinary car in town. Near the mission these are exactly the cars the simulation has, and they go where it says.
 * Glass, dents, holes and paint marks are only for show and stay on this machine.
 */
export class Parked {
  readonly spots: Spot[] = []; readonly byId = new Map<number, Spot>(); private readonly cells = new Map<number, Spot[]>();
  private readonly sliding = new Set<Spot>(); private readonly burning = new Set<Spot>(); private changed = new Set<Spot>(); private before: readonly ParkedChange[] | null = null; private readonly old = new Map<number, ParkedChange>();
  private readonly still: Pool; private readonly live: Pool; private readonly stillMarks: Marks; private readonly liveMarks: Marks; private dirty = true; private time = 0;
  private library: Library | null = null;
  private readonly height: (x: number, z: number) => number; private readonly puffs: Puffs; private readonly blaze: Blaze;
  constructor(still: Pool, live: Pool, stillMarks: Marks, liveMarks: Marks, puffs: Puffs, blaze: Blaze, height: (x: number, z: number) => number) { this.still = still; this.live = live; this.stillMarks = stillMarks; this.liveMarks = liveMarks; this.puffs = puffs; this.blaze = blaze; this.height = height; }

  /** `mission` null shows the whole town as scenery, for test pages. */
  fill(library: Library, file: ParkedFile, mission: ParkingArea | null): void {
    // A restart puts every car in town back where it was. The ground under them has not changed since the first time.
    let felt = grounds.get(file); if (!felt) grounds.set(file, felt = []);
    this.library = library;
    const hosted = new Set(mission ? parkedForMission(file, mission) : []);
    file.cars.forEach(([kind, x, z, yaw, seed, mood], id) => {
      const born = library.models.get(file.models[kind]), model = born && mood & Mood.burnt ? this.husk(born, mood) : born;
      // A car the host does not have would be a ghost to walk through.
      if (!born || !model || (mission && !hosted.has(id) && inPlay(mission, x, z))) return;
      const row = this.still.take(model.name); if (row < 0) return;
      const u = (felt[id] ??= this.under(x, z, yaw)), home = { x, y: (u[0] + u[1] + u[2] + u[3]) / 4, z, yaw }, spot: Spot = { id, row, model, body: new THREE.Matrix4(), home, at: { ...home }, seed, mood, born, scale: stretch(born, model), hosted: hosted.has(id), health: mood & Mood.burnt ? 0 : mood & Mood.crashed ? 55 : 100, burn: 0, blown: Infinity, slide: null, fire: null, due: 0 };
      this.stand(spot, 0, 0, 0, u); this.dress(spot); this.place(spot); this.spots.push(spot); this.byId.set(id, spot); this.index(spot);
    });
  }
  private cell(x: number, z: number): number { return (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096; }
  private index(spot: Spot): void { const k = this.cell(spot.at.x, spot.at.z), list = this.cells.get(k); if (list) list.push(spot); else this.cells.set(k, [spot]); }
  /** Every car whose middle is in the cells round this place, 12 metres and more. */
  beside(x: number, z: number, visit: (spot: Spot) => void): void { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of this.cells.get(this.cell(x + a * CELL, z + b * CELL)) ?? []) visit(s); }
  private unindex(spot: Spot): void { const list = this.cells.get(this.cell(spot.at.x, spot.at.z)), i = list?.indexOf(spot) ?? -1; if (i >= 0) list!.splice(i, 1); }
  private under(x: number, z: number, yaw: number): [front: number, back: number, left: number, right: number] {
    const s = Math.sin(yaw), c = Math.cos(yaw), ground = (a: number, b: number): number => this.height(x + a * c + b * s, z - a * s + b * c);
    return [ground(0, -1.35), ground(0, 1.35), ground(-0.75, 0), ground(0.75, 0)];
  }
  private floor(x: number, z: number, yaw: number): number { const u = this.under(x, z, yaw); return (u[0] + u[1] + u[2] + u[3]) / 4; }

  /** Sets a car on the slope it stands on, leaning as it is pushed. */
  private stand(spot: Spot, pitch: number, roll: number, lift: number, ground = this.under(spot.at.x, spot.at.z, spot.at.yaw)): void {
    const { model, mood, at } = spot, [f, b, l, right] = ground, slope = (d: number, span: number): number => Math.max(-0.35, Math.min(0.35, d / span));
    q.setFromAxisAngle(UP, at.yaw).multiply(r.setFromEuler(euler.set(slope(f - b, 2.7) + pitch, 0, slope(right - l, 1.5) + roll, 'YXZ'))); v.set(at.x, at.y + lift, at.z);
    if (mood & Mood.roof) { q.multiply(r.setFromEuler(euler.set(0.06, 0, Math.PI - 0.05))); v.y += model.max.y - 0.1; }
    else if (mood & Mood.side) { q.multiply(r.setFromEuler(euler.set(0, 0, Math.PI / 2 - 0.06))); v.y += model.max.x - 0.16; }
    spot.body.compose(v, q, spot.scale);
  }
  /** Cars on their side or roof keep their own model: a wreck lies in its ash. */
  private husk(born: Model, mood: number): Model { return mood & (Mood.roof | Mood.side) ? born : this.library?.models.get(/^(truck|pickup)/.test(born.name) ? 'wreckTruck' : /^(sedan|hatch|economy|midsize|fullsize|compact|coupe)/.test(born.name) ? 'wreckSedan' : 'wreckWagon') ?? born; }
  /** Another model in the same row: the wreck that a car becomes, or the car it was when the host takes the fire back. */
  private become(spot: Spot, model: Model): void {
    if (spot.model === model) return; if (spot.slide) this.settle(spot);
    this.stillMarks.move(spot.row, null); this.still.release(spot.row); spot.row = this.still.take(model.name); spot.model = model; spot.scale.copy(stretch(spot.born, model));
    this.dress(spot); this.stand(spot, 0, 0, 0); this.place(spot); this.redrawn(spot);
  }
  /** Bare sheet: ash where it was hottest, rust where rain came since. Fresh ones are darker. */
  private dressWreck(spot: Spot): void {
    const d = this.still.data, o = spot.row * STILL.width * 4, rnd = random(spot.seed), fresh = !(spot.mood & Mood.burnt), ash = linear([0x8f8a82, 0x7c7873, 0x9a938a][Math.floor(rnd() * 3)]), parts = new Float32Array(MOST);
    d.fill(0, o, o + STILL.width * 4); d.set([...ash, 1, ...ash, fresh ? 0.12 : 0.42 + rnd() * 0.3, 0, fresh ? 0.1 : 0.2 + rnd() * 0.3, 0, fresh ? 0.42 : 0.1 + rnd() * 0.16, 0, 0, 0, 0, 0, 0, 0, spot.model.index * 4 + rnd()], o);
    const part = (name: string, a: number): void => { const p = spot.model.part.get(name); if (p !== undefined) parts[p] = a; };
    if (rnd() < 0.35) part('hood', GONE); else part('hood', rnd() * 0.25); if (rnd() < 0.6) part('trunk', rnd() * 0.9); if (rnd() < 0.6) part('doorFL', 0.2 + rnd() * 0.9); if (rnd() < 0.45) part('doorFR', 0.2 + rnd() * 0.9); if (rnd() < 0.3) part('doorRL', 0.3 + rnd() * 0.6);
    if (rnd() < 0.25) part('bumperF', GONE); else if (rnd() < 0.4) part('bumperF', 0.05);
    d.set(parts, o + STILL.parts * 4); this.dirty = true;
  }
  /** Colour, age and what had already happened to it when the mission began. */
  private dress(spot: Spot): void {
    if (spot.model.name.startsWith('wreck')) { this.dressWreck(spot); return; }
    const d = this.still.data, o = spot.row * STILL.width * 4, rnd = random(spot.seed), { model, mood } = spot; d.fill(0, o, o + STILL.width * 4);
    let pick = rnd() * total, colour = COLOURS[0]; for (const c of COLOURS) { pick -= c[0]; if (pick < 0) { colour = c; break; } }
    const old = /90$|^economy|^estate/.test(model.name) ? 0.45 + rnd() * 0.5 : rnd() * 0.45, looted = !!(mood & Mood.looted), burnt = mood & Mood.burnt ? 0.8 + rnd() * 0.2 : 0, paint = linear(colour[1]).map((c) => c * (0.88 + rnd() * 0.24)) as [number, number, number];
    d.set([...paint, old, ...linear(rnd() < 0.5 ? 0x2a2b2c : colour[1]), old * old * 0.4, rnd() < 0.12 ? 0.35 + rnd() * 0.3 : rnd() * 0.15, 0.25 + rnd() * 0.65, looted && rnd() < 0.15 ? 0.45 : 0, burnt, 0, 0, 0, 0, Math.floor(rnd() * 16), 0, colour[2], model.index * 4 + rnd()], o);
    const parts = new Float32Array(MOST), door = (name: string, a: number): void => { const p = model.part.get(name); if (p !== undefined) parts[p] = a; };
    if (looted) {
      model.parts.forEach((p, i) => { if (p.kind === 'glass' && rnd() < (burnt ? 1 : 0.4)) parts[i] = rnd() < 0.7 || burnt ? GONE : 0.7; });
      if (rnd() < 0.55) door('doorFL', 0.4 + rnd() * 0.75); if (rnd() < 0.35) door('doorFR', 0.3 + rnd() * 0.8); if (rnd() < 0.3) door('doorRL', 0.3 + rnd() * 0.7);
      if (rnd() < 0.3) door('trunk', 1.0); if (rnd() < 0.22) door('hood', 0.85); if (rnd() < 0.12) door('wheelFL', GONE); if (rnd() < 0.18) door('bumperR', GONE);
    }
    if (mood & Mood.crashed || burnt) { door('bumperF', rnd() < 0.5 ? GONE : 0.12); door('glassWS', burnt ? GONE : 0.8); for (let i = 0; i < 3; i++) d.set([(rnd() - 0.5) * 1.5, 0.5 + rnd() * 0.3, i < 2 ? model.min.z + 0.05 : model.max.z - 0.1, 0.35 + rnd() * 0.35], o + (8 + i) * 4); }
    d.set(parts, o + STILL.parts * 4); this.dirty = true;
  }
  private place(spot: Spot): void {
    const d = this.still.data, o = (spot.row * STILL.width + 5) * 4, e = spot.body.elements, s = this.still.spheres, k = spot.row * 4;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) d[o + i * 4 + j] = e[i + j * 4];
    v.set(0, spot.model.max.y / 2, (spot.model.min.z + spot.model.max.z) / 2).applyMatrix4(spot.body); s[k] = v.x; s[k + 1] = v.y; s[k + 2] = v.z; s[k + 3] = spot.model.radius; this.dirty = true;
  }

  // ------------------------------------------------------------ what a mission has left standing (api.ts)
  private readonly left = new Map<string, { car: LeftCar; spot: Spot; moves: boolean; /** Pictures in which it has not moved. */ still: number; struck: boolean; /** Where it was a tick ago and is now. */ from: THREE.Matrix4; to: THREE.Matrix4; alpha: number }>();
  /** They are in no cell: nothing hits them and nothing walks round them. */
  leave(cars: ReadonlyMap<string, LeftCar>, alpha: number): void {
    for (const [name, had] of this.left) if (cars.get(name)?.model !== had.car.model) { this.redrawn(had.spot); this.stillMarks.move(had.spot.row, null); this.still.release(had.spot.row); this.left.delete(name); this.dirty = true; }
    for (const [name, car] of cars) {
      let had = this.left.get(name);
      if (!had) {
        const model = this.library?.models.get(car.model), row = model && this.left.size < LEFT ? this.still.take(car.model) : -1; if (!model || row < 0) continue;
        const home = { x: 0, y: 0, z: 0, yaw: 0 }, spot: Spot = { id: -1, row, model, body: new THREE.Matrix4(), home, at: { ...home }, seed: car.seed, mood: car.mood ?? 0, born: model, scale: new THREE.Vector3(1, 1, 1), hosted: false, health: 100, burn: 0, blown: Infinity, slide: null, fire: null, due: 0 };
        this.dress(spot); const o = row * STILL.width * 4; this.still.data[o + 9] = car.dry ? 0.7 : 0.4; if (car.dry) this.still.data[o + 17] = -1;
        spot.body.copy(car.body); this.place(spot); this.redrawn(spot); this.left.set(name, had = { car, spot, moves: false, still: 0, struck: false, from: car.body.clone(), to: car.body.clone(), alpha: 0 });
      }
      had.car = car;
      // Between the last two ticks, as the floor under it is drawn. Its shadow lies in the picture of what never moves. That is drawn anew where it
      // sets off and where it has come to rest, not on the way.
      if (!had.to.equals(car.body)) { had.from.copy(had.to); had.to.copy(car.body); } else if (alpha < had.alpha) had.from.copy(had.to);
      had.alpha = alpha;
      const { from, to, spot } = had; for (let i = 0; i < 16; i++) n.elements[i] = from.elements[i] + (to.elements[i] - from.elements[i]) * alpha;
      const moved = !spot.body.equals(n); had.still = moved ? 0 : had.still + 1;
      // It moves with the ticks, and there are more pictures than ticks: one picture without a step is not the end.
      if (moved && !had.moves) { had.moves = true; this.redrawn(spot); }
      if (moved) { spot.body.copy(n); this.place(spot); } else if (had.moves && had.still > 20) { had.moves = false; this.redrawn(spot); }
      if (!!car.struck !== had.struck) { had.struck = !!car.struck; if (car.struck) { this.dent(had.spot, v.fromArray(car.struck), 0.3); this.crack(had.spot, had.spot.model.part.get(car.struck[0] < 0 ? 'glassFL' : 'glassFR')!, 1); } }
    }
  }

  near(x: number, z: number, radius: number, each: (spot: Spot) => void): void {
    const from = Math.floor((x - radius - 3) / CELL), to = Math.floor((x + radius + 3) / CELL), a = Math.floor((z - radius - 3) / CELL), b = Math.floor((z + radius + 3) / CELL);
    for (let i = from; i <= to; i++) for (let j = a; j <= b; j++) for (const spot of [...this.cells.get((i + 4096) * 8192 + j + 4096) ?? []]) if (Math.hypot(spot.at.x - x, spot.at.z - z) < radius + 3) each(spot);
  }
  private row(spot: Spot): [Pool, number, Marks] { return spot.slide ? [this.live, spot.slide.row, this.liveMarks] : [this.still, spot.row, this.stillMarks]; }
  private set(spot: Spot, part: number, value: number): void { if (spot.slide) spot.slide.swing[part] = value; else { this.still.data[(spot.row * STILL.width + STILL.parts) * 4 + part] = value; this.dirty = true; } }
  private get(spot: Spot, part: number): number { return spot.slide ? spot.slide.swing[part] : this.still.data[(spot.row * STILL.width + STILL.parts) * 4 + part]; }

  // ------------------------------------------------------------ only for show
  crack(spot: Spot, pane: number, amount: number): void { const had = this.get(spot, pane); if (had >= GONE) return; const now = had + amount; this.set(spot, pane, now >= 1 && spot.model.parts[pane].name !== 'glassWS' ? GONE : Math.min(now, 0.98)); }
  dent(spot: Spot, at: THREE.Vector3, radius: number): void {
    const [pool, row] = this.row(spot), o = (row * pool.width + 8) * 4; let slot = 0, least = Infinity;
    for (let i = 0; i < STILL.dents; i++) { const had = pool.data[o + i * 4 + 3], close = had > 0 && Math.hypot(pool.data[o + i * 4] - at.x, pool.data[o + i * 4 + 2] - at.z) < 0.4; if (close) { slot = i; radius = Math.hypot(had, radius * 0.7); break; } if (had < least) { least = had; slot = i; } }
    pool.data.set([at.x, at.y, at.z, Math.min(0.8, radius)], o + slot * 4); if (!spot.slide) this.dirty = true;
  }
  mark(spot: Spot, at: THREE.Vector3, normal: THREE.Vector3, arrow: boolean, size: number): void { const [, row, marks] = this.row(spot); (arrow ? marks.arrows : marks.holes).add(row, 0, at, normal, size); }
  boxes(spot: Spot): THREE.Box3[] { return outline(spot.model); }
  glass(spot: Spot, at: THREE.Vector3): number { return paneAt(spot.model, at); }

  // ------------------------------------------------------------ what the host says
  /** Puts every car where the room has it, between the last two snapshots. */
  follow(dt: number, now: readonly ParkedChange[] | undefined, before: readonly ParkedChange[] | undefined, alpha: number, eye: THREE.Vector3): void {
    this.time += dt;
    if (now || this.changed.size) {
      if (before !== this.before) { this.before = before ?? null; this.old.clear(); for (const c of before ?? []) this.old.set(c.id, c); }
      const listed = new Set<Spot>();
      for (const c of now ?? []) {
        const spot = this.byId.get(c.id); if (!spot?.hosted) continue;
        listed.add(spot); const from: Pose = this.old.get(c.id) ?? spot.home; let turn = c.yaw - from.yaw; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
        this.move(spot, from.x + (c.x - from.x) * alpha, from.y + (c.y - from.y) * alpha, from.z + (c.z - from.z) * alpha, from.yaw + turn * alpha, dt); this.condition(spot, c.health, c.burn, this.changed.has(spot));
      }
      for (const spot of this.changed) if (!listed.has(spot)) this.restore(spot);
      this.changed = listed;
    }
    for (const spot of this.sliding) this.slide(spot, dt);
    for (const spot of this.burning) this.flames(spot, dt, eye);
    if (this.dirty) { this.still.texture.needsUpdate = true; this.dirty = false; }
  }
  get busy(): boolean { return this.sliding.size > 0; }

  private move(spot: Spot, x: number, y: number, z: number, yaw: number, dt: number): void {
    const { at } = spot, far = Math.hypot(x - at.x, y - at.y, z - at.z); if (far < 0.0015 && Math.abs(yaw - at.yaw) < 0.0006) return;
    this.unindex(spot);
    // Joining late or stepping back in time: it is simply somewhere else.
    if (far > 4) { Object.assign(at, { x, y, z, yaw }); this.index(spot); if (spot.slide) this.settle(spot); else { this.redrawn(spot); this.stand(spot, 0, 0, 0); this.place(spot); this.redrawn(spot); } return; }
    if (!spot.slide) this.wake(spot);
    const s = spot.slide;
    if (s) { v.set((x - at.x) / Math.max(dt, 1 / 240), 0, (z - at.z) / Math.max(dt, 1 / 240)); const sin = Math.sin(yaw), cos = Math.cos(yaw), gx = v.x - s.speed.x, gz = v.z - s.speed.z; s.pitch.speed += (gx * sin + gz * cos) * -0.045; s.roll.speed += (gx * cos - gz * sin) * 0.07; s.speed.lerp(v, 0.5); s.quiet = 0; }
    Object.assign(at, { x, y, z, yaw }); this.index(spot);
    // A pile-up can exhaust the shared moving pool. Still draw the host pose.
    if (!s) { this.redrawn(spot); this.stand(spot, 0, 0, 0); this.place(spot); this.redrawn(spot); }
  }
  private wake(spot: Spot): void {
    const row = this.live.take(spot.model.name); if (row < 0) return;
    const from = this.still.data, a = spot.row * STILL.width * 4, to = this.live.data, b = row * LIVE.width * 4;
    to.set(from.subarray(a, a + 20), b); to[b + 19] %= 4; to.set([0, 0, 1, 0], b + 20); to.set(from.subarray(a + 32, a + 48), b + LIVE.dents * 4);
    spot.slide = { row, fresh: true, swing: from.slice(a + STILL.parts * 4, a + STILL.width * 4), pitch: new Spring(), roll: new Spring(), hop: 0, up: 0, speed: new THREE.Vector3(), quiet: 0 };
    const ash = spot.model.part.get('ash'); if (ash !== undefined) spot.slide.swing[ash] = GONE; // it stays behind on the ground
    this.stillMarks.move(spot.row, this.liveMarks, row); this.redrawn(spot); from[a + 23] = 1e7; this.still.spheres[spot.row * 4 + 3] = -1e6; this.dirty = true; this.sliding.add(spot);
  }
  private slide(spot: Spot, dt: number): void {
    const s = spot.slide!; s.pitch.step(0, 1.5, 0.22, dt); s.roll.step(0, 1.4, 0.2, dt); s.pitch.at = THREE.MathUtils.clamp(s.pitch.at, -0.14, 0.14); s.roll.at = THREE.MathUtils.clamp(s.roll.at, -0.2, 0.2);
    if (s.hop > 0 || s.up > 0) { s.up -= 9.81 * dt; s.hop = Math.max(0, s.hop + s.up * dt); if (!s.hop) s.up = 0; }
    s.quiet += dt; s.speed.multiplyScalar(Math.exp(-dt * 9)); this.stand(spot, s.pitch.at, s.roll.at, s.hop); this.write(spot);
    if (s.quiet > 0.7 && !s.hop && Math.abs(s.pitch.at) + Math.abs(s.roll.at) + (Math.abs(s.pitch.speed) + Math.abs(s.roll.speed)) * 0.1 < 0.003) this.settle(spot);
  }
  private write(spot: Spot): void {
    const { model, body } = spot, s = spot.slide!, d = this.live.data, start = s.row * LIVE.width * 4;
    for (let i = 0; i < model.parts.length; i++) {
      const o = start + (LIVE.parts + i * LIVE.stride) * 4, leader = model.parent[i], own = s.swing[i], angle = leader >= 0 ? s.swing[leader] : model.parts[i].kind === 'glass' ? 0 : own, p = model.parts[leader >= 0 ? leader : i];
      n.copy(body); if (angle && angle < GONE) n.multiply(m.makeTranslation(...p.pivot)).multiply(m.makeRotationAxis(v.fromArray(p.axis), angle)).multiply(m.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2]));
      const e = n.elements; if (!s.fresh) d.copyWithin(o + 12, o, o + 12);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { d[o + k * 4 + j] = e[k + j * 4]; if (s.fresh) d[o + 12 + k * 4 + j] = e[k + j * 4]; }
      d[o + 24] = angle >= GONE ? GONE : own; d[o + 25] = 0; d[o + 26] = 1.1; d[o + 27] = -0.9;
    }
    s.fresh = false; const c = this.live.spheres, k = s.row * 4; c[k] = spot.at.x; c[k + 1] = spot.at.y + 0.7; c[k + 2] = spot.at.z; c[k + 3] = model.radius + 0.8;
  }
  /** Back to the cheap pool where it came to rest. */
  private settle(spot: Spot): void {
    const s = spot.slide!, a = spot.row * STILL.width * 4, b = s.row * LIVE.width * 4;
    this.still.data.set(this.live.data.subarray(b, b + 12), a); this.still.data.set(this.live.data.subarray(b + LIVE.dents * 4, b + LIVE.dents * 4 + 16), a + 32); this.still.data.set(s.swing, a + STILL.parts * 4);
    this.liveMarks.move(s.row, this.stillMarks, spot.row); this.live.release(s.row); this.sliding.delete(spot); spot.slide = null; this.stand(spot, 0, 0, 0); this.place(spot); this.redrawn(spot);
  }
  private redrawn(spot: Spot): void { v.setFromMatrixPosition(spot.body); render.staticChanged(new THREE.Box3(v.clone().subScalar(4), v.clone().addScalar(4))); }

  private condition(spot: Spot, health: number, burn: number, seen: boolean): void {
    if (burn > 0 && !(spot.burn > 0)) this.burning.add(spot);
    if (health <= 0 && spot.health > 0) { this.wreck(spot, seen || spot.burn > 0); this.burning.add(spot); }
    spot.health = health; spot.burn = burn;
  }
  /** What a burst tank leaves. The seed decides, so that everyone in the room sees the same wreck. */
  private wreck(spot: Spot, now: boolean): void {
    // The burst hides the change. A wreck of its own needs neither soot nor broken parts.
    const husk = this.husk(spot.born, spot.mood); if (husk !== spot.born) { this.become(spot, husk); if (now) { this.wake(spot); if (spot.slide) { spot.slide.up = 3.4; spot.slide.hop = 0.01; spot.slide.pitch.speed += 1.1; } } spot.blown = now ? 0 : 1e3; return; }
    const rnd = random(spot.seed + 101), { model } = spot, part = (name: string, a: number): void => { const p = model.part.get(name); if (p !== undefined && this.get(spot, p) < GONE) this.set(spot, p, a); };
    if (now && !spot.slide) this.wake(spot);
    if (now && spot.slide) { spot.slide.up = 3.4; spot.slide.hop = 0.01; spot.slide.pitch.speed += 1.1; spot.slide.roll.speed += (rnd() - 0.5) * 2.4; spot.slide.quiet = 0; }
    model.parts.forEach((p, i) => { if (p.kind === 'glass') this.set(spot, i, GONE); });
    part('hood', rnd() < 0.6 ? GONE : 1.1); part('trunk', 1.15); part('doorFL', 0.5 + rnd() * 0.6); if (rnd() < 0.5) part('doorFR', 0.4 + rnd() * 0.7); if (rnd() < 0.6) part('bumperF', GONE);
    this.dent(spot, v.set(0.3, 0.9, model.min.z + 0.5), 0.6); this.dent(spot, v.set(-0.6, 0.7, model.max.z - 0.4), 0.5); spot.blown = now ? 0 : 1e3; this.scorch(spot, now ? 0.35 : 1);
  }
  private scorch(spot: Spot, amount: number): void { const [pool, row] = this.row(spot), o = (row * pool.width + 2) * 4 + 3; pool.data[o] = Math.max(pool.data[o], amount); this.dirty = true; }
  /** Fire under the bonnet until the tank goes, then a wreck that smoulders. */
  private flames(spot: Spot, dt: number, eye: THREE.Vector3): void {
    const { model, puffs } = { model: spot.model, puffs: this.puffs }, lit = spot.burn > 0, near = Math.hypot(spot.at.x - eye.x, spot.at.z - eye.z) < 130;
    spot.blown += dt; if (!lit && spot.model === spot.born) this.scorch(spot, Math.min(1, 0.35 + spot.blown * 0.4));
    const strong = lit ? 1 - spot.burn / 90 : Math.max(0, 1 - spot.blown / 26);
    if (!lit && spot.blown > 26) { this.quench(spot); return; }
    if (near) {
      const drawn = lit && this.blaze(v.set(0, model.max.y * 0.6, model.min.z + 0.75).applyMatrix4(spot.body), 0.5 + strong * 0.7, 70000 + spot.id);
      spot.fire ??= render.lights.add({ position: [0, 0, 0], color: 0xff8a3a, candela: 0, radius: 16, flicker: 0.45 });
      v.set(0, model.max.y * 0.62, model.min.z + 0.7).applyMatrix4(spot.body); spot.fire.set({ position: [v.x, v.y + 0.5, v.z], candela: lit ? 500 + strong * 2600 : strong * 900 });
      spot.due += dt * (lit ? 15 + strong * 22 : 5 + strong * 9);
      while (spot.due > 1) {
        spot.due -= 1; const fire = !drawn && Math.random() < (lit ? 0.6 : strong * 0.4), wide = lit ? 0.4 + strong * 0.5 : 0.8;
        const at = new THREE.Vector3((Math.random() - 0.5) * 2 * wide, model.max.y * (0.5 + Math.random() * 0.14), model.min.z + 0.5 + Math.random() * (0.7 + strong * 1.2)).applyMatrix4(spot.body), velocity = new THREE.Vector3((Math.random() - 0.5) * 0.4, fire ? 1.7 : 1.3, (Math.random() - 0.5) * 0.4);
        puffs.add(fire ? { at, velocity, size: 0.3 + strong * 0.4, grow: 0.35, life: 0.5, color: 0xffa040, alpha: 0.75, lift: 1.6, fire: true } : { at, velocity, size: 0.4, grow: 1.7 + strong, life: 2.6, color: 0x24211f, alpha: 0.42 + strong * 0.25, lift: 0.8 });
      }
    } else if (spot.fire) { spot.fire.remove(); spot.fire = null; }
  }
  private quench(spot: Spot): void { spot.fire?.remove(); spot.fire = null; this.burning.delete(spot); }
  /** The host forgot this change, so it never happened. */
  private restore(spot: Spot): void {
    if (spot.slide) this.settle(spot); this.quench(spot); this.redrawn(spot); if (!(spot.mood & Mood.burnt)) this.become(spot, spot.born); this.unindex(spot); Object.assign(spot.at, spot.home); this.index(spot);
    spot.health = spot.mood & Mood.burnt ? 0 : spot.mood & Mood.crashed ? 55 : 100; spot.burn = 0; spot.blown = Infinity; this.stillMarks.move(spot.row, null); this.dress(spot); this.stand(spot, 0, 0, 0); this.place(spot); this.redrawn(spot);
  }
  clear(): void { for (const spot of this.burning) spot.fire?.remove(); this.burning.clear(); }
}

/** The level already has the list during play. Test pages read it themselves. */
export async function loadParked(ctx: ClientContext): Promise<ParkedFile | null> { if (ctx.level?.parked) return ctx.level.parked; try { return await ctx.assets.json<ParkedFile>(PARKED_PATH); } catch { console.warn('No parked cars. Run tools/models/vehicles/parked.py.'); return null; } }

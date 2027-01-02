import RAPIER, { type Collider, type RigidBody } from './rapier.ts';
import { fromMatrix, panelShapes, turned, upright } from './shapes.ts';
import { manned } from '../shared/solid.ts';
import { BEND } from '../shared/trunks.ts';
import { heading, shapeOf } from '../shared/vehicle.ts';
import type { Vec3, VehicleState } from '../shared/types.ts';
import type { Hull } from '../sim/parking.ts';
import type { World } from '../sim/world.ts';

// The town as the engine sees it. Everything that is solid is in here with its real shape, loaded around whoever needs it, and there is nothing else:
// who walks, falls, drives, is thrown or is led by a scene is stopped by this and by the bodies of the others (crowd.ts), and by no rule of its own.

/** What a collider is. The upper half of the engine's groups says what it is, the lower half what it meets. */
export const Kind = {
  /** Walls, columns, furniture, roofs, ground solids. */ solid: 1,
  /** A floor or a stair of a house. Under it nobody asks for the lawn. */ floor: 2,
  /** Holds bodies back and is nothing else: bars of an open rail, a hand on a belt. */ holds: 8,
  /** One that stands in for a vehicle while it meets something (driver.ts). */ stand: 4,
  tree: 16, parked: 32, piece: 64, car: 128,
  person: 256, horse: 512, player: 1024, engine: 2048,
  /** Kerbs, decks, walks and steps of the ground. */ ground: 4096,
  /** A vehicle on its way with somebody in it. */ driven: 8192,
  /** The hull of a boat, for people. What drives meets it in its own way (driver.ts). */ boat: 16384,
} as const;
export const TOWN = Kind.solid | Kind.floor | Kind.tree | Kind.parked | Kind.piece | Kind.ground, BODIES = Kind.person | Kind.horse | Kind.player | Kind.car | Kind.driven | Kind.engine | Kind.boat;
/** Everything that stops a body. */
export const WALLS = TOWN | Kind.holds;
export const groups = (is: number, meets: number) => ((is << 16) | meets) >>> 0;
const ALL = 0xffff;

/** So high above his soles his body begins, for the engine. Lower things are steps (shared/over.ts, STEP), and what is no step has to reach up to here. */
export const SHIN = 0.4;
/** Seconds of a step in which nothing moves. */
const INSTANT = 1e-7;
/** Side of the cubes in which the town is loaded. A step costs a little for everything that is loaded, also for what stands still: so it is only what is near. */
const CELL = 4;
/** So many sides has a trunk that stands at a slant. */
const SIDES = 16;
const key = (a: number, b: number, c: number) => a + 32768 + (c + 32768) * 65536 + (b + 512) * 4294967296;
/** Steps after which a cube that nobody was in is given back, and how often somebody looks. */
const KEEPS = 90, LOOKS = 32;

/**
 * The hull of a boat for people. Below its deck it is as closed as a wall: they waded into the middle of it and stood there with their legs under the
 * boards. Its top is as high as the shins of somebody who is just high enough to step onto the deck (`deckAt`), so from a jetty he does, and from lower down he cannot get in. Ahead of the deck
 * the bow goes up as high as the outline: over a rail lower than his shins he walked off the end of the deck and through it. The stern is open.
 */
function ship(wide: number, long: number, low: number, top: number) {
  const TOP = 0.29, DECK = 3.34, POINT = 1.6;
  const block = (plan: number[][], high: number) => RAPIER.ColliderDesc.convexHull(new Float32Array(plan.flatMap(([x, z]) => [-x, x, -x, x].flatMap((X, k) => [X, k < 2 ? low : high, z]))))!;
  const at = (z: number) => (wide * (long - z)) / POINT;
  return [block([[0.05, -long], [wide, POINT - long], [wide, long]], TOP), block([[0.05, -long], [Math.min(wide, at(DECK)), -DECK]], top)];
}

interface Things { panels: number[]; solids: number[] }
const NONE: number[] = [];
/** What touches a cube. The same for every space over the same town. */
const maps = new WeakMap<World['boxes'], Map<number, Things>>();
function mapOf({ boxes, ground }: World) {
  let map = maps.get(boxes);
  if (map) return map;
  maps.set(boxes, (map = new Map()));
  const put = (kind: keyof Things, id: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++)
      for (let b = Math.floor(y0 / CELL); b <= Math.floor(y1 / CELL); b++)
        for (let c = Math.floor(z0 / CELL); c <= Math.floor(z1 / CELL); c++) {
          const k = key(a, b, c);
          let t = map!.get(k);
          if (!t) map!.set(k, (t = { panels: NONE, solids: NONE }));
          if (t[kind] === NONE) t[kind] = [id]; else t[kind].push(id);
        }
  };
  for (let i = 0; i < boxes.length; i++) {
    const { panel: p, c, s, cp, sp, minY, maxY } = boxes[i], depth = Math.abs(cp) * p.half[2] + Math.abs(sp) * p.half[1],
      u = Math.abs(c) * p.half[0] + Math.abs(s) * depth, v = Math.abs(s) * p.half[0] + Math.abs(c) * depth;
    put('panels', i, p.center[0] - u, minY, p.center[2] - v, p.center[0] + u, maxY, p.center[2] + v);
  }
  const a = ground?.solids;
  if (a) for (let p = 0; p < a.length; p += 16) {
    const xs = [a[p], a[p + 3], a[p + 6], a[p + 9]], ys = [a[p + 1], a[p + 4], a[p + 7], a[p + 10]], zs = [a[p + 2], a[p + 5], a[p + 8], a[p + 11]];
    put('solids', p, Math.min(...xs), Math.min(...ys) - a[p + 12], Math.min(...zs), Math.max(...xs), Math.max(...ys), Math.max(...zs));
  }
  // An array that is filled one by one keeps room for sixteen more.
  for (const t of map.values()) { if (t.panels.length > 1) t.panels = t.panels.slice(); if (t.solids.length > 1) t.solids = t.solids.slice(); }
  return map;
}

/** What a collider stands for: a panel (its number), a solid of the ground (-1 minus its number), a trunk, a parked car, a piece of the course, a vehicle or a body. */
export interface Owner { kind: number; id: number }

export class Space {
  engine = new RAPIER.World({ x: 0, y: 0, z: 0 });
  readonly owners = new Map<number, Owner>();
  private readonly map: Map<number, Things>;
  /** The cubes that are loaded, and when somebody was last in them. */
  private cells = new Map<number, { used: number; trunks: number[]; a: number; b: number; c: number }>();
  private clock = 0;
  /** By panel: what of it is in the engine, and by how many cubes it is held. */
  private panels = new Map<number, { list: Collider[]; held: number }>();
  private solids = new Map<number, { c: Collider | null; held: number }>();
  private trunks = new Map<number, { list: Collider[]; held: number }>();
  private parked = new Map<number, { body: RigidBody; colliders: Collider[]; x: number; y: number; z: number; yaw: number; used: number }>();
  private pieces = new Map<number, { body: RigidBody; tick: number }>();
  private cars = new Map<number, { body: RigidBody; colliders: Collider[]; /** What it looked like when it was put there. */ as?: object }>();
  private seen = -1;
  private taken = 0;
  /** Something has been added or moved, and questions would not find it yet. */
  private stale = false;
  readonly town: World;
  constructor(town: World) {
    this.town = town;
    this.map = mapOf(town);
    this.engine.integrationParameters.numSolverIterations = 6;
    this.engine.integrationParameters.lengthUnit = 1;
    // After each step the wrapper looks through everything that is loaded for soft bodies that have been torn, one call into the engine for each. There are none here, and that took
    // longer than the step. What is added or removed is written down at once either way.
    const quiet = this.engine as unknown as { mapNewSoftBodies(): void; colliders: { unmapRemovedColliders(): void } };
    quiet.mapNewSoftBodies = quiet.colliders.unmapRemovedColliders = () => {};
  }
  /** Gives the memory back. The engine does not do that by itself. */
  free() { this.engine.free(); }

  own(c: Collider, kind: number, id: number, meets = ALL) {
    c.setCollisionGroups(groups(kind, meets));
    this.owners.set(c.handle, { kind, id });
    this.stale = true;
    return c;
  }
  drop(c: Collider) {
    this.owners.delete(c.handle);
    this.engine.removeCollider(c, false);
  }

  /** Loads the town around somebody who stands there: `r` metres to every side, from his feet to over his head. */
  near(x: number, y: number, z: number, r: number, up = 2.6) {
    const a1 = Math.floor((x + r) / CELL), b1 = Math.floor((y + up) / CELL), c1 = Math.floor((z + r) / CELL);
    for (let a = Math.floor((x - r) / CELL); a <= a1; a++)
      for (let b = Math.floor((y - 0.6) / CELL); b <= b1; b++)
        for (let c = Math.floor((z - r) / CELL); c <= c1; c++) {
          const k = key(a, b, c), cell = this.cells.get(k);
          if (cell) cell.used = this.clock; else this.load(k, a, b, c);
        }
    const { lot } = this.town;
    if (lot) for (const car of lot.near(x, z)) this.park(car.home.id);
  }
  private load(k: number, a: number, b: number, c: number) {
    const { trees: t } = this.town, cell = { used: this.clock, trunks: [] as number[], a, b, c }, things = this.map.get(k);
    this.cells.set(k, cell);
    if (things) {
      for (const i of things.panels) { const p = this.panels.get(i); if (p) p.held++; else { this.panels.set(i, { list: [], held: 1 }); this.panel(i); } }
      for (const p of things.solids) { const o = this.solids.get(p); if (o) o.held++; else this.solids.set(p, { c: this.solid(p), held: 1 }); }
    }
    // A trunk may stand on the edge of the next one and reach in here.
    if (t) for (const i of t.near(a * CELL - 1 - t.leans, c * CELL - 1 - t.leans, a * CELL + CELL + 1 + t.leans, c * CELL + CELL + 1 + t.leans)) {
      if (t.leans && !t.reaches(i, a * CELL - 1, c * CELL - 1, a * CELL + CELL + 1, c * CELL + CELL + 1)) continue;
      const o = i * 6, low = t.data[o + 1] - 0.5, high = t.data[o + 1] + t.data[o + 4] * 0.6;
      if (low > b * CELL + CELL || high < b * CELL) continue;
      cell.trunks.push(i);
      const there = this.trunks.get(i);
      if (there) there.held++; else this.trunks.set(i, { list: this.trunk(i), held: 1 });
    }
  }
  private unload(k: number) {
    const cell = this.cells.get(k)!, things = this.map.get(k);
    this.cells.delete(k);
    if (things) {
      for (const i of things.panels) { const p = this.panels.get(i)!; if (!--p.held) { for (const c of p.list) this.drop(c); this.panels.delete(i); } }
      for (const p of things.solids) { const o = this.solids.get(p)!; if (!--o.held) { if (o.c) this.drop(o.c); this.solids.delete(p); } }
    }
    for (const i of cell.trunks) { const o = this.trunks.get(i)!; if (!--o.held) { for (const c of o.list) this.drop(c); this.trunks.delete(i); } }
  }
  private panel(i: number) {
    const w = this.town, { panel: p, rail, open } = w.boxes[i], { list } = this.panels.get(i)!;
    if (!w.active(i)) return;
    const kind = open ? Kind.holds : p.kind === 'floor' || p.kind === 'stair' ? Kind.floor : Kind.solid;
    for (const d of panelShapes(p, rail)) list.push(this.own(this.engine.createCollider(d.setFriction(0)), kind, i));
  }
  private solid(p: number) {
    const a = this.town.ground!.solids, kind = a[p + 13], depth = Math.max(0.01, a[p + 12]), pts: number[] = [];
    for (let j = 0; j < 12; j += 3) pts.push(a[p + j], a[p + j + 1], a[p + j + 2], a[p + j], a[p + j + 1] - depth, a[p + j + 2]);
    // The floor of an underpass is a floor and nothing that anybody runs into.
    const d = kind === 7 ? null : RAPIER.ColliderDesc.convexHull(new Float32Array(pts));
    return d ? this.own(this.engine.createCollider(d.setFriction(0)), kind <= 3 || kind === 9 ? Kind.ground : Kind.solid, -1 - p) : null;
  }
  private trunk(i: number) {
    const t = this.town.trees!, o = i * 6, d = t.data, r = d[o + 3], low = d[o + 1] - 0.5, high = d[o + 1] + d[o + 4] * 0.6, list: Collider[] = [];
    if (r <= 0 || !t.solid(i)) return list;
    const post = (from: number) => { t.axis(i, from); const half = (high - from) / 2; list.push(this.own(this.engine.createCollider(RAPIER.ColliderDesc.cylinder(half, r).setTranslation(t.ax, from + half, t.az).setFriction(0)), Kind.tree, i)); };
    if (!t.slants(i)) { post(low); return list; }
    // Every slice of it is level and as round as the rules have it (shared/trunks.ts), which a cylinder laid at a slant is not.
    const bend = Math.min(high, d[o + 1] + BEND), pts: number[] = [], out = r / Math.sqrt(Math.cos(Math.PI / SIDES));
    for (const y of [low, bend]) { t.axis(i, y); for (let k = 0; k < SIDES; k++) pts.push(t.ax + out * Math.cos((k * 2 * Math.PI) / SIDES), y, t.az + out * Math.sin((k * 2 * Math.PI) / SIDES)); }
    list.push(this.own(this.engine.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts))!.setFriction(0)), Kind.tree, i));
    if (high > bend + 0.05) post(bend);
    return list;
  }
  private park(id: number) {
    const car = this.town.lot!.bodies.get(id)!, { x, y, z, yaw } = car.state, was = this.parked.get(id);
    if (was) {
      was.used = this.clock;
      if (was.x === x && was.y === y && was.z === z && was.yaw === yaw) return;
      was.x = x; was.y = y; was.z = z; was.yaw = yaw;
      was.body.setTranslation({ x, y, z }, false); was.body.setRotation(turned(yaw), false);
      this.stale = true;
      return;
    }
    const body = this.engine.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(turned(yaw))), colliders = car.hulls.map((h) =>
      this.own(this.engine.createCollider(RAPIER.ColliderDesc.cuboid(h.width, (h.top - h.bottom) / 2, Math.abs(h.back - h.front) / 2).setTranslation(0, (h.top + h.bottom) / 2, (h.front + h.back) / 2).setDensity(0).setFriction(0), body), Kind.parked, id));
    this.parked.set(id, { body, colliders, x, y, z, yaw, used: this.clock });
  }
  /** Parked cars round a place, where they are and what they consist of. */
  lots(x: number, z: number, r: number, each: (at: { x: number; y: number; z: number; yaw: number }, id: number, hulls: readonly Hull[]) => void) {
    for (const [id, p] of this.parked) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) each(p, id, this.town.lot!.bodies.get(id)!.hulls);
  }
  parkedIn(id: number): readonly Collider[] { return this.parked.get(id)?.colliders ?? []; }
  /** Something in here is not where it was, and the next question has to know. */
  soil() { this.stale = true; }

  /** What has broken, fallen, been pushed or come back since the last time. */
  sync(pushing = false) {
    this.mend();
    this.move(null, pushing);
    if (++this.clock % LOOKS) return;
    for (const [k, cell] of this.cells) if (this.clock - cell.used > KEEPS) this.unload(k);
    for (const [id, p] of this.parked) if (this.clock - p.used > KEEPS) { for (const c of p.colliders) this.owners.delete(c.handle); this.engine.removeRigidBody(p.body); this.parked.delete(id); }
  }
  /** Walls and trunks that have broken or come back, and parked cars that have been pushed. */
  mend() {
    const w = this.town, { course } = w;
    // Panels that a piece takes along are gone with its first tick, and nobody says so.
    let taken = 0;
    if (course?.def.pieces) for (let i = 0; i < course.def.pieces.length; i++) if (course.def.pieces[i].from && course.begun(i)) taken += i + 1;
    if (this.seen !== w.revision || this.taken !== taken) {
      this.seen = w.revision; this.taken = taken;
      for (const [i, p] of this.panels) {
        const on = w.active(i);
        if (on === p.list.length > 0) continue;
        if (on) { this.panel(i); continue; }
        for (const c of p.list) this.drop(c);
        p.list.length = 0;
      }
      if (w.trees) for (const [i, o] of this.trunks) {
        const on = w.trees.solid(i);
        if (on === o.list.length > 0) continue;
        for (const c of o.list) this.drop(c);
        o.list = this.trunk(i);
      }
    }
    if (w.lot) for (const car of w.lot.changed) if (this.parked.has(car.home.id)) this.park(car.home.id);
  }
  /** How much is loaded, for whoever measures. */
  get size() { return this.owners.size; }
  /** Moving pieces and vehicles, to where they are now. `pushing`: with the speed they have, for the step that follows; else they are simply there. */
  move(own: VehicleState | null = null, pushing = false) {
    const { course, boats } = this.town;
    if (course) for (let i = 0; i < (course.def.pieces?.length ?? 0); i++) {
      const there = course.here(i), known = this.pieces.get(i);
      if (!there) {
        if (known) { for (let j = 0; j < known.body.numColliders(); j++) this.owners.delete(known.body.collider(j).handle); this.engine.removeRigidBody(known.body); this.pieces.delete(i); }
        continue;
      }
      const { r, p } = course.pose(i), at = { x: p[0], y: p[1], z: p[2] }, q = fromMatrix(r);
      if (known) {
        const t = known.body.translation(), n = known.body.rotation();
        if (Math.abs(t.x - at.x) + Math.abs(t.y - at.y) + Math.abs(t.z - at.z) < 1e-5 && Math.abs(n.x * q.x + n.y * q.y + n.z * q.z + n.w * q.w) > 1 - 1e-9) continue;
        if (pushing && Math.abs(t.x - at.x) + Math.abs(t.y - at.y) + Math.abs(t.z - at.z) < 2) { known.body.setNextKinematicTranslation(at); known.body.setNextKinematicRotation(q); }
        else { known.body.setTranslation(at, false); known.body.setRotation(q, false); }
        this.stale = true;
        continue;
      }
      const body = this.engine.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z).setRotation(q));
      for (const b of course.def.pieces![i].blocks)
        this.own(this.engine.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(0.004, b.half[0]), Math.max(0.004, b.half[1]), Math.max(0.004, b.half[2])).setTranslation(...b.at).setRotation(turned(b.yaw ?? 0, b.pitch ?? 0)).setFriction(0), body), b.holds ? Kind.holds : Kind.piece, i);
      this.pieces.set(i, { body, tick: course.now });
    }
    if (boats) for (const v of boats) {
      // One that a piece of the course carries along is that piece. A number that no such piece belongs to only locks its doors.
      const as = shapeOf(v); if (this.cars.get(v.id)?.as !== as && this.cars.has(v.id)) this.forget(v.id);
      const known = this.cars.get(v.id), there = (v.held === undefined || (v.held >= 0 && course?.def.pieces?.[v.held]?.vehicle === undefined)) && (v.kind !== 'glassBoat' || v.health > 0) && v !== own;
      if (!there) { if (known) this.forget(v.id); continue; }
      const [x, y, z] = v.position, [a, b, c, d] = heading(v);
      const kind = v.kind === 'glassBoat' ? Kind.boat : manned(v) ? Kind.driven : Kind.car;
      if (known) {
        for (const o of known.colliders) if (this.owners.get(o.handle)!.kind !== kind) this.own(o, kind, v.id);
        const t = known.body.translation(), q = known.body.rotation();
        if (Math.abs(t.x - x) + Math.abs(t.y - y) + Math.abs(t.z - z) + Math.abs(q.x - a) + Math.abs(q.y - b) + Math.abs(q.z - c) + Math.abs(q.w - d) < 1e-5) continue;
        if (pushing && Math.abs(t.x - x) + Math.abs(t.y - y) + Math.abs(t.z - z) < 2) { known.body.setNextKinematicTranslation({ x, y, z }); known.body.setNextKinematicRotation({ x: a, y: b, z: c, w: d }); }
        else { known.body.setTranslation({ x, y, z }, false); known.body.setRotation({ x: a, y: b, z: c, w: d }, false); }
        this.stale = true;
        continue;
      }
      const { wide, front, back, low, top } = as,
        body = this.engine.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z).setRotation({ x: a, y: b, z: c, w: d }));
      if (v.kind === 'glassBoat') { this.cars.set(v.id, { as, body, colliders: ship(wide, front, low, top).map((c) => this.own(this.engine.createCollider(c.setDensity(0).setFriction(0), body), kind, v.id)) }); continue; }
      this.cars.set(v.id, { as, body, colliders: [this.own(this.engine.createCollider(RAPIER.ColliderDesc.cuboid(wide, (top - low) / 2, (front + back) / 2).setTranslation(0, (top + low) / 2, (back - front) / 2).setDensity(0).setFriction(0), body), kind, v.id)] });
    }
    if (boats) for (const id of this.cars.keys()) if (!boats.some((v) => v.id === id)) this.forget(id);
  }
  private forget(id: number) {
    const known = this.cars.get(id)!;
    for (const c of known.colliders) this.owners.delete(c.handle);
    this.engine.removeRigidBody(known.body);
    this.cars.delete(id);
  }
  /** Questions find what has just been added or moved. The engine only learns that in a step, so this is one of no time worth speaking of. With none at
   * all it forgets what stands still: of 300 walls three in a hundred could not be found any more (tests/physics/space.test.ts). Never between the speed somebody is given and the step he takes with it:
   * what touches him gives him one of its own here, and a big one. */
  fresh() {
    if (!this.stale) return;
    this.stale = false;
    const dt = this.engine.timestep;
    this.engine.timestep = INSTANT;
    this.engine.step();
    this.engine.timestep = dt;
  }

  private readonly still = { x: 0, y: 0, z: 0, w: 1 };
  private uprights = new Map<number, ReturnType<typeof upright>>();
  /** An upright round body from just above a step to the crown of his head. Two millimetres thinner than he is, so that whoever only touches something is not in it. */
  private body(r: number, h: number) {
    const half = Math.max(0.01, (h - SHIN) / 2 - 0.004), k = Math.max(0.005, r - 0.002), id = Math.round(k * 1000) * 10000 + Math.round(half * 1000);
    let c = this.uprights.get(id);
    if (!c) this.uprights.set(id, (c = upright(k, half)));
    return c;
  }
  /** What a standing body of this size would be stuck in, or null. */
  inside(x: number, y: number, z: number, r: number, h: number, kinds: number = WALLS, but?: RigidBody, only?: (c: Collider) => boolean): Collider | null {
    const c = this.body(r, h);
    return this.engine.intersectionWithShape({ x, y: y + SHIN + (h - SHIN) / 2, z }, this.still, c, undefined, groups(ALL, kinds), undefined, but, only);
  }
  /** How far a body gets on its straight way from one place to another: 1 is all of it. */
  sweep(from: Readonly<Vec3>, to: Readonly<Vec3>, r: number, h: number, kinds: number = WALLS, but?: RigidBody) {
    const c = this.body(r, h), up = SHIN + (h - SHIN) / 2;
    return this.engine.castShape({ x: from[0], y: from[1] + up, z: from[2] }, this.still, { x: to[0] - from[0], y: to[1] - from[1], z: to[2] - from[2] }, c, 0, 1, true, undefined, groups(ALL, kinds), undefined, but);
  }
  ownerOf(c: Collider) { return this.owners.get(c.handle); }
}

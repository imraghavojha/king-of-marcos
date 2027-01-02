import RAPIER, { type Collider, type PhysicsHooks, type RigidBody } from './rapier.ts';
import { groups, Kind, type Space } from './space.ts';
import { AFLOAT, handling, heading, outline, shapeOf, type Meeting, type Motion } from '../shared/vehicle.ts';
import { goes, hasTyres, heft } from '../shared/car.ts';
import { tiltOf, yawOf } from '../shared/car-grid.ts';
import { turned } from './shapes.ts';
import { ANIMS } from '../shared/constants.ts';
import type { VehicleState } from '../shared/types.ts';

// The body of a car, a boat or a horse against everything solid, for the host and for the machine of whoever drives alike. How fast it wants to go and
// how it steers is told by its wheels (shared/vehicle.ts, shared/car.ts). Here it goes there, and the engine says how far, which way it is turned by what it
// meets and what it has left of its speed. Whatever it can push is pushed by its weight.

/** A vehicle that is met is a column for the one that meets it: two that are in each other part to the side, and none is lifted onto the other. What
 * it runs into itself meanwhile, a wall behind it, meets it as high as it is: that is STUFF. */
/** Stops a hull: the town, whatever is parked, moving pieces, other vehicles. Not the ground, its wheels know about that, and nobody on foot (cars.ts). */
const STUFF = 16384;
const FAST = Kind.solid | Kind.floor | Kind.holds | Kind.tree | Kind.piece, MEETS = FAST | Kind.parked | Kind.car | Kind.driven;
/** Metres that it goes in one step of the engine beside something solid. */
const FINE = 0.35;
/** Weight of a parked car, and of one that is nudged aside at walking pace: that is pressure and not thirty crashes a second. */
const PARKED = 1500, NUDGED = 150, SLOW = 3.5;
/** Metres by which the lower edge of a parked one is higher while it rolls: a kerb is for its wheels. */
const LIFT = 0.2;
/** So round are its corners, and of the speed at which two things meet so much they have left when they part. */
const ROUND = 0.05, BOUNCE = 0.2, SCRAPES = 0.5;
/** Steel folds: of the speed at which two things meet, they part with no more than this share. */
const BACK = 0.12;
/** Metres that it is set out of another car in one tick, before it drives on. Every car moves in its own turn, so the last one may have been left standing in the one before. */
const PARTS = 0.12;
/** Metres above the road that its wheels still climb, as in shared/vehicle.ts. A ramp, a kerb and the edge of a deck are the road. It was counted from the lower edge of the
 * bodywork, and that of a horse is its belly: it went through every table and bench. */
const CLIMBS = 0.64, /** With wheels as small as those of a golf cart a third of a metre is a wall. It flew over it, a metre and a half high. */ SMALL = 0.1;
/** Half the length of the awning of a boat, as it is drawn (client/vehicles/specs.ts). */
const AWNING = 4.15;
/** Metres from the waterline of a boat to the edge of its deck, nearly: higher the earth does not come beside it. And the size of the squares in which the bank is looked at. */
const SILL = 0.3, BANK = 0.5;
/** Metres of its flank that something ahead may stand in and is still only grazed. */
const GRAZE = 0.05;
/** What holds it at its side pushes across its way, give or take twelve degrees. The round corner of its nose at the edge of the next piece already pushes it back. */
const SQUARE = 0.2;
/** Metres that two cars may be in each other without anybody seeing it. */
const SINKS = 0.02;
const TICK = 1 / 30;

/** A horse with a man on it, kilograms. */
const RIDER = 560, DEAD = ANIMS.indexOf('death');
/** What stands here for a vehicle, a parked car or an enemy on his horse as long as the step lasts: as heavy as it is, and free to give way. The ones everybody else asks about stay as they are. */
interface Other { body: RigidBody; car?: VehicleState; /** Somebody of theirs on a horse. The engine moves him in his own turn (sim/authority.ts), out of the way of what has pushed him here. */ rider?: true; id: number; vx: number; vz: number; /** Metres that it went in the engine meanwhile: with its back to a wall none, whatever its speed says. */ gx: number; gz: number }

type Placed = (x: number, z: number, turn: number) => { p: { x: number; y: number; z: number }; q: { x: number; y: number; z: number; w: number } };
type Hulk = (InstanceType<typeof RAPIER.RoundCuboid> | InstanceType<typeof RAPIER.RoundConvexPolyhedron>) & { halfExtents: { x: number; y: number; z: number } };
/** A boat runs to a point before its deck, over 1.6 m. With a flat bow it stood before a drowned tree and pushed for ever; so it glances off. */
function bow(w: number, h: number, l: number) {
  const plan = [[0, -l], [w, 1.6 - l], [w, l]];
  return new Float32Array(plan.flatMap(([x, z]) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [a * x, b * h, z]))));
}

export class Driver {
  readonly space: Space;
  private readonly hulls = new Map<string, Hulk>();
  private readonly met: Meeting = { wall: 0, car: 0, cars: [], parked: [], riders: [] };
  private readonly others: Other[] = [];
  private readonly touched = new Set<number>();
  /** What it rolls over in this tick. */
  private readonly under = new Set<number>();
  /** What it only brushes past in this tick. */
  private readonly grazed = new Set<number>();
  /** m/s of the fastest moving piece that has pushed in this tick, and of its own nose or tail as it swung round. */
  private pushed = 0;
  private readonly hooks: PhysicsHooks = {
    filterContactPair: (a, b) => (this.under.has(a) || this.under.has(b) || this.grazed.has(a) || this.grazed.has(b) ? null : RAPIER.SolverFlags.COMPUTE_IMPULSE),
    filterIntersectionPair: () => false,
  };
  /** Rapier 0.21 asks its hooks only in a step that has a queue for events (pipeline/physics_pipeline.ts). Without it every kerb under the wheels was a wall as soon as anything else was near. */
  private readonly events = new RAPIER.EventQueue(true);
  constructor(space: Space) { this.space = space; }
  /** The awning of a boat: as wide as its deck, and square where its bow already runs to a point. Two that lay side by side had their roofs in each other. Only another boat meets it. */
  private readonly awning = new RAPIER.RoundCuboid(outline.glassBoat.wide - ROUND, 0.75, AWNING - ROUND, ROUND);

  private hull(kind: string, w: number, h: number, l: number) {
    let c = this.hulls.get(kind);
    if (!c) this.hulls.set(kind, (c = kind === 'glassBoat' ? Object.assign(new RAPIER.RoundConvexPolyhedron(bow(w - ROUND, h - ROUND, l - ROUND), undefined, ROUND), { halfExtents: { x: w - ROUND, y: h - ROUND, z: l - ROUND } }) : new RAPIER.RoundCuboid(w - ROUND, h - ROUND, l - ROUND, ROUND)));
    return c;
  }
  /**
   * One tick of it. `at` is where it is and how it goes, and afterwards where it has come to and what it has left. `strikes`: what it would run into and might break;
   * true if something has given way. Null: nothing was in its way, and it is where it wanted to be.
   */
  go(own: VehicleState, at: Motion, mass: number, inertia: number, ahead = 0, strikes?: (panels: readonly number[], stems: readonly number[]) => boolean): Meeting | null {
    if (own.kind !== 'glassBoat' || !this.banks(own, at)) return this.goes(own, at, mass, inertia, ahead, strikes);
    const met = this.goes(own, at, mass, inertia, ahead, strikes);
    for (const c of this.shore) this.space.drop(c);
    this.shore.length = 0;
    return met;
  }
  /**
   * The bank, for a boat. Its wheels tell a car of the ground; a boat was told of it only under its middle, and with 4.7 m of bow ahead a hill stood in it up to the waist of the man at the
   * helm. Where the earth is higher than the edge of its deck there is a wall for it here, as long as the step lasts, along the line at which the earth is as high as that.
   * False: there is none beside it.
   */
  private banks(own: VehicleState, at: Motion): boolean {
    const { ground } = this.space.town, { wide, front, back } = outline[own.kind]; if (!ground) return false;
    const line = at.y + SILL, far = Math.hypot(at.vx, at.vz) * TICK + Math.abs(at.turn) * TICK * front + BANK, s = Math.sin(at.yaw), c = Math.cos(at.yaw), high = (x: number, z: number) => ground.terrainHeight(x, z) - line;
    let near = false;
    for (let z = -front - far; z <= back + far + BANK && !near; z += BANK * 1.5) for (const x of [-wide - far, 0, wide + far]) if (high(at.x + x * c + z * s, at.z - x * s + z * c) > 0) { near = true; break; }
    if (!near) return false;
    // Squares of a grid that lies still in the world, so that host and client put the same walls there. What is over the line of each is cut out of it.
    const r = front + far, i1 = Math.ceil((at.x + r) / BANK), k0 = Math.floor((at.z - r) / BANK), k1 = Math.ceil((at.z + r) / BANK);
    let before: number[] = [], now: number[] = [];
    for (let i = Math.floor((at.x - r) / BANK); i <= i1; i++, before = now, now = []) for (let k = k0; k <= k1; k++) {
      now.push(high(i * BANK, k * BANK)); const n = k - k0; if (!before.length || !n) continue;
      const dx = (i - 0.5) * BANK - at.x, dz = (k - 0.5) * BANK - at.z; if (Math.abs(dx * c - dz * s) > wide + far + BANK || Math.abs(dx * s + dz * c) > r + BANK) continue;
      const corners = [[i - 1, k - 1, before[n - 1]], [i, k - 1, now[n - 1]], [i, k, now[n]], [i - 1, k, before[n]]], plan: number[] = [];
      for (let m = 0; m < 4; m++) { const [x, z, h] = corners[m], [X, Z, H] = corners[(m + 1) % 4]; if (h > 0) plan.push(x * BANK, z * BANK); if (h > 0 !== H > 0) { const t = h / (h - H); if (t > 0.02 && t < 0.98) plan.push((x + (X - x) * t) * BANK, (z + (Z - z) * t) * BANK); } }
      if (plan.length < 6) continue;
      const points = new Float32Array(plan.length * 3); for (let m = 0; m < plan.length; m += 2) { points.set([plan[m], at.y - 1, plan[m + 1]], m * 3); points.set([plan[m], at.y + 3, plan[m + 1]], m * 3 + 3); }
      const hull = RAPIER.ColliderDesc.convexHull(points); if (hull) this.shore.push(this.space.own(this.space.engine.createCollider(hull.setFriction(SCRAPES)), Kind.solid, -1));
    }
    return this.shore.length > 0;
  }
  private readonly shore: Collider[] = [];
  private goes(own: VehicleState, at: Motion, mass: number, inertia: number, ahead: number, strikes?: (panels: readonly number[], stems: readonly number[]) => boolean): Meeting | null {
    const { space, met } = this, { town, engine } = space, { wide, front, back, low, top } = outline[own.kind], far = Math.hypot(at.vx, at.vz) * TICK, X = at.x + at.vx / 30, Z = at.z + at.vz / 30, yaw = at.yaw + at.turn / 30, x0 = at.x, z0 = at.z, yaw0 = at.yaw;
    const free = () => { at.x = X; at.z = Z; at.yaw = yaw; return null; };
    const still = far < 1e-5 && Math.abs(at.turn) < 1e-5, reach = Math.max(front, back) + wide, near = (o: VehicleState) => { const u = shapeOf(o), r = reach + Math.max(u.front, u.back) + u.wide + far + 0.2; return (o.position[0] - at.x) ** 2 + (o.position[2] - at.z) ** 2 < r * r && Math.abs(o.position[1] - at.y) < 1.8; };
    // One that stands and that nobody comes near needs no answer.
    if (still && !town.course && !town.boats?.some((o) => o.id !== own.id && o.held === undefined && near(o))) return null;
    space.mend();
    space.move();
    space.near(at.x, at.y, at.z, Math.max(front, back) + far + 0.4, top);
    space.fresh();
    const climbs = own.kind === 'golfCart' ? SMALL : CLIMBS - low, long = (front + back) / 2, mid = (back - front) / 2, high = (top - low) / 2, shape = this.hull(own.kind, wide, high, long),
      // Seen from its origin the middle of the hull lies behind or before it, and above.
      placed = (x: number, z: number, turn: number) => { const q = spun(turn, at.pitch, at.roll), o = turnBy(q, 0, (low + top) / 2, mid); return { p: { x: x + o.x, y: at.y + o.y, z: z + o.z }, q }; },
      mine = (c: Collider) => { if (this.under.has(c.handle)) return false; const o = space.ownerOf(c); return !(o && o.id === own.id && (o.kind === Kind.car || o.kind === Kind.driven)); }, meets = own.kind === 'glassBoat' ? MEETS & ~Kind.floor : MEETS;
    const { p, q } = placed(X, Z, yaw);
    this.under.clear();
    if (own.kind !== 'glassBoat') this.rolls(p, q, shape, climbs);
    if (!engine.intersectionWithShape(p, q, shape, undefined, groups(0xffff, meets), undefined, undefined, mine) && !town.boats?.some((o) => o.id !== own.id && o.kind === 'glassBoat' && o.held === undefined && near(o) && this.beside(own, o, p, q, shape)) && !this.riders(own, at, far).some((i) => { const o = this.mounted(i); return shape.intersectsShape(p, q, shape, o.p, o.q); })) return free();
    // What may break is told what comes at it before it has to hold.
    if (strikes) for (let n = 0; n < 4; n++) {
      const { p, q } = placed(at.x + at.vx * TICK, at.z + at.vz * TICK, yaw), panels: number[] = [], stems: number[] = [];
      engine.intersectionsWithShape(p, q, shape, (c) => { const o = space.ownerOf(c); const list = o?.kind === Kind.tree ? stems : panels; if (o && o.id >= 0 && !c.parent() && !this.under.has(c.handle) && !list.includes(o.id)) list.push(o.id); return true; }, undefined, groups(0xffff, Kind.solid | Kind.floor | Kind.holds | Kind.tree));
      if ((!panels.length && !stems.length) || !strikes(panels, stems.sort((a, b) => a - b))) break;
      space.mend(); space.fresh();
    }

    if (own.kind !== 'glassBoat') { const { p, q } = placed(at.x, at.z, at.yaw); this.rolls(p, q, shape, climbs); this.within(p, q, shape); }
    if (own.kind !== 'glassBoat') this.part(own, at, placed, shape);
    met.wall = met.car = 0; met.cars.length = met.parked.length = met.riders.length = 0;
    const body = this.stand(at.x, at.y, at.z, spun(at.yaw, at.pitch, at.roll), at.vx, at.vz, mass, inertia, 0.6, -ahead), firm = own.kind === 'glassBoat' ? FAST & ~Kind.floor : FAST,
      collider = engine.createCollider(this.bulk(own.kind, firm).setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS), body),
      hulls = own.kind === 'glassBoat' ? [collider, engine.createCollider(this.column(wide, AWNING, 0).setRestitution(BOUNCE), body)] : [collider];
    body.setAngvel({ x: 0, y: at.turn, z: 0 }, true);
    this.gather(own, at, near);
    { const { p, q } = placed(at.x, at.z, at.yaw); this.brushes(at, p, q, shape); }
    const steps = Math.max(1, Math.ceil(far / FINE)), was = engine.timestep, { vx, vz, turn: turn0 } = at;
    engine.timestep = TICK / steps;
    let walls = 0, cars = 0;
    this.touched.clear(); this.pushed = Math.abs(at.turn) * Math.max(front, back);
    for (let k = 0; k < steps; k++) {
      engine.step(this.events, this.hooks);
      for (const hull of hulls) engine.contactPairsWith(hull, (o) => {
        let push = 0;
        engine.contactPair(hull, o, (m) => { for (let i = 0; i < m.numContacts(); i++) push += Math.abs(m.contactImpulse(i)); });
        if (push <= 0) return;
        // Only those that stand in for a vehicle belong to nobody.
        if (!space.ownerOf(o)) { const body = o.parent()!.handle; if (!this.others.some((c) => c.rider && c.body.handle === body)) cars += push; this.touched.add(body); return; }
        walls += push;
        const piece = o.parent();
        if (piece) { const t = body.translation(), c = piece.translation(), v = piece.linvel(), w = piece.angvel(), x = t.x - c.x, y = t.y - c.y, z = t.z - c.z; this.pushed = Math.max(this.pushed, Math.hypot(v.x + w.y * z - w.z * y, v.z + w.x * y - w.y * x)); }
      });
    }
    engine.timestep = was;
    const t = body.translation(), v = body.linvel(), f = turnBy(body.rotation(), 0, 0, -1), turned = Math.atan2(-f.x, -f.z);
    at.x = t.x; at.z = t.z; at.turn = body.angvel().y;
    const keeps = this.bound(v, vx, vz, vx, vz); at.vx = v.x; at.vz = v.z; at.turn *= keeps;
    at.yaw += Math.atan2(Math.sin(turned - at.yaw), Math.cos(turned - at.yaw));
    // Wedged between two cars the engine finds no answer either: at 9 km/h one was turned by 38 degrees in a tick and had its whole life struck out of it. No blow turns it faster than its ends
    // could have come at what it met, and none is harder than the two came together.
    let other = 0; for (const o of this.others) if (this.touched.has(o.body.handle)) other = Math.max(other, Math.hypot(o.vx, o.vz));
    const closing = Math.hypot(vx, vz) + other, whirl = (Math.max(closing, this.pushed) * 1.5 + 1) / Math.max(front, back), may = (Math.abs(turn0) + whirl) * TICK, round = Math.atan2(Math.sin(at.yaw - yaw0), Math.cos(at.yaw - yaw0));
    if (Math.abs(round) > may) { at.yaw = yaw0 + Math.sign(round) * may; at.turn = Math.max(-whirl, Math.min(whirl, at.turn)); }
    met.wall = walls / mass; met.car = Math.min(cars / mass, (Math.max(closing, this.pushed) + SLOW / 2) * (1 + BOUNCE));
    this.settle(own.id, vx, vz);
    engine.removeRigidBody(body);
    // The engine lets things sink into each other for a moment. A car stands in no wall: if its tail has swung into one, it is set beside it, and where there is no room for that it has not turned.
    if (!this.apart(at, placed, shape, firm)) { const x = at.x, z = at.z, turned = at.yaw; at.x = x0; at.z = z0; at.yaw = yaw0; at.turn = 0; if (!this.apart(at, placed, shape, firm)) { at.x = x; at.z = z; at.yaw = turned; } }
    // Whoever is hit gives way in its own turn, and only as far as there is room for it. Until then it stands where it stands, and nobody drives into it.
    if (own.kind !== 'glassBoat') for (let k = 0; k < 3 && this.part(own, at, placed, shape, far + PARTS, true); k++);
    // With a wall at its back there is no such way: it came off the wall and turned, into the one that had pushed it there. Then it goes that share of its way after which it is no deeper in it than it was.
    if (own.kind !== 'glassBoat' && this.inside(own, at, placed, shape, true).deep > SINKS) {
      const to = { x: at.x, z: at.z, yaw: at.yaw }, was = Math.max(SINKS, this.inside(own, { x: x0, z: z0, yaw: yaw0 }, placed, shape, true).deep);
      let share = 0;
      for (let k = 0, step = 0.5; k < 5; k++, step /= 2) { const s = share + step; if (this.inside(own, { x: x0 + (to.x - x0) * s, z: z0 + (to.z - z0) * s, yaw: yaw0 + (to.yaw - yaw0) * s }, placed, shape, true).deep <= was) share = s; }
      at.x = x0 + (to.x - x0) * share; at.z = z0 + (to.z - z0) * share; at.yaw = yaw0 + (to.yaw - yaw0) * share; at.turn *= share;
    }
    this.others.length = 0;
    // Whoever is put down inside something, or let go in it, comes out in a few ticks and does not leap.
    const gone = Math.hypot(at.x - x0, at.z - z0), most = far + PARTS;
    if (gone > most) { at.x = x0 + ((at.x - x0) * most) / gone; at.z = z0 + ((at.z - z0) * most) / gone; }
    space.soil();
    return met;
  }

  /** One tick of a parked car that somebody has run into: with its own hulls, until something stops it. `v`: metres per second and its turn, and afterwards what is left of that. */
  coast(id: number, v: [number, number, number]) {
    const { space, under } = this, { engine, town } = space, car = town.lot!.bodies.get(id)!, b = car.state, far = Math.hypot(v[0], v[2]) / 30;
    space.mend(); space.move();
    space.near(b.x, b.y, b.z, 3.4 + far, 2);
    space.fresh();
    under.clear();
    for (const c of space.parkedIn(id)) under.add(c.handle);
    const body = this.stand(b.x, b.y, b.z, turned(b.yaw), v[0], v[2], PARKED, (PARKED * (2.3 * 2.3 + 1)) / 3);
    body.setAngvel({ x: 0, y: v[1], z: 0 }, true);
    for (const h of car.hulls) engine.createCollider(RAPIER.ColliderDesc.cuboid(h.width, (h.top - h.bottom) / 2 - LIFT / 2, Math.abs(h.back - h.front) / 2).setTranslation(0, (h.top + h.bottom + LIFT) / 2, (h.front + h.back) / 2)
      .setDensity(0).setFriction(SCRAPES).setCollisionGroups(groups(Kind.stand, MEETS)).setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS), body);
    const was = engine.timestep;
    engine.timestep = TICK;
    engine.step(this.events, this.hooks);
    engine.timestep = was;
    const t = body.translation(), go = body.linvel(), f = turnBy(body.rotation(), 0, 0, -1), at = { x: t.x, z: t.z, yaw: Math.atan2(-f.x, -f.z) };
    v[0] = go.x; v[1] = body.angvel().y; v[2] = go.z;
    engine.removeRigidBody(body);
    under.clear();
    space.soil();
    return at;
  }

  /** Of what it touches here, all that its wheels take: where they would stand is no higher than they climb. */
  private rolls(p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }, shape: Hulk, climbs: number) {
    // Its underside as it lies now, with nose and lean: two wheels up a ramp and the other two on the road, the ramp is under it and no wall before it.
    const { space: { engine, town }, under } = this, up = turnBy(q, 0, 1, 0), half = shape.halfExtents.y + ROUND, steep = Math.max(up.y, 0.5), tiltX = -up.x / steep, tiltZ = -up.z / steep;
    engine.intersectionsWithShape(p, q, shape, (o) => {
      if (under.has(o.handle)) return true;
      const t = o.contactShape(shape, p, q, 0);
      if (!t) return true;
      const l = Math.hypot(t.normal1.x, t.normal1.z), k = l > 0.01 ? 0.06 / l : 0, x = t.point1.x - t.normal1.x * k, z = t.point1.z - t.normal1.z * k,
        low = p.y - half + (x - p.x) * tiltX + (z - p.z) * tiltZ, high = low + climbs, from = high + 1,
        far = o.castRay(new RAPIER.Ray({ x, y: from, z }, { x: 0, y: -1, z: 0 }), 3, true), top = far < 0 ? t.point1.y : from - far;
      if (top <= high && Math.max(town.groundHeight(x, z, high, true), town.course?.top(x, z, high) ?? -Infinity) >= top - 0.08) under.add(o.handle);
      return true;
    }, undefined, groups(0xffff, Kind.solid | Kind.floor | Kind.piece));
  }
  /**
   * So that nothing fast goes through a thin wall the engine looks FINE metres ahead, and it looks as far to all sides: what stands a hand's breadth beside the way of a
   * vehicle, or under it, was a wall that lies diagonally before it. A dirt bike lost 28 km/h at every other joint of a garden wall, until it burned, and a pickup stopped
   * dead beside a house. Here the way ahead is asked: what its body does not meet there, or with no more than the outermost centimetres of its flank, does not stop it. What
   * it lies against already holds it on that side as before, and out of what it has brushed it is set afterwards (`apart`).
   */
  private brushes(at: Motion, p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }, shape: Hulk) {
    const { space: { engine }, grazed, under } = this, fx = -Math.sin(at.yaw), fz = -Math.cos(at.yaw), goes = (at.vx * fx + at.vz * fz) * TICK, over = (at.vz * fx - at.vx * fz) * TICK;
    grazed.clear();
    // Whoever slides across the road meets things with his flank.
    if (Math.abs(goes) < 0.05 || Math.abs(over) > Math.abs(goes) * 0.4) return;
    const more = goes + Math.sign(goes) * FINE, { x, y, z } = shape.halfExtents, long = z + Math.abs(more) / 2, o = turnBy(q, 0, 0, -more / 2), mid = { x: p.x + o.x, y: p.y + o.y, z: p.z + o.z }, what = groups(0xffff, Kind.solid | Kind.floor | Kind.holds | Kind.tree),
      wide = new RAPIER.RoundCuboid(x + FINE, y + FINE, long, ROUND), slim = new RAPIER.RoundCuboid(x - GRAZE, y - 0.01, long, ROUND);
    engine.intersectionsWithShape(mid, q, wide, (c) => { if (!under.has(c.handle)) grazed.add(c.handle); return true; }, undefined, what);
    if (grazed.size) engine.intersectionsWithShape(mid, q, slim, (c) => { grazed.delete(c.handle); return true; }, undefined, what);
    // Another one that stands or goes the same way. Whoever comes across it is met as before.
    for (const other of this.others) {
      if (Math.abs(other.vz * fx - other.vx * fz) > 1.5) continue;
      for (let n = 0; n < other.body.numColliders(); n++) { const c = other.body.collider(n); if (c.intersectsShape(wide, mid, q) && !c.intersectsShape(slim, mid, q)) grazed.add(c.handle); }
    }
    for (const h of grazed) {
      const t = engine.getCollider(h)?.contactShape(shape, p, q, FINE), l = t ? Math.hypot(t.normal1.x, t.normal1.z) : 0;
      if (t && l > 0.3 && Math.abs(t.normal1.x * fx + t.normal1.z * fz) < SQUARE * l) grazed.delete(h);
    }
  }
  /**
   * What it stands deep in, or has overhead: the way out of that is up or down, and up or down the engine may not move it. It answered with the six thousandth part of that
   * push that points sideways, and a bus that stood 55 cm in the river bed left its step at 1,800 m/s. As in `apart` it is no wall, so for this tick it is none.
   */
  private within(p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }, shape: Hulk) {
    const { space: { engine }, under } = this;
    engine.intersectionsWithShape(p, q, shape, (o) => {
      const t = under.has(o.handle) ? null : o.contactShape(shape, p, q, 0);
      if (t && t.distance < 0 && Math.hypot(t.normal1.x, t.normal1.z) < 0.3) under.add(o.handle);
      return true;
    }, undefined, groups(0xffff, FAST));
  }
  /** Moves it out of what it is in, by the shortest way over the ground. False: there is none within half a metre. */
  private apart(at: Motion, placed: Placed, shape: Hulk, firm: number) {
    const { space } = this, { x, z } = at, half = shape.halfExtents, wide = Math.hypot(half.x, half.z) + 0.2, size = { x: wide, y: half.y + wide * 0.4, z: wide };
    for (let k = 0; k < 6; k++) {
      let deep = 0.004, nx = 0, nz = 0;
      const { p, q } = placed(at.x, at.z, at.yaw);
      space.engine.collidersWithAabbIntersectingAabb(p, size, (o) => {
        if (!((space.ownerOf(o)?.kind ?? 0) & firm) || this.under.has(o.handle)) return true;
        const t = o.contactShape(shape, p, q, 0);
        if (!t || -t.distance <= deep) return true;
        const l = Math.hypot(t.normal1.x, t.normal1.z);
        // What it only stands on or drives under says nothing about the way out.
        if (l < 0.3) return true;
        deep = -t.distance / l; nx = t.normal1.x / l; nz = t.normal1.z / l;
        return true;
      });
      if (!nx && !nz) return true;
      at.x += nx * (deep + 0.001); at.z += nz * (deep + 0.001);
      if ((at.x - x) ** 2 + (at.z - z) ** 2 > 0.25) break;
    }
    at.x = x; at.z = z;
    return false;
  }
  /** How deep it is in another vehicle as that one stands now, and the shortest way out of it over the ground. `leaves`: but for what that one drives on by itself in this tick, if its turn is still to come. */
  private readonly way = { deep: 0, x: 0, z: 0 };
  private inside(own: VehicleState, at: { x: number; z: number; yaw: number }, placed: Placed, shape: Hulk, leaves: boolean) {
    const { space, way } = this, { p, q } = placed(at.x, at.z, at.yaw);
    way.deep = 0.01; way.x = way.z = 0;
    space.engine.intersectionsWithShape(p, q, shape, (o) => {
      const it = space.ownerOf(o); if (!it || it.id === own.id) return true;
      const t = o.contactShape(shape, p, q, 0), l = t ? Math.hypot(t.normal1.x, t.normal1.z) : 0;
      if (!t || l <= 0.3) return true;
      const x = t.normal1.x / l, z = t.normal1.z / l, goes = leaves && it.id > own.id ? this.others.find((c) => c.id === it.id && c.car) : undefined, d = -t.distance / l - (goes ? Math.max(0, Math.min(-(goes.vx * x + goes.vz * z) * TICK, -(goes.gx * x + goes.gz * z))) : 0);
      if (d > way.deep) { way.deep = d; way.x = x; way.z = z; }
      return true;
    }, undefined, groups(0xffff, leaves ? Kind.car | Kind.driven | Kind.parked : Kind.car | Kind.driven));
    return way;
  }
  /** Out of another vehicle, and not into a wall. True if it moved. */
  private part(own: VehicleState, at: Motion, placed: Placed, shape: Hulk, most = PARTS, leaves = false) {
    const { space } = this, { deep, x: nx, z: nz } = this.inside(own, at, placed, shape, leaves);
    if (!nx && !nz) return false;
    const far = Math.min(deep, most), x = at.x + nx * far, z = at.z + nz * far, there = placed(x, z, at.yaw);
    if (space.engine.intersectionWithShape(there.p, there.q, shape, undefined, groups(0xffff, leaves ? FAST : FAST | Kind.parked), undefined, undefined, (o) => !this.under.has(o.handle))) return false;
    at.x = x; at.z = z;
    return true;
  }
  /** A boat is not in the space, or nobody could stand on its deck. */
  private beside(own: VehicleState, o: VehicleState, p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }, shape: Hulk) {
    const [a, b, c, d] = heading(o), turn = { x: a, y: b, z: c, w: d }, { front, back, low, top } = shapeOf(o), m = turnBy(turn, 0, (low + top) / 2, (back - front) / 2);
    const there = { x: o.position[0] + m.x, y: o.position[1] + m.y, z: o.position[2] + m.z };
    if (own.kind !== 'glassBoat') { const { wide } = outline.glassBoat; return shape.intersectsShape(p, q, this.hull('glassBoat', wide, (top - low) / 2, (front + back) / 2), there, turn); }
    return shape.intersectsShape(p, q, shape, there, turn) || this.awning.intersectsShape(p, q, this.awning, there, turn) || this.awning.intersectsShape(p, q, shape, there, turn) || shape.intersectsShape(p, q, this.awning, there, turn);
  }
  /**
   * Whoever of theirs sits on a horse near this one: a car throws them aside (sim/cars.ts), a horse has to get past them. Nothing told it that they are there, and at a gallop it
   * carried the horse of a knight before its breast for twelve metres, their heads in each other, and was no slower for it. This machine and the host both have them in `soldiers`.
   */
  private riders(own: VehicleState, at: Motion, far: number) {
    const { saddled } = this, men = own.kind === 'horse' ? this.space.town.soldiers : undefined, r = 2 * (outline.horse.front + outline.horse.wide) + far;
    saddled.length = 0;
    if (men) for (let i = 0; i < men.count; i++) if (men.flags[i] & 8 && men.anim[i] !== DEAD && (men.x[i] - at.x) ** 2 + (men.z[i] - at.z) ** 2 < r * r && Math.abs(men.y[i] - at.y) < 1.8) saddled.push(i);
    return saddled;
  }
  private readonly saddled: number[] = [];
  private mounted(i: number) {
    const men = this.space.town.soldiers!, { front, back, low, top } = outline.horse, q = turned(men.yaw[i]), m = turnBy(q, 0, (low + top) / 2, (back - front) / 2);
    return { p: { x: men.x[i] + m.x, y: men.y[i] + m.y, z: men.z[i] + m.z }, q };
  }
  private stand(x: number, y: number, z: number, turn: { x: number; y: number; z: number; w: number }, vx: number, vz: number, mass: number, inertia: number, up = 0.6, mid = 0) {
    return this.space.engine.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(turn).setLinvel(vx, 0, vz)
      .enabledTranslations(true, false, true).enabledRotations(false, true, false).setCanSleep(false).setSoftCcdPrediction(FINE)
      .setAdditionalMassProperties(mass, { x: 0, y: up, z: mid }, { x: inertia, y: inertia, z: inertia }, { x: 0, y: 0, z: 0, w: 1 }));
  }
  private bulk(kind: VehicleState['kind'], meets: number, shape = outline[kind]) {
    const { wide, front, back, low, top } = shape;
    const w = wide - ROUND, h = (top - low) / 2 - ROUND, l = (front + back) / 2 - ROUND;
    return (kind === 'glassBoat' ? RAPIER.ColliderDesc.roundConvexHull(bow(w, h, l), ROUND)! : RAPIER.ColliderDesc.roundCuboid(w, h, l, ROUND)).setTranslation(0, (low + top) / 2, (back - front) / 2)
      .setDensity(0).setFriction(SCRAPES).setRestitution(kind === 'horse' ? 0 : BOUNCE).setCollisionGroups(groups(Kind.stand, meets | Kind.stand));
  }
  private column(wide: number, long: number, mid: number) {
    return RAPIER.ColliderDesc.roundCuboid(wide - ROUND, 6, long - ROUND, ROUND).setTranslation(0, 0, mid).setDensity(0).setFriction(SCRAPES).setCollisionGroups(groups(Kind.stand, Kind.stand));
  }
  /** Whatever is near enough to be pushed. */
  private gather(own: VehicleState, at: Motion, near: (o: VehicleState) => boolean) {
    const { space, others } = this, { engine } = space, fast = Math.hypot(at.vx, at.vz);
    others.length = 0;
    for (const car of space.town.boats ?? []) {
      if (car.id === own.id || car.held !== undefined || !near(car)) continue;
      const [x, y, z] = car.position, [a, b, c, d] = heading(car), [fast0, fast2] = goes(car), vx = onWire(fast0), vz = onWire(fast2), mass = car.kind === 'glassBoat' ? AFLOAT : car.kind === 'horse' ? 500 : heft(car), half = handling[car.kind].length,
        body = this.stand(x, y, z, leans(car, { x: a, y: b, z: c, w: d }), vx, vz, mass, (mass * (half * half + 1)) / 3), shape = shapeOf(car), { wide, front, back } = shape;
      engine.createCollider(this.bulk(car.kind, FAST, shape).setCollisionGroups(groups(STUFF, FAST)), body);
      engine.createCollider(this.column(wide, (front + back) / 2, (back - front) / 2).setRestitution(car.kind === 'horse' ? 0 : BOUNCE), body);
      others.push({ body, id: car.id, car, vx, vz, gx: 0, gz: 0 });
    }
    // How fast he rides the two machines do not know alike. He only holds what comes at him, and whoever rides along beside him is not held.
    for (const i of this.riders(own, at, fast * TICK)) {
      const men = space.town.soldiers!, { wide, front, back } = outline.horse, body = this.stand(men.x[i], men.y[i], men.z[i], turned(men.yaw[i]), 0, 0, RIDER, (RIDER * 2) / 3);
      engine.createCollider(this.column(wide, (front + back) / 2, (back - front) / 2).setFriction(0), body);
      others.push({ body, id: men.id[i], rider: true, vx: 0, vz: 0, gx: 0, gz: 0 });
    }
    space.lots(at.x, at.z, Math.hypot(outline[own.kind].front, outline[own.kind].back) + 3.5, (known, id, hulls) => {
      const mass = fast < SLOW ? NUDGED : PARKED, body = this.stand(known.x, known.y, known.z, turned(known.yaw), 0, 0, mass, (mass * (2.3 * 2.3 + 1)) / 3);
      let wide = 0, front = 0, back = 0;
      for (const h of hulls) {
        wide = Math.max(wide, h.width); front = Math.min(front, h.front, h.back); back = Math.max(back, h.front, h.back);
        engine.createCollider(RAPIER.ColliderDesc.cuboid(h.width, (h.top - h.bottom) / 2, Math.abs(h.back - h.front) / 2).setTranslation(0, (h.top + h.bottom) / 2, (h.front + h.back) / 2).setDensity(0).setFriction(SCRAPES).setCollisionGroups(groups(STUFF, FAST)), body);
      }
      engine.createCollider(this.column(wide, (back - front) / 2, (back + front) / 2), body);
      others.push({ body, id, vx: 0, vz: 0, gx: 0, gz: 0 });
    });
  }
  /**
   * Nobody leaves a crash faster than the fastest came into it, and nobody comes back faster than what came at him, but for the little that steel gives back. Between a bus
   * and a wall the engine found no answer in its few rounds: a saloon left at 52 km/h where nothing had come faster than 29, and threw the bus back. `v` is what it says,
   * `vx`, `vz` what this one had, `ox`, `oz` what the one had whose turn it is. Returns the share that is left.
   */
  private bound(v: { x: number; z: number }, vx: number, vz: number, ox: number, oz: number) {
    const had = Math.hypot(vx, vz), left = Math.hypot(v.x, v.z), l = had > 0.5 ? had : left;
    if (l < 1e-6) return 1;
    // In whatever direction: far faster than the fastest that had to do with it is no blow, it is the engine at a loss.
    let top = Math.max(had, Math.hypot(ox, oz), this.pushed);
    for (const o of this.others) if (this.touched.has(o.body.handle)) top = Math.max(top, Math.hypot(o.vx, o.vz));
    top = top * 1.5 + 1;
    if (left > top) { v.x *= top / left; v.z *= top / left; return top / left * this.along(v, vx, vz, ox, oz); }
    return this.along(v, vx, vz, ox, oz);
  }
  private along(v: { x: number; z: number }, vx: number, vz: number, ox: number, oz: number) {
    const had = Math.hypot(vx, vz), left = Math.hypot(v.x, v.z), l = had > 0.5 ? had : left;
    const ux = (had > 0.5 ? vx : v.x) / l, uz = (had > 0.5 ? vz : v.z) / l, own = vx * ux + vz * uz, goes = v.x * ux + v.z * uz;
    let most = Math.max(own, ox * ux + oz * uz), least = Math.min(0, ox * ux + oz * uz);
    for (const o of this.others) if (this.touched.has(o.body.handle)) { const a = o.vx * ux + o.vz * uz; most = Math.max(most, a); least = Math.min(least, a); }
    if (Math.max(most, -least) < SLOW) return 1;
    const to = Math.min(most + BACK * (most - Math.min(own, 0)), Math.max(least - BACK * (own - least), goes));
    if (to === goes) return 1;
    v.x += (to - goes) * ux; v.z += (to - goes) * uz;
    return Math.abs(goes) > 1e-6 ? Math.min(1, Math.abs(to / goes)) : 1;
  }
  /** Has it come to stand in the next car, or against something that does not give way? The next car does, but not before its own turn. */
  private cornered({ body, id }: Other, own: number) {
    const { space } = this, hull = body.collider(0); let held = false;
    if (space.engine.intersectionWithShape(hull.translation(), hull.rotation(), hull.shape, undefined, groups(0xffff, Kind.car | Kind.driven | Kind.parked), undefined, undefined, (c) => { const o = space.ownerOf(c); return !!o && (o.kind === Kind.parked || (o.id !== id && o.id !== own)); })) return true;
    space.engine.contactPairsWith(hull, (o) => { if (!held && (space.ownerOf(o)?.kind ?? 0) & FAST) space.engine.contactPair(hull, o, (m) => { if (m.numContacts() && Math.abs(m.normal().y) < 0.7) held = true; }); });
    return held;
  }
  /** Only what the blow has given them is told. Whoever moves them does it when their turn comes. */
  private settle(own: number, vx: number, vz: number) {
    const { others, met, touched, space: { engine } } = this;
    const held = others.filter((o) => o.car && this.cornered(o, own));
    for (const o of others) {
      const v = o.body.linvel(), t = o.body.translation(), spin = o.body.angvel().y * this.bound(v, o.vx, o.vz, vx, vz), dx = v.x - o.vx, dz = v.z - o.vz, hit = touched.has(o.body.handle);
      // What the engine says it has gone is no room with a wall at its back: it was pressed 22 cm into it, and whoever had hit it stood that deep in it in the picture.
      if (o.car && !held.includes(o)) { o.gx = t.x - o.car.position[0]; o.gz = t.z - o.car.position[2]; }
      engine.removeRigidBody(o.body);
      if (!hit || Math.hypot(dx, dz) < 1e-4) continue;
      if (o.rider) { met.riders.push([o.id, dx, dz]); continue; }
      if (o.car) met.cars.push([o.car, dx, dz, spin, Math.hypot(dx, dz)]);
      else met.parked.push([o.id, v.x, v.z, Math.max(0, met.car - SLOW)]);
    }
  }
}

/** As the snapshots have it, so that whoever drives into it counts with the same speed as the host. */
const onWire = (v: number) => Math.round(v * 64) / 64;
/** Yaw, then pitch with the nose up, then its right side up, as the tyres (shared/car.ts) and the picture (client/vehicles/car.ts) have it. The vehicle faces -z. It leaned
 * the other way here: with two wheels up a ramp its hull lay across the ramp like a wall, and a car stopped dead from 60 km/h. */
function spun(yaw: number, pitch: number, roll: number) {
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2), cz = Math.cos(roll / 2), sz = Math.sin(roll / 2);
  // y * x * z
  const x = cy * sx, y = sy * cx, z = -sy * sx, w = cy * cx;
  return { x: x * cz + y * sz, y: y * cz - x * sz, z: z * cz + w * sz, w: w * cz - z * sz };
}
/** One that is met leans as it does in its own turn. Upright it had ten centimetres more room before a wall than it then took, and whoever ran into it stood in it for so long. */
function leans(car: VehicleState, upright: { x: number; y: number; z: number; w: number }) {
  if (!car.chassis || !hasTyres(car.kind)) return upright;
  const [nose, side] = tiltOf(car.chassis);
  return spun(yawOf(car.chassis), nose, side);
}
function turnBy(q: { x: number; y: number; z: number; w: number }, a: number, b: number, c: number) {
  const tx = 2 * (q.y * c - q.z * b), ty = 2 * (q.z * a - q.x * c), tz = 2 * (q.x * b - q.y * a);
  return { x: a + q.w * tx + q.y * tz - q.z * ty, y: b + q.w * ty + q.z * tx - q.x * tz, z: c + q.w * tz + q.x * ty - q.y * tx };
}

import RAPIER, { type Collider, type RigidBody } from './rapier.ts';
import { BODIES, groups, Kind, SHIN, WALLS, type Space } from './space.ts';
import { STEP } from '../shared/over.ts';
import { turned } from './shapes.ts';

// Everybody who moves. Whatever wants somebody somewhere, a plan, a scene, a push or his own legs, says so with want(). solve() then lets the engine
// move all of them at once, against the town and against each other, and what comes out is where they are. Nothing puts anybody anywhere by itself.

/** What somebody is for the engine, by kind: a man, a horse with its rider, a player. */
export interface Build { /** Half his width. */ r: number; /** Up to his crown. */ h: number; /** Kilograms. */ mass: number }
export interface Body {
  key: number; kind: number; body: RigidBody; colliders: Collider[]; build: Build;
  /** Where the engine has left him, and his feet. */ x: number; y: number; z: number;
  /** Where he was wanted last, and now. */ lastX: number; lastZ: number; X: number; Y: number; Z: number; yaw: number;
  /** He keeps his place against everybody: he sits, kneels, is led by a scene. */ firm: boolean;
  /** Nothing moves him but whoever wants him: a player, whose own step has already asked the engine. */ led: boolean;
  /** He goes through people but not through walls and cars: he is thrown, or lies. */ loose: boolean;
  seen: number;
  /** Ticks for which he has not come where he is wanted. */ late: number;
  /** The tick in which he was last put somewhere. */ set: number;
  /** This tick he was put somewhere and did not go there. */ placed: boolean;
  /** He is in the air, and whoever wants him says how fast he falls. */ drops: boolean;
  /** Where he was before this tick. */ wasX: number; wasZ: number;
  /** Metres per second at which he comes down from an edge. */ falls: number;
  /** On which side he goes round what stops him: 1, -1, or 0 for not yet. */ side: number;
  /** How often in a row he has set out anew and got nowhere, and ticks for which it goes well. */ tries: number; free: number;
  /** He has turned his shoulders to get through where he is too broad. */ slim: boolean;
  /** The place is where he is to stand, and not the next step of his way. */ there: boolean;
  /** Ticks in which something above his head or at his feet has left him no room, and the place he goes to instead. */ tight: number; out: { x: number; z: number } | null;
}
export interface Want { firm?: boolean; led?: boolean; loose?: boolean; drops?: boolean; there?: boolean; /** He was not there before: he begins in a free place. Whoever was is pushed out of what he is in, and does not jump. */ fresh?: boolean; build: Build }

/** Metres in one tick that are no step any more: whoever wants that has put him somewhere else. */
const JUMP = 1.3;
/** Metres per second that somebody on foot, and a horse, can do at most, also to catch up. The pack behind the truck on the last mile comes up at 34. */
const FAST = { foot: 8.4, horse: 36 };
/** A horse that stands is not at full gallop in one tick, or it would be thrust into whatever stops it: so fast at once, and so much more than in the tick before. */
const SETS_OFF = 16, GAINS = 14;
const LINK = 1 / 30;
/** Metres down that are an edge and no step. */
const EDGE = 0.75;
/** Metres between two bodies below which nobody can say who stands on which side. */
const ONE = 0.06;
/** Ticks of pushing against something before he looks for a way round it. */
const AROUND = 7;
/** Ticks before he turns his shoulders, and how broad he is then. */
const TURNS = 20, SLIM = 0.72;

/** Metres that a horse is set aside at once. */
const SHIES = 0.15;

function shapes(kind: number, b: Build, slim = 1) {
  if (slim !== 1) b = { ...b, r: b.r * slim };
  const out: [InstanceType<typeof RAPIER.ColliderDesc>, number][] = [];
  if (kind === Kind.horse) {
    // From nose to croup, and the man on top of it with his helmet: 2.6 m, as he is drawn. No door lets him in.
    out.push([RAPIER.ColliderDesc.roundCuboid(b.r - 0.1, 0.36, 1.08, 0.1).setTranslation(0, SHIN + 0.46, -0.02), WALLS | BODIES]);
    // Its neck and head: the nose is 1.6 m before him.
    out.push([RAPIER.ColliderDesc.capsule(0.2, 0.16).setTranslation(0, 1.5, -1.42), WALLS | BODIES]);
    // Flat on top: under something round he would be pushed down and through.
    out.push([RAPIER.ColliderDesc.roundCylinder(0.52, 0.21, 0.04).setTranslation(0, 2.04, 0.08), WALLS | BODIES]);
    return out;
  }
  const low = SHIN, tall = Math.max(0.3, b.h - low), k = Math.min(b.r - 0.03, tall / 2 - 0.01);
  // Walls meet him over his whole height. With others he shares his room as round things do.
  // Below his knees he is only as wide as his legs, so that a stair does not catch him.
  const legs = Math.min(0.2, tall / 2);
  out.push([RAPIER.ColliderDesc.roundCylinder((tall - legs) / 2 - 0.05, b.r - 0.05, 0.05).setTranslation(0, low + legs + (tall - legs) / 2, 0), WALLS]);
  out.push([RAPIER.ColliderDesc.roundCylinder(legs / 2 + 0.02, b.r * 0.75 - 0.02, 0.02).setTranslation(0, low + legs / 2 + 0.04, 0), WALLS]);
  out.push([RAPIER.ColliderDesc.capsule(tall / 2 - k, k).setTranslation(0, low + tall / 2, 0), BODIES]);
  return out;
}

export class Bodies {
  readonly all = new Map<number, Body>();
  /** Counted since the start: how often somebody was wanted where he cannot be, and who was put instead of going. */
  readonly tally = { stopped: 0, placed: 0, late: 0, ticks: 0 };
  private tick = 0;
  /** For whoever looks for scenes that put somebody somewhere. */
  told?: (b: Body) => void;
  readonly space: Space;
  constructor(space: Space) { this.space = space; space.engine.timestep = LINK; }

  /** Somebody is wanted there now. Whoever is not wanted any more until solve() is no body any more. */
  want(key: number, kind: number, x: number, y: number, z: number, yaw: number, how: Want): Body {
    let b = this.all.get(key);
    if (b && b.kind !== kind) { this.remove(b); b = undefined; }
    if (!b) {
      const body = this.space.engine.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(turned(yaw)).lockRotations().setCanSleep(false).setAdditionalMass(how.build.mass));
      const colliders = shapes(kind, how.build).map(([d, meets]) => {
        const c = this.space.own(this.space.engine.createCollider(d.setDensity(0).setFriction(0).setRestitution(0), body), kind, key);
        c.setCollisionGroups(groups(kind, meets));
        return c;
      });
      b = { key, kind, body, colliders, build: how.build, x, y, z, lastX: x, lastZ: z, X: x, Y: y, Z: z, yaw, firm: false, led: false, loose: false, drops: false, there: false, side: 0, tries: 0, free: 0, slim: false, wasX: x, wasZ: z, seen: -1, late: 0, set: -1, placed: !!how.fresh, falls: 0, tight: 0, out: null };
      this.all.set(key, b);
    } else {
      b.placed = Math.hypot(x - b.lastX, z - b.lastZ) > JUMP && Math.hypot(x - b.x, z - b.z) > JUMP;
      b.lastX = b.X; b.lastZ = b.Z;
    }
    b.X = x; b.Y = y; b.Z = z;
    b.seen = this.tick;
    const firm = !!how.firm, led = !!how.led, loose = !!how.loose;
    if (led !== b.led) b.body.setBodyType(led ? RAPIER.RigidBodyType.KinematicPositionBased : RAPIER.RigidBodyType.Dynamic, true);
    if (firm !== b.firm) b.body.setAdditionalMass(firm ? 1e5 : how.build.mass, true);
    if (loose !== b.loose) for (const c of b.colliders) c.setCollisionGroups(groups(kind, loose ? WALLS | Kind.car | Kind.driven | Kind.boat : kind === Kind.horse ? WALLS | BODIES : c === b.colliders[b.colliders.length - 1] ? BODIES : WALLS));
    b.drops = !!how.drops; b.there = !!how.there; b.led = led; b.firm = firm; b.loose = loose;
    if (yaw !== b.yaw) { b.body.setRotation(turned(yaw), true); b.yaw = yaw; }
    return b;
  }
  remove(b: Body) {
    for (const c of b.colliders) this.space.owners.delete(c.handle);
    this.space.engine.removeRigidBody(b.body);
    this.all.delete(b.key);
  }

  private turn(b: Body, slim: boolean) {
    b.slim = slim;
    // For others he stays as broad as he is.
    shapes(b.kind, b.build, slim ? SLIM : 1).forEach(([d, meets], i) => { if (meets === WALLS) b.colliders[i].setShape(d.shape); });
  }
  /** One tick of the engine. Afterwards x, y and z of every body are where he is. His height is still the one he was wanted at. */
  solve() {
    const { space } = this;
    for (const b of this.all.values()) {
      if (b.seen !== this.tick) { this.remove(b); continue; }
      space.near(b.x, b.Y, b.z, 1.2);
      if (b.placed) space.near(b.X, b.Y, b.Z, 3);
    }
    // Whoever is set down somewhere, or cannot stand upright where he is, gets his place before anybody goes: looking for it takes a step of the engine of no time, and whatever is on its way would
    // arrive in that. Even what stands still has a speed in it, of rounding divided by no time: 400 m/s far from the origin, and whoever touched it took that along (tests/physics/bodies.test.ts).
    const down: Body[] = [], cramped: Body[] = [];
    for (const b of this.all.values()) if (b.led) continue; else if (b.placed) down.push(b); else if (b.tight > 4 && !b.out) cramped.push(b);
    space.sync(!down.length && !cramped.length);
    for (const b of down) {
      const at = this.room(b);
      b.body.setTranslation(at, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      b.x = b.wasX = at.x; b.y = at.y; b.z = b.wasZ = at.z; b.late = 0; b.set = this.tick;
      if (this.tick) { this.tally.placed++; this.told?.(b); }
    }
    // He goes to the next place where he can stand, on his own feet.
    for (const b of cramped) { const at = this.room(b); b.out = at.x === b.X && at.z === b.Z ? null : at; b.tight = 0; }
    for (const b of this.all.values()) {
      if (b.placed && !b.led) continue;
      /** How far he came in the tick before. */ const was = Math.hypot(b.x - b.wasX, b.z - b.wasZ);
      b.wasX = b.x; b.wasZ = b.z;
      if (b.led) {
        const far = Math.hypot(b.X - b.x, b.Z - b.z) > JUMP || Math.abs(b.Y - b.y) > JUMP, to = { x: b.X, y: b.Y, z: b.Z };
        if (far || b.placed) b.body.setTranslation(to, true); else b.body.setNextKinematicTranslation(to);
        continue;
      }
      if (b.out && Math.hypot(b.out.x - b.x, b.out.z - b.z) < 0.08) b.out = null;
      // Off an edge he falls like everything, and only once he is past it: until then its rim carries him.
      if (!b.loose && !b.drops && b.Y < b.y - STEP - 0.02) {
        b.falls += 9.81 * LINK;
        const y = Math.max(b.Y, b.y - b.falls * LINK);
        const wide = (b.kind === Kind.horse ? 0.36 : b.build.r) - 0.03;
        if (space.inside(b.x, y, b.z, wide, b.build.h) && !space.inside(b.x, b.y, b.z, wide, b.build.h)) { b.Y = b.y; b.falls = 0; } else b.Y = y;
      } else b.falls = 0;
      let vx = ((b.out ?? { x: b.X }).x - b.x) / LINK, vz = ((b.out ?? { z: b.Z }).z - b.z) / LINK;
      if (b.out) { const v = Math.hypot(vx, vz), k = Math.min(1, 2.6 / v); vx *= k; vz *= k; }
      // Straight before a post, a trunk or somebody's back he would push for ever. He goes round it, and if that is no good, round the other side.
      else if (b.late > AROUND && !b.firm && Math.hypot(vx, vz) > (b.there ? 0.35 / LINK : 0.4)) {
        // Once nothing is before him any more he goes on straight.
        if (b.side && (b.late + b.key) % 3 === 0 && this.clear(b, vx, vz)) { b.late = b.side = 0; b.tries++; }
        else {
          if (!b.side) b.side = this.shorter(b, vx, vz); else if ((b.late - AROUND) % 110 === 0) b.side = -b.side;
          [vx, vz] = [vx * 0.6 - vz * b.side * 0.8, vz * 0.6 + vx * b.side * 0.8];
        }
      }
      if (b.kind !== Kind.horse && !b.loose) {
        if (!b.slim) { if ((b.late > TURNS || b.tries > 2) && Math.hypot(vx, vz) > (b.there ? 0.35 / LINK : 0.4) && space.inside(b.x, b.Y, b.z, b.build.r + 0.03, b.build.h)) this.turn(b, true); }
        else if ((this.tick + b.key) % 8 === 0 && !b.late && !space.inside(b.x, b.Y, b.z, b.build.r, b.build.h)) this.turn(b, false);
      }
      const v = Math.hypot(vx, vz), top = b.kind === Kind.horse ? Math.min(FAST.horse, Math.max(SETS_OFF, was / LINK + GAINS)) : FAST.foot,
        // Whoever was held up catches up at a walk, or somewhat faster than he was sent.
        most = b.there ? Math.min(top, Math.max(2.2, (1.5 * Math.hypot(b.X - b.lastX, b.Z - b.lastZ)) / LINK)) : top;
      if (v > most && !b.loose) { vx *= most / v; vz *= most / v; }
      // His feet say how high he is, every tick anew. Within the step he may give way upwards and downwards: held at his height, the edge of a
      // floor that barely touched his crown would have to throw him metres aside.
      b.body.setTranslation({ x: b.x, y: b.Y, z: b.z }, true);
      b.body.setLinvel({ x: vx, y: 0, z: vz }, true);
      b.body.enableCcd(v > 9);
    }
    this.apart();
    space.engine.step();
    for (const b of this.all.values()) {
      const t = b.body.translation(), low = Math.abs(b.Y - t.y) > 0.045 && !b.led && !b.loose &&
        // Only the others have pushed him that way: then he is on the floor all the same.
        !!space.inside(t.x, b.Y, t.z, (b.kind === Kind.horse ? 0.36 : b.slim ? b.build.r * SLIM : b.build.r) - 0.01, b.build.h - 0.02);
      // Under a slope that comes down on him, or in the middle of one, he does not go on. The engine has pushed him down or up instead of back.
      if (low && !b.out) b.tight++;
      else { b.x = t.x; b.z = t.z; if (!low) b.tight = 0; }
      b.y = b.Y;
      if (b.kind === Kind.horse && !b.led && !b.loose) this.flanks(b);
      if (!b.led && !b.loose && !b.falls) this.brim(b);
      const off = Math.hypot(b.X - b.x, b.Z - b.z);
      if (off > 0.02 && !b.led) { this.tally.stopped++; b.late++; b.free = 0; } else { b.late = b.side = 0; if (b.tries && ++b.free > 30) b.tries = 0; }
      if (b.late === 30) this.tally.late++;
      // Wedged between two walls the engine holds him in both of them. That is no place either.
      if (!b.led && !b.loose && !b.firm && !b.out && (this.tick + b.key) % 8 === 0 && this.wedged(b)) b.tight = 9;
    }
    this.tick++; this.tally.ticks++;
  }

  /** A horse is broad below and its rider slim: asked at the breadth of the horse up to his helmet, he was wedged under every leaning slab that touched nobody, and driven out sideways, croup into the wall. */
  private wedged(b: Body) {
    const { space } = this, { r, h } = b.build;
    if (b.kind === Kind.horse) return !!space.inside(b.x, b.y, b.z, 0.31, 1.5) || !!space.inside(b.x, b.y, b.z, 0.22, h - 0.06);
    return !!space.inside(b.x, b.y, b.z, (b.slim ? r * SLIM : r) - 0.05, h - 0.06);
  }
  /** Nothing is on the next quarter of a metre of his way, and nobody. */
  private clear(b: Body, vx: number, vz: number) {
    const k = 0.25 / Math.hypot(vx, vz);
    return !this.space.sweep([b.x, b.Y, b.z], [b.x + vx * k, b.Y, b.z + vz * k], (b.kind === Kind.horse ? 0.36 : b.slim ? b.build.r * SLIM : b.build.r) - 0.03, b.build.h, WALLS | BODIES, b.body);
  }
  /** Round which end of what is before him the way is shorter. Between two like himself it is a matter of habit. */
  private shorter(b: Body, vx: number, vz: number) {
    const l = Math.hypot(vx, vz), tx = -vz / l, tz = vx / l,
      hit = this.space.sweep([b.x, b.Y, b.z], [b.x + (vx / l) * 0.6, b.Y, b.z + (vz / l) * 0.6], (b.kind === Kind.horse ? 0.36 : b.build.r) - 0.03, b.build.h, WALLS | Kind.car | Kind.driven | Kind.boat);
    if (!hit) return b.key & 1 ? 1 : -1;
    const c = hit.collider, o = c.translation(), along = (x: number, z: number) => (x - b.x) * tx + (z - b.z) * tz;
    let low = Infinity, high = -Infinity;
    if (c.shape instanceof RAPIER.Cuboid) {
      const { x, y, z, w } = c.rotation(), h = c.shape.halfExtents, mid = along(o.x, o.z),
        far = h.x * Math.abs((1 - 2 * (y * y + z * z)) * tx + 2 * (x * z - w * y) * tz) + h.y * Math.abs(2 * (x * y - w * z) * tx + 2 * (y * z + w * x) * tz) + h.z * Math.abs(2 * (x * z + w * y) * tx + (1 - 2 * (x * x + y * y)) * tz);
      low = mid - far; high = mid + far;
    } else if (c.shape instanceof RAPIER.ConvexPolyhedron) for (let i = 0; i < c.shape.vertices.length; i += 3) { const k = along(c.shape.vertices[i] + o.x, c.shape.vertices[i + 2] + o.z); low = Math.min(low, k); high = Math.max(high, k); }
    else low = high = along(o.x, o.z);
    return Math.abs(high + low) < 0.02 ? (b.key & 1 ? 1 : -1) : high < -low ? 1 : -1;
  }
  /**
   * Which way a horse stands it is told, up to ten degrees in a tick, and its nose is a metre and a half before the saddle: it swung a hand's breadth into the horse beside it, the
   * player's too, and the engine takes its time to part what is already in each other. So it is set beside it at once, the shortest way over the ground, and never into a wall.
   */
  private flanks(b: Body) {
    const { space } = this, t = b.body.translation(), turn = b.body.rotation();
    for (let n = 0; n < 3; n++) {
      let deep = 0.01, nx = 0, nz = 0;
      for (const c of b.colliders) {
        const o = c.translation(), p = { x: o.x + b.x - t.x, y: o.y, z: o.z + b.z - t.z }, q = c.rotation(), shape = c.shape;
        space.engine.intersectionsWithShape(p, q, shape, (other) => {
          const hit = other.contactShape(shape, p, q, 0), l = hit ? Math.hypot(hit.normal1.x, hit.normal1.z) : 0;
          if (!hit || l < 0.3) return true;
          // Two that nobody holds make room for each other.
          const far = (-hit.distance / l) * (space.ownerOf(other)?.kind === Kind.horse ? 0.55 : 1);
          if (far > deep) { deep = far; nx = hit.normal1.x / l; nz = hit.normal1.z / l; }
          return true;
        }, undefined, groups(0xffff, Kind.horse | Kind.driven), undefined, b.body);
      }
      if (!nx && !nz) return;
      const x = b.x + nx * Math.min(deep, SHIES), z = b.z + nz * Math.min(deep, SHIES);
      if (space.sweep([b.x, b.Y, b.z], [x, b.Y, z], 0.33, b.build.h, WALLS)) return;
      b.x = x; b.z = z;
    }
  }
  /** Nobody is pushed over an edge by the others. Over it goes who wants to, or whom a blow sends there. */
  private brim(b: Body) {
    const w = this.space.town, floor = (x: number, z: number) => b.Y - w.groundHeight(x, z, b.Y + STEP) < EDGE;
    const dx = b.x - b.X, dz = b.z - b.Z, d = Math.hypot(dx, dz), k = 0.15 / d;
    // With his toes over it he could not go on either.
    if (d < 0.003 || !floor(b.X, b.Z) || floor(b.x + dx * k, b.z + dz * k)) return;
    if (floor(b.wasX, b.wasZ)) { b.x = b.wasX; b.z = b.wasZ; } else { b.x = b.X; b.z = b.Z; }
  }
  /** Two on the very same spot have no side on which the engine could part them. Each of them gets one, always the same. */
  private apart() {
    const list = this.among;
    list.length = 0;
    for (const b of this.all.values()) if (!b.loose) list.push(b);
    list.sort((a, b) => a.x - b.x || a.key - b.key);
    for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length && list[k].x - list[i].x < ONE; k++) {
      const a = list[i], b = list[k], dx = b.x - a.x, dz = b.z - a.z;
      if (Math.abs(dz) >= ONE || Math.hypot(dx, dz) >= ONE || Math.abs(a.Y - b.Y) > 1.5) continue;
      const turn = Math.hypot(dx, dz) > 1e-3 ? Math.atan2(dx, dz) : ((a.key * 7 + b.key * 13) % 12) * (Math.PI / 6), x = Math.sin(turn) * ONE / 2, z = Math.cos(turn) * ONE / 2;
      for (const [o, side] of [[a, -1], [b, 1]] as const) if (!o.led && !(o.firm && !(side < 0 ? b : a).firm)) o.body.setTranslation({ x: o.x + side * x, y: o.Y, z: o.z + side * z }, true);
    }
  }
  private readonly among: Body[] = [];

  /** Somebody stands there already, who is not being put somewhere himself just now. */
  private taken(b: Body, x: number, y: number, z: number, k: number) {
    if (b.firm || b.loose) return false;
    for (const o of this.all.values()) {
      if (o === b || o.loose || o.seen !== this.tick || (o.placed && !o.led && o.set !== this.tick) || Math.abs(o.y - y) > 1.4) continue;
      // A horse is as long as it is.
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw), u = x - o.x, v = z - o.z, on = o.kind === Kind.horse ? Math.max(-1.1, Math.min(1.1, u * s + v * c)) : 0;
      if (Math.hypot(u - s * on, v - c * on) < (b.build.r + o.build.r) * k - 0.05) return true;
    }
    return false;
  }
  /** The nearest place to where he is wanted in which he fits, on the same floor. If there is none he gets the place he asked for, and the engine pushes him out. */
  private room(b: Body) {
    const { space } = this, at = { x: b.X, y: b.Y, z: b.Z }, { r, h } = b.build, wide = b.kind === Kind.horse ? 0.6 : r, { town } = space;
    space.fresh();
    // Between two rows of seats nobody has room to stand square. There he stands sideways.
    for (const k of [1, 0.72]) {
      const fits = (x: number, y: number, z: number) => !space.inside(x, y, z, wide * k, h) && !this.taken(b, x, y, z, k);
      if (fits(at.x, at.y, at.z)) return at;
      // Somebody whom a scene has set down is only moved clear of what he was set into.
      for (let ring = b.firm ? 0.05 : 0.12; ring < (b.firm ? 0.4 : k === 1 ? 1.6 : 3); ring *= 1.35)
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6 + ring, x = at.x + ring * Math.sin(a), z = at.z + ring * Math.cos(a), y = town.groundHeight(x, z, at.y + STEP);
          if (Math.abs(y - at.y) < 0.6 && fits(x, y, z)) return { x, y, z };
        }
    }
    return at;
  }
}

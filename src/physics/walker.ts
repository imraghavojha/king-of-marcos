import { trials } from './trials.ts';
import RAPIER, { type Collider } from './rapier.ts';
import { Kind, SHIN, Space, TOWN } from './space.ts';
import { STEP } from '../shared/over.ts';
import { turned, upright as standing } from './shapes.ts';
import { ANIMS, UNITS } from '../shared/constants.ts';
import type { MovementWorld, Slid } from '../shared/movement.ts';
import type { PlayerState } from '../shared/types.ts';
import type { World } from '../sim/world.ts';

// The town under the feet of a player, for the host and for his own machine alike: both ask the same engine the same questions, so both come to the
// same place. It is a space of its own, because his own machine has to step him several times in a row at different ticks, and only what is near him is in it.

/** Metres between him and a wall he touches. Nothing that is rounded for the wire puts him into it. */
const SKIN = 0.01;
/** Half the width of a soldier, of somebody of the town and of a friend, for whoever walks past them. */
export const WIDE = { soldier: 0.22, person: 0.23, friend: 0.27 };
/** Around him this much is loaded, so that a step rarely has to wait for more. */
const AROUND = 6;
/** Everything he cannot stand in. What is being driven comes at him and pushes him itself (cars.ts), but he does not walk into it. */
const SOLID = TOWN | Kind.holds | Kind.car, MEETS = SOLID | Kind.driven;
const KNOCKED = new Set(['death', 'knockdown', 'climb'].map((a) => ANIMS.indexOf(a as (typeof ANIMS)[number])));
const DOG = UNITS.indexOf('dog');
const upright = { x: 0, y: 0, z: 0, w: 1 }, stands = { x: 0, y: 0, z: 0 };

export class Walker {
  readonly space: Space;
  private readonly town: World;
  private readonly bodies = new Map<number, ReturnType<typeof standing>>();
  private readonly round = new Map<number, InstanceType<typeof RAPIER.Capsule>>();
  private readonly horse = new RAPIER.RoundCuboid(0.28, 0.4, 1.05, 0.1);
  /** What this machine asks with: the town, with the engine's answers in place of its own. */
  readonly world: MovementWorld;
  private tick = NaN;
  private left = new Set<number>();
  constructor(town: World) {
    this.town = town;
    this.space = new Space(town);
    const w = (this.world = Object.create(town) as MovementWorld);
    w.blocked = (x, y, z, r, h) => this.blocked(x, y, z, r, h);
    w.slide = (p, dx, dz, r, h) => this.slide(p, dx, dz, r, h);
    w.push = (x, y, z, r, h) => this.push(x, y, z, r, h);
    w.reaches = (x, y, z, X, Y, Z, r, h) => this.reaches(x, y, z, X, Y, Z, r, h);
  }
  free() { this.space.free(); }

  /** Everything where it is at this tick. */
  at(p: PlayerState) {
    const { space, town } = this, [x, y, z] = p.position;
    if (this.tick !== (town.course?.now ?? NaN) || !town.course) { this.tick = town.course?.now ?? NaN; space.sync(); } else space.move();
    space.near(x, y, z, AROUND, 3);
    return this.world;
  }
  /** Between his shins and his crown. */
  private body(r: number, h: number, less = SKIN + 0.002) {
    const half = Math.max(0.01, (h - SHIN) / 2 - less), id = Math.round(r * 1000) * 10000 + Math.round(half * 1000);
    let c = this.bodies.get(id);
    if (!c) this.bodies.set(id, (c = standing(r, half)));
    return c;
  }
  private readonly pillars = new Map<number, InstanceType<typeof RAPIER.Cylinder>>();
  private tall(r: number) {
    let c = this.pillars.get(r);
    if (!c) this.pillars.set(r, (c = new RAPIER.Cylinder(6, r)));
    return c;
  }
  private person(r: number, h: number) {
    const id = Math.round(r * 1000) * 10000 + Math.round(h * 1000);
    let c = this.round.get(id);
    if (!c) this.round.set(id, (c = new RAPIER.Capsule(Math.max(0.01, h / 2 - r), r)));
    return c;
  }
  blocked(x: number, y: number, z: number, r: number, h: number) {
    this.space.near(x, y, z, r, h);
    this.space.fresh();
    return !!this.space.inside(x, y, z, r, h, SOLID);
  }

  /** People close enough to be met in this step. */
  private readonly met: { shape: InstanceType<typeof RAPIER.Shape>; at: { x: number; y: number; z: number }; turn: { x: number; y: number; z: number; w: number } }[] = [];
  private meet(p: PlayerState, far: number, h: number) {
    const { town, met } = this, [x, y, z] = p.position;
    met.length = 0;
    const add = (X: number, Y: number, Z: number, r: number, tall: number) => {
      const reach = far + r + 0.45;
      if (Math.abs(X - x) > reach || Math.abs(Z - z) > reach || Y + tall < y + STEP + 0.3 || Y > y + h - 0.4) return;
      met.push({ shape: this.person(r, tall), at: { x: X, y: Y + tall / 2, z: Z }, turn: upright });
    };
    if (town.steerCrew && town.crew) for (const o of town.crew) if (o.id !== p.id && o.health > 0 && o.vehicle === null && !o.stunt) add(...o.position, WIDE.friend, 1.7);
    if (town.people) for (const o of town.people) if (o.mode !== 'carry' && o.mode !== 'drag' && !o.hang && o.grip === undefined && o.kind !== 'wounded') add(...o.position, WIDE.person, 1.6);
    const b = town.soldiers;
    if (b) for (let i = 0; i < b.count; i++) {
      const X = b.x[i], Z = b.z[i];
      if (Math.abs(X - x) > 2 || Math.abs(Z - z) > 2 || b.engine?.[i] || KNOCKED.has(b.anim[i])) continue;
      if (b.flags[i] & 8) met.push({ shape: this.horse, at: { x: X, y: b.y[i] + 0.95, z: Z }, turn: turned(b.yaw[i]) });
      else add(X, b.y[i], Z, WIDE.soldier, b.unit[i] === DOG ? 0.75 : 1.65);
    }
  }

  private readonly slid: Slid = { x: 0, z: 0, walls: [], holds: false, people: false };
  /** One step over the ground, along whatever stops it. Everything in here is convex: whoever goes along its face, or away from it, cannot get into it any more. */
  slide(p: PlayerState, dx: number, dz: number, r: number, h: number): Slid {
    const { space, slid, left, met } = this, [x0, y, z0] = p.position, c = this.body(r, h), up = y + SHIN + (h - SHIN) / 2;
    let x = x0, z = z0, go = Math.hypot(dx, dz);
    slid.walls.length = 0;
    slid.holds = slid.people = false;
    left.clear();
    if (go > 1e-6) {
      space.near(x, y, z, r + go + 0.1, h);
      space.fresh();
      this.meet(p, go, h);
      if (trials.walker === 'rapier') return this.rapier(c, x, up, z, dx, dz);
      for (let k = 0; k < 7 && go > 1e-5; k++) {
        const from = { x, y: up, z }, way = { x: dx, y: 0, z: dz };
        const hit = space.engine.castShape(from, upright, way, c, SKIN, 1, false, undefined, 0xffff0000 | MEETS, undefined, undefined, left.size ? this.others : undefined);
        let far = hit ? hit.time_of_impact : 1, nx = hit ? hit.normal1.x : 0, nz = hit ? hit.normal1.z : 0, who = -1;
        for (let i = 0; i < met.length; i++) {
          const o = met[i], t = o.shape.castShape(o.at, o.turn, stands, c, from, upright, way, SKIN, 1, false);
          if (!t || t.time_of_impact >= far) continue;
          // Which way it faces is told by where they stand, a horse apart: its flank is flat.
          const face = o.shape === this.horse ? this.flank(o, x + dx * t.time_of_impact, z + dz * t.time_of_impact) : [x + dx * t.time_of_impact - o.at.x, z + dz * t.time_of_impact - o.at.z];
          far = t.time_of_impact; nx = face[0]; nz = face[1]; who = i;
        }
        x += dx * far;
        z += dz * far;
        if (!hit && who < 0) break;
        dx *= 1 - far;
        dz *= 1 - far;
        if (who >= 0) { met.splice(who, 1); slid.people = true; } else left.add(hit!.collider.handle);
        const l = Math.hypot(nx, nz);
        // A floor or a ceiling he only brushes.
        if (l < 0.12) continue;
        nx /= l; nz /= l;
        if (far <= 0) { x += nx * 0.001; z += nz * 0.001; }
        const into = dx * nx + dz * nz;
        if (into < 0) { dx -= into * nx; dz -= into * nz; }
        if (who < 0) {
          const o = space.ownerOf(hit!.collider);
          slid.walls.push([nx, nz]);
          if (o?.kind === Kind.piece && (this.town.course!.def.pieces![o.id].hinge !== undefined || this.town.course!.moving(o.id))) slid.holds = true;
        }
        // Between two of them there is no way on.
        for (const [a, b] of slid.walls) if (dx * a + dz * b < -1e-6) dx = dz = 0;
        go = Math.hypot(dx, dz);
      }
    }
    slid.x = x; slid.z = z;
    return slid;
  }
  // Compare just the slide. The same game code carries feet, samples the height map,
  // handles stairs and applies gravity on either side of this call.
  private controller?: ReturnType<Space['engine']['createCharacterController']>;
  private query?: Collider;
  private rapier(shape: ReturnType<typeof standing>, x: number, y: number, z: number, dx: number, dz: number) {
    const { space, met, slid } = this, { engine } = space;
    if (!this.controller) {
      // Tuning sweep in tests/reuse/angles.mjs. Keep enough clearance to
      // survive both the network grid and casts thousands of metres from zero.
      this.controller = engine.createCharacterController(.015);
      this.controller.setNormalNudgeFactor(.004);
      this.controller.setSlideEnabled(true);
      this.controller.setMaxSlopeClimbAngle(Math.PI / 4);
      this.controller.setMinSlopeSlideAngle(Math.PI / 4);
      this.controller.setApplyImpulsesToDynamicBodies(false);
    }
    const controller = this.controller;
    const body = this.query ??= engine.createCollider(new RAPIER.ColliderDesc(shape).setCollisionGroups(0));
    if (body.shape !== shape) body.setShape(shape);
    body.setTranslation({ x, y, z });
    // KCC can only see actual colliders. Only neighbours in reach enter this query.
    const people = met.map(({ shape, at, turn }, i) =>
      space.own(engine.createCollider(new RAPIER.ColliderDesc(shape).setTranslation(at.x, at.y, at.z).setRotation(turn)), Kind.person, i));
    try {
      space.fresh();
      controller.computeColliderMovement(body, { x: dx, y: 0, z: dz }, undefined, 0xffff0000 | MEETS | Kind.person);
      const delta = controller.computedMovement();
      slid.x = x + delta.x; slid.z = z + delta.z;
      for (let i = 0; i < controller.numComputedCollisions(); i++) {
        const hit = controller.computedCollision(i)!;
        const o = hit.collider && space.ownerOf(hit.collider);
        if (o?.kind === Kind.person) { slid.people = true; continue; }
        const n = hit.normal1, l = Math.hypot(n.x, n.z);
        if (l < 0.12) continue;
        slid.walls.push([n.x / l, n.z / l]);
        if (o?.kind === Kind.piece && (this.town.course!.def.pieces![o.id].hinge !== undefined || this.town.course!.moving(o.id))) slid.holds = true;
      }
      return slid;
    } finally {
      for (const c of people) space.drop(c);
    }
  }
  private readonly others = (c: Collider) => !this.left.has(c.handle);
  private flank(o: { at: { x: number; z: number }; turn: { y: number; w: number } }, x: number, z: number): [number, number] {
    const yaw = 2 * Math.atan2(o.turn.y, o.turn.w), s = Math.sin(yaw), c = Math.cos(yaw), u = (x - o.at.x) * c - (z - o.at.z) * s, v = (x - o.at.x) * s + (z - o.at.z) * c,
      a = Math.max(-0.28, Math.min(0.28, u)), b = Math.max(-1.05, Math.min(1.05, v)), du = u - a || u, dv = v - b;
    return [du * c + dv * s, -du * s + dv * c];
  }

  private readonly out: [number, number, number] = [0, 0, 0];
  /** The same for somebody whom something that is driven may have caught up with. */
  clear(p: PlayerState, r: number, h: number): readonly [number, number, number] | null {
    this.at(p);
    const [x, y, z] = p.position, { space, town, out } = this, found = this.push(x, y, z, r, h, MEETS);
    if (found) return found;
    // Between two of them each one pushes him into the other. Then it is the nearest place with room for him, on this side of every wall.
    space.near(x, y, z, 4, h); space.fresh();
    const under = Math.min(y, town.groundHeight(x, z, y + STEP));
    for (let ring = 0.25; ring < 4; ring *= 1.3) for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8 + ring, X = x + Math.sin(a) * ring, Z = z + Math.cos(a) * ring, Y = town.groundHeight(X, Z, y + STEP);
      if (Math.abs(Y - under) > 0.5 || space.inside(X, Math.max(y, Y), Z, r, h, MEETS) || space.sweep([x, y, z], [X, Y, Z], 0.1, h, TOWN & ~Kind.parked)) continue;
      out[0] = X - x; out[1] = 0; out[2] = Z - z;
      return out;
    }
    return null;
  }
  /** The shortest way out of what a body here would be in, metres, or null where there is none near. Downwards only from a ceiling. */
  push(x: number, y: number, z: number, r: number, h: number, from = SOLID): readonly [number, number, number] | null {
    const { space, out } = this, c = this.body(r, h, 0), up = y + SHIN + (h - SHIN) / 2, half = (h - SHIN) / 2;
    out[0] = out[1] = out[2] = 0;
    space.near(x, y, z, r + 0.5, h);
    space.fresh();
    let most = 1;
    for (let k = 0; k < 8; k++) {
      let deep = 0.0015, nx = 0, ny = 0, nz = 0, is = 0;
      const at = { x: x + out[0], y: up + out[1], z: z + out[2] };
      space.engine.collidersWithAabbIntersectingAabb(at, { x: r, y: half, z: r }, (o) => {
        const kind = space.ownerOf(o)?.kind ?? 0;
        if (!(kind & from)) return true;
        let t = o.contactShape(c, at, upright, 0);
        if (!t || -t.distance <= deep) return true;
        let l = Math.hypot(t.normal1.x, t.normal1.z);
        // Down is no way out where the floor is. Somebody much taller would have to go to the side, and so does he.
        if (l <= 0.12 && t.normal1.y < 0 && y + out[1] + t.distance < this.town.groundHeight(at.x, at.z, y + 0.1) - 0.02) {
          t = o.contactShape(this.tall(r), at, upright, 0);
          if (!t || (l = Math.hypot(t.normal1.x, t.normal1.z)) <= 0.12) return true;
        }
        deep = -t.distance;
        is = kind;
        // Out of a slope over him there is a longer way to the side.
        if (l > 0.12) { nx = t.normal1.x / l / l; nz = t.normal1.z / l / l; ny = 0; } else { nx = nz = 0; ny = t.normal1.y; }
        return true;
      });
      if (deep <= 0.0015) return out;
      if (ny > 0) return null;
      // From the middle of a car it is further than from the middle of a wall.
      if (is & (Kind.car | Kind.driven | Kind.parked)) most = 25;
      out[0] += nx * (deep + 0.001);
      out[1] += ny * (deep + 0.001);
      out[2] += nz * (deep + 0.001);
      if (out[0] ** 2 + out[1] ** 2 + out[2] ** 2 > most) return null;
    }
    return null;
  }
  /** Can a body get straight from one place to the other? What it is in at the beginning lets it out, but not through. */
  reaches(x: number, y: number, z: number, X: number, Y: number, Z: number, r: number, h: number) {
    const mid = SHIN + (h - SHIN) / 2;
    this.space.near((x + X) / 2, Math.min(y, Y), (z + Z) / 2, Math.hypot(X - x, Z - z) / 2 + r, h + Math.abs(Y - y));
    this.space.fresh();
    return !this.space.engine.castShape({ x, y: y + mid, z }, upright, { x: X - x, y: Y - y, z: Z - z }, this.body(r, h), 0, 1, false, undefined, 0xffff0000 | SOLID);
  }
}

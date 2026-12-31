import RAPIER, { type Collider, type RigidBody } from './rapier.ts';
import { BODIES, groups, Kind, STEP, WALLS, type Space } from './space.ts';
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
  /** He goes through people but not through walls: he is thrown, or lies. */ loose: boolean;
  seen: number;
  /** Ticks for which he has not come where he is wanted. */ late: number;
  /** This tick he was put somewhere and did not go there. */ placed: boolean;
  /** Ticks in which something above his head or at his feet has left him no room, and the place he goes to instead. */ tight: number; out: { x: number; z: number } | null;
}
export interface Want { firm?: boolean; led?: boolean; loose?: boolean; /** He was not there before: he begins in a free place. Whoever was is pushed out of what he is in, and does not jump. */ fresh?: boolean; build: Build }

/** Metres in one tick that are no step any more: whoever wants that has put him somewhere else. */
const JUMP = 1.3;
/** Metres per second that somebody on foot, and a horse, can do at most, also to catch up. */
const FAST = { foot: 8.4, horse: 16 };
const LINK = 1 / 30;

function shapes(kind: number, b: Build) {
  const out: [InstanceType<typeof RAPIER.ColliderDesc>, number][] = [];
  if (kind === Kind.horse) {
    // From nose to croup, and the man on top of it.
    out.push([RAPIER.ColliderDesc.roundCuboid(b.r - 0.1, 0.36, 1.1, 0.1).setTranslation(0, STEP + 0.47, -0.1), WALLS | BODIES]);
    out.push([RAPIER.ColliderDesc.capsule(0.34, 0.25).setTranslation(0, 1.95, 0.08), WALLS | BODIES]);
    return out;
  }
  const low = STEP + 0.01, tall = Math.max(0.3, b.h - low), k = Math.min(b.r, tall / 2 - 0.01);
  // Walls meet him over his whole height. With others he shares his room as round things do.
  out.push([RAPIER.ColliderDesc.roundCylinder(tall / 2 - 0.05, b.r - 0.05, 0.05).setTranslation(0, low + tall / 2, 0), WALLS]);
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
      b = { key, kind, body, colliders, build: how.build, x, y, z, lastX: x, lastZ: z, X: x, Y: y, Z: z, yaw, firm: false, led: false, loose: false, seen: -1, late: 0, placed: !!how.fresh, tight: 0, out: null };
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
    if (loose !== b.loose) for (const c of b.colliders) c.setCollisionGroups(groups(kind, loose ? WALLS : c === b.colliders[0] && kind !== Kind.horse ? WALLS : kind === Kind.horse ? WALLS | BODIES : BODIES));
    b.led = led; b.firm = firm; b.loose = loose;
    if (yaw !== b.yaw) { b.body.setRotation(turned(yaw), true); b.yaw = yaw; }
    return b;
  }
  remove(b: Body) {
    for (const c of b.colliders) this.space.owners.delete(c.handle);
    this.space.engine.removeRigidBody(b.body);
    this.all.delete(b.key);
  }

  /** One tick of the engine. Afterwards x, y and z of every body are where he is. His height is still the one he was wanted at. */
  solve() {
    const { space } = this;
    for (const b of this.all.values()) {
      if (b.seen !== this.tick) { this.remove(b); continue; }
      space.near(b.x, b.Y, b.z, 1.2);
      if (b.placed) space.near(b.X, b.Y, b.Z, 3);
    }
    space.sync(true);
    for (const b of this.all.values()) {
      if (b.led) {
        const far = Math.hypot(b.X - b.x, b.Z - b.z) > JUMP || Math.abs(b.Y - b.y) > JUMP, to = { x: b.X, y: b.Y, z: b.Z };
        if (far || b.placed) b.body.setTranslation(to, true); else b.body.setNextKinematicTranslation(to);
        continue;
      }
      if (b.placed) {
        const at = this.room(b);
        b.body.setTranslation(at, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.x = at.x; b.y = at.y; b.z = at.z; b.late = 0;
        if (this.tick) { this.tally.placed++; this.told?.(b); }
        continue;
      }
      // Where he cannot stand upright nobody lets him stay: he goes to the next place where he can, on his own feet.
      if (b.tight > 4 && !b.out) { const at = this.room(b); b.out = at.x === b.X && at.z === b.Z ? null : at; b.tight = 0; }
      if (b.out && Math.hypot(b.out.x - b.x, b.out.z - b.z) < 0.08) b.out = null;
      let vx = ((b.out ?? { x: b.X }).x - b.x) / LINK, vz = ((b.out ?? { z: b.Z }).z - b.z) / LINK;
      if (b.out) { const v = Math.hypot(vx, vz), k = Math.min(1, 2.6 / v); vx *= k; vz *= k; }
      const v = Math.hypot(vx, vz), most = b.kind === Kind.horse ? FAST.horse : FAST.foot;
      if (v > most && !b.loose) { vx *= most / v; vz *= most / v; }
      // His feet say how high he is, every tick anew. Within the step he may give way upwards and downwards: held at his height, the edge of a
      // floor that barely touched his crown would have to throw him metres aside.
      b.body.setTranslation({ x: b.x, y: b.Y, z: b.z }, true);
      b.body.setLinvel({ x: vx, y: 0, z: vz }, true);
      b.body.enableCcd(v > 9);
    }
    space.engine.step();
    for (const b of this.all.values()) {
      const t = b.body.translation(), low = Math.abs(b.Y - t.y) > 0.045 && !b.led && !b.loose;
      // Under a slope that comes down on him, or in the middle of one, he does not go on. The engine has pushed him down or up instead of back.
      if (low && !b.out) b.tight++;
      else { b.x = t.x; b.z = t.z; if (!low) b.tight = 0; }
      b.y = b.Y;
      const off = Math.hypot(b.X - b.x, b.Z - b.z);
      if (off > 0.02 && !b.led) { this.tally.stopped++; b.late++; } else b.late = 0;
      if (b.late === 30) this.tally.late++;
      // Wedged between two walls the engine holds him in both of them. That is no place either.
      if (!b.led && !b.loose && !b.firm && !b.out && (this.tick + b.key) % 8 === 0 && space.inside(b.x, b.y, b.z, (b.kind === Kind.horse ? 0.36 : b.build.r) - 0.05, b.build.h - 0.06)) b.tight = 9;
    }
    this.tick++; this.tally.ticks++;
  }

  /** The nearest place to where he is wanted in which he fits, on the same floor. If there is none he gets the place he asked for, and the engine pushes him out. */
  private room(b: Body) {
    const { space } = this, at = { x: b.X, y: b.Y, z: b.Z }, { r, h } = b.build, wide = b.kind === Kind.horse ? 0.6 : r, { town } = space;
    space.fresh();
    const fits = (x: number, y: number, z: number) => !space.inside(x, y, z, wide, h);
    if (b.firm || fits(at.x, at.y, at.z)) return at;
    for (let ring = 0.12; ring < 3; ring *= 1.35)
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6 + ring, x = at.x + ring * Math.sin(a), z = at.z + ring * Math.cos(a), y = town.groundHeight(x, z, at.y + STEP);
        if (Math.abs(y - at.y) < 0.6 && fits(x, y, z)) return { x, y, z };
      }
    return at;
  }
}

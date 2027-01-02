import { casts, type Gone, HALF, stands, TAKES } from '../../core/near.ts';
import { Incline, animalFloor, clothFloor } from './incline.ts';
import type { WorldQuery } from '../../core/context.ts';
import { fitRider, reinTravel } from './rider.ts';
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { Object3D } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { VehicleState, Vec3, SoldierView } from '../../../shared/types.ts';
import { ANIMS, TICK_RATE } from '../../../shared/constants.ts';
import { handling } from '../../../shared/vehicle.ts';
import { bossLook, BOSSES, lookOf } from '../../../shared/look.ts';
import { BONES, type MotionData } from './data.ts';
import { Sample, bone, vectors, quaternions } from './rig.ts';
import { beastKit } from './beasts.ts';
import { dressUp, type Outfit } from './outfit.ts';
import { bits, type Crowd } from './crowd.ts';
import type { TextureCrowd } from './webgl.ts';
import type { Support } from './support.ts';
import type { Man } from './march.ts';
import { hoofed, standOn } from '../motion/mount.ts';

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1),
  one = new Vector3(1, 1, 1);
const q = new Quaternion(),
  r = new Quaternion(),
  root = new Vector3(),
  point = new Vector3(),
  base = new Matrix4();
const clamp = (n: number, limit = 1) => Math.max(-limit, Math.min(limit, n));
const maxHealth = handling.horse.hp;
const fullTurn = 2 * Math.PI;
/** Seconds in which a horse that has fallen gets up. The rules let nobody on until then (sim/tumble.ts). */
const RISES = 1.5;
const was = new Vector3(), faced = new Quaternion();
/** What the back of a horse does to whoever sits on it, by the part he sits already. */
function carry(o: Object3D, moves: Matrix4, part: number) {
  was.copy(o.position); faced.copy(o.quaternion);
  o.applyMatrix4(moves);
  if (part < 1) { o.position.lerp(was, 1 - part); o.quaternion.slerp(faced, 1 - part); }
}
export interface Rider {
  animator?: { pose: { p: Float32Array; q: Float32Array } };
  /** The pose he is drawn in, where that is not the animator's: on his way into the saddle and out of it. */
  posed?: { p: Float32Array; q: Float32Array };
  /** How far he sits, 0 to 1, and the horse he is getting off. */
  boarding?: { sat: number; leaves: number | null };
  group: Object3D;
  mount: Object3D;
}

type Barding = 'none' | 'cloth' | 'mail' | 'plate';
/** A riderless horse that only this machine draws. Nobody can ride it or shoot it. */
export interface StagedHorse {
  position: Vec3;
  yaw: number;
  /** Metres per second forward. The gait follows. */
  speed: number;
  /** 0 head up, 1 pulling at something about 80 cm off the ground. */
  graze: number;
  barding?: Barding;
  /** Its colour, if it is one that everybody knows. */
  coat?: number;
}
const staged = new WeakMap<object, Map<number, VehicleState & { staged: StagedHorse }>>();
/** Call it every frame, or with null to take the horse away. Ids are the caller's own. */
export function stageHorse(ctx: ClientContext, id: number, horse: StagedHorse | null) {
  let all = staged.get(ctx.scene);
  if (!all) staged.set(ctx.scene, (all = new Map()));
  if (!horse) {
    all.delete(id);
    return;
  }
  const { position, yaw, speed } = horse;
  all.set(id, {
    id: -1000 - id,
    kind: 'horse',
    position,
    rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
    velocity: [-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed],
    steer: 0,
    wheelSpin: 0,
    health: maxHealth,
    occupants: [],
    staged: horse,
  });
}
export const stagedHorses = (ctx: ClientContext) => staged.get(ctx.scene)?.size ?? 0;

function tack(data: MotionData, seed: number, barding: Barding = 'none', coat?: number) {
  const look = lookOf('cavalry', seed);
  look.mount!.barding = barding;
  if (coat !== undefined) look.mount!.coat = coat;
  return beastKit(dressUp(data, look), data, false);
}

/** Sample a small number of player mounts on the CPU so the rider and tack use
 * exactly the same saddle transform, including on a predicted frame. */
export class MountHorse {
  readonly position: Vec3 = [0, 0, 0];
  readonly rotation = new Quaternion();
  readonly rider = { rise: 0, lean: 0.1, open: 0 };
  readonly correction = new Matrix4();
  readonly rows = new Float32Array(BONES * 12);
  readonly outfit: Outfit;
  readonly offset: number;
  readonly rest = vectors();
  private positions = vectors();
  private rotations = quaternions();
  private locals = quaternions();
  private pelvis = new Vector3();
  private bed?: Incline;
  private sample = new Sample();
  private raw: Int16Array;
  private roots: Float32Array;
  private data: MotionData;
  private previous?: Float32Array;
  private lastHealth = maxHealth;
  private rear = 0;
  private blend = 1;
  private clock = 0;
  private lastGait = '';
  /** Hooves of motion/, none while the switch is off: see motion/switch.ts. */
  private hoofed = hoofed();
  private damage = 0;
  private dirt = 0;
  private slot = -1;
  private dirty = false;
  private drawn = -1;
  frame = -1;
  elapsed = 0;
  /** Seconds of its fall, while it lies and lives: on to the end of it, and back again as it gets up. */
  private fallen = 0;
  speed = 0;
  phase = 0;
  turn = 0;
  air = 0;
  yaw = 0;
  alive = true;
  gait = 'idle';
  readonly id: number;
  /** 0 whole, 1 gone, for the lens. */
  veil = 0;
  /** 0 to 1, only for staged horses. */
  graze = 0;
  constructor(data: MotionData, seed: number, id = -1, barding: Barding = 'none', coat?: number) {
    this.id = id;
    this.data = data;
    this.outfit = tack(data, seed, barding, coat);
    this.offset = (Math.imul(seed, 0x9e3779b1) >>> 0) / 4294967296;
    this.phase = this.offset;
    for (let b = 0; b < BONES; b++) this.rest[b].fromArray(data.skeletons[1].rest, 3 * b);
    this.raw = new Int16Array(data.frames.buffer, data.frames.byteOffset, data.frames.length * 2);
    this.roots = new Float32Array(data.frames.buffer, data.frames.byteOffset, data.frames.length);
    this.dirt = (this.outfit.dress[42] & 255) * 0.47;
    this.outfit.dress[42] = (this.outfit.dress[42] & ~255) | Math.round(this.dirt);
  }

  /** Server vehicle positions are at the ground. In co-op both snapshots can
   * already be the same predicted vehicle, so never add a second extrapolation. */
  vehicle(v: VehicleState, old: VehicleState, alpha: number, dt: number, frame: number, ctx: ClientContext) {
    const fresh = this.frame !== frame - 1,
      p = this.position;
    const from = [p[0], p[2]];
    for (let k = 0; k < 3; k++) p[k] = old.position[k] + (v.position[k] - old.position[k]) * alpha;
    // Carried along by the course (mission 15's ride) it has no speed of its own, and gallops all the same.
    const carried = fresh || !ctx.level?.world.course || Math.abs(v.driveSpeed ?? 0) > 4 ? 0 : Math.min(14, Math.hypot(p[0] - from[0], p[2] - from[1]) / Math.max(dt, 0.001));
    this.rotation.fromArray(old.rotation).slerp(q.fromArray(v.rotation), alpha).normalize();
    const yaw = 2 * Math.atan2(this.rotation.y, this.rotation.w),
      delta = yaw - this.yaw;
    this.yaw = yaw;
    const steer = fresh ? 0 : clamp((Math.atan2(Math.sin(delta), Math.cos(delta)) / Math.max(0.001, dt)) * 0.52);
    this.turn += (steer - this.turn) * Math.min(1, dt * 9);
    const forward = carried > 2 ? carried : (v.driveSpeed ?? -Math.sin(yaw) * v.velocity[0] - Math.cos(yaw) * v.velocity[2]);
    const floor = ctx.level?.world.groundHeight(p[0], p[2], p[1] + 0.38, true) ?? ctx.world.groundHeight(p[0], p[2]);
    const flight = v.health > 0 && (p[1] - floor > 0.06 || v.velocity[1] > 0.45) ? 1 : 0;
    this.air += (flight - this.air) * Math.min(1, dt * 15);
    const falls = this.falls();
    if (v.fell && v.health > 0) this.fallen = fresh ? falls : Math.min(falls, this.fallen + dt);
    else this.fallen = fresh || v.health <= 0 ? 0 : Math.max(0, this.fallen - (dt * falls) / RISES);
    this.lie(this.fallen ? 0 : v.health, ctx.world, dt, fresh);
    this.update(Math.abs(forward), Math.sign(forward), v.velocity[1], v.health, dt, frame, ctx.environment.wetness);
  }

  /** Mission 4 represents the escaped animals as passive cavalry slots. */
  loose(m: Man, dt: number, frame: number, wetness: number, world?: WorldQuery) {
    // Passive flee advances 59 cm every fourth tick. Spread that travel over
    // the intervening renders and drive hooves from the displayed distance.
    const fresh = this.frame !== frame - 1,
      p = this.position;
    const gap = Math.hypot(m.position[0] - p[0], m.position[2] - p[2]);
    const travel = fresh || gap > 2 || !m.alive ? gap : Math.min(gap, (dt * 0.59 * TICK_RATE) / 4);
    const portion = gap === 0 ? 1 : travel / gap;
    for (let k = 0; k < 3; k++) p[k] += (m.position[k] - p[k]) * portion;
    const delta = m.yaw - this.yaw;
    const yawStep = Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 14);
    this.yaw = fresh ? m.yaw : this.yaw + yawStep;
    this.turn += ((fresh ? 0 : clamp((yawStep * 0.52) / Math.max(dt, 0.001))) - this.turn) * Math.min(1, dt * 9);
    this.rotation.setFromAxisAngle(Y, this.yaw);
    this.lie(m.alive ? maxHealth : 0, world, dt, fresh);
    this.update(fresh || gap > 2 ? m.speed : travel / Math.max(dt, 0.001), 1, 0, m.alive ? maxHealth : 0, dt, frame, wetness);
    if (this.data.clip.has('horse_idle')) {
      this.positions[5].toArray(m.head);
      this.positions[2].toArray(m.chest);
    }
  }

  /** How long it takes to fall, by its own clip. */
  private falls() { return this.data.clip.get(this.offset > 0.5 ? 'horse_death_b' : 'horse_death')?.seconds ?? 1.5; }

  private lie(health: number, world: WorldQuery | undefined, dt: number, fresh: boolean) {
    if (health > 0 || !world) {
      if (this.bed) {
        this.bed = undefined;
        if (clothFloor(this.outfit.dress, this.outfit.parts.length)) this.dirty = true;
      }
      return;
    }
    const bed = this.bed ??= new Incline();
    if (animalFloor(bed, world, this.position, this.yaw, false) && clothFloor(this.outfit.dress, this.outfit.parts.length, bed)) this.dirty = true;
    const t = fresh ? 1 : Math.min(1, (this.elapsed + dt) * 1.3);
    this.rotation.slerp(q.setFromAxisAngle(Y, this.yaw).premultiply(bed.turn), t);
  }

  private update(speed: number, sign: number, vy: number, health: number, dt: number, frame: number, wetness: number) {
    const fresh = this.frame !== frame - 1,
      was = this.speed;
    this.frame = frame;
    this.clock += dt;
    const hurt = health < this.lastHealth;
    if (hurt) {
      const w = this.damage++ % 3,
        at = 47 + w * 4,
        d = this.outfit.dress;
      d[at] = bits(w % 2 ? 0.34 : -0.344);
      d[at + 1] = bits(1.22 + w * 0.03);
      d[at + 2] = bits(0.56 - w * 0.51);
      d[at + 3] = bits(Math.min(0.119, 0.072 + (this.lastHealth - health) * 0.00048));
      d[62] |= 1 << w;
      this.dirty = true;
    }
    this.lastHealth = health;
    this.speed = fresh ? speed : was + (speed - was) * Math.min(1, dt * 12);
    this.alive = health > 0 && !this.fallen;
    this.elapsed = this.alive ? 0 : this.fallen || (fresh ? 2 : this.elapsed + dt);
    const clips = this.data.clip;
    if (!fresh && this.air < 0.05 && this.alive && speed < 2 && (hurt || (was > 5 && speed < 0.5)) && !this.rear)
      this.rear = clips.get('horse_rear')?.seconds ?? 0;
    this.rear = speed > 3 || !this.alive ? 0 : Math.max(0, this.rear - dt);
    const gait = !this.alive
      ? this.offset > 0.5
        ? 'death_b'
        : 'death'
      : this.rear
        ? 'rear'
        : this.speed < 0.16
          ? 'idle'
          : this.speed < 2.4
            ? 'walk'
            : this.speed < 5.5
              ? 'trot'
              : this.offset > 0.5
                ? 'gallop'
                : 'gallop_b';
    const clip = clips.get('horse_' + gait) ?? clips.get('horse_idle');
    this.gait = gait;
    if (!clip) {
      this.phase = (this.phase + (speed * dt) / Math.max(1.75, speed * 0.48)) % 1;
      return;
    }
    if (clip.stride) this.phase = (this.phase + (sign * speed * dt) / clip.stride + 1) % 1;
    const cycle = this.rear
      ? 1 - this.rear / clip.seconds
      : !this.alive
        ? this.elapsed / clip.seconds
        : clip.stride
          ? this.phase
          : this.offset + this.clock / clip.seconds;
    this.sample.set(clip, cycle);
    if (gait !== this.lastGait) {
      this.blend = fresh ? 1 : 0;
      this.lastGait = gait;
    }
    this.blend = Math.min(1, this.blend + dt * 6);
    if (this.alive) {
      this.dirt = Math.min(228, this.dirt + speed * dt * (0.045 + wetness * 0.53));
      const d = this.outfit.dress;
      if (Math.abs((d[42] & 255) - this.dirt) > 3) {
        d[42] = (d[42] & ~255) | Math.round(this.dirt);
        this.dirty = true;
      }
    }
    const running = Math.max(0, Math.min(1, (this.speed - 2) / 6));
    const beat = 0.5 + 0.5 * Math.sin(fullTurn * (this.phase + 0.33));
    const up = this.rear ? Math.min(1, cycle / 0.31, Math.max(0, (0.87 - cycle) / 0.31)) : 0;
    const settle = Math.min(1, dt * 13);
    this.rider.rise += ((0.016 + 0.044 * beat) * running - this.rider.rise) * settle;
    this.rider.lean += (0.1 + (0.29 + 0.07 * beat) * running + up * 0.955 + 0.19 * this.air - this.rider.lean) * settle;
    this.rider.open += (up - this.rider.open) * settle;
    this.solve(vy);
  }

  /** Down to the leaves, a pull, up a little to chew, and an ear that listens. */
  private feeding(b: number) {
    const t = this.clock + this.offset * 9,
      cycle = (t / 5.2) % 1,
      chews = cycle > 0.42 ? 1 : 0,
      pull = cycle > 0.3 && cycle < 0.42 ? Math.sin(((cycle - 0.3) / 0.12) * Math.PI) : 0;
    const bend =
      b === 3
        ? -0.86 + 0.13 * chews + 0.1 * pull
        : b === 4
          ? -0.34 + 0.07 * chews + 0.12 * pull
          : b === 5
            ? 0.3 - 0.24 * pull + 0.03 * Math.sin(t * 7) * chews
            : b === 6
              ? -0.1 * (0.5 + 0.5 * Math.sin(t * 9)) * chews
              : 0.3 * Math.max(0, Math.sin(t * (b === 18 ? 0.9 : 0.61) + b)) ** 8;
    return bend * this.graze;
  }

  private solve(vy: number) {
    const p = this.positions,
      g = this.rotations,
      rest = this.rest,
      parents = this.data.skeletons[1].parents;
    const lean = this.alive ? clamp(this.turn * this.speed * 0.027, 0.24) : 0;
    const jump = this.air,
      pitch = clamp(vy * 0.059, 0.29) * jump;
    const look = this.alive
      ? this.turn * 0.19 + Math.sin(this.clock * 1.3 + this.offset * fullTurn) * (this.gait === 'idle' ? 0.09 : 0.018)
      : 0;
    this.pelvis.lerp(this.sample.hips(root, this.roots), this.blend);
    for (let b = 0; b < BONES; b++) {
      const parent = parents[b],
        joint = this.locals[b];
      joint.slerp(this.sample.joint(q, this.raw, b), this.blend);
      g[b].copy(joint);
      if (b === 0) {
        g[b].premultiply(r.setFromAxisAngle(X, pitch)).premultiply(r.setFromAxisAngle(Z, lean));
        p[b].copy(rest[b]).add(this.pelvis).applyQuaternion(this.rotation).add(point.fromArray(this.position));
        if (this.bed) p[b].y += this.bed.lift * Math.min(1, this.elapsed * 1.3);
        g[b].premultiply(this.rotation);
      } else {
        if (b === 3 || b === 4) g[b].premultiply(r.setFromAxisAngle(Y, look));
        if (this.graze > 0.001 && b > 2 && (b < 7 || b === 18 || b === 19)) g[b].premultiply(r.setFromAxisAngle(X, this.feeding(b)));
        if (jump > 0.001) {
          const bend =
            b === 7 || b === 14
              ? 0.54
              : b === 8 || b === 15
                ? -0.83
                : b === 9 || b === 16
                  ? -1.08
                  : b === 20 || b === 24
                    ? 0.36
                    : b === 21 || b === 25
                      ? -0.57
                      : 0;
          if (bend) g[b].slerp(r.setFromAxisAngle(X, bend), jump);
        }
        p[b].subVectors(rest[b], rest[parent]).applyQuaternion(g[parent]).add(p[parent]);
        g[b].premultiply(g[parent]);
      }
      bone(this.rows, b * 12, g[b], p[b], rest[b], 1);
    }
    if (this.hoofed?.show(this, this.clock, p, g, rest)) for (let b = 0; b < BONES; b++) bone(this.rows, b * 12, g[b], p[b], rest[b], 1);
    // The hands separate as the rider leans over the rising neck.
    for (let i = 0; i < 2; i++) {
      reinTravel(point, i ? 1 : -1, this.rider.open)
        .applyQuaternion(g[30])
        .add(p[30]);
      bone(this.rows, (32 + i) * 12, g[30], point, rest[30], 1);
    }
    // The player solver defines the static seat at (0,1.5,.06). Carry its
    // entire solved frame, including the weapon mount, with saddle joint 30.
    point.set(0, 1.5, 0.06).applyQuaternion(this.rotation).add(root.fromArray(this.position));
    base.compose(point, this.rotation, one).invert();
    // Seat above the leather, leaving room for the pelvis and the cantle.
    point.set(0, 0.135, 0).applyQuaternion(g[30]).add(p[30]);
    this.correction.compose(point, g[30], one).multiply(base);
  }

  draw(c: Crowd | undefined, gl: TextureCrowd | undefined, ctx: ClientContext, support: Support) {
    if (!this.data.clip.has('horse_idle') || !this.outfit.solid[0]) {
      support.horseFallback(ctx, this);
      return;
    }
    if (!c) {
      const old = (this.previous ??= new Float32Array(this.rows.length));
      if (gl?.addHorse(ctx, this.outfit, this.rows, this.drawn === this.frame - 1 ? old : this.rows)) {
        old.set(this.rows);
        this.drawn = this.frame;
        return;
      }
      support.horseFallback(ctx, this);
      return;
    }
    if (this.slot < 0) this.slot = c.alloc(this.outfit);
    const d = point.fromArray(this.position).distanceTo(ctx.camera.position);
    let lod = d < 9 ? 0 : d < 20 ? 1 : d < 50 ? 2 : 3;
    while (lod < 3 && c.solid.written + this.outfit.solid[lod] > c.solid.capacity * 0.75) lod++;
    const veiled = this.slot >= 0 && this.veil > 0.03 && c.cards.add(this.slot | 32768, lod, this.outfit.solid[lod]);
    if (this.slot < 0 || (!veiled && !c.solid.add(this.slot, lod, this.outfit.solid[lod]))) {
      support.horseFallback(ctx, this);
      return;
    }
    c.cards.add(this.slot, lod, this.outfit.cards[lod]);
    const mask = veiled ? Math.round(this.veil * 255) : 0;
    if (this.outfit.dress[60] !== mask) { this.outfit.dress[60] = mask; c.redress(this.slot, 60, 61); }
    if (d < 62 && casts(this.veil)) c.shadow.add(this.slot, 3, this.outfit.solid[3]);
    if (this.dirty) {
      c.redress(this.slot, this.bed ? 29 : 42, 63);
      this.dirty = false;
    }
    c.setBones(this.slot, this.rows, this.drawn !== this.frame - 1);
    this.drawn = this.frame;
  }
  release(c?: Crowd) {
    if (this.slot >= 0) c?.release(this.slot);
    this.slot = -1;
  }
}

const flee = ANIMS.indexOf('flee'),
  guard = ANIMS.indexOf('brace');
function horsePose(v: SoldierView, i: number) {
  // The network playout carries animation codes without the passive pose array.
  return v.pose?.[i] ?? (v.anim[i] === flee ? 7 : v.anim[i] === guard ? 3 : 0);
}
// The stadium uses one group of five cavalry slots for the loose horses. Squires
// also flee during the joust, but aren't part of the five consecutive slots.
export function stadiumLoose(v: SoldierView, i: number) {
  const pose = horsePose(v, i);
  if (v.unit[i] !== 7 || (pose !== 7 && pose !== 3)) return false;
  let n = 1;
  for (let j = i - 1; j >= 0 && i - j < 5 && v.unit[j] === 7 && horsePose(v, j) === pose && v.id[j] === v.id[j + 1] - 1; j--) n++;
  for (let j = i + 1; j < v.count && j - i < 5 && v.unit[j] === 7 && horsePose(v, j) === pose && v.id[j] === v.id[j - 1] + 1; j++) n++;
  return n >= 5;
}

export function stadiumLook(v: SoldierView, i: number) {
  const seed = v.look[i];
  return v.unit[i] === 16 && !(v.flags[i] & 8) && (seed & 1023) === BOSSES.indexOf('champion')
    ? bossLook(seed >>> 14, 'champion', true)
    : seed;
}

/** On the field the mount changes from part of a cavalryman to a vehicle
 * while the same man falls beside it. Only match the snapshot of that split. */
function unsaddled(ctx: ClientContext, horse: VehicleState) {
  const id = ctx.level?.mission?.id;
  if (id !== '15-open-gym' && id !== '03-dine-in') return;
  const old = ctx.previous?.soldiers, now = ctx.snapshot?.soldiers;
  if (!old || !now || ctx.previous?.vehicles.some(v => v.id === horse.id)) return;
  const [x, y, z] = horse.position;
  let best = 2.5, match = -1;
  for (let i = 0; i < old.count; i++) {
    if (!(old.flags[i] & 8)) continue;
    const d = Math.hypot(old.x[i] - x, old.y[i] - y, old.z[i] - z);
    if (d >= best) continue;
    const j = now.id.indexOf(old.id[i]);
    if (j < 0 || j >= now.count || now.flags[j] & 8 || Math.hypot(now.x[j] - x, now.y[j] - y, now.z[j] - z) > 3) continue;
    best = d;
    match = i;
  }
  if (match < 0) return;
  // At the wash a sergeant rides in his ordinary kit. The army uses
  // its default brown coat and cloth barding for a rider without a mount look.
  return lookOf(old.unit[match], old.look[match]).mount ?? { coat: 0x5a4630, barding: 'cloth' as const };
}

/** The main army owns this table. Never register a second copy for a stage cast. */
export class Mounts {
  readonly byId = new Map<number, MountHorse>();
  private readonly loose = new Map<number, MountHorse>();
  private data: MotionData;
  private gpu?: Crowd;
  private gl?: TextureCrowd;
  private support: Support;
  constructor(data: MotionData, c: Crowd | undefined, gl: TextureCrowd | undefined, support: Support) {
    this.data = data;
    this.gpu = c;
    this.gl = gl;
    this.support = support;
  }
  /** A horse without a soldier on it goes for the lens and for the player behind it as the soldiers do. Nobody asked it, and the lens stood in its saddle. His own stays under him, and one that somebody else rides goes half at most, or he sits in the air. */
  private thins(horse: MountHorse, v: VehicleState, ctx: ClientContext, dt: number, gone: Gone<object>) {
    const me = ctx.local, c = ctx.camera.position;
    if (!me || ctx.film?.active || me.state.vehicle === v.id || Math.hypot(horse.position[0] - c.x, horse.position[2] - c.z) > 7) { gone.forget(horse); return 0; }
    const ridden = v.occupants.length > 0, drives = me.state.vehicle !== null;
    const { far, hides } = stands([c.x, c.y, c.z], me.atHim && !drives && !ridden ? [me.position] : [], horse.position, horse.yaw, horse.alive ? 'horse' : 'carcass');
    const u = me.state.velocity; return gone.ask(horse, drives ? far - TAKES * Math.hypot(u[0] - v.velocity[0], u[2] - v.velocity[2]) : gone.soon(horse, far, dt), dt, ridden ? HALF : 1, hides);
  }
  update(ctx: ClientContext, dt: number, frame: number, vehicles: VehicleState[], gone?: Gone<object>) {
    standOn(ctx);
    const before = ctx.previous?.vehicles;
    for (const v of vehicles) {
      if (v.kind !== 'horse') continue;
      let horse = this.byId.get(v.id);
      if (!horse) {
        const from = unsaddled(ctx, v);
        horse = new MountHorse(this.data, (Math.imul(v.id + 7, 40503) ^ 0x916d) & 65535, v.id, from?.barding, from?.coat);
        this.byId.set(v.id, horse);
      }
      let old = v;
      if (before)
        for (let j = 0; j < before.length; j++)
          if (before[j].id === v.id && before[j].kind === 'horse') {
            old = before[j];
            break;
          }
      horse.vehicle(v, old, ctx.alpha, dt, frame, ctx);
      horse.veil = gone ? this.thins(horse, v, ctx, dt, gone) : 0;
      horse.draw(this.gpu, this.gl, ctx, this.support);
    }
    for (const v of staged.get(ctx.scene)?.values() ?? []) {
      let horse = this.byId.get(v.id);
      if (!horse) this.byId.set(v.id, (horse = new MountHorse(this.data, 0x51c3 ^ (v.id & 255), v.id, v.staged.barding ?? 'cloth', v.staged.coat)));
      horse.graze = v.staged.graze;
      horse.vehicle(v, v, 1, dt, frame, ctx);
      horse.veil = gone ? this.thins(horse, v, ctx, dt, gone) : 0;
      horse.draw(this.gpu, this.gl, ctx, this.support);
    }
    if (this.byId.size)
      for (const horse of this.byId.values())
        if (horse.frame !== frame) {
          horse.release(this.gpu);
          gone?.forget(horse);
          this.byId.delete(horse.id);
        }
  }
  escaped(ctx: ClientContext, m: Man, dt: number, frame: number) {
    let horse = this.loose.get(m.id);
    if (!horse) {
      horse = new MountHorse(this.data, m.seed);
      this.loose.set(m.id, horse);
    }
    horse.loose(m, dt, frame, ctx.environment.wetness, ctx.world);
    horse.draw(this.gpu, this.gl, ctx, this.support);
  }
  riders(ctx: ClientContext, bodies: ReadonlyMap<number, Rider>) {
    if (!this.byId.size) return;
    for (const p of ctx.snapshot!.players) {
      const state = ctx.local && p.id === ctx.transport.playerId ? ctx.local.state : p;
      const body = bodies.get(p.id), id = state.vehicle ?? body?.boarding?.leaves ?? null;
      if (id === null) continue;
      const horse = this.byId.get(id), sat = body?.boarding?.sat ?? 1;
      if (!horse || !body || sat <= 0) continue;
      fitRider(body, horse.rider.rise, horse.rider.lean, state.aiming, horse.rider.open, sat);
      carry(body.group, horse.correction, sat);
      carry(body.mount, horse.correction, sat);
    }
  }
  reset() {
    for (const h of this.byId.values()) h.release(this.gpu);
    for (const h of this.loose.values()) h.release(this.gpu);
    this.byId.clear();
    this.loose.clear();
  }
}

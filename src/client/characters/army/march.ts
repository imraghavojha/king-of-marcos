import { FIRST_MORE, MORE, hold, names } from '../../stage/gestures.ts';
import { dropTargets, type Dropped } from './dropped.ts';
import { Incline } from './incline.ts';
import { Seated, seatWord } from './seated.ts';
import { supportEnds, settle } from './rig.ts';
import type { DeathMotion } from './impact.ts';
import type { Beast } from './beasts.ts';
import type { Far } from './ranks.ts';
import { Recoil } from './contact.ts';
import type { ClientContext } from '../../core/context.ts';
import type { SoldierView, Vec3 } from '../../../shared/types.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { bits, half2, unorm2 } from './crowd.ts';
import type { MotionData, Clip } from './data.ts';
import type { Outfit } from './outfit.ts';
import type { Deck } from '../motion/deck.ts';
import { Reaction, surroundings } from '../motion/reaction.ts';
import { putFeet, treadOf, type Tread } from '../motion/army.ts';
import { on } from '../motion/switch.ts';

export const death = ANIMS.indexOf('death');
export const wrap = (a: number) => a - Math.floor(a + 0.5);
export const angle = (a: number) => wrap(a / (2 * Math.PI)) * (2 * Math.PI);
const clamp = (a: number, max: number) => Math.max(-max, Math.min(max, a));
/** Radians a second a man on his feet turns at most. */
const MOST_TURN = 12;

const choices = new WeakMap<MotionData, Map<string, Clip[]>>();

/** The animation table depends on the kit, with a few per-man gait overrides. */
function byStance(data: MotionData, stance: string, unit: string) {
  const key = unit + '/' + stance;
  let cache = choices.get(data);
  if (!cache) choices.set(data, (cache = new Map()));
  let clips = cache.get(key);
  if (!clips) {
    clips = ANIMS.map(
      (a) =>
        data.clips.find((c) => c.anim === a && c.unit === unit && !c.skeleton) ??
        data.clips.find((c) => c.anim === a && !c.unit && !c.skeleton && c.cls === stance) ??
        data.clips.find((c) => c.anim === a && !c.unit && !c.skeleton && !c.cls) ??
        data.clips.find((c) => c.anim === a && !c.unit && !c.skeleton) ??
        data.clip.get('idle_a')!
    );
    // Some wire actions describe what the sim is doing rather than the pose's name.
    if ((unit === 'siphoneer' || unit === 'lantern') && clips[8].unit === unit) clips[18] = clips[8];
    if (unit === 'looter' && clips[18].unit === unit) clips[14] = clips[18];
    if (unit === 'duelist' && clips[7].unit === unit) clips[5] = clips[7];
    if (unit === 'hornblower' && clips[18].cls === 'horn') clips[22] = clips[18];
    cache.set(key, clips);
  }
  return clips.slice();
}

export interface SoldierPose {
  id: number;
  position: Vec3;
  yaw: number;
  phase: number;
  anim: number;
  head: Vec3;
  chest: Vec3;
  alive: boolean;
}

/** Stable across snapshot reorderings. The first render after culling seeds both motion buffers. */
/** A dead man at rest on ground that may still tip, break or go. */
export interface Ride {
  /** His place in the simulation when his body was last moved. */
  at?: [number, number, number];
  /** The finished pose, if the solver made it. A prepared pose is worked out again instead. */
  bones?: Float32Array<ArrayBuffer>;
  moving: boolean;
  /** Fallen out of the world. */
  gone: boolean;
  /** He goes where the game's man goes. Not if he lies apart from him: a truck threw him off. */
  rides?: boolean;
  /** Apart from him: metres his body lay above the floor when it came to rest, how fast it falls since that is gone, for how many pictures there was nothing, and the tick up to which his floor has carried him. */
  high?: number;
  falls?: number;
  empty?: number;
  tick?: number;
}

/** Where nobody can fall. */
const NOWHERE = {};
/** Metres from the middle of a horse to its front and its hind hooves. */
const HOOF = 0.6;
export class Man implements SoldierPose {
  id: number;
  unit: number;
  seed: number;
  position: Vec3 = [0, 0, 0];
  head: Vec3 = [0, 0, 0];
  chest: Vec3 = [0, 0, 0];
  /** Where his knees are drawn, once he is dead: he may hang over something, and then they come at the lens first. */
  readonly knees: [Vec3, Vec3] = [[0, -99, 0], [0, -99, 0]];
  yaw = 0;
  phase = 0;
  anim = -1;
  alive = true;
  last: Vec3 = [0, 0, 0];
  lastFall = 0;
  beast?: Beast;
  slot = -1;
  seen = -1;
  drawn = -1;
  distance = 0;
  level = 3;
  next = -1;
  travel = 0;
  turn = 0;
  speed = 0;
  /** Seconds in which he has got nowhere, whatever the game calls it. */
  still = 0;
  /** He walks on the spot and means it: on a treadmill the game moves his stride and not him. */
  marks = false;
  /** On patrol, as the game calls it. */
  strolls = false;
  vx = 0;
  vy = 0;
  vz = 0;
  staggerX = 0;
  staggerZ = 0;
  dying?: DeathMotion;
  landing?: Vec3;
  bed?: Incline;
  outlineFloor?: Incline;
  dropped?: [Dropped, Dropped];
  gaze = 0;
  pitch = 0;
  slopeX = 0;
  slopeZ = 0;
  recoil = new Recoil();
  planted = 0;
  /** Feet and weight of motion/, none while their switches are off: see motion/switch.ts. */
  tread?: Tread; rides?: Deck; leans?: [number, number];
  staging = 0;
  /** What he sits on. */
  sits?: Seated;
  /** Height of the lid of the box under him. */
  box?: number;
  boarding = false;
  truck?: number;
  duck = 0;
  nearby?: Reaction;
  cover?: Clip;
  coverWeight = 0;
  coverFromReady = false;
  freeze = 0;
  trip = 0;
  shiftX = 0;
  shiftZ = 0;
  pressX = 0;
  pressZ = 0;
  pass = 0;
  squeeze = 0;
  /** Share of his pixels left out, of his horse as well, while he stands at the lens or between it and the player. */
  veil = 0;
  /** Metres a horse is drawn below where the game has it: see hooves(). */
  sunk = 0;
  flinch = 0;
  side = 0;
  push = 0;
  wounds = 0;
  flags = 0;
  shield = 15;
  fade = 0;
  previousLevel = 3;
  transition = 1;
  seatX = 0;
  seatY = 0;
  // A change of kit replaces the Man. Keep just the visible saddle pose, never the old render slots.
  unseated?: { x: number; y: number; z: number; clip: Clip; cycle: number };
  thrownFrom(rider: Man) {
    this.unseated = { x: rider.seatX, y: rider.seatY, z: rider.seatZ, clip: rider.body, cycle: rider.cycle };
  }
  seatZ = 0;
  saved?: Float32Array;
  physics = false;
  /** Where he lay when he came to rest, on missions whose ground moves. See Falls.ride. */
  ride?: Ride;
  fall = '';
  reaction = 'hit_front';
  elapsed = 0;
  frozen = false;
  body: Clip;
  old: Clip;
  arms: Clip;
  ready: Clip;
  wall: Clip;
  cycle = 0;
  oldCycle = 0;
  blend = 1;
  guard = 0;
  drive = 0;
  recovery?: Clip;
  recoveryPhase = 0;
  armMix = 0;
  /** How far his mouth is open with his own voice: below zero he shouts. */
  speech = 0;
  /** Whom he speaks to or listens to, instead of a player, and until when. */
  mate?: Man;
  turned = 0;
  clips: Clip[];
  outfit: Outfit;
  offset: number;
  /** 1 when something frightening has just happened, 0 when he has been left in peace for a quarter of a minute. */
  unease = 0;
  /** Weapon and shield are laid aside for a staged scene. */
  aside = false;
  /** Only the weapon is gone, the shield is still on his arm. */
  keeps = false;
  /** His outline in the far ranks. */
  far?: Far;
  /** Whole-body scenes for a man with nothing to do: leaning, squatting, tightening a strap. */
  private rests: Clip[];
  private restAt = 0;
  private sceneOf = 0;
  private part: Clip | undefined;
  /** Arms for what he carries, and the ones they stand in for. See stage/gestures.ts. */
  load: Clip | undefined;
  kept: Clip | undefined;
  private restLeft = 0;
  private restSeed = 1;

  constructor(data: MotionData, outfit: Outfit, id: number, unit: number, seed: number) {
    this.outfit = outfit;
    this.id = id;
    this.unit = unit;
    this.seed = seed;
    const k = Math.imul(seed ^ (id * 139), 2654435761) >>> 0;
    this.offset = k / 4294967296;
    const stance = outfit.stance,
      look = outfit.look,
      get = (name: string) => data.clip.get(name) ?? data.clip.get('idle_a')!;
    this.clips = byStance(data, stance, look.unit);
    this.body = this.old = this.clips[0] = get(['idle_a', 'idle_b', 'idle_tired', 'idle_watch'][k % 4]);
    this.clips[1] = get(look.limp ? 'walk_limp' : ['walk_a', 'walk_b', 'walk_c', 'walk_d', 'walk_e', 'march', 'march_b'][k % 7]);
    this.clips[2] = get(['run_a', 'run_b', 'run_c', 'run_d', 'run_e'][k % 5]);
    this.clips[15] = get(k % 2 ? 'flee_a' : 'flee_b');
    this.fall = ['death_back', 'death_knees', 'death_side', 'death_spin', 'death_sit'][k % 5];
    this.wall = get(stance === 'spear' ? 'wall_spear' : k % 2 ? 'wall_a' : 'wall_b');
    this.arms = get('arms_' + stance + '_carry');
    this.ready = get('arms_' + stance + '_ready');
    // Units whose tool only fits their own arm pose keep it.
    // Nobody lays three metres of shaft across his shoulders with friends on both sides.
    const long = look.held === 'hook' || look.held === 'lance';
    this.rests = data.clips.filter((c) => c.mood === 'rest' && c.cls === stance && !(long && c.name === YOKE));
    this.restAt = k % Math.max(1, this.rests.length);
    // Neighbours must not change their stance on the same beat.
    this.restLeft = 9 + this.offset * 40;
  }

  /** What he does while he waits. He keeps at one thing for most of a minute, then finds another. */
  rest(dt: number): Clip | undefined {
    const n = this.rests.length;
    if (!n || this.unease > 0.12) return undefined;
    this.restLeft -= dt;
    if (this.restLeft < 0) {
      // Any other one, never the same again.
      this.restSeed = (Math.imul(this.restSeed ^ this.id, 1664525) + 1013904223) >>> 0;
      this.restAt = (this.restAt + 1 + ((this.restSeed >>> 16) % Math.max(1, n - 1))) % n;
      this.restLeft = 24 + this.offset * 38;
    }
    return this.rests[this.restAt];
  }

  /** His part in a staged scene. Neighbours by id take different parts, so two talk and a third listens. */
  scene(data: MotionData, seat: number): Clip | undefined {
    if (this.sceneOf !== seat) {
      this.sceneOf = seat;
      const parts = data.clips.filter((c) => c.mood === 'life' && c.cls === (LIFE[seat - FIRST_LIFE] ?? names[seat - FIRST_MORE]));
      const part = parts[this.id % Math.max(1, parts.length)];
      this.load = part?.layer === 'arms' ? part : undefined;
      this.part = this.load ? undefined : part;
    }
    return this.part;
  }

  /** The game asks for the ground under the middle of a horse. Over a kerb or a stone that is lower than a step and shorter than the horse, all four hooves would hang in the air: it is drawn on the ground its hooves have. After sample(). */
  hooves(world: { floorBelow?(x: number, z: number, maxY: number): number }, dt: number, look: boolean) {
    const p = this.position, y = p[1];
    if (look && this.alive && world.floorBelow) {
      const x = -Math.sin(this.yaw) * HOOF, z = -Math.cos(this.yaw) * HOOF, under = y - Math.max(world.floorBelow(p[0] + x, p[2] + z, y + 0.42), world.floorBelow(p[0] - x, p[2] - z, y + 0.42));
      this.sinks = under > 0.06 && under <= 0.42 ? under : 0;
    }
    this.sunk += (this.sinks - this.sunk) * (1 - Math.exp(-dt * 12));
    p[1] = y - this.sunk;
  }
  private sinks = 0;
  /** The floor has gone from under him: the game lets him fall, and until he is down his legs do not run on. */
  airborne = false;
  /** Metres his knees give, in the air a little and at the landing as far as he came down fast. */
  gives = 0;
  private givesSpeed = 0;
  private aloft = 0;
  /** After sample(). Steps and kerbs also take him down fast for a moment, but not deep: the floor is asked, and he has to be without one for longer than one step. */
  falling(world: { floorBelow?(x: number, z: number, maxY: number): number }, dt: number, fresh: boolean) {
    const p = this.position, speed = fresh ? 0 : (p[1] - this.last[1]) / Math.max(dt, 0.001), may = !fresh && this.alive && !(this.flags & 8) && !!world.floorBelow && this.anim !== 16 && this.anim !== 12 && this.anim !== 13;
    // Only who goes down is worth the question. A lift and the bed of a truck downhill are slower than a fall.
    const high = may && speed < (this.airborne ? -0.3 : -1.5) ? p[1] - world.floorBelow!(p[0], p[2], p[1] + 0.3) : 0;
    this.aloft = high > (this.airborne ? 0.05 : 0.25) ? this.aloft + dt : 0;
    if (this.airborne && !this.aloft) this.givesSpeed = Math.min(6, Math.max(this.fell, -speed)) * 0.9;
    this.airborne = this.airborne ? this.aloft > 0 : this.aloft > 0.045;
    this.fell = this.airborne ? Math.max(this.fell, -speed) : 0;
    if (fresh) this.gives = this.givesSpeed = 0;
    if (!this.airborne && !this.gives && !this.givesSpeed) return;
    for (let left = dt; left > 0; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      this.givesSpeed += (((this.airborne ? 0.07 : 0) - this.gives) * 120 - this.givesSpeed * 20) * h;
      this.gives += this.givesSpeed * h;
    }
    this.gives = Math.min(0.24, Math.max(0, this.gives));
    if (!this.airborne && this.gives < 0.001 && Math.abs(this.givesSpeed) < 0.02) this.gives = this.givesSpeed = 0;
  }
  private fell = 0;
  sample(v: SoldierView, i: number, prev: SoldierView, j: number, t: number, dt: number, fresh: boolean) {
    const same = v === prev && i === j,
      p = this.position,
      at = this.landing && v.anim[i] === death ? this.landing : undefined,
      x = at ? at[0] : same ? v.x[i] : prev.x[j] + (v.x[i] - prev.x[j]) * t,
      z = at ? at[2] : same ? v.z[i] : prev.z[j] + (v.z[i] - prev.z[j]) * t;
    const y = at ? at[1] : same ? v.y[i] : prev.y[j] + (v.y[i] - prev.y[j]) * t;
    let yaw = same ? v.yaw[i] : prev.yaw[j] + angle(v.yaw[i] - prev.yaw[j]) * t;
    const dx = x - p[0],
      dz = z - p[2],
      d = Math.sqrt(dx * dx + dz * dz),
      anim = v.anim[i];
    this.travel = fresh || d > 2 ? 0 : anim === 16 ? Math.abs(y - p[1]) : d;
    if (anim !== death) {
      if (fresh || d > 2) this.vx = this.vy = this.vz = 0;
      else {
        const ease = Math.min(1, dt * 14),
          inv = 1 / Math.max(0.001, dt);
        this.vx += (dx * inv - this.vx) * ease;
        this.vz += (dz * inv - this.vz) * ease;
        this.vy += (clamp((y - p[1] - this.sunk) * inv, 8) - this.vy) * ease;
      }
    }
    this.speed += (this.travel / Math.max(0.001, dt) - this.speed) * Math.min(1, dt * 10);
    this.still = this.speed < 0.12 ? this.still + dt : 0;
    this.strolls = v.pose?.[i] === 8;
    this.marks = !same && anim === 1 && this.strolls && prev.anim[j] === 1 && prev.x[j] === v.x[i] && prev.z[j] === v.z[i] && prev.phase[j] !== v.phase[i];
    // Two dozen rules of the game set which way he looks, and most of them at once: he stood with his back to one in the next tick. Drawn
    // he turns, half round in a third of a second, and his feet step round with him. On a horse he goes with the horse.
    if (!fresh && d <= 2 && anim !== death && !(this.flags & 8)) {
      const off = angle(yaw - this.yaw);
      yaw = this.yaw + clamp(off, Math.min(MOST_TURN, 2 + 16 * Math.abs(off)) * dt);
    }
    this.turn += ((fresh ? 0 : clamp((angle(yaw - this.yaw) * 0.04) / Math.max(dt, 0.001), 0.23)) - this.turn) * Math.min(1, dt * 9);
    this.last[0] = fresh ? x : p[0];
    this.last[1] = fresh ? y : p[1];
    this.last[2] = fresh ? z : p[2];
    this.lastFall = this.alive ? 0 : Math.min(1, this.elapsed * 1.25);
    p[0] = x;
    p[1] = y;
    p[2] = z;
    this.yaw = yaw;
    this.phase = v.phase[i];
    if (!same && prev.anim[j] === anim) {
      const delta = v.phase[i] - prev.phase[j];
      this.phase = prev.phase[j] + (this.clips[anim]?.loop ? wrap(delta) : delta) * t;
    }
    this.alive = anim !== death;
    if (this.alive) {
      this.frozen = false;
      this.landing = undefined;
      this.bed = this.outlineFloor = undefined;
      this.dropped = undefined;
      this.ride = undefined;
      if (!this.physics) this.dying = undefined;
    }
    if (this.staggerX || this.staggerZ) {
      const damping = Math.exp(-dt * 5);
      this.staggerX *= damping;
      this.staggerZ *= damping;
      if (Math.abs(this.staggerX) + Math.abs(this.staggerZ) < 0.0002) this.staggerX = this.staggerZ = 0;
    }
    this.elapsed = this.anim === anim ? this.elapsed + dt : fresh && !this.alive ? this.phase * 3 : 0;
    this.anim = anim;
    this.flags = v.flags[i];
    const h = this.outfit.look.height * (this.alive ? (anim === 14 || anim === PRAY ? 0.68 : anim === COWER ? 0.58 : 1) : Math.max(0.11, 1 - this.elapsed));
    if (!this.physics && !this.frozen) {
      this.head[0] = this.chest[0] = x;
      this.head[2] = this.chest[2] = z;
      this.head[1] = y + 1.65 * h;
      this.chest[1] = y + 1.29 * h;
    }
    this.recoil.advance(dt);
    this.unease = (fighting(anim) && this.staging !== 3) || this.flinch > 0.2 ? 1 : Math.max(0, this.unease - dt / 16);
    this.duck = Math.max(0, this.duck - dt);
    this.freeze = Math.max(0, this.freeze - dt);
    this.trip = Math.max(0, this.trip - dt);
    this.flinch = Math.max(0, this.flinch - dt * 3.5);
  }
}

/** SoldierView.pose to CrowdPose. The simulation's 8 is a man on patrol with his ordinary walk, while ours is a man on his knees. */
export const seatOf = (told: number) => (told > 7 ? 0 : told);
/** CrowdPose from 11 on: scenes from tools/characters/army/life.py, played with empty hands. Clips are found by `cls`. */
export const LIFE = ['cook', 'nap', 'pray', 'chat', 'load', 'groom', 'dice', 'write', 'mend', 'stare', 'haul', 'dazed', 'phone', 'slide', 'cling'] as const;
export const FIRST_LIFE = 11;
/** The pole across both shoulders, arms hung over it. */
const YOKE = 'stand_pole_c';
/** Everything a man only does when he knows there is an enemy. */
const fighting = (anim: number) => (anim >= 2 && anim <= 13) || anim === 15 || anim >= REACTIONS;
/** Everything after the original list is a reaction. -1 while the simulation does not know a name yet. */
const REACTIONS = 23;
/** Metres in two steps with a load: HAUL * TURN in tools/characters/army/gestures.py. */
const HAUL = 0.585;
/** Who gives up looks at the one who has the gun. */
const PLEADS = new Set<number>([MORE.letGo, MORE.beg, MORE.handsUp]);
/** Talk that nobody hears: a few words, and a pause in which the other one has his turn. */
const murmur = (time: number, offset: number) => Math.max(0, Math.sin(time * 0.9 + offset * 40)) ** 0.5 * 0.45 * Math.abs(Math.sin(time * 13 + offset * 9) * Math.sin(time * 7.3));
const act = (name: string) => (ANIMS as readonly string[]).indexOf(name);
const FLINCH = act('flinch'),
  PRAY = act('pray'),
  SHOUT = act('shout'),
  SHOVE = act('shove'),
  GRAB = act('grab'),
  COWER = act('cower'),
  POINT = act('point');

/** What goes on after it has hit: see `recovery`. */
const BLOWS = new Set(['attackHigh', 'attackLow', 'thrust', 'shove']), /** Who holds his weapon in both hands has a guard for all of him, and no arms of their own to go on: share of the clip for which the blow stays his before he goes back. */ THROUGH = 0.14;

function key(a: Uint32Array, o: number, clip: Clip, phase: number) {
  const f = clip.loop ? (phase - Math.floor(phase)) * clip.count : Math.min(1, Math.max(0, phase)) * (clip.count - 1);
  const i = f | 0,
    j = i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i;
  a[o] = (clip.start + i) | ((clip.start + j) << 16);
  return f - i;
}

export function pose(
  c: { data: MotionData; commands: Uint32Array },
  m: Man,
  o: number,
  ctx: ClientContext,
  dt: number,
  time: number,
  fresh: boolean,
  near: boolean,
  seat: number,
  solveFeet = ctx.tier !== 'low'
) {
  const a = c.commands,
    anim = m.anim,
    l = m.outfit.look,
    p = m.position;
  const wall = anim === 4,
    hurry = anim === 15 || seat === 7,
    reaction = anim >= REACTIONS,
    action = (anim >= 5 && anim <= 10) || (reaction && (anim === SHOVE || anim === GRAB));
  let clip = m.clips[anim] ?? m.clips[0];
  m.falling(ctx.world ?? NOWHERE, dt, fresh || !near);
  const dying = m.alive ? undefined : m.dying;
  const stepping = !!dying && dying.age < dying.delay;
  if (!m.alive) clip = stepping ? m.clips[1] : c.data.clip.get(m.fall)!;
  else if (m.flags & 8 || l.mount) clip = m.clips[anim === 20 || m.speed > 3 ? 20 : 19];
  // A blocked evacuee crouches until there is room for a step.
  else if (hurry) clip = m.speed < (m.body === m.clips[COWER] ? 0.46 : 0.2) ? m.clips[COWER] : m.clips[15];
  else if (l.unit === 'surgeon' && anim === 17 && m.speed < 0.18) clip = m.clips[18];
  else if (wall) clip = m.speed > 0.12 ? m.clips[1] : m.wall;
  else if (anim === 11) clip = c.data.clip.get(m.reaction)!;
  else if (seat === 1 || seat === 2 || seat === 5 || seat === 10) clip = m.clips[0];
  else if (seat >= FIRST_LIFE) clip = m.scene(c.data, seat) ?? m.clips[m.speed > 0.12 ? 1 : 0];
  else if (seat === 8) clip = m.clips[14];
  else if (seat === 9 || seat === 6) clip = seat === 9 || m.offset > 0.68 ? m.clips[22] : m.clips[0];
  else if (seat === 4) clip = m.clips[18];
  else if ((anim === 0 || anim === 3) && (!seat || seat === 3) && m.speed < 0.15) {
    // A guard arrives braced. Until something happens he is a man on a long watch.
    clip = m.rest(dt) ?? (seat === 3 ? m.clips[3] : clip);
  }
  // Nobody stands there in the middle of a stride. The game calls everybody on patrol a walker, also while he only looks on, and whoever is held up in a crowd
  // a runner: five of them stood in the snow like statues. After a moment he puts his foot down. Whoever knows of an enemy stays on his guard.
  else if ((anim === 1 || anim === 2) && m.still > 0.22 && !m.marks) clip = m.strolls ? (m.rest(dt) ?? m.clips[0]) : m.clips[3];
  // During a collapse dread.ts keeps the guard pose to stop the squad AI.
  // The animation still says which man runs, grabs, recoils or gets back up.
  else if (seat === 3 && !reaction && anim !== 2 && anim !== 12 && anim !== 13) clip = m.clips[3];
  if (m.boarding) clip = m.clips[3];
  // In the air there is nothing to run on. He braces himself for the floor.
  if (m.airborne && clip.loop && (!seat || seat === 3 || seat === 7)) clip = m.clips[3];
  // The wire phase stops at contact. Finish the specialist's arm motion while
  // returning the lower body to locomotion. An interruption cancels the sweep.
  if (fresh || !m.alive || clip.layer !== 'body' || hurry || seat) m.recovery = undefined;
  // Everybody's, since 1 January 2027: the sword of an ordinary man stopped in the air at the moment of the wound and went back, half a metre before the man it had hurt.
  else if (clip !== m.body && (m.body.unit || BLOWS.has(m.body.anim)) && m.body.hit !== undefined && m.cycle >= m.body.hit * 0.75) {
    m.recovery = m.body;
    m.recoveryPhase = m.body.hit;
  }
  if (m.recovery) {
    m.recoveryPhase += dt / m.recovery.seconds;
    if (m.recoveryPhase >= 1) m.recovery = undefined;
  }
  if (clip !== m.body || fresh) {
    // Interrupted before the last change is half done, he still mostly shows the clip before it. Dropping that one made a man jump upright
    // out of his blow within one picture (refs/shots/army/crush/jumps.mjs).
    if (fresh || m.blend >= 0.5) {
      m.old = fresh ? clip : m.body;
      m.oldCycle = m.cycle;
      m.blend = fresh ? 1 : 0;
    }
    m.body = clip;
    m.cycle = clip.loop ? m.offset + m.phase : 0;
  }
  if (dying)
    m.cycle = stepping
      ? (-dying.stepCount * 0.5 * dying.age) / dying.delay
      : Math.min(1, ((dying.age - dying.delay) * dying.rate) / clip.seconds);
  else if (m.alive && m.beast?.riding) m.cycle = m.beast.cycle;
  else if (clip.stride) m.cycle += (m.marks ? 1.3 * dt : m.travel) / (Math.abs(clip.stride) * l.height);
  else if (clip.unit && clip.hit !== undefined && !clip.loop) m.cycle = m.phase * clip.hit;
  // Hauling something heavy his feet go as far as he does. Held up he puts the foot down and stands: on the spot he went on treading.
  else if (seat === MORE.drag || seat === MORE.push) m.cycle += m.travel > 0.0005 ? m.travel / HAUL : (((m.cycle % 0.5) + 0.5) % 0.5 > 0.12 ? dt / clip.seconds : 0);
  else if (clip.beat) m.cycle = time / clip.seconds;
  else if (clip.loop) {
    if (!m.freeze) m.cycle += dt / clip.seconds;
  } else if (action) {
    // Hold the apex briefly, then accelerate the swing into the simulation's contact tick.
    const phase =
      anim <= 7
        ? m.phase < 0.44
          ? m.phase * 1.37
          : m.phase < 0.74
            ? 0.603 + (m.phase - 0.44) * 0.28
            : 0.687 + (m.phase - 0.74) * 1.204
        : m.phase;
    m.cycle = phase * (clip.hit ?? 1);
  } else m.cycle = Math.min(1, m.elapsed / clip.seconds);
  // Once the simulation releases a strike, let the outgoing weapon follow through.
  if (m.blend < 1 && m.old.hit !== undefined) m.oldCycle = Math.min(1, m.oldCycle + dt / m.old.seconds);
  m.blend = Math.min(1, m.blend + dt * (reaction && anim === FLINCH ? 16 : action || reaction || !m.alive ? 10 : m.old.hit !== undefined ? (clip.layer === 'full' && BLOWS.has(m.old.anim) && m.oldCycle < m.old.hit + THROUGH ? 0.6 : 3.5) : on.rise && anim === 13 ? 1.8 : 6));
  if (m.unseated) {
    // The knockdown take starts standing and hits the ground at frame 18 of 50.
    // Unfold his legs while the horse runs on, losing the extra saddle height by impact.
    const from = m.unseated, u = m.elapsed / 0.55;
    if (anim !== 12 || u >= 1) m.unseated = undefined;
    else {
      const weight = 1 - u * u * (3 - 2 * u);
      m.seatX = from.x * weight;
      m.seatY = from.y * weight;
      m.seatZ = from.z * weight;
      m.old = from.clip;
      m.oldCycle = from.cycle;
      m.blend = Math.min(1, m.elapsed / 0.32);
    }
  }
  const load = seat >= FIRST_LIFE ? m.load : undefined;
  hold(m, load);
  const t = m.blend * m.blend * (3 - 2 * m.blend),
    arm = m.recovery ?? (wall ? m.wall : m.ready);
  const stance = m.outfit.stance;
  // A blow throws the arms of a full clip about as if they held nothing. Whoever has a weapon for two hands keeps both on it: his trunk and his legs
  // take the blow, and his arms go with the trunk.
  const two = stance === 'pole' || stance === 'great' || stance === 'aim',
    keeps = (clip: Clip) => (clip.layer === 'body' || (two && m.alive && clip.name.startsWith('hit_')) ? 1 : 0);
  const arms = keeps(m.body),
    was = keeps(m.old);
  const style =
    stance === 'pole' ? 2 : stance === 'great' ? 3 : stance === 'spear' ? 4 : stance === 'shield' || stance === 'onehand' ? 1 : 0;
  const charge = style !== 0 && !seat && !hurry && (anim === 2 || (anim === 1 && m.speed > 1.3) || (wall && m.speed > 0.35));
  const target = load ? 1 : m.kept ? 0 : wall || anim === 3 || charge || (m.unease > 0.12 && !seat) ? 1 : 0;
  m.guard = fresh ? target : m.guard + clamp(target - m.guard, dt * 5);
  m.armMix = m.recovery ? Math.min(1, ((1 - m.recoveryPhase) * m.recovery.seconds) / 0.18) : m.guard;
  // Preserve gait and attack phase. Borrow only the arms of the cower
  // take for his own weapon class. No new animation, timer or simulation stun.
  const field = m.alive && m.distance < 44 && !(m.flags & 8) && !l.mount && anim !== COWER && anim !== 16
    ? surroundings(ctx) : undefined;
  if (field?.list.length) m.nearby ??= new Reaction();
  const r = m.nearby;
  r?.step(field, p, m.yaw, m.id + 0x4000, dt, action ? 1 : 0);
  m.cover = r && r.guard > 0.002 && !action && !m.recovery && !load ? m.clips[COWER] : undefined;
  m.coverWeight = m.cover ? r!.guard : 0;
  m.coverFromReady = m.armMix > 0.5;
  const drive = charge && !m.recovery ? 1 : 0;
  m.drive = fresh ? drive : m.drive + clamp(drive - m.drive, dt * (action ? 10 : 5));
  const high = anim === 5 && m.phase < 0.94 ? Math.sin(Math.min(1, m.phase / 0.94) * Math.PI) : 0;
  a[o + 27] =
    m.alive && !m.cover && !clip.unit && !m.recovery && !seat && !hurry && !reaction && (m.drive > 0 || high > 0 || action || wall || anim === 3) ? style : 0;
  a[o + 28] = half2(m.drive, high * high * 0.86);
  const fa = key(a, o + 4, m.body, m.cycle),
    fb = key(a, o + 5, m.old, m.oldCycle);
  const first = m.cover && m.coverFromReady ? arm : m.arms, second = m.cover ?? arm;
  const ua = key(a, o + 6, first, m.offset + time / first.seconds),
    ub = key(a, o + 7, second, m.recovery ? m.recoveryPhase : m.offset + time / second.seconds);
  const cs = Math.cos(m.yaw),
    sn = Math.sin(m.yaw);
  if (near && m.alive) {
    let yaw = 0,
      pitch = 0,
      best = 40 * 40,
      lies = false;
    const players = ctx.snapshot?.players;
    if (players)
      for (let i = 0; i < players.length; i++) {
        const pl = players[i];
        if (pl.stance === 'dead') continue;
        const q = pl.position,
          x = q[0] - p[0],
          z = q[2] - p[2],
          d = x * x + z * z;
        if (d >= best) continue;
        best = d;
        yaw = angle(Math.atan2(-x, -z) - m.yaw);
        // Whoever lies on the ground is looked down at, and at once.
        lies = d < 36 && (!!pl.floored || pl.stance === 'downed');
        pitch = Math.atan2(q[1] + (lies ? 0.3 : 1.5) - m.head[1], Math.sqrt(d));
      }
    // Whoever quarrels or tells something looks at the other one, and that one at him.
    const mate = m.turned > time && m.mate?.alive ? m.mate : undefined;
    if (mate) {
      const x = mate.head[0] - m.head[0],
        z = mate.head[2] - m.head[2];
      yaw = angle(Math.atan2(-x, -z) - m.yaw);
      pitch = Math.atan2(mate.head[1] - m.head[1], Math.hypot(x, z));
    }
    // The front that waits for its turn stands idle and faces the player. That is no rest.
    if (!mate && !seat && best < 32 * 32 && Math.abs(yaw) < 0.3) m.unease = Math.max(m.unease, 0.6);
    // Left in peace, only some men stare. The others mind their own business and glance over now and then.
    const watching = mate || PLEADS.has(seat) ? 1 : seat >= FIRST_LIFE ? 0 : lies || m.unease > 0.12 || m.offset < 0.3 || Math.sin(time * 0.37 + m.offset * 61) > 0.72 ? 1 : 0.12;
    m.gaze += clamp(clamp(yaw, 0.85) * watching - m.gaze, dt * (lies ? 5 : 3));
    m.pitch += clamp((lies ? Math.max(-0.8, Math.min(0.45, pitch)) : clamp(pitch, 0.45)) * watching - m.pitch, dt * (lies ? 4 : 2));
    if (m.distance < 18 && anim !== 16 && (fresh || ((Math.floor(time * 60) + m.id) & 3) === 0)) {
      const w = ctx.world,
        x = p[0],
        z = p[2];
      const sx = clamp((w.groundHeight(x + 0.25, z) - w.groundHeight(x - 0.25, z)) * 2, 0.55);
      const sz = clamp((w.groundHeight(x, z + 0.25) - w.groundHeight(x, z - 0.25)) * 2, 0.55);
      m.slopeX = cs * sx - sn * sz;
      m.slopeZ = sn * sx + cs * sz;
    }
  }
  const tread = treadOf(c.data, m, t, near, seat, ctx.world, dt, fresh, solveFeet);
  const trip = m.trip > 0.32 ? Math.sin((m.trip - 0.32) * 7.14) : 0;
  const duck = Math.min(1, m.duck * 4) * (m.freeze ? 0.2 : 1);
  const f = m.flinch,
    gaze = clamp((near && m.alive ? m.gaze : 0) + (r?.away ?? 0), 1.3),
    pitch = (near && m.alive ? m.pitch : 0) - (r?.nod ?? 0);
  const overlay = was + (arms - was) * t;
  a[o] = bits(p[0] + m.seatX + (m.alive ? m.staggerX : 0));
  a[o + 1] = bits(p[1] + m.seatY);
  a[o + 2] = bits(p[2] + m.seatZ + (m.alive ? m.staggerZ : 0));
  a[o + 3] = bits(tread ? tread.hips : m.yaw);
  putFeet(a, o + 36, tread);
  // Planted feet use their own hip correction instead of the stumble channel.
  if (tread && (r?.drop || m.gives)) a[o + 41] = half2(tread.out[10] - Math.max(r?.drop ?? 0, m.gives), tread.out[12]);
  a[o + 8] = unorm2(fa, fb);
  a[o + 9] = unorm2(ua, ub);
  a[o + 10] = unorm2(1 - t, Math.max(overlay, m.coverWeight));
  a[o + 11] = half2(m.cover ? m.coverWeight / Math.max(overlay, m.coverWeight) : m.armMix, m.offset);
  a[o + 12] = half2(gaze * 0.8, pitch * 0.8);
  a[o + 13] = m.alive ? half2(-l.posture * 0.065 + trip * 0.35 + Math.max(duck * 0.31, r?.tip ?? 0) + (tread ? tread.forward : m.rides?.on ? m.leans![0] : 0), (tread ? tread.right : m.rides?.on ? m.leans![1] : m.turn) - (r?.roll ?? 0)) : 0;
  a[o + 14] = half2(m.side * f, m.side * f * 0.4 + m.squeeze + m.recoil.shoulder + (r?.turn ?? 0));
  // On a horse that goes another way than he looks his hips go with it.
  a[o + 15] = half2(m.push * f, m.beast?.riding ? m.beast.aside : 0);
  a[o + 29] = half2(m.recoil.head - duck * 0.31, m.recoil.arm * m.recoil.side);
  a[o + 30] = half2(Math.min(0.29, m.recoil.knee + trip * 0.11 + Math.max(duck * 0.105, r?.drop ?? 0, m.gives)), trip);
  a[o + 31] = bits(m.cycle % 1);
  const plant = l.shield === 'pavise' && m.speed < 0.3 && m.alive ? 1 : 0;
  m.planted = fresh ? plant : m.planted + clamp(plant - m.planted, dt * 4);
  a[o + 33] = bits(m.planted);
  a[o + 34] = l.held === 'falcon' && m.alive ? 1 : 0;
  // A dead man has no planted feet. Their word now carries the world
  // gradient for the entire palette, including a first sighting at any LOD.
  if (!m.alive) a[o + 28] = 0;
  if (!m.alive && ctx.world && !dying?.splash && !stepping) {
    const bed = m.bed ??= new Incline();
    const final = (!dying || dying.sleeping) && m.cycle === 1 && m.blend === 1;
    const changed = bed.moved(p[0], p[1], p[2]) || (final && !m.frozen);
    if (changed) {
      bed.read(ctx.world, p[0], p[1], p[2]);
      supportEnds(c.data, m, ctx.world);
    }
    const weight = settle(m);
    a[o + 16] = half2(bed.dx * weight, bed.dz * weight);
    a[o + 1] = bits(p[1] + m.seatY + bed.lift * weight);
    dropTargets(m, ctx.world, a, o, bed.lift * weight, changed);
    a[o + 28] = 1; // No grip effort when dead. The two drop targets are valid.
  } else a[o + 16] = m.alive ? (m.airborne ? 0 : half2(m.slopeX, m.slopeZ)) : 0;
  a[o + 17] =
    m.slot |
    (fresh ? 8192 : 0) |
    (near ? 16384 : 0) |
    (near && m.alive && anim !== 16 && anim !== 12 && anim !== 14 && !(reaction && (anim === PRAY || anim === COWER)) && m.seatY === 0 && (!seat || seat === 3 || seat === 7 || seat === 9)
      ? 32768
      : 0);
  // The solver knows the seats it bends itself. A scene is a finished clip.
  const sits = near && m.alive && (seat === 1 || seat === 2 || seat === 6);
  if (sits) (m.sits ??= new Seated()).fit(ctx.world, m, seat !== 6, m.box);
  a[o + 22] = seat >= FIRST_LIFE ? 0 : seatWord(seat, sits ? m.sits : undefined);
  a[o + 23] = !m.alive ? bits(Math.min(1, (dying?.age ?? m.elapsed) * 1.8)) : 0;
  a[o + 24] = Math.round(m.fade * 255);
  const blink = near ? Math.max(0, 1 - Math.abs(((time + 5 * m.offset) % (3 + m.offset * 2)) - 0.09) / 0.09) : 0;
  // Nobody here has slept. Lids hang by age and character, and open wide when he is frightened. At 0 they cover a quarter of the iris
  // (flesh.ts); more than 0.25 looks drunk.
  const heavy = (0.03 + l.age * 0.07 + Math.max(0, -l.posture) * 0.06 + ((m.offset * 7) % 1) * 0.08) * (1 - 0.8 * m.unease),
    timid = l.contingent === 'pilgrims' || l.unit === 'levy' || l.unit === 'looter' ? 1 : l.contingent === 'lantern' || l.boss ? 0.25 : 0.55,
    fear = hurry || anim === 14 || (reaction && (anim === FLINCH || anim === PRAY || anim === COWER)) ? 220 : Math.round(170 * m.unease * timid * (0.45 + 0.55 * ((m.offset * 13) % 1)));
  a[o + 25] = near
    ? Math.round((seat === 10 || seat === 12 ? 1 : Math.max(heavy, blink)) * 255) |
      (fear << 8) |
      (Math.round(Math.min(m.speed * 31, 160)) << 16) |
      (Math.round(f * 235) << 24)
    : 0;
  a[o + 26] = near
    ? (action ? Math.round(227 * Math.sin(Math.PI * clamp(m.phase, 1)) ** 0.5) : m.speech < 0 ? Math.round(-m.speech * 235) : reaction && (anim === SHOUT || anim === POINT) ? 255 : charge ? Math.round(85 + 153 * Math.max(0, Math.sin(time * 4.1 + m.offset * 33))) : 0) |
      (Math.round(Math.max(0, m.speech, seat === 5 && !m.speech ? murmur(time, m.offset) : 0) * 255) << 8)
    : 0;
  a[o + 21] = 0;
  if (!m.alive && (!dying || dying.sleeping) && m.cycle === 1 && m.blend === 1) {
    m.frozen = true;
    a[o + 21] = 1;
  }
  a[o + 18] = half2(l.height, l.girth);
  // Offset only the settling torso: he lies on others. On the floor itself firm.ts has put every clip.
  const restWeight = dying && !stepping ? Math.min(1, Math.max(0, (m.cycle - 0.43) * 3)) : 0;
  a[o + 19] = dying ? half2(dying.age, restWeight * dying.support) : 0;
  a[o + 32] = dying
    ? half2(
        stepping ? Math.min(1, dying.age * 9, (dying.delay - dying.age) * 12) : 0,
        dying.linger ? Math.sin(Math.PI * m.cycle) ** 4 : 0
      )
    : 0;
  // Eyes never rest on one point: they jump, a degree or two, once or twice in a second.
  const beat = near ? Math.floor(time * 1.7 + m.offset * 31) : 0,
    dart = (k: number) => (near && m.alive ? (((Math.imul(beat + k, 2654435761) ^ (m.id * 7919)) >>> 8) % 1000) / 1000 - 0.5 : 0);
  a[o + 20] = half2(gaze * 0.2 + dart(0) * 0.09, pitch * 0.2 + dart(77) * 0.04);
}

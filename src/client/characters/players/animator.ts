import type { Using } from '../../core/uses.ts';
import { Tray } from './tray.ts';
import { Leans } from './leans.ts';
import { atTrim } from '../../core/trims.ts';
import { Mover } from '../mover/index.ts';
import type { World } from '../../../sim/world.ts';
import type { PlayerState, Vec3, VehicleState } from '../../../shared/types.ts';
import { ClimbPlane } from './climb-plane.ts';
import { Ladder } from './ladder.ts';
import { Vaults } from './vaults.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';
import { SOCKETS } from '../../combat/sockets.ts';
import { offHand, type Braced, type Loader, type Reach } from '../../combat/handling.ts';
import { breaks, cleans, sound } from '../broken.ts';
import { B, BONES, FACE, FACES, FINGERS, RUNGS, STORED, type Clip } from './data.ts';
import { toWorld } from '../../../shared/course.ts';
import { carries, hold as clasp, onGround, rest } from './hands.ts';
import { LOW, HOLDS, type Carry, type Hold } from './holds.ts';
import { Saddle, within } from './saddle.ts';
import { clamp, ease, mix, qaxis, qblend, qeuler, qinvmul, qmul, qmulinv, qturn, rotate, smooth, wrap, type Flat } from './maths.ts';
import { Pose, type Rig } from './skeleton.ts';
import { booth } from './supper.ts';
import { Stunts, type StuntFrame } from './stunts.ts';
import { HANG, OFF, type StuntKind } from '../../../shared/stunts.ts';
import { bodyOf, type Body } from '../motion/player.ts';
import { Walk } from '../motion/walk.ts';
import { Blows, Gives } from '../motion/gives.ts';
import { narrow, Room } from '../physical/room.ts';
import { Bank } from '../motion/bank.ts';
import { Water } from '../motion/water.ts';
import { Drop } from '../motion/drop.ts';
import { Deck } from '../motion/deck.ts';
import { Ride, RIM } from './ride.ts';
import { WallHand } from '../motion/wall.ts';
import { ASIDE, FORE, LOWER, OUT, THIGH, Clear } from './clear.ts';
import { LASTS, Quiet, type Small } from '../motion/quiet.ts';
import { Reaction } from '../motion/reaction.ts';
import { Sway } from '../motion/sway.ts';
import { Peril, type Danger } from '../motion/peril.ts';
import { Shock } from '../motion/shock.ts';
import { Trunk } from '../motion/mass.ts';
import { cuts, LONGEST } from '../motion/span.ts';
import type { Alarm } from './alarm.ts';
import { footfall } from '../../audio/steps.ts';
import { gait as newGait, PACE, wished } from '../../../shared/gait.ts';

/** Is the wall there one to put a hand on? Not a pane, a window or its frame, a rail. */
function bare(world: World, x: number, y: number, z: number) {
  for (const i of world.around(x, z, 0.5)) {
    const { center: c, half: h, yaw, kind, surface } = world.boxes[i].panel; if (surface !== 'glass' && kind !== 'window' && kind !== 'rail') continue;
    const dx = x - c[0], dz = z - c[2], cos = Math.cos(yaw), sin = Math.sin(yaw); if (Math.abs(dx * cos - dz * sin) < h[0] + 0.15 && Math.abs(y - c[1]) < h[1] + 0.12 && Math.abs(dx * sin + dz * cos) < h[2] + 0.12) return false;
  }
  return true;
}

/** What one player is doing this frame, already smoothed. */
export interface Shown {
  /** The tick used to draw moving pieces between snapshots. */ climbTick?: number;
  state: PlayerState;
  simple?: boolean;
  recovering?: boolean;
  rising?: boolean;
  position: Vec3;
  /** Where the gun points, world radians. */
  yaw: number; pitch: number;
  zoom: number; shoulder: 1 | -1;
  /** In a vehicle: where hands and feet go, in the body frame. */
  seat: { hands: [Vec3, Vec3]; feet: [Vec3, Vec3]; pose: 'sit' | 'ride' | 'stand'; drives: boolean; /** He may shoot from here, see canUseWeaponInSeat. */ gunner: boolean; /** Which side the window is on: -1 left, 1 right, 0 in the open. */ window: number; /** Backrest, radians. */ recline: number; /** Metres from the hips to the inside of the roof. Left out: no roof. */ room?: number } | null;
  /** Bent over a friend, getting them up. */
  helping: boolean;
  /** What he has his hands on, in the world, see core/uses.ts. */
  uses?: Using | null;
  /** A truce: guns away, arms down. */
  lowered: boolean;
  /** Nobody dangerous is near. */
  safe: boolean;
  /** Where the nearest man is who is after him, if he is near. */
  threat?: Vec3 | null;
  /** What his gun gives way to besides walls: cars that are not parked, and where his friends stand. */
  cars?: readonly VehicleState[]; beside?: readonly Vec3[];
  /** Heat, shaking ground and what comes down behind him. */
  alarm?: Alarm;
  cold: boolean;
  /** Where his breath is: -1 in, 1 out. The mouth and the breath one sees in the cold go by the same clock. */
  breath?: number;
  /** Head of the nearest friend close by, and whether that friend is looking this way. */
  friend: Vec3 | null; watched: boolean;
  /** The player whose wrist he holds is being pulled up: how far, 0 to 1. */
  lifting?: number;
  /** On a rope: where the man stands who pulls it. Dragging or being dragged: where the other one is. In the world. */
  other?: Vec3 | null;
}
/** Where the hips are in the body frame while seated. The seat's own frame has them at zero. */
export const SEATED: Vec3 = [0, 0.508, 0.013];
/** The gun's own movement within its mount: recoil, reload tilt. Read back from the combat module. */
export interface GunMotion {
  position: Flat;
  quaternion: Flat;
  /** Displacement in gun space of the hand working the action. */
  stroke?: Vec3;
  /** What recoil and loading do to chest, head, hips and shoulder. */
  body?: Braced;
  /** The clock of a reload, shared with the gun. */
  load?: Loader;
}
const reachFor: Reach = { at: [0, 0, 0], reach: 0 };

type Side = 'L' | 'R';
interface Foot { S: Side; x: number; z: number; yaw: number; planted: boolean; ox: number; oz: number; oyaw: number; step: number; ground: number; lift: number; /** Where it was drawn last frame, in the world. */ fx: number; fz: number; fyaw: number; /** Pulled off the ground early; stays up until its next contact. */ loose: boolean; up: number; flat: number; /** How far the sole tips with the ground, radians. */ tilt: number; slope: number; front: number; set: boolean; /** Speed it had when it began its last step, and how long that step takes. */ vx: number; vz: number; took: number; sx: number; sz: number; syaw: number }
const newFoot = (S: Side): Foot => ({ S, x: 0, z: 0, yaw: 0, planted: false, ox: 0, oz: 0, oyaw: 0, step: 1, ground: 0, lift: 0, fx: 0, fz: 0, fyaw: 0, loose: false, up: 0, flat: 0, tilt: 0, slope: 0, front: 0, set: false, vx: 0, vz: 0, took: 0.27, sx: 0, sz: 0, syaw: 0 });

/** Where a hand is wanted, metres in his own frame, how loose it is from the gun and how closed. */ const WISHED = { x: 0, y: 0, z: 0, loose: 0, fist: 0 };
const q0 = new Float32Array(4), q1 = new Float32Array(4), q2 = new Float32Array(4), q3 = new Float32Array(4), aimQ = new Float32Array(4), gunQ = new Float32Array(4), chestQ = new Float32Array(4), handQ = { L: new Float32Array(4), R: new Float32Array(4) };
const AXIS: Vec3 = [0, 0, 0], HAND3: Vec3 = [0, 0, 0], MUZZLE: Vec3 = [0, 0, 0];
const v0 = new Float32Array(3), v2 = new Float32Array(3), v1 = new Float32Array(3), gun = new Float32Array(3), centre = new Float32Array(3), handP = { L: new Float32Array(3), R: new Float32Array(3) }, elbow = { L: new Float32Array(3), R: new Float32Array(3) };
/** The turn that takes one rotation to another, as an axis times an angle. */
function turnOf(A: Flat, a: number, C: Flat, c: number, out: Flat) { qmulinv(q0, 0, A, a, C, c); const s = q0[3] < 0 ? -1 : 1, l = Math.hypot(q0[0], q0[1], q0[2]), k = l < 1e-6 ? 2 * s : (2 * Math.atan2(l, q0[3] * s) * s) / l; out[0] = q0[0] * k; out[1] = q0[1] * k; out[2] = q0[2] * k; }
/** A turn as an axis times an angle, so much of it; and so much of a turn. */
const spun = (out: Flat, t: Flat, o: number, much: number) => { const l = Math.hypot(t[o], t[o + 1], t[o + 2]); if (l < 1e-6) { out[0] = out[1] = out[2] = 0; out[3] = 1; } else qaxis(out, 0, t[o] / l, t[o + 1] / l, t[o + 2] / l, l * much); }, lent = (q: Flat, much: number) => qblend(q, 0, ONE, 0, q, 0, much);
/** Metres his hips go along with every radian he leans on a floor that drives. */ const RIDES = 0.5;
/** Seconds in which whoever lands goes into a duck that has begun without him. */
const BOWS = 0.25;
/** Metres he gives ground on the bed of a truck, at most: there stands the load, and there it ends. */
const BED = 0.16;
/** Metres the heel stands out behind the ankle, the tip before the ball, and what stays free between a shoe and a board. */
const SHOE = [0.07, 0.09, 0.02] as const;
/** Radians his heel comes up when that knee is on the floor. */
const HEEL = 0.95;
/** Metres from the middle of a knee to a wall or a floor it leans on. */
const KNEECAP = 0.055;
const CAN: Small[] = [], PLACE: Vec3 = [0, 0, 0], WISH = { x: 0, z: 0 }; const ONE = Float32Array.of(0, 0, 0, 1), before = new Float32Array(BONES * 4);

/** Seconds for one full cycle of two steps at a speed. Faster means longer strides first, then quicker feet. */
const cadence = (v: number) => v < 1.3 ? 1.12 : v < 3.1 ? mix(1.12, 0.8, (v - 1.3) / 1.8) : v < 4.8 ? mix(0.8, 0.69, (v - 3.1) / 1.7) : mix(0.69, 0.56, clamp((v - 4.8) / 2.85));

/** Radians the muzzle turns and dips, and the gun tips, for each metre a second with which a step moves the shoulders. */
export const HEFT = [0.06, 0.075, 0.09] as const;
/** Metres he stands higher beside a wall that takes his pace. The straighter knee comes from 42 to 25 degrees: tools/characters/locomotion/pressed.ts. */
const UPRIGHT = 0.085;
/** Metres his hips are never away from where they are when he stands: lying flat it is one. */
const ASTRAY = 1.5;
/** Metres a second along an edge that nobody goes by his hands (1.65 is the fastest): he was put there, and his hands with him (tests/characters/hang-moved.test.ts). */
const PUT = 4;
/** Radians a second he turns at most with planned feet: as he goes, and with the gun up. */
const SWINGS = [5.8, 12] as const;
/** Radians a second he turns at the most in the first second after he has got up, when nothing is asked of him. */ const UNHURRIED = 3.4; /** And so far his chest turns over his hips while he still gets up, radians. */ const ROUNDS = 0.5;
export class Animator {
  /** Face, 0 to 1 each, in the order of FACE in data.ts. */
  readonly face = new Float32Array(FACES);
  /** 0 rested, 1 just out of bed: heavy lids, slow blinks. */
  tired = 0; private still = 0; private quirk = 0; private quirkTo = 0; private nextQuirk = 2;
  /** How far the folds of the bent pose have come in: arms, left leg, right leg, aiming. */
  readonly folds = new Float32Array(4);
  gesture: { kind: Small; t: number } | null = null; /** What he does while he waits. */ readonly waits = new Quiet(Math.random); /** The free hand on its way to a strap or to his head. */ private fetch = 0; private toCap = 0; private facedYaw = 0; private facedPitch = 0;
  /** Knocked down, and the physical body draws him: no recorded fall then. */ thrown = false;
  /** Whether the physical body has him, see physical/hook.ts: it keeps his balance itself. */ set flesh(has: boolean) { if (this.own) this.own.balance.yields = has; }
  /** How much he stands on one leg, at rest. */ private onOne = 0; private lean2 = 0; private calm = 0; private glance = 0; private glanceYaw = 0; private glancePitch = 0;
  private blink = 1; private nextBlink = 2; private eyeX = 0; private eyeY = 0; private eyeToX = 0; private eyeToY = 0; private nextLook = 0.5; private danger = 0; private peek = 0; private flees = 0; private relief = 0; private burst = 0; private cry = 0;
  private chestAt = new Float32Array(6); private chestV = new Float32Array(3); private chestA = new Float32Array(3);
  readonly pose = new Pose();
  /** Facing of the body frame. Everything in `pose` is relative to this and to the player's position. */
  yaw = 0;
  readonly socket = { weapon: '', grip: new Float32Array(3), wrist: new Float64Array(3) };
  readonly mountPosition = new Float32Array(3); readonly mountQuaternion = Float32Array.of(0, 0, 0, 1);
  /** 0..1 bend of elbows, knees and waist for the cloth shader: elbow L, elbow R, knee L, knee R. */
  readonly bends = new Float32Array(4);
  breath = 0; private puffs = 0;
  private rig: Rig; private base = new Pose(); private over = new Pose();
  private started = false; private last: Vec3 = [0, 0, 0]; private vx = 0; private vz = 0; private ax = 0; private az = 0;
  private phase = 0; private time = Math.random() * 10; private legs = 0; private back = false; private low = 0; private lowV = 0; private sprint = 0; private angle = 0; private turning = false;
  /** How he aims from a saddle or a seat. */ readonly saddle = new Saddle(); private strain = false; /** Seconds for which he still has out what he has just taken, in a seat. */ private shows_ = 0; private side = 1; /** 0 to 1: he runs sideways or backwards. */ private trots = 0; private rest = 0; private sinceShot = 10; private shots = 0; private push = 0; private pushV = 0; private reload = 0; private inserts = 1; private swap = 1; private weapon = '';
  readonly feet = [newFoot('L'), newFoot('R')]; private absorb = false; private window = new Float32Array(4); private dip = 0; private heading = 0; private since = 1; private gait = 0; private strode = false; private dipV = 0; private sink = 0; private lean = 0; private roll = 0; private lastYaw = 0; private turnRate = 0;
  private mode = ''; private clip: Clip | null = null; private clock = 0; private full = 0; private handsFull = 0; private pace = 0; private net = 0; private dazzle = 0; private load = 0; private stow = 0; private bare = 0; private headAt = 0; private headUp = 0; private out = 0; private hurt = 0; private hurtYaw = 0;
  private burden?: string;
  private gather = 1;
  private carry = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  /** Difference between the pose that was showing and the one that took over, faded out. Stops every pop. */
  private inertia = new Float32Array(STORED * 3); private inertiaV = new Float32Array(STORED * 3); private inertiaRoot = new Float32Array(3); private inertiaRootV = new Float32Array(3); private settle = 9; private fresh = true;
  /** The pose of the frame before the last one: together they say how fast every joint was turning. */
  /** Shoulders and arms as the clips had them, before they were put to the gun: this picture and the one before. */
  private plain = new Float32Array(STORED * 4); private plainer = new Float32Array(STORED * 4);
  /** His hips as the clip has them, before anything is laid over: this picture and the one before; and whether anything was. */
  private bareRoot = new Float32Array(3); private barerRoot = new Float32Array(3); private lies = false; private under = new Pose(); private oldRoot = new Float32Array(3); private wasRoot = new Float32Array(3);
  private earlier = new Float32Array(STORED * 4); private earlierRoot = new Float32Array(3); private lastDt = 1 / 60;
  private act: { clip: Clip; t: number; /** Seconds of the clip that were left out. */ from?: number } | null = null;

  /** Hanging, climbing, being swept away and held by a hand. */
  private readonly plane = new ClimbPlane(); private readonly ladder = new Ladder(); /** He is on a ladder and his hands and boots are on its rungs. */ get rungs_() { return this.stunt === 'climb' && !!this.doing.ladder; }
  /** While a caught edge carries both hands, an aim input must not turn the chest away or draw the weapon. */
  edgeGrip = false;
  readonly stunts = new Stunts(); readonly vaults = new Vaults(this.stunts.hands); private stunt: StuntKind | null = null; private readonly doing: StuntFrame = { kind: 'hang', time: 0, part: 0, side: 0, rise: 0, armed: false, slope: 0, out: 0, up: 0, shift: 0, top: 9, look: 0, lift: 0, deep: 0 }; private along = 0; private alongOn = -1; private gone = 0; private gunOut = 0; private lift = 0; private steep = 0; private reachOut = 0; private gives = 0; private fell = 0; private rises = 0; private springs = 0; private tucks = 0; private towed = false; private haul = 0; private cock = 0; private bring = 0;
  /** The thing off the street: how much of it is in the hand rather than at the belt, and which hand. */
  readonly junk = { hand: 'L' as Side, held: 0 };
  /** He lets go of it now. */
  toss() { this.fling = 0; this.cock = 1; this.gesture = null; this.cry = 0.5; }
  private fling = 1; private readonly trunk = new Trunk();
  tug() { this.stunts.tug(); } private handWas = { L: new Float32Array(7), R: new Float32Array(7) }; private handOff = { L: new Float32Array(7), R: new Float32Array(7) }; private handFade = 1; private handOver = false;

  readonly mover?: Mover;
  private readonly tray = new Tray();
  scripted = false;
  constructor(rig: Rig) { if (rig.motion.clean) this.mover = new Mover(rig, rig.motion.clean); this.rig = rig; this.own = bodyOf(this); this.walk = newGait.on && rig.motion.moves ? new Walk(rig) : null; if (this.walk && this.own) { this.walk.strides.mass = this.own.mass; this.walk.strides.balance = this.own.balance; } }
  /** Walking and running out of recorded takes, only with the new gait. */
  readonly walk: Walk | null;
  /** The hand on a wall he passes. */
  readonly wall = new WallHand(); /** The gun before a wall. */ readonly clear = new Clear(); private glances = 0; private ducks = 0;
  /** What he does by himself in danger, see motion/peril.ts. */
  /** Metres: a wall that takes his pace leaves him in the bent knees of a run he no longer runs. So he stands up a little. */ private tall = 0;
  /** 0 to 1: he fires from the hip. The gun leaves the swing of the run and points at whom he shoots, the chest turns with it. */ private levels = 0;
  /** Where the shoulders were, how fast a step moves them, for the gun they carry. */ private readonly tread = new Float64Array(5);
  /** 0 to 1: he is in the middle of a sharp turn and looks where it goes. */ private turns = 0;
  /** 0 to 1: how much the last half minute has taken out of him: running, shooting, being hit, a blast. He breathes faster and deeper for it, and his arms swing less. */ effort = 0; private alive = 1;
  /** A sprint of a quarter of a minute is all he has; a fight costs as much. The breath itself is in mien.ts. */
  private labours(dt: number, speed: number, health: number) {
    const works = this.sprint > 0.5 ? 1 / 15 : speed > 3 ? 1 / 60 : 0; this.effort = clamp(this.effort + (works - (works ? 0 : 1 / 22)) * dt); this.alive = (1 - 0.22 * smooth(0.5, 1, this.effort)) * mix(0.72, 1, smooth(15, 60, health)); if (this.walk) this.walk.carriage.alive = this.alive;
  }
  /** What the floor he stands on does with him, when it drives, see motion/deck.ts. Whoever draws him tells it. */ readonly deck = new Deck(); /** And what a kerb and a wall do. */ readonly ride = new Ride();
  /** Seconds the view has stood still beside him. */ private stares = 0;
  /** Beside something solid he goes down where there is room for him. */ readonly room = new Room();
  /** That, in this picture, for a yaw he would have without it. */
  makesRoom(dt: number, s: Shown, world: World | null, yaw: number) { const p = s.state; if (p.stance === 'dead') return 0; /* as he lies he stays */ return this.room.step(dt, p.stance === 'downed' && !p.floored && !p.stunt && !s.seat && !p.swimming && p.draggedBy === undefined, p.aiming || this.sinceShot < 1.2, yaw, s.position, this.deck.on ? null : world, s.cars); }
  /** Under a blow he gives ground, see motion/gives.ts: what he does, whose blow it was, and whether his legs are busy with that alone. */ readonly yielded = new Gives(); readonly blows = new Blows(); private stays = false;
  private cars_: Shown['cars'];
  /** Somebody strikes at him from there: radians in the world, and whether from over his head. False: he is not one who can step aside just now. `size`: 0 to 1. */
  struck(yaw: number, above: boolean, size = 1) {
    const g = this.yielded; if (this.mode !== 'ground' || !this.own || (this.mover?.active ? this.crouches : this.low > 0.5 || this.legs > 0.6 && !this.stays) || this.act && WHOLE.has(this.act.clip.name) || this.wants) return false;
    const w = this.seen, p = this.last, x = p[0] - g.x, y = p[1], z = p[2] - g.z; PLACE[0] = x; PLACE[1] = y; PLACE[2] = z; g.near = this.deck.on ? 9 : narrow(w, this.cars_, PLACE, 1.6); return g.blow(wrap(yaw - this.yaw), above, this.yaw, (a, b) => this.deck.on ? Math.hypot(a, b) < BED && this.roomy(x + a, z + b) : !w || (!w.blocked?.(x + a, y + 0.05, z + b, 0.3, 1.6) && Math.abs(w.groundHeight(x + a, z + b, y + 0.4) - y) < 0.3), size);
  }
  /** He gets onto a floor that drives, or off it: from now on places are told in another frame. He himself goes on as he was. */
  private crossed = false;
  crosses(entering: Float32Array | null = null) {
    this.crossed = this.started;
    this.started = false;
    this.lay = null;
    if (this.laid) {
      qeuler(q0, 0, -this.yaw, 0, 0);
      qmul(q0, 0, q0, 0, this.laid, 0);
      this.lay = q0.slice(0, 4);
      this.laid = null;
    }
    if (this.mover) this.mover.tilt = entering ?? this.lay;
  }
  /** How his figure lay in the world in the last picture, while a leaning floor carried it: that picture of him is turned into the new frame. */ laid: Float32Array | null = null; private lay: Float32Array | null = null; private moved_ = false;
  private seen: World | null = null; /** The player holds a key to go somewhere. */ private wants = false;
  readonly reaction = new Reaction(); readonly sway = new Sway();
  private afterRise = 0;
  get shotAge() { return this.sinceShot; }
  get firing() { return this.sinceShot < 0.24 || !!this.mover?.line.target; }
  readonly peril = new Peril(); private readonly danger_: Danger = { heat: 0, heatAt: 0, chased: false, chaseAt: 0, chaseUp: 0, quake: 0, runs: false, free: false };
  /** He bows a little while he turns on the spot, see Body. */ private readonly stoop = { tip: 0, turn: 0, roll: 0 };
  /** What goes through him before he can think, see motion/shock.ts. */ readonly shock = new Shock();
  /** A blast has trunk, head and knees just now. The physical body asks, so that he is not bent twice. */ get flinches() { const k = this.peril.now?.kind; return k === 'duck' || k === 'flinch' || !!k?.startsWith('dodge') || this.peril.ward.much > 0.15 || this.shock.drop > 0.004 || this.reaction.drop > 0.01; }
  /** His feet carry him: he neither climbs nor flies nor lies. */ get stands() { return this.mode === 'ground'; }
  /** Something blew up there. */
  blast(x: number, y: number, z: number, radius: number) {
    if (this.mode !== 'ground' && this.mode !== 'air') return; const p = this.last, dx = x - p[0], dz = z - p[2], far = Math.hypot(dx, y - p[1], dz), at = wrap(Math.atan2(-dx, -dz) - this.yaw), was = this.peril.now;
    // If he ducks for it anyway, the blow is the beginning of that and not a second one on top.
    this.peril.blast(far, radius, at, this.danger_.free); this.shock.blast(far, at, this.peril.now !== was && this.danger_.free ? 0.5 : 1); this.effort = clamp(this.effort + 0.12 * clamp(1.3 - far / 20));
  }
  /** Where his shoes point, for whoever looks at them: those that are drawn. */
  get own_feet(): { yaw: number }[] {
    if (!this.mover?.active) return this.walk?.on ? this.walk.strides.foot : this.own?.feet.foot ?? [];
    const { p } = this.pose; return [[B.footL, B.toeL], [B.footR, B.toeR]].map(([a, b]) => ({ yaw: this.yaw + Math.atan2(-(p[b * 3] - p[a * 3]), -(p[b * 3 + 2] - p[a * 3 + 2])) }));
  }
  /** Feet, getting up and hands of motion/, none while their switches are off: see motion/switch.ts. */
  /** Hands at things, feet, mass. */ readonly own: Body | null;

  /** Nobody is turned round in one picture, however far the view has gone while he looked elsewhere: a half turn takes him a third of a second and more, and his feet go along. */
  private swings(by: number, dt: number, quick: boolean) { const most = quick ? SWINGS[1] : SWINGS[0], to = clamp(by / Math.max(dt, 1e-3), -most, most); this.swung = clamp(to, Math.min(0, this.swung) - 110 * dt, Math.max(0, this.swung) + 110 * dt); return this.swung * dt; } private swung = 0;
  /** Nor is the chest: with the gun down it follows the view as fast as a man turns his shoulders. Aiming it is where the gun is. */
  private faces(to: number, exact: number, dt: number) { const want = this.yaw + to; if (!this.started2) { this.started2 = true; this.faced = want; this.facedV = 0; } const d = wrap(want - this.faced), most = 8 + 9 * exact, v = clamp(d / Math.max(dt, 1e-3), -most, most), push = (130 + 170 * exact) * dt, w = Math.abs(d) < 0.02 ? 1e3 : 26; const goes = Math.sign(d) * Math.min(Math.abs(v), Math.max(Math.abs(d) * w, Math.abs(d) < 0.02 ? Math.abs(v) : 0)); this.facedV = clamp(goes, Math.min(0, this.facedV) - push, Math.max(0, this.facedV) + push); this.faced = wrap(this.faced + this.facedV * dt); return wrap(this.faced - this.yaw); } private faced = 0; private facedV = 0; private started2 = false;
  private slid = 0; private rungY = 0; rails = 0; /** The ladder of the mission he is on, or was last. Those of a climbing line are in ladder.ts. */ leant: { foot: ArrayLike<number>; off?: number } | null = null;
  /** Where in the climbing step he is. It goes by his height, so his hands stay on their rungs. Sliding down he holds still, and takes the nearest rung after it. */
  private rungs(y: number, stride: number, dt: number) {
    const fast = this.clock > dt * 1.5 ? smooth(3.6, 4.4, (this.rungY - y) / Math.max(dt, 1e-3)) : 0; if (this.clock <= dt * 1.5) this.slid = 0; else this.slid += (y - this.rungY) * fast;
    if (!fast) { const off = this.slid - Math.round(this.slid / stride) * stride; this.slid -= clamp(off, -0.9 * dt, 0.9 * dt); }
    this.rungY = y; this.rails = ease(this.rails, fast, 13, dt); return (y - this.slid) / stride;
  }
  private find(...names: string[]): Clip { for (const n of names) { const c = this.rig.motion.clips[n]; if (c) return c; } return this.rig.motion.clips.stand; }
  shot(kick: number) { this.ride.fires = 1.3; this.ride.wakes(); this.ride.fires = 0; this.carries = Math.min(this.carries, 0.1); /* The flash is where the bullet leaves, and that is not at the knee. */ this.burst = this.sinceShot < 0.35 ? this.burst + this.sinceShot : 0; this.sinceShot = 0; this.levels = Math.max(this.levels, 0.35); this.gesture = null; this.shots++; this.pushV += 2.6 + kick * 34; this.shock.shot(kick); this.effort = clamp(this.effort + 0.012 + kick * 0.25); }
  hit(yaw: number, amount: number) { this.mover?.hit(amount,yaw); this.gesture = null; this.hurt = Math.min(1, this.hurt + 0.25 + amount / 45); this.effort = clamp(this.effort + 0.1 + amount / 150); this.hurtYaw = yaw; }
  /** How he goes, for whoever moves the body after this (../physical). Filled again every frame. */
  readonly going = { down: [true, true] as [boolean, boolean], vx: 0, vz: 0, wishX: 0, wishZ: 0, recorded: false };
  /** What swings on him feels this: pack, straps, hem, holster. Body frame, metres per second and second, before any smoothing; lean in radians, forward and to the right. */
  /** How far the moving floor under him took any place in this picture, while he is worked out in the world and not in its frame. */ floorWent: ((x: number, y: number, z: number) => ArrayLike<number>) | null = null;
  readonly carried = { wind: 0, ahead: 0, right: 0, up: 0, phase: 0, down: this.going.down, pitch: 0, roll: 0, speed: 0 }; private rawX = 0; private rawY = 0; private rawZ = 0;
  private readonly bank = new Bank();
  readonly water = new Water();
  readonly drop = new Drop();
  private gives_ = 0; private stood = [true, true];
  private tell(s: Shown) {
    const g = this.going, w = this.walk, on = !!w?.on, own = this.own?.feet.foot; for (const n of [0, 1] as const) g.down[n] = on ? w!.strides.foot[n].down : own ? own[n].down : this.feet[n].planted;
    // Whoever makes the sound hears the shoe that begins to carry him.
    for (const n of [0, 1] as const) { if (g.down[n] && !this.stood[n] && this.mode === 'ground' && !s.seat && !this.deck.on) { const f = on ? w!.strides.foot[n] : own?.[n]; if (f) footfall(s.state.id, n, f.x, s.position[1], f.z); } this.stood[n] = g.down[n]; }
    g.vx = this.vx; g.vz = this.vz; g.recorded = on; g.wishX = w ? w.wish.x : this.vx; g.wishZ = w ? w.wish.z : this.vz;
    const k = this.carried; k.wind = this.drop.wind; k.phase = this.phase; k.pitch = this.lean + (on ? w!.carriage.pitch : 0); k.roll = this.roll; k.speed = this.pace;
  }
  /** Somebody else has changed what was drawn. The next frame goes on from this pose: joints, hips and the places of the shoes. */
  adopt(shown: Pose) {
    if (shown !== this.pose) this.pose.copy(shown); this.jolt(0.2); const c = Math.cos(this.yaw), n = Math.sin(this.yaw), q = shown.p;
    const at = [B.toeL, B.toeR].map((b) => { rotate(v0, 0, shown.q, (b - 1) * 4, 1, 0, 0); return { x: this.last[0] + q[b * 3] * c + q[b * 3 + 2] * n, z: this.last[2] - q[b * 3] * n + q[b * 3 + 2] * c, yaw: this.yaw + Math.atan2(-v0[2], v0[0]), y: this.last[1] + q[b * 3 + 1] - 0.0084 }; });
    at.forEach((f, i) => { const d = this.feet[i]; d.fx = f.x; d.fz = f.z; d.fyaw = f.yaw; d.planted = false; }); this.own?.adopt(at.map((f) => ({ ...f, shoe: { y: f.y } })), this.last); this.walk?.moved(at);
  }
  /** A one-off action over whatever else is going on: shove, kick, slash, throw. */
  play(name: string) { const clip = this.rig.motion.clips[name]; if (clip) { /* The host has decided a blow when the key goes down. What is drawn of it begins just before it lands: with the whole swing his hand arrived a quarter of a second after the other man had staggered. */ const from = clip.hit ? Math.max(0, clip.hit * clip.seconds - LANDS) : 0; this.act = { clip, t: from, from }; this.gesture = null; this.jolt(from ? 0.09 : 0.16); if (name === 'throw') this.cry = 0.8; if (name === 'kick') this.mover?.kicks(this.pose); } }
  /** He strikes, shoves, kicks or throws: his trunk goes with it. */ get strikes() { return !!this.act?.clip.hit; } get acts() { return !!this.act; } get rolls() { return this.act?.clip.name === 'roll' || this.mode === 'roll'; }
  /** His body gets up by itself: the recorded way does not begin a second time underneath, and what it comes up to is a man who stands and not one who still lies. For the next picture. */
  private risen = false;
  /** Which way he faces while he gets up, radians: the way he lay. When he stands he turns with steps, like anybody who looks round. */ holds: number | null = null; private held = 0; private fresh_ = 0;
  gotUp() { this.risen = true; if (this.act?.clip.name === 'getUp') this.act = null; }
  /** The recorded body drew him in the picture before this one. */ private follows = false;
  reset() { this.mover?.reset(); this.started = this.follows = false; this.act = null; this.gesture = null; this.hurt = 0; this.sinceShot = 10; }
  /** Call when the pose is about to jump. The jump is measured on the next frame and faded over `settle`. */
  private span = 0.2;
  private jolt(seconds: number) { this.fresh = true; this.absorb = true; this.span = seconds; }

  /** One picture. However long it took, he lives through it in steps of a sixtieth of a second, on the straight line from where he was to where he is now: no spring, step or
   * fade in here ever sees a longer one, so a slow machine shows the same man less often and not another one. See motion/span.ts. */
  update(dt: number, s: Shown, world: World | null, gunMotion: GunMotion | null) {
    this.socket.weapon = '';
    if (this.mover) this.mover.line.weapon = null;
    if (!this.mover) return this.legacy(dt, s, world, gunMotion);
    const m = this.mover;
    // A shot can arrive with a new snapshot on a paused frame. Keep the
    // pose frozen, but publish the wrist for the new recoil transform.
    if (m.active && dt <= 0) return this.attach(s,gunMotion,m.masked);
    if (s.state.stance === 'downed' || s.state.stance === 'dead') this.act = null;
    if (m.active && s.state.stance === 'mantle' && s.state.motion?.action !== 'ladder' && world) {
      // The vault already has an inertial handoff and a pair of planted feet.
      // Start it with the last frame the mover actually drew.
      const yaw = this.yaw;
      // The gun too. This half had not held it since he last left the ground, or never: it began at his feet and flew up into his hand.
      { const at = this.mountPosition, c = Math.cos(yaw), n = Math.sin(yaw), x = at[0]-this.last[0], z = at[2]-this.last[2];
        this.slungAt[0] = x*c-z*n; this.slungAt[1] = at[1]-this.last[1]; this.slungAt[2] = x*n+z*c;
        qaxis(q0,0,0,1,0,-yaw); qmul(this.slungTurn,0,q0,0,this.mountQuaternion,0);
        for (const S of ['L','R'] as const) { const h = B[`hand${S}`], now = this.handWas[S]; for (let k = 0; k < 3; k++) now[k] = this.pose.p[h*3+k]; for (let k = 0; k < 4; k++) now[3+k] = this.pose.q[h*4+k]; } }
      this.begin(s, true);
      this.mode = 'ground'; this.shown = true; this.yaw = this.lastYaw = yaw;
      this.vx = this.going.vx; this.vz = this.going.vz;
      this.was.set(s.position); this.was[3] = s.yaw; this.was[4] = s.pitch; this.was[5] = s.zoom;
      this.earlier.set(this.pose.local.subarray(0,STORED*4));
      this.lastDt = dt;
    }
    this.moved(dt, s, world, gunMotion, m); this.keeps(s);
  }
  private moved(dt: number, s: Shown, world: World | null, gunMotion: GunMotion | null, m: Mover) {
    // The recorded roll ends in a stand of its own. Once he is off his back and the first heel is down, his own steps take him on.
    if (this.act?.clip.name === 'roll' && this.act.t > ROSE && (s.state.stance === 'stand' || s.state.stance === 'crouch') && !this.drop.catching) this.act = null;
    const rolled = this.act?.clip.name === 'roll';
    m.update(dt, s, world, gunMotion, this, () => this.legacy(dt,s,world,gunMotion),
      this.scripted || this.deck.on || this.risen || this.holds !== null ||
      this.act?.clip.name === 'getUp' || this.act?.clip.name === 'roll' ||
      // The catch of a fall lasts longer than the ticks of the roll it replaces. Handed back in the middle of it he stood up before he had been down.
      !m.active && this.drop.catching, !!this.act);
    if (!m.active) {
      if (m.recovering || s.state.stance === 'downed' || s.state.stance === 'slide') this.attach(s,gunMotion,true);
      // In a dive and a roll too it is in his hand and not beside it: it hung up to 45 cm away. While he aims there, the sights keep their direction.
      else if (s.state.stance === 'dive' || rolled || this.act?.clip.name === 'roll') this.attach(s,gunMotion,s.zoom < .4 && this.sinceShot > .3);
      else if (s.seat || this.vaults.on && this.overWas) this.attach(s,gunMotion,false);
      return;
    }
    if (this.vaults.on) this.vaults.end();
    this.creases();
    this.mode = s.state.stance === 'air' ? 'air' : 'ground';
    if (m.masked) { this.attach(s,gunMotion,true); return; }
    // Weapons down, his is on his back: whoever is thrown out of that has it there, and not in his hand.
    this.calm = ease(this.calm, s.lowered ? 1 : 0, 7, dt); this.stow = ease(this.stow, s.lowered ? 1 : 0, s.lowered ? 14 : 60, dt);
    this.hurt = Math.max(0,this.hurt-2.8*dt);
    for (let i=0;i<3;i++) this.last[i] = s.position[i];
    this.started = false; this.follows = true;
    this.sinceShot += dt;
    this.water.splash = this.drop.impact = 0;
    this.lives(dt,s);
    this.finish(s, Math.cos(this.yaw), Math.sin(this.yaw));
    this.attach(s,gunMotion,false);
    for (const n of [0, 1] as const) {
      if (this.going.down[n] && !this.stood[n]) {
        const i = (n ? B.toeR : B.toeL)*3, p = this.pose.p, c = Math.cos(this.yaw), t = Math.sin(this.yaw);
        footfall(s.state.id, n, s.position[0]+p[i]*c+p[i+2]*t, s.position[1], s.position[2]+p[i+2]*c-p[i]*t);
      }
      this.stood[n] = this.going.down[n];
    }
  }

  /** His face while the Mover has his body. Until 31 December 2026 only legacy() moved it: whoever stood, walked or ran never blinked, and no pain, shout or strain was seen in him. */
  private lives(dt: number, s: Shown) {
    const p = s.state, speed = Math.hypot(p.velocity[0],p.velocity[2]);
    this.time += dt; if (s.breath !== undefined) this.breath = s.breath;
    this.turnRate = ease(this.turnRate, wrap(s.yaw-this.lastYaw)/Math.max(dt,1/240), 9, dt); this.lastYaw = s.yaw;
    this.dazzle = ease(this.dazzle, p.blindTicks ? 1 : 0, p.blindTicks ? 16 : 4, dt);
    this.net = ease(this.net, 0, 9, dt); this.load = ease(this.load, 0, 6, dt); this.relief = Math.max(0,this.relief-dt);
    this.glance = ease(this.glance, this.peek > .18 ? 1 : 0, this.peek > 0 ? 13 : 6.5, dt);
    this.express(dt,s,this.mode,speed);
  }

  // A weapon mount is a socket of the final hand, not the proposed
  // wrist before the full-body handoff and joint limits. The gun's own
  // recoil and reload transform is inside the mount.
  private attach(s: Shown, motion: GunMotion | null, follow: boolean) {
    const p = s.state, seat = s.seat !== null;
    if (p.unarmed || s.lowered || !this.armed || seat && (s.seat!.pose === 'stand' || this.saddle.up < 0.05 || this.stow > 0.95) || this.deck.on || this.scripted || p.stunt || s.recovering) return;
    const side = (seat ? this.side : s.shoulder) < 0 ? 'L' : 'R', hand = side === 'L' ? B.handL : B.handR;
    const grasp = this.rig.grips[p.weapon]?.main[side];
    if (!grasp) return;
    const { q, p: joints } = this.pose, at = this.mountPosition, turn = this.mountQuaternion;
    qaxis(q0,0,0,1,0,this.yaw);
    // A hand supporting the gun at the sights keeps the aim solver's
    // direction. A loose or recovering hand carries the entire transform.
    if (follow || this.mover?.transferring) {
      qmul(q1,0,q0,0,q,4*hand);
      qmulinv(turn,0,q1,0,grasp.q,0);
      if (motion) qmulinv(turn,0,turn,0,motion.quaternion,0);
    }
    const i = 3*hand, h = this.socket.grip;
    h.set(grasp.p);
    // With a bolt or lever the trigger wrist has moved. Seating the
    // original grip here would drag the stock out of the other hand.
    const stroke = !follow && motion?.stroke;
    if (stroke && HOLDS[p.weapon].cycle && HOLDS[p.weapon].cycle !== 'pump')
      for (let k=0;k<3;k++) h[k] += stroke[k];
    rotate(v0,0,q0,0,joints[i],joints[i+1],joints[i+2]);
    if (motion) {
      rotate(v1,0,motion.quaternion,0,h[0],h[1],h[2]);
      for (let k=0;k<3;k++) v1[k] += motion.position[k];
    } else v1.set(h);
    rotate(v2,0,turn,0,v1[0],v1[1],v1[2]);
    // In a seat he is worked out in the frame of the vehicle. While the gun changes hands neither of them leads it.
    if (seat) { const k = smooth(0.8, 1, Math.abs(this.side)) * this.saddle.up * (1 - this.stow); for (let i = 0; i < 3; i++) at[i] += (v0[i] - v2[i] - at[i]) * k; return; }
    this.socket.weapon = p.weapon;
    const line = this.mover?.line;
    if (line && motion && !follow && !p.reloading && HOLDS[p.weapon].kind !== 'hand' && HOLDS[p.weapon].kind !== 'pole') {
      line.weapon = p.weapon;
      qmul(q1,0,turn,0,motion.quaternion,0);
      rotate(line.direction,0,q1,0,0,0,-1);
    }
    for (let k=0;k<3;k++) {
      this.socket.wrist[k] = s.position[k]+v0[k];
      at[k] = this.socket.wrist[k]-v2[k];
    }
  }

  /** What blows, blasts and falling things do with him while the Mover has his legs. Until 31 December 2026 only legacy() asked for any of it, so none of it was seen.
   * Where he gives ground to is told in `s.position`, like there; the Mover's own steps take him to it. */
  feels(dt: number, s: Shown, world: World | null) {
    this.cars_ = s.cars;
    const p = s.state, away = this.yielded; wished(p.motion?.wish, WISH); const goes = this.wants = Math.hypot(WISH.x, WISH.z) > 0.1; this.seen = world; this.crouches = p.stance === 'crouch';
    if (!away.on) away.dx = away.dz = 0; else if (this.mode !== 'ground' && this.mode !== '' || p.floored) away.forget(); else { /* Where the game has him, before the step. */ away.near = this.deck.on ? 9 : narrow(world, s.cars, s.position, 1.6); away.step(dt, this.yaw, goes, s.zoom); s.position[0] += away.x; s.position[2] += away.z; }
    if (p.floored) this.sway.forget(); else this.sway.step(dt);
    this.peril.ward.yields = away.much; this.behind(dt, s, Math.hypot(p.velocity[0], p.velocity[2]));
  }
  private crouches = false;
  /** Metres his hips go down for it. */ get sinks() { return Math.max(this.peril.drop + this.shock.drop, this.reaction.drop) * (this.crouches ? 0.3 : 1) + this.yielded.drop; }
  /** And his back and his head: on the pose the Mover has made, before his hands take the gun. `aims`, 0 to 1. */
  /** He has just got up, or something comes down on him: how far he lets the gun hang for it, 0 to 1. For both bodies. */
  get droops() { return Math.max(this.reaction.lower, smooth(0, 0.78, this.afterRise)) * smooth(0.06, 0.28, this.sinceShot); }
  recovers(dt: number, s: Shown, ground: boolean) {
    const p = s.state;
    if (p.aiming || p.reloading || this.firing || s.seat) this.afterRise = 0;
    else if (s.rising) this.afterRise = Math.min(1, this.afterRise + 4 * dt);
    else this.afterRise = ground ? Math.max(0, this.afterRise - dt) : 0;
  }
  cowers(pose: Pose, aims: number) {
    const { rig, peril, shock, reaction, yielded, sway } = this;
    for (const f of [peril, shock, reaction, sway]) if (f.tip || f.turn || f.roll) { qeuler(q0, 0, f.turn / 3, -f.tip / 3, f.roll / 3); for (const b of [B.spine1, B.spine2, B.chest]) qmul(pose.local, b * 4, q0, 0, pose.local, b * 4); pose.root[2] += f.tip * 0.1; }
    if (yielded.on) { const t = yielded.turns; spun(q1, t, 0, 1); qmul(pose.local, 0, q1, 0, pose.local, 0); spun(q2, t, 3, 1); qmulinv(q1, 0, q2, 0, q1, 0); lent(q1, 1 / 3); for (const b of [B.spine1, B.spine2, B.chest]) { rig.solve(pose, 0, b + 1); const o = rig.parent[b] * 4; qmul(q2, 0, q1, 0, pose.q, o); qinvmul(q2, 0, pose.q, o, q2, 0); qmul(pose.local, b * 4, q2, 0, pose.local, b * 4); } }
    const turn = peril.away * (1 - aims) + shock.away * (1 - 0.7 * aims) + reaction.away, nod = peril.nod * (1 - 0.8 * aims) + shock.nod + reaction.nod + sway.nod;
    if (turn || nod || sway.tilt) { qeuler(q0, 0, turn / 2, -nod / 2, sway.tilt / 2); for (const b of [B.neck, B.head]) qmul(pose.local, b * 4, q0, 0, pose.local, b * 4); }
  }

  /** Where a moving piece of the course takes any place on it in this picture; null while it stands still or he is not on one. */
  borneBy(dt: number, s: Shown, world: World | null): typeof this.floorWent {
    const p = s.state, c = world?.course, i = c?.def.pieces && !s.seat && (p.stance === 'stand' || p.stance === 'crouch') ? c.under(p.position, p.clock ?? c.now) : -1; if (i < 0) return null;
    const now = p.clock ?? c!.now, at = (x: number, y: number, z: number) => { const v = c!.speedAt(i, [x, y, z], now); v[0] *= dt; v[1] *= dt; v[2] *= dt; return v; }, d = at(...p.position); return d[0] || d[1] || d[2] ? at : null;
  }
  private legacy(dt: number, s: Shown, world: World | null, gunMotion: GunMotion | null) {
    if (!this.risen) return this.shows(dt, s, world, gunMotion);
    this.risen = false; const p = s.state; if (p.floored) s.state = { ...p, floored: undefined, stance: 'stand' };
    try { return this.shows(dt, s, world, gunMotion); } finally { s.state = p; }
  }
  private shows(dt: number, s: Shown, world: World | null, gunMotion: GunMotion | null) {
    this.water.splash = this.drop.impact = 0;
    const n = cuts(dt), p = s.position, w = this.was, k = this.carried, [x, y, z] = p, { yaw, pitch, zoom } = s, far = Math.hypot(x - w[0], z - w[2]) > (s.seat ? Math.max(3, dt * 60) : 3) || Math.abs(y - w[1]) > 2;
    if (n > 1 && this.started && !far) {
      const h = Math.min(dt, LONGEST) / n, turn = wrap(yaw - w[3]); let ahead = 0, right = 0, up = 0;
      for (let i = 1; i < n; i++) { const u = i / n; p[0] = w[0] + (x - w[0]) * u; p[1] = w[1] + (y - w[1]) * u; p[2] = w[2] + (z - w[2]) * u; s.yaw = w[3] + turn * u; s.pitch = w[4] + (pitch - w[4]) * u; s.zoom = w[5] + (zoom - w[5]) * u; this.advance(h, s, world, gunMotion); ahead += k.ahead; right += k.right; up += k.up; }
      p[0] = x; p[1] = y; p[2] = z; s.yaw = yaw; s.pitch = pitch; s.zoom = zoom; this.advance(h, s, world, gunMotion);
      // What swings on him is asked once a picture: it gets the push of the whole picture, not that of its last sixtieth.
      k.ahead = (ahead + k.ahead) / n; k.right = (right + k.right) / n; k.up = (up + k.up) / n;
    } else for (let i = 0; i < n; i++) { p[0] = x; p[1] = y; p[2] = z; this.advance(Math.min(dt, LONGEST) / n, s, world, gunMotion); }
    w[0] = x; w[1] = y; w[2] = z; w[3] = yaw; w[4] = pitch; w[5] = zoom; this.keeps(s);
  }
  /** The last picture of him that was whole. */ private readonly good = { local: new Float32Array(BONES * 4), root: new Float32Array(3), at: new Float32Array(3), turn: new Float32Array(4), had: false };
  /** The net under every movement: a pose with something in it that is no number, or with his hips metres away from him, never leaves here. He keeps the last good one, everything he carries
   * from one picture to the next begins anew, and it is counted and said (broken.ts): it hides nothing. Until 31 December 2026 it hung under legacy() alone, and nobody was caught while the Mover had him. */
  private keeps(s: Shown) {
    const { pose, good, mountPosition: at, mountQuaternion: turn } = this, { local, root } = pose, whole = sound(local, pose.q, pose.p, root, at, turn) && Number.isFinite(this.yaw); if (whole && Math.hypot(root[0], root[1], root[2]) < ASTRAY) { good.local.set(local); good.root.set(root); good.at.set(at); good.turn.set(turn); good.had = true; return; }
    const far = Math.hypot(root[0], root[1], root[2]), where = cleans(this); breaks(`player ${s.state.character}`, !whole ? `no number in ${this.mode || 'the first picture'}: ${where.slice(0, 12).join(', ')}` : `hips ${far.toFixed(1)} m from his place in ${this.mode}`);
    if (good.had) { local.set(good.local); root.set(good.root); at.set(good.at); turn.set(good.turn); } else { this.rig.sample(pose, this.find('stand'), 0, 1, 0); turn.set(ONE); }
    this.rig.solve(pose); if (!Number.isFinite(this.yaw) || !this.yaw) this.yaw = s.yaw; this.crossed = this.shown = good.had; this.mover?.anew(); this.begin(s, this.follows);
  }
  /** Place, yaw, pitch and zoom of the picture before. */ private readonly was = new Float64Array(6);
  private advance(dt: number, s: Shown, world: World | null, gunMotion: GunMotion | null) {
    const { rig, pose } = this, p = s.state, hold = HOLDS[p.weapon], stance = p.stance; this.time += dt;
    if (!this.started || Math.hypot(s.position[0] - this.last[0], s.position[2] - this.last[2]) > 3 || Math.abs(s.position[1] - this.last[1]) > 2) this.begin(s, this.follows);
    if (p.weapon !== this.weapon) { if (this.weapon) this.shows_ = 1.3; this.weapon = p.weapon; this.swap = 0; this.reload = 0; } this.shows_ -= dt;
    this.swap = Math.min(1, this.swap + dt / 0.38); this.sinceShot += dt; { const now = this.sinceShot < 0.75 && !s.zoom ? 1 : this.sinceShot < 0.75 ? 1 - s.zoom : 0; this.levels = ease(this.levels, now, now > this.levels ? 55 : 6, dt); }

    // ---- how the body is really travelling
    const inv = 1 / Math.max(dt, 1e-3), ovx = this.vx, ovz = this.vz;
    // Under a blow the picture of him steps aside, and that is no speed of his: what he does with it is all in motion/gives.ts.
    const away = this.yielded; { wished(p.motion?.wish, WISH); const goes = this.wants = Math.hypot(WISH.x, WISH.z) > 0.1; this.seen = world; if (away.on) { if (this.mode !== 'ground' && this.mode !== '' || s.seat) away.forget(); else away.step(dt, this.yaw, goes, s.zoom); s.position[0] += away.x; s.position[2] += away.z; } else away.dx = away.dz = 0; this.stays = away.on && !goes && (away.since < 0.7 || away.much > 0.01); this.peril.ward.yields = away.much; if (this.walk) this.walk.holds = this.stays; }
    { const x = (s.position[0] - this.last[0]) * inv, y = (s.position[1] - this.last[1]) * inv, z = (s.position[2] - this.last[2]) * inv, ax = (x - this.rawX) * inv, az = (z - this.rawZ) * inv, c = Math.cos(this.yaw), n = Math.sin(this.yaw), k = this.carried; k.right = ax * c - az * n; k.ahead = -ax * n - az * c; k.up = (y - this.rawY) * inv; if (this.deck.on) { const [px, , pz] = this.deck.pull; k.right += px * c - pz * n; k.ahead -= px * n + pz * c; } this.rawX = x; this.rawY = y; this.rawZ = z; }
    // What a floor does with him is no step and no stair of his: only what he does on it himself counts. Where it is level enough he is worked out in its frame and `world` is null, see boards().
    { const at = this.floorWent = this.borneBy(dt, s, world); if (at) { const d = at(...p.position); for (let k = 0; k < 3; k++) this.last[k] += d[k]; this.own?.goesWith(d, at); this.walk?.strides.goesWith(d[1], at); } }
    this.vx = ease(this.vx, (s.position[0] - this.last[0] - away.dx) * inv, 16, dt); this.vz = ease(this.vz, (s.position[2] - this.last[2] - away.dz) * inv, 16, dt);
    const moved = Math.hypot(s.position[0] - this.last[0], s.position[2] - this.last[2]); const climbed = s.position[1] - this.last[1]; for (let i = 0; i < 3; i++) this.last[i] = s.position[i];
    this.ax = ease(this.ax, (this.vx - ovx) * inv, 8, dt); this.az = ease(this.az, (this.vz - ovz) * inv, 8, dt);
    const speed = this.pace = Math.hypot(this.vx, this.vz), driving = s.seat !== null;
    // A rope or a friend's hand moves him, not his feet.
    this.towed = !driving && stance !== 'dead' && !p.swimming && ((p.hooked !== undefined && stance !== 'downed') || (p.draggedBy !== undefined && stance === 'downed'));
    const landed = this.drop.step(dt, s, world, this.yaw, !this.deck.on && !this.towed && !s.recovering);
    const st = !driving && stance !== 'dead' && stance !== 'downed' && p.stunt && p.stunt.kind !== 'rise' && !(p.stunt.kind === 'borne' && (p.stunt.t > ROLLED || (this.mode !== 'borne' && Math.hypot(p.velocity[0], p.velocity[2]) < 2.5))) && !(p.stunt.kind === 'swept' && world?.course?.def.lines?.[p.stunt.on]?.foot) ? p.stunt : null, kind = this.stunt = st && st.kind !== 'skid' ? st.kind : null, mode = kind ? kind : st ? 'slide' : this.towed ? (p.hooked !== undefined ? 'hooked' : 'hauled') : p.floored && !driving && stance !== 'downed' ? 'floored' : driving ? (s.seat!.pose === 'ride' ? 'ride' : s.seat!.pose === 'stand' ? 'ground' : 'drive') : stance === 'dead' ? 'dead' : stance === 'downed' ? 'downed' : p.swimming ? 'swim' : stance === 'mantle' ? (p.motion?.action === 'ladder' ? 'ladder' : p.motion?.action === 'climb' ? 'mantle' : 'vault') : stance === 'slide' ? 'slide' : landed ? 'ground' : stance === 'dive' ? (p.motion?.action === 'roll' ? 'roll' : 'dive') : stance === 'air' ? 'air' : s.helping && speed < 0.6 ? 'revive' : 'ground';
    this.doing.booth = kind === 'squeeze' ? booth(world?.course?.def.lines?.[st!.on], s.position) : undefined;
    this.doing.ladder = kind === 'climb' && world?.course ? this.ladder.read(world.course, st!.on, s.position, world, s.climbTick) : undefined;
    const slope = kind === 'climb' && world?.course && !this.doing.ladder && this.plane.read(world.course, st!.on, s.position, s.climbTick) ? this.plane : undefined;
    const transfer = !!slope !== !!this.doing.plane || (slope && this.alongOn !== st!.on);
    this.doing.plane = slope;
    this.water.step(dt, s, world?.waterHeight?.(s.position[0], s.position[2]) ?? -Infinity, mode);
    let leaps = false; if (mode !== this.mode) {
      const was = this.mode; this.mode = mode; leaps = (was === 'air' && mode === 'ground') || (was === 'ground' && mode === 'air'); this.jolt(mode === 'slide' || mode === 'dive' || mode === 'vault' || mode === 'mantle' ? 0.17 : mode === 'roll' ? 0.08 : mode === 'swept' ? 0.24 : mode === 'hang' && was !== 'pull' ? 0.13 : kind || STUNT.has(was) ? 0.2 : was === 'air' ? 0.1 : 0.22);
      if (was === 'swept' && mode === 'ground') { this.act = { clip: this.find('getUp'), t: 0.35 }; this.span = 0.55; } if (was === 'grip' || was === 'lift') this.span = 0.42; if (st?.kind === 'skid') this.span = 0.34; if (kind || STUNT.has(was) || this.towed || was === 'hooked' || was === 'hauled') this.handOver = true; if (!kind) this.stunts.end();
      this.vaultBegins(mode, was, s, world, inv);
      if (mode === 'roll' || (mode === 'dead' && !this.fall)) { if (mode === 'roll') { this.act = { clip: this.find('roll'), t: 0 }; } else this.fall = this.find(['deathBack', 'deathKnees', 'deathSide', 'deathSpin'][(Math.random() * 4) | 0], 'dive'); }
      if ((was === 'downed' || was === 'floored') && mode === 'ground') this.act = { clip: this.find('getUp'), t: 0.35 };
      if (mode !== 'dead') this.fall = null;
      if (mode === 'ground' && (was === 'vault' || was === 'mantle') && this.vaults.sinks > 1.5) this.dipV -= clamp(this.vaults.sinks * 1.15, 0.8, 5.5);
      if (mode === 'ground' && was === 'air' && !this.drop.catching) this.dipV -= clamp(this.fell * 1.15, 0.8, 6.8); for (const f of this.feet) { f.planted = false; f.step = 1; }
      this.clock = 0; this.own?.changed(was, mode);
    }
    // The simulation goes up stairs in jumps. The feet stay where they are in the world and the hips follow smoothly.
    if (mode === 'ground' && Math.abs(climbed) < 0.45) { const jump = Math.sign(climbed) * Math.max(0, Math.abs(climbed) - (0.55 * speed * dt + 0.004)); if (jump) { for (const f of this.feet) f.ground -= jump; this.sink = clamp(this.sink - jump, -0.5, 0.4); } }
    // Leaving a bed for a slab can change both the plane and the holds without changing stunt kind.
    if (transfer) { this.jolt(0.17); this.handOver = true; }
    this.clock += dt; this.calm = ease(this.calm, s.lowered && !driving && stance !== 'downed' && stance !== 'dead' ? 1 : 0, 7, dt); this.idle(dt, s, speed);
    // Lower the rifle while the hands are still taking weight. The physical
    // solver blends back to this grip, then the legs are free for a full step.
    this.recovers(dt, s, mode === 'ground');
    const ground = mode === 'ground'; this.net = ease(this.net, p.netTicks ? 1 : 0, 9, dt); this.dazzle = ease(this.dazzle, p.blindTicks ? 1 : 0, p.blindTicks ? 16 : 4, dt); this.load = ease(this.load, p.carrying ? 1 : 0, 6, dt);
    // He goes down and comes up by his own weight: slowly first, then fast, and slowly again.
    // Bend before he takes the weight, then stand up with it. Use the
    // normal crouch so a step during the lift still has planted feet.
    if (this.burden !== p.carrying) {
      this.gather = this.mode === 'ground' && ground ? 0 : 1;
      this.burden = p.carrying;
    }
    this.gather = Math.min(1, this.gather + dt / (p.carrying ? 0.94 : 0.79));
    const gather = ground ? smooth(0, 0.18, this.gather) * (1 - smooth(0.37, 0.8, this.gather)) : 0;
    { const to = stance === 'crouch' ? 1 : p.netTicks ? 0.45 : gather, w = 13, h = Math.min(dt, 1 / 30); this.lowV += ((to - this.low) * w * w - 2 * w * this.lowV) * h; this.low = clamp(this.low + this.lowV * h); if (this.low === to) this.lowV = 0; }
    this.sprint = ease(this.sprint, ground && speed > (newGait.on ? PACE.sprint * 0.8 : 5.6) && !p.aiming && stance === 'stand' && !(newGait.on && this.handsFull > 0.3 && this.sprint < 0.5) ? 1 : 0, newGait.on ? 5 : 8, dt);
    this.legs = ease(this.legs, ground && speed > 0.35 && !this.stays ? 1 : 0, speed > 0.35 ? 14 : 9, dt); this.labours(dt, speed, p.health);

    // ---- which way the hips face
    if (speed > 0.45) this.heading = Math.atan2(-this.vx, -this.vz); const travel = speed > 0.45 || this.legs > 0.1 ? wrap(this.heading - s.yaw) : 0;
    const limit = this.back ? 1.75 : 2.05, wasBack = this.back; this.back = !this.walk?.on && Math.abs(travel) > limit; if (wasBack !== this.back) { this.jolt(0.2); }
    const along = this.back ? wrap(travel + Math.PI) : travel; this.angle = this.angle + wrap(along - this.angle) * (1 - Math.exp(-12 * dt)); this.angle = wrap(this.angle);
    const off = wrap(s.yaw - this.yaw);
    // Recorded takes for walking and running, see ../motion/walk.ts. Whoever moved the shoes last hands them over.
    if (this.walk) this.walk.check = this.reaction.check;
    if (this.walk) this.walk.ducks = smooth(0.02, 0.12, Math.max(this.peril.drop + this.shock.drop, this.reaction.drop));
    // A short step away is a backstep. Turning the loose walk towards
    // its velocity swung the whole player around before the blow.
    const bracing = this.reaction.check > 0.08 || this.reaction.guard > 0.12 || this.reaction.brace > 0.01;
    const recorded = this.walk?.turn(dt, s, ground && (landed || stance === 'stand' || stance === 'crouch') && !(this.act && WHOLE.has(this.act.clip.name)) && !p.dragging && !p.netTicks, this.sinceShot, this.vx, this.vz, this.yaw, world?.blocked ? (x, y, z, r, h) => world.blocked(x, y, z, r, h) : undefined, !!this.act || bracing) ?? false;
    if (this.walk?.started) { this.jolt(0.16); this.own?.feet.foot.forEach((f, n) => { const d = this.feet[n]; d.fx = f.x; d.fz = f.z; d.fyaw = f.yaw; }); if (this.own) this.walk.strides.rests(this.own.rides(s.position[1]), this.own.sinks); }
    if (this.walk?.ended) { this.jolt(this.vaults.on && this.vaults.climbs ? 0.17 : 0.34); const rides = this.walk.strides.rides; if (this.own) this.own.halts = this.walk.halted; this.own?.adopt(this.walk.strides.foot, s.position, Number.isNaN(rides) ? 0 : clamp(rides - s.position[1], -0.4, 0.4), this.walk.strides.sinks, this.walk.sidled < 0.8); if (this.own && this.own.leads >= 0) { this.waits.stands(this.own.leads ? 0 : 1); this.lean2 = this.waits.weight; } }
    // Sideways with the gun up he keeps his hips to the front and steps after himself, see motion/player.ts. Only where he goes by himself: whoever is shoved turns with the push.
    const own_side = this.own, aside = own_side ? (own_side.aside = ease(own_side.aside, ground && !this.walk?.on && p.motion?.wish && speed > 0.35 ? smooth(0.35, 0.85, Math.abs(Math.sin(travel))) * smooth(2.6, 1.9, speed) : 0, 10, dt)) : 0;
    if (driving) this.yaw = s.seat!.pose === 'stand' ? this.yaw : 0;
    else if (mode === 'dead') { /* stays as he fell */ }
    else if (this.towed) { const o = s.other, dx = o ? o[0] - s.position[0] : -Math.sin(this.yaw), dz = o ? o[2] - s.position[2] : -Math.cos(this.yaw), turn = p.hooked !== undefined ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz); this.yaw += wrap(turn - this.yaw) * (1 - Math.exp(-9 * dt)); }
    else if (kind) this.yaw += wrap((this.doing.booth?.yaw ?? slope?.yaw ?? st!.face) - this.yaw) * (1 - Math.exp(-(kind === 'leap' ? 9 : 16) * dt));
    // On the rungs he faces the ladder, wherever he looks: over his shoulder goes the head.
    else if (mode === 'ladder') { const l = world?.ladderAt?.(s.position[0], s.position[1], s.position[2]); if (l) this.leant = l; this.yaw += wrap((l?.face ?? this.yaw) - this.yaw) * (1 - Math.exp(-14 * dt)); }
    else if (!ground && mode !== 'air') { this.makesRoom(dt, s, world, s.yaw); this.yaw += wrap((speed > 1.5 && (mode === 'dive' || mode === 'roll' || mode === 'slide') ? Math.atan2(-this.vx, -this.vz) : s.yaw + this.room.off) - this.yaw) * (1 - Math.exp(-18 * dt)); }
    else if (recorded) { this.swung = clamp(wrap(this.walk!.yaw - this.yaw) * inv, -11, 11); this.yaw = this.walk!.yaw; this.turning = false; this.angle = 0; this.back = false; }
    else if (speed > 0.35 && !this.stays || mode === 'air') {
      const want = s.yaw + mix(clamp(this.angle, -1.5, 1.5) * 0.5 * (1 - 0.8 * aside), this.angle, this.sprint); this.yaw += this.swings(wrap(want - this.yaw) * (1 - Math.exp(-13 * dt)), dt, p.aiming); this.turning = false;
    } else {
      // Standing still the feet stay put until the aim has gone too far round, then he steps after it.
      // A quick look that keeps turning begins a step before the planted legs overlap in the view.
      const pivots = !p.aiming && this.sinceShot > 1 && this.turnRate * off > 0 && Math.abs(this.turnRate) > 1.16;
      const slack = pivots ? 0.41 : p.aiming || this.sinceShot < 1 ? 0.55 : 0.95; /* He sees where the view is going, and begins with it and not after it. */ if (Math.abs(off + this.turnRate * 0.1) > slack && Math.abs(off) > (pivots ? 0.24 : 0.62)) this.turning = true; /* And if the view stays over there, he follows it, however few pictures there were on its way. */ this.stares = Math.abs(off) > 0.7 && Math.abs(this.turnRate) < 0.4 ? this.stares + dt : 0; if (this.stares > 0.15) this.turning = true; if (Math.abs(off) < 0.06) this.turning = false;
      this.yaw += this.swings(this.turning ? off * (1 - Math.exp(-(pivots ? 10 : 7.5) * dt)) : 0, dt, p.aiming || this.sinceShot < 1);
    }
    if (this.holds !== null) { this.yaw = this.held = this.holds; this.fresh_ = 1; }
    else if (this.fresh_ > 0) { this.fresh_ -= dt; if (p.aiming || speed > 0.5) this.fresh_ = 0; else this.yaw = this.held += clamp(wrap(this.yaw - this.held), -UNHURRIED * dt, UNHURRIED * dt); }
    this.yaw = wrap(this.yaw); this.turnRate = ease(this.turnRate, wrap(s.yaw - this.lastYaw) * inv, 9, dt); this.lastYaw = s.yaw;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), toBody = (x: number, z: number, out: Flat) => { out[0] = x * cy - z * sy; out[2] = x * sy + z * cy; };

    // ---- base pose
    const base = this.base; before.set(pose.local);
    // What lies over every picture, a duck, a blow, a hanging hip, goes on by itself when the clip under it changes. So the change is measured without it, or it would be there twice.
    const lies = this.lies && ground && !(this.act && WHOLE.has(this.act.clip.name)), under = this.under, oldRoot = this.oldRoot, was = this.wasRoot; oldRoot.set(lies ? this.bareRoot : pose.root); was.set(lies ? this.barerRoot : this.earlierRoot); const over = this.moved_; this.moved_ = false; if (over) { if (this.lay) { for (const r of [oldRoot, was]) { rotate(v0, 0, this.lay, 0, rig.rest[0] + r[0], rig.rest[1] + r[1], rig.rest[2] + r[2]); for (let c = 0; c < 3; c++) r[c] = v0[c] - rig.rest[c]; } for (const q of [before, this.earlier]) qmul(q, 0, this.lay, 0, q, 0); } }
    // How the planned feet let his hips lean over the leg that carries ends with them, and the takes have a sway of their own.
    if (lies && this.walk?.started && this.own) { const [x, z] = this.own.feet.sway, X = x * cy - z * sy, Z = x * sy + z * cy; oldRoot[0] += X; oldRoot[2] += Z; was[0] += X; was[2] += Z; }
    under.local.set(pose.local); under.root.set(oldRoot); if (lies || over) under.local.set(this.plain.subarray(0, B.thighL * 4));
    this.earlierRoot.set(pose.root);
    let mixed = 0, stretch = 1, full = 0, arms = 0; const window_ = this.window; window_.fill(0);
    const taken = ground && !!this.walk?.on;
    if (taken) { this.gait = speed; mixed = 1; this.walk!.pose(dt, base, pose, this.low, this.under); stretch = this.walk!.stretch; this.phase = this.walk!.phase; }
    else if (ground || mode === 'air') {
      // The step changes character more slowly than the simulation changes speed, which is what a braking step looks like.
      this.gait = ease(this.gait, speed, speed > this.gait ? 14 : mix(7.5, 4.5, this.trots), dt); const v = this.gait, up = 1 - this.low, w = this.legs, gait = ground ? w : 0, still = 1 - gait;
      const walk = smooth(3.1, 1.6, v), sprint = smooth(5.2, 7.2, v), jog = (1 - walk) * smooth(4.7, 3.2, v), run = Math.max(0, 1 - walk - sprint - jog);
      let stride = 0; const add = (clip: Clip, weight: number) => { if (weight > 0.001) { const c = rig.contact[clip.name], share = weight / Math.max(gait, 1e-3); for (let i = 0; i < 4; i += 2) { const start = c[i] > 0.6 && i === 0 ? c[i] - 1 : c[i]; window_[i] += start * share; window_[i + 1] += c[i + 1] * share; } stride += Math.abs(clip.stride) * weight; mixed = rig.sample(base, clip, this.phase, weight, mixed); } };
      if (mode === 'air') { const jump = this.find('jump'), fall = this.find('fall'), t = smooth(0.2, 0.42, this.clock), rising = p.velocity[1] > 0.5 || this.clock < 0.3; if (rising) mixed = rig.sample(base, jump, this.clock / jump.seconds, 1 - t * 0.6, mixed); mixed = rig.sample(base, fall, this.time / fall.seconds, rising ? t * 0.6 + 0.001 : 1, mixed); }
      else {
        const ease_ = Math.max(this.rest, this.calm); mixed = rig.sample(base, this.find('stand'), this.time / 4.4, still * up * (1 - ease_), mixed); mixed = rig.sample(base, this.find('easeR'), this.time / 4.6, still * up * ease_ * (1 - this.lean2), mixed); mixed = rig.sample(base, this.find('easeL'), this.time / 5, still * up * ease_ * this.lean2, mixed); mixed = rig.sample(base, this.find('crouch'), this.time / 4, still * this.low, mixed);
        if (gait > 0.001) {
          if (this.back) { const quick = smooth(1.8, 3.4, v); add(this.find('back'), gait * up * (1 - quick)); add(this.find('backRun', 'back'), gait * up * quick); add(this.find('sneakBack'), gait * this.low); }
          else { add(this.find('walk'), gait * up * walk); add(this.find('jog'), gait * up * jog); add(this.find('run'), gait * up * run); add(this.find('sprint'), gait * up * sprint); add(this.find('sneak'), gait * this.low); }
          stride /= gait; let cycle = cadence(v) * mix(1, 1.06, this.low); if (this.own) cycle = this.own.paced(cycle); { const off = (this.back ? 1 : Math.abs(Math.sin(this.angle))) * smooth(1.8, 3, v) * up; this.trots = ease(this.trots, newGait.on ? off : 0, 10, dt); cycle *= mix(1, TROT, this.trots); } stretch = clamp((v * cycle) / Math.max(stride, 0.1), 0.35, 1.85);
          this.phase += (v * dt) / Math.max(stride * stretch, 0.2); this.phase -= Math.floor(this.phase);
        } else this.phase = this.own?.begins ?? 0.05;
      }
      if (ground && this.walk) this.gives_ = this.walk.arrives(dt, base, this.low);
    } else if (this.towed) {
      // On a rope, or by the collar.
      full = 1; mixed = rig.sample(base, this.find('stand'), this.time / 4.4, 1, 0); const d = this.doing, out = p.aiming || this.sinceShot < 1.1 || p.reloading ? 1 : 0; this.gunOut = ease(this.gunOut, out, out ? 14 : 9, dt); d.out = this.gunOut; d.time = this.clock; this.stunts.note(mode); if (mode === 'hooked') this.stunts.hooked(rig, base, d, dt, speed); else this.stunts.hauled(rig, base, d, dt, speed); arms = 1 - this.gunOut;
    } else if (kind) {
      // Held up by his hands, not his feet: poses that are worked out, over a quiet one for the bones they leave alone.
      full = 1; mixed = rig.sample(base, this.find('stand'), this.time / 4.4, 1, 0); arms = this.stuntPose(dt, s, st!, kind, world, toBody);
    } else if (this.vaults.on) {
      // Over an edge: the hand on it, the body where the edge lets it be. The clip only gives the bones that are left alone.
      full = 1; mixed = rig.sample(base, this.find('stand'), this.time / 4.4, 1, 0);
      // The far side can land below the lip. Keep extending the legs on
      // the way down even as the lip gets farther above the player.
      const comingDown = p.velocity[1] < 0;
      const rise = this.mover && p.motion?.action === 'vault'
        ? (comingDown ? 1 : smooth(.34,0,p.motion.y-s.position[1])) : 0;
      this.vaults.show(rig, base, s.position, this.yaw, world!, dt, rise);
      arms = this.vaults.climbs ? 1 : 0.6;
    } else {
      full = 1; const c = this.pick(mode, p); this.clip = c; const t = mode === 'ladder' ? this.rungs(s.position[1] - (this.leant?.foot[1] ?? 0) - RUNGS.begins, RUNGS.step, dt) : mode === 'downed' || mode === 'swim' ? 0 : st ? Math.min(this.clock / c.seconds, 0.45) : this.clock / c.seconds; // on a floor that tips he stays down
      if (mode === 'swim') {
        const swim = this.water.swim * smooth(0.32, 1.1, speed);
        this.phase += (moved * (0.46 + swim * 0.16) + dt * 0.35) / 1.1;
        mixed = rig.sample(base, this.find('tread','fall'), this.phase, 1 - swim, 0);
        mixed = rig.sample(base, this.find('swim','fall'), this.phase, swim, mixed);
      } else if (mode === 'downed') { this.phase += moved / (c.stride || 1.22); mixed = rig.sample(base, c, this.phase, 1, 0); }
      else mixed = rig.sample(base, c, t, 1, 0);
      arms = c.layer === 'full' ? 1 : 0; if (mode === 'downed') arms = p.aiming || this.sinceShot < 1.2 ? 0 : 1; if (mode === 'ride' || mode === 'drive') arms = this.gunUp(s) ? 0 : 1;
    }
    if (!kind && !this.towed) this.gunOut = 0; arms = Math.max(arms, this.calm);
    this.spring(dt, mode === 'air', p.velocity[1]);
    // In a low car he slides forward on the seat and leans back until his head fits under the roof. With the wheel far away the driver sits on the front edge.
    if (driving && s.seat!.pose === 'sit' && s.seat!.room !== undefined) { const slump = clamp((SITS - s.seat!.room) / 0.13, 0, 1.25); const seat = s.seat!, slide = seat.drives ? clamp(-(seat.hands[0][2] + seat.hands[1][2]) / 2 - 0.50, 0, 0.24) : 0; base.root[2] -= Math.max(slide, 0.055 * slump); if (slump > 0) { base.root[1] -= 0.05 * slump; qeuler(q0, 0, 0, 0.47 * slump, 0); qmul(base.local, 0, q0, 0, base.local, 0); qeuler(q0, 0, 0, -0.03 * slump, 0); for (const b of [B.spine1, B.spine2, B.chest]) qmul(base.local, b * 4, base.local, b * 4, q0, 0); } }
    // On a floor that tips he lies back into the slope, and the seat of his trousers stays on it.
    let steep = 0; if (st?.kind === 'skid' && world) { const fx = -Math.sin(this.yaw) * 0.3, fz = -Math.cos(this.yaw) * 0.3, y = s.position[1], a = world.groundHeight(s.position[0] + fx, s.position[2] + fz, y + 0.6), b = world.groundHeight(s.position[0] - fx, s.position[2] - fz, y + 0.6); if (Math.abs(a - b) < 1.2) steep = Math.atan2(a - b, 0.6); }
    this.steep = ease(this.steep, steep, 9, dt); this.reachOut = kind ? 0 : ease(this.reachOut, mode === 'air' && world?.course && this.seesLip(s, world) ? 1 : 0, 12, dt);
    if (Math.abs(this.steep) > 0.01) { qeuler(q0, 0, 0, this.steep, 0); rotate(v0, 0, q0, 0, rig.rest[0] + base.root[0], rig.rest[1] + base.root[1], rig.rest[2] + base.root[2]); for (let c = 0; c < 3; c++) base.root[c] = v0[c] - rig.rest[c]; qmul(base.local, 0, q0, 0, base.local, 0); qeuler(q0, 0, 0, clamp(-this.steep * 0.42, -0.3, 0.3), 0); for (const b of [B.spine1, B.spine2, B.chest]) qmul(base.local, b * 4, base.local, b * 4, q0, 0); const shake = 0.05 * Math.min(1, Math.abs(this.steep) * 2); qeuler(q0, 0, 0, Math.sin(this.time * 17) * shake, Math.sin(this.time * 13) * shake); qmul(base.local, B.thighL * 4, base.local, B.thighL * 4, q0, 0); qeuler(q0, 0, 0, Math.sin(this.time * 15 + 1) * shake, Math.sin(this.time * 19) * shake); qmul(base.local, B.thighR * 4, base.local, B.thighR * 4, q0, 0); }
    let whole = false;
    if (this.act) {
      const a = this.act; a.t += dt; const u = a.t / a.clip.seconds, body = WHOLE.has(a.clip.name) && !(a.clip.name === 'kick' && speed > 1); const since = a.t - (a.from ?? 0); if (since <= dt * 1.01) this.jolt(a.from ? 0.09 : body ? 0.1 : 0.12);
      if (u >= (body ? 0.88 : 1)) { this.act = null; this.jolt(0.24); }
      else if (body) { mixed = rig.sample(base, a.clip, u, 1, 0); whole = true; full = 1; arms = Math.max(arms, a.from ? smooth(0, 0.07, since) : smooth(0, 0.12, u)); }
      else { const k = (a.from ? smooth(0, 0.07, since) : smooth(0, 0.14, u)) * smooth(1, 0.74, u); rig.sample(this.over, a.clip, u, 1, 0); for (let i = 4; i < 80; i += 4) qblend(base.local, i, base.local, i, this.over.local, i, k); qblend(base.local, 0, base.local, 0, this.over.local, 0, k * (1 - this.legs) * 0.6); arms = Math.max(arms, k); full = Math.max(full, k); }
    }

    // ---- fade out whatever jump the change of clip caused
    if (this.fresh && this.shown) {
      // The difference between the old movement and the new one, and how fast it was changing. Both die away together, so nothing jerks.
      const inv0 = 1 / Math.max(this.lastDt, 1e-3);
      // Into the takes and out of them the shoulders reach for the gun before and after. Taken from the finished picture they would reach twice, and drop by 5 cm at once.
      const arms_ = !!this.walk && (this.walk.started || this.walk.ended) && !full;
      for (let i = 0; i < STORED; i++) { const own = i < B.thighL && !(over && !i) && (i >= B.clavL ? arms_ : lies || over); turnOf(own ? this.plain : before, i * 4, base.local, i * 4, v0); turnOf(own ? this.plainer : this.earlier, i * 4, base.local, i * 4, v1); for (let c = 0; c < 3; c++) { this.inertia[i * 3 + c] = v0[c]; this.inertiaV[i * 3 + c] = clamp((v0[c] - v1[c]) * inv0, -9, 9); } }
      for (let c = 0; c < 3; c++) { this.inertiaRoot[c] = oldRoot[c] - base.root[c]; this.inertiaRootV[c] = clamp((oldRoot[c] - was[c]) * inv0, -2.2, 2.2); }
      // How far a short leg pulls his hips down is in the picture before, and his legs take it off again below.
      if (leaps && !lies && !over && !this.walk?.on) this.inertiaRoot[1] += this.own?.sunk ?? 0;
      this.settle = 0;
    }
    this.fresh = false; this.shown = true; this.earlier.set(before.subarray(0, STORED * 4)); this.lastDt = dt;
    pose.local.set(base.local); pose.root.set(base.root);
    if (this.settle < 2.2) {
      this.settle += dt / this.span; const y = 4.2, t = this.settle, fall = Math.exp(-y * t), T = t * this.span, w = y / this.span;
      for (let i = 0; i < STORED; i++) { const o = i * 3, at = (c: number) => (this.inertia[o + c] + (this.inertiaV[o + c] + w * this.inertia[o + c]) * T) * fall, x = at(0), y_ = at(1), z = at(2), l = Math.hypot(x, y_, z); if (l < 1e-4) continue; qaxis(q0, 0, x / l, y_ / l, z / l, l); qmul(pose.local, i * 4, q0, 0, pose.local, i * 4); }
      for (let c = 0; c < 3; c++) pose.root[c] += (this.inertiaRoot[c] + (this.inertiaRootV[c] + w * this.inertiaRoot[c]) * T) * fall;
    }

    if (this.vaults.on) pose.root[1] -= this.vaults.takeUp(climbed);
    // The bank can return control on the first tick of rising. Start
    // lifting the hips over the final approach, while still in the water.
    const flow = p.stunt, course = world?.course;
    if (this.mover && flow?.kind === 'swept' && course?.def.lines?.[flow.on]?.afloat) {
      const dip = Math.max(0,-pose.root[1]-.20);
      pose.root[1] += smooth(2.4,0,course.line(flow.on).length-flow.u)*dip*dip/(.22+dip);
    }
    this.plainer.set(this.plain); this.plain.set(pose.local.subarray(0, STORED * 4)); this.barerRoot.set(this.bareRoot); this.bareRoot.set(pose.root); this.lies = ground && !whole;
    // ---- lean into starts, stops and turns
    toBody(this.ax, this.az, v0); const forward = -v0[2], sideways = v0[0], moving = ground ? 1 : 0;
    // A runner in a bend leans until his weight falls through his feet. We show a bit more than half of that, and less while he aims.
    const bend = clamp(this.turnRate * speed / 9.8, -0.75, 0.75) * 0.6; const own_ = this.walk?.weight ?? 0; this.lean = ease(this.lean, clamp(forward * 0.02, -0.2, 0.27) * moving * (1 - 0.35 * own_), 9, dt); /* The lean of a bend goes as softly as the takes go, not with the last of them. */ const bent = own_ * smooth(0.2, 0.9, speed); this.roll = ease(this.roll, mix(clamp(clamp(-sideways * 0.014, -0.15, 0.15) + bend, -0.34, 0.34) * moving * (1 - s.zoom * 0.5), -(this.walk?.bend.lean ?? 0), bent), bent ? 30 : 7, dt);
    if (this.hurt > 0) this.hurt = Math.max(0, this.hurt - dt * 2.8);
    if (taken && !whole && !this.drop.catching && !this.deck.on) {
      const w = this.walk!;
      this.bank.step(dt, w.strides.climbs, -this.vx * sy - this.vz * cy, w.bend.lean, (1 - s.zoom) * (1 - this.low));
      this.bank.lean(pose);
    } else this.bank.reset();
    this.dipV += (-this.dip * 190 - this.dipV * 19) * dt; this.dip += this.dipV * dt; const body = gunMotion?.body; this.tall = ease(this.tall, this.walk?.on && this.walk.against === 'along' ? UPRIGHT * (1 - this.low) : 0, this.walk?.against === 'along' ? 9 : 5, dt); if (this.walk) this.walk.carriage.beside = this.walk.side * this.tall / UPRIGHT; this.gives = moving && !whole ? clamp(this.dip, -0.26, 0.05) + (body ? body.hips[1] : 0) - (Math.max(this.peril.drop + this.shock.drop, this.reaction.drop)) * (1 - this.low * 0.7) - away.drop - (this.deck.on ? this.deck.drop * this.ride.rest + this.ride.drop : 0) + this.tall - this.bank.sink : 0; pose.root[1] += this.gives;
    if (moving && !whole) pose.root[2] += 0.085 * this.reaction.check - 0.12 * this.reaction.shove;
    if (moving) { const tip = this.roll * (1 - bent); qeuler(q0, 0, 0, -this.lean * 0.6, tip * 0.7); qmul(pose.local, 0, q0, 0, pose.local, 0); pose.root[0] -= tip * 0.42; if (bent > 0.001) { toBody(this.vx / speed, this.vz / speed, v0); this.walk!.bend.apply(rig, pose, v0[0], v0[2], bent, this.low > 0.05 ? 9 : mix(0.36, 0.6, smooth(3.6, 5.5, speed)) + this.walk!.bows, dt); } pose.root[2] -= Math.max(0, this.lean) * 0.12; }
    this.bows = moving && !whole ? Math.min(1, this.bows + dt / BOWS) : 0; if (moving && !whole && this.bows < 1) { /* all but the give of the landing itself */ const late = (1 - this.bows) * Math.max(0, clamp(this.dip, -0.26, 0.05) - this.gives); this.gives += late; pose.root[1] += late; }
    // At rest he does not stand like a soldier on parade: the weight is on the leg that stopped him, the other hip hangs and its knee gives.
    { const rests = moving && !whole && !taken && speed < 0.3 ? Math.max(this.rest, this.calm) * (1 - this.low) * (1 - s.zoom) : 0; this.onOne = ease(this.onOne, rests, rests > this.onOne ? 5 : 11, dt); const side = 1 - 2 * this.lean2, k = this.onOne;
      if (k > 0.002) { const over = Math.abs(side); pose.root[0] += side * 0.045 * k; pose.root[1] += (over * 0.012 - 0.008) * k; qeuler(q0, 0, 0, 0, side * 0.085 * k); qmul(pose.local, 0, q0, 0, pose.local, 0); qeuler(q0, 0, 0, 0, side * -0.045 * k); for (const b of [B.spine1, B.spine2]) qmul(pose.local, b * 4, q0, 0, pose.local, b * 4); } }
    this.stoop.tip = this.own && !taken ? this.own.bows * (1 - 0.6 * s.zoom) * (1 - this.legs) : 0;
    for (const f of [this.peril, this.shock, this.stoop, this.ride, this.reaction]) { if ((moving || (mode === 'air' && f === this.reaction)) && !whole && (f.tip || f.turn || f.roll)) { qeuler(q0, 0, f.turn / 3, -f.tip / 3, f.roll / 3); for (const b of [B.spine1, B.spine2, B.chest]) qmul(pose.local, b * 4, q0, 0, pose.local, b * 4); if (moving) pose.root[2] += f.tip * 0.1; } }
    // In a car that hits something his belt holds him, and chest and head go on.
    if (driving && s.seat!.pose === 'sit' && (this.ride.tip || this.ride.roll)) { qeuler(q0, 0, 0, -this.ride.tip / 3, this.ride.roll / 3); for (const b of [B.spine1, B.spine2, B.chest]) qmul(pose.local, b * 4, q0, 0, pose.local, b * 4); }
    // Where his legs lean and cannot help it, the trunk goes along: a man who catches himself, not a plank.
    { const b = this.own?.balance.legs, on = moving && !whole && b ? 1 : 0; toBody(on * (b?.[0] ?? 0), on * (b?.[1] ?? 0), v0); this.tilt[0] = ease(this.tilt[0], v0[0], 14, dt); this.tilt[1] = ease(this.tilt[1], v0[2], 14, dt); const l = Math.hypot(this.tilt[0], this.tilt[1]); if (l > 0.003) { qaxis(q0, 0, this.tilt[1] / l, 0, -this.tilt[0] / l, ALONG[0] * Math.tanh(l * ALONG[1] / ALONG[0])); qmul(pose.local, 0, q0, 0, pose.local, 0); } }
    if (this.deck.on && moving && !whole) { toBody(this.deck.x * this.ride.rest + this.ride.lean[0], this.deck.z * this.ride.rest + this.ride.lean[1], v0); const l = Math.hypot(v0[0], v0[2]); if (l > 1e-3) { qaxis(q0, 0, v0[2] / l, 0, -v0[0] / l, l); qmul(pose.local, 0, q0, 0, pose.local, 0); pose.root[0] += v0[0] * RIDES; pose.root[2] += v0[2] * RIDES; } toBody(this.ride.hips[0], this.ride.hips[1], v0); pose.root[0] += v0[0]; pose.root[2] += v0[2]; }
    // Under a blow: the pelvis of the man who did it, and the rest of his trunk in the three bones above it.
    if (moving && !whole && away.on) { const t = away.turns; spun(q1, t, 0, 1); qmul(pose.local, 0, q1, 0, pose.local, 0); spun(q2, t, 3, 1); qmulinv(q1, 0, q2, 0, q1, 0); lent(q1, 1 / 3); for (const b of [B.spine1, B.spine2, B.chest]) { rig.solve(pose, 0, b + 1); const o = rig.parent[b] * 4; qmul(q2, 0, q1, 0, pose.q, o); qinvmul(q2, 0, pose.q, o, q2, 0); qmul(pose.local, b * 4, q2, 0, pose.local, b * 4); } }
    // The kick of a gun and the work of loading it go down to the hips.
    if (body && moving && !whole) { const a = wrap(s.yaw - this.yaw), c = Math.cos(a), n = Math.sin(a), x = body.hips[0] * s.shoulder, z = body.hips[2]; pose.root[0] += x * c + z * n; pose.root[2] += z * c - x * n; }
    // What lowers his hips lowered them in the other frame as well: he goes on from the hips that were drawn, and it does not count twice.
    if (over) for (let c = 0; c < 3; c++) { const d = oldRoot[c] - pose.root[c]; pose.root[c] += d; this.inertiaRoot[c] += d; }
    rig.solve(pose, 0, 1);

    // ---- feet
    if (taken && !whole) { this.walk!.legs(dt, rig, pose, s, this.vx, this.vz, world, this.gives, this.feet); this.absorb = true; for (const f of this.feet) f.planted = false; this.sink = 0; } else if (this.own?.step(dt, s, world, stretch, ground, (ground || mode === 'air') && !whole)) this.absorb = true; else if ((ground || mode === 'air') && !whole) this.stand(dt, s, world, toBody, cy, sy, stretch, moving); else { this.sink = ease(this.sink, 0, 10, dt); rig.solve(pose, B.thighL, B.toeR + 1); for (const f of this.feet) { const o = (f.S === 'L' ? B.toeL : B.toeR) * 3; f.planted = false; f.fx = s.position[0] + pose.p[o] * cy + pose.p[o + 2] * sy; f.fz = s.position[2] - pose.p[o] * sy + pose.p[o + 2] * cy; f.fyaw = this.yaw; } this.absorb = true; }
    const saddle = driving && s.seat!.pose !== 'stand' ? this.saddle : null;
    if (saddle) {
      saddle.step(dt, wrap(s.yaw - this.yaw), s.shoulder, hold.kind !== 'short' && hold.kind !== 'hand', this.gunUp(s), s.seat!.pose === 'ride', s.seat!.drives, !p.reloading && (this.strain || s.seat!.drives && (hold.kind === 'short' || hold.kind === 'hand')));
      if (Math.abs(saddle.hips) > 0.001) { qaxis(q0, 0, 0, 1, 0, saddle.hips); qmul(pose.local, 0, q0, 0, pose.local, 0); rig.solve(pose, 0, B.toeR + 1); }
      this.sit(s);
    } else this.saddle.forget();
    this.planks(dt, s, world, (ground || mode === 'slide') && !driving && !this.deck.on, cy, sy);

    if (mode !== 'ladder') this.rails = ease(this.rails, 0, 16, dt);
    if (this.rails > 0.01) for (const S of ['L', 'R'] as const) {
      // And a shoe against the outside of each.
      const n = S === 'R' ? 1 : -1, hip = B[`thigh${S}`], foot = hip + 2, f = foot * 3, k = this.rails; q1.set(pose.q.subarray(foot * 4, foot * 4 + 4));
      rig.reach(pose, hip, hip + 1, foot, 'leg', S, mix(pose.p[f], n * 0.33, k), mix(pose.p[f + 1], 0.24 + n * 0.05, k), mix(pose.p[f + 2], -0.2, k), n * 0.8, 0.3, -0.6); rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
    }

    // ---- spine towards the aim
    this.full = ease(this.full, full, 14, dt); this.handsFull = ease(this.handsFull, arms, arms > this.handsFull ? 22 : 14, dt);
    const free = kind || mode === 'floored' || mode === 'dead' || mode === 'roll' || mode === 'ladder' || mode === 'mantle' || mode === 'vault' || mode === 'swim' || mode === 'revive' ? 0 : (mode === 'drive' || mode === 'ride') && !this.gunUp(s) ? 0.3 : mode === 'dive' ? 0.25 : mode === 'downed' ? (p.aiming || this.sinceShot < 1.2 ? 0.45 : 0.05) : mode === 'hooked' ? 0.35 + this.gunOut * 0.4 : mode === 'hauled' ? this.gunOut * 0.45 : this.act ? (whole ? 0 : 0.25) : 1;
    this.follow = ease(this.follow, free * (1 - 0.8 * (this.walk?.loose ?? 0) * (1 - 0.85 * this.levels)) * (1 - 0.9 * bent * (this.walk?.bend.much ?? 0)), 14, dt); this.side = ease(this.side, kind || this.towed || p.dragging !== undefined ? 1 : saddle ? saddle.side : s.shoulder, 10, dt); // the right hand has the pistol while the left one holds on
    const relaxed = s.lowered || !p.aiming && this.sinceShot > 2.6 && !p.reloading && ground && s.zoom < 0.05; this.rest = ease(this.rest, relaxed ? 1 : 0, relaxed ? 3 : 22, dt);
    const loose_ = (this.walk?.loose ?? 0) * (1 - this.levels), held_ = this.walk ? 1 - this.walk.weight * 0.8 : 1; const wide = this.fresh_ > 0 ? ROUNDS + (1 - this.fresh_) * 2 : Math.PI, /* He looks round only as far as over his own feet: they turn first. */ aimYaw = saddle ? saddle.aim : clamp(wrap(s.yaw - this.yaw) * (1 - loose_), -wide, wide), turned_ = this.faces(aimYaw, Math.max(s.zoom, this.levels), dt), relYaw = saddle ? saddle.aim : turned_, blade = (saddle ? /* against a backrest and a door */ s.seat!.window ? 0.4 : 0.9 : 1) * mix(hold.blade[1], hold.blade[0], s.zoom) * this.side * (1 - this.rest * 0.75) * (1 - this.sprint) * (1 - this.calm);
    const breathing = s.breath ?? Math.sin(this.time * mix(1.6, 3.4, clamp(speed / 7))); this.breath = breathing; /* A sprint of four seconds is seen afterwards: the shoulders go up and the chest opens with every breath, in half a minute less and less. */ const puffs = smooth(0.03, 0.3, this.effort) * (1 - 0.7 * s.zoom) * (1 - 0.7 * smooth(2, 5, speed)); this.puffs = puffs;
    // Recoil shoves the shoulders back and lets them come forward again.
    this.pushV += (-this.push * 260 - this.pushV * 24) * dt; this.push += this.pushV * dt;
    // Shooting from a car: out through the window with the shoulders, not through the glass.
    const wants = driving && s.seat!.window && (p.aiming || this.sinceShot < 1.5) && Math.sign(-relYaw) === s.seat!.window && Math.abs(relYaw) > 0.35 ? s.seat!.window : 0; this.out = ease(this.out, wants, 7, dt); if (Math.abs(this.out) > 0.01) { pose.root[0] += this.out * 0.13; rig.solve(pose, 0, 1); }
    const flinch = this.hurt * this.hurt * 0.4, fy = Math.sin(this.hurtYaw - this.yaw), fz = Math.cos(this.hurtYaw - this.yaw);
    rig.solve(pose, 1, 4);
    qeuler(q0, 0, (saddle ? saddle.chest(relYaw + blade) : relYaw + blade) * mix(1, 0.35, this.sprint) + (body ? body.chest[1] * this.side : 0), s.pitch * mix(0.52, 0.2, Math.max(this.sprint, this.calm)) - this.lean * 0.7 - mix(0.05, 0.16, s.zoom) - this.low * 0.08 - this.sprint * 0.16 + (mode === 'air' ? 0.13 * this.springs - 0.20 * this.tucks : clamp(this.dip, -0.26, 0) * 1.35) + breathing * mix(mix(0.012, 0.02, this.rest * (1 - this.legs)), 0.05, this.effort * (1 - 0.7 * s.zoom)) + (body ? body.chest[0] : this.push * 0.11) + flinch * fz, this.roll * 0.4 + flinch * fy + (body ? body.chest[2] * this.side : 0));
    if (this.net > 0.01) { const t = this.time * 9; qeuler(q1, 0, Math.sin(t) * 0.22 * this.net, -0.2 * this.net + Math.sin(t * 1.7) * 0.07 * this.net, Math.sin(t * 1.3 + 1) * 0.16 * this.net); qmul(q0, 0, q0, 0, q1, 0); }
    if (Math.abs(this.out) > 0.01) { qeuler(q1, 0, 0, 0, -this.out * 0.62); qmul(q0, 0, q1, 0, q0, 0); }
    if (this.load > 0.01) { qeuler(q1, 0, 0, -0.24 * this.load, 0.1 * this.load); qmul(q0, 0, q0, 0, q1, 0); }
    this.haul = ease(this.haul, p.dragging !== undefined && ground ? 1 : 0, 8, dt); this.cock = ease(this.cock, p.arming ? 1 : 0, p.arming ? 13 : 20, dt); this.fling = Math.min(1, this.fling + dt / 0.46);
    if (this.fling < 1) { const f = this.fling, through = Math.sin(Math.PI * smooth(0, 1, Math.min(1, f * 1.25))); qeuler(q1, 0, -0.50 * through * this.side, -0.30 * through, -0.10 * through * this.side); qmul(q0, 0, q0, 0, q1, 0); }
    for (const f of [this.peril, this.shock, this.stoop, this.ride, this.reaction]) { if ((moving || (mode === 'air' && f === this.reaction)) && !whole && (f.tip || f.turn || f.roll)) { qeuler(q1, 0, f.turn, -f.tip, f.roll); qmul(q0, 0, q0, 0, q1, 0); } }
    if (this.haul > 0.01) { qeuler(q1, 0, -0.30 * this.haul, -0.62 * this.haul + Math.sin(this.phase * Math.PI * 4) * 0.05 * this.haul * this.legs, -0.10 * this.haul); qmul(q0, 0, q0, 0, q1, 0); }
    if (this.cock > 0.01) { qeuler(q1, 0, 0.55 * this.cock * this.side, 0.12 * this.cock, 0.08 * this.cock * this.side); qmul(q0, 0, q0, 0, q1, 0); }
    if (this.dazzle > 0.01) { qeuler(q1, 0, 0.35 * this.dazzle, -0.14 * this.dazzle, 0); qmul(q0, 0, q0, 0, q1, 0); }
    // Shoulders turn against the hips and tip towards the leg that carries the weight.
    const run = this.legs * (1 - s.zoom * 0.5) * (this.back ? 0.5 : 1) * held_, beat = this.phase * Math.PI * 2, wind = run * mix(0.05, 0.19, clamp((speed - 1) / 6.5)); this.wind = wind * Math.cos(beat);
    if (run > 0.01) { qeuler(q1, 0, this.wind, -run * mix(0.008, 0.035, clamp(speed / 7)) * Math.cos(beat * 2 - 0.9), run * mix(0.02, 0.05, clamp(speed / 7)) * Math.sin(beat)); qmul(q0, 0, q0, 0, q1, 0); }
    qblend(q1, 0, ONE, 0, pose.q, B.chest * 4, 0.45); qmul(chestQ, 0, q0, 0, q1, 0); if (moving && !whole && away.on) { spun(q1, away.turns, 3, 0.55); qmul(chestQ, 0, q1, 0, chestQ, 0); }
    // SAVED is shared by everybody, so it is only good right after it was written.
    if (this.follow > 0.001) { for (const [i, k] of SPINE) { qblend(q2, 0, pose.q, 0, chestQ, 0, k); qblend(q3, 0, pose.q, i * 4, q2, 0, this.follow); q3save(i); } for (const [i] of SPINE) { rig.place(pose, i, SAVED, i * 4); rig.joint(pose, i); } }

    // Whatever the gun does with his chest: breathing in opens it, straight on the spine.
    if (this.puffs > 0.01 && !whole) { qeuler(q0, 0, 0, -this.breath * 0.045 * this.puffs, 0); for (const b of [B.spine1, B.chest]) qmul(pose.local, b * 4, pose.local, b * 4, q0, 0); }
    if (ground && !whole) this.water.steady(pose, 1 - s.zoom);
    if (this.deck.on && this.ride.flies) this.trunk.forget(); if (ground && !whole) this.trunk.step(dt, rig, pose); else this.trunk.forget();

    // ---- head and eyes
    rig.solve(pose, 4, 6);
    const looks = (kind && kind !== 'swept') || mode === 'ladder' ? 1 : Math.max(this.follow, (this.walk?.weight ?? 0) * 0.9);
    if (looks > 0.001) {
      // Into a sharp turn the eyes go first, then the chest, then the hips. Until he faces his way the player's view does not hold them back.
      const left = this.walk?.on ? this.walk.left * loose_ : 0; this.turns = ease(this.turns, smooth(0.25, 0.6, Math.abs(left)), 24, dt); const to = (saddle ? relYaw : wrap(relYaw)) + clamp(wrap(s.yaw - this.yaw), -0.9, 0.9) * loose_ * 0.6 + (this.walk?.on ? this.walk.bend.head * loose_ : 0) + this.glances;
      this.headAt = ease(this.headAt, mix(to, clamp(left * 1.1, -1.15, 1.15), this.turns), mix(loose_ > 0.5 ? 9 : 15, 26, this.turns), dt); this.headUp = ease(this.headUp, s.pitch, 13, dt); const idle = (1 - s.zoom) * (1 - this.sprint * 0.5), drift = (Math.sin(this.time * 0.53) + Math.sin(this.time * 0.91 + 2)) * 0.022 * idle, nodding = Math.sin(this.time * 0.67 + 1) * 0.014 * idle, tip = (this.lean2 - 0.5) * 0.07 * Math.max(this.rest, this.calm) + Math.sin(this.time * 0.41) * 0.012 * idle;
      const cheek = s.zoom * (hold.kind === 'long' || hold.kind === 'heavy' ? 1 : 0.25); const nod = this.gesture?.kind === 'nod' ? Math.max(0, Math.sin(clamp((this.gesture.t - 0.45) / 0.85) * Math.PI * 2)) * 0.2 + Math.max(0, Math.sin(clamp((this.gesture.t - 0.45) / 0.85) * Math.PI * 2 - Math.PI)) * 0.12 : 0, neck = this.gesture?.kind === 'roll' ? Math.sin(this.gesture.t / 2 * Math.PI * 2) * smooth(0, 0.3, this.gesture.t) * 0.24 : 0;
      qeuler(q0, 0, mix((saddle ? clamp(this.headAt, saddle.chest(relYaw) - 1.2, saddle.chest(relYaw) + 1.2) : clamp(this.headAt, -1.7, 1.7)) + drift, clamp(wrap(this.glanceYaw - this.yaw), -1.35, 1.35), this.glance) + this.peril.away * (1 - s.zoom) + this.shock.away * (1 - 0.7 * s.zoom) + this.ride.shake + this.reaction.away + cheek * 0.10 * this.side + (body ? body.head[1] * this.side : 0), mix(this.headUp * 0.9 + nodding, this.glancePitch, this.glance) - nod - this.ducks - this.peril.nod * (1 - 0.8 * s.zoom) - this.shock.nod - this.ride.nod - this.reaction.nod - cheek * 0.05 + (body ? body.head[0] : 0), -cheek * 0.2 * this.side + this.roll * 0.2 + neck + tip + (body ? body.head[2] * this.side : 0));
      if (moving && !whole && away.on) { spun(q1, away.turns, 6, 0.8); qmul(q0, 0, q1, 0, q0, 0); }
      if (kind || mode === 'ladder') { const chest = Math.atan2(-2 * (pose.q[B.chest * 4] * pose.q[B.chest * 4 + 2] + pose.q[B.chest * 4 + 3] * pose.q[B.chest * 4 + 1]), 1 - 2 * (pose.q[B.chest * 4] ** 2 + pose.q[B.chest * 4 + 1] ** 2)) * -1, turned = clamp(wrap(this.headAt - chest), -1.25, 1.25); qeuler(q0, 0, chest + turned, clamp(this.headUp + (kind === 'held' ? 0.45 : 0), -0.9, 0.8), 0); }
      if (slope) {
        qeuler(q1, 0, clamp(this.headAt, -0.65, 0.65), 0.96 + clamp(this.headUp, -0.36, 0.28), 0);
        qmul(q0, 0, slope.rotation, 0, q1, 0);
      }
      qblend(q1, 0, pose.q, B.head * 4, q0, 0, looks * mix(1, 0.85, this.sprint)); qblend(q2, 0, pose.q, B.chest * 4, q1, 0, 0.42); rig.place(pose, B.neck, q2, 0); rig.joint(pose, B.neck); rig.place(pose, B.head, q1, 0); rig.joint(pose, B.head);
    }
    qeuler(pose.local, B.eyeL * 4, this.eyeX, this.eyeY, 0); pose.local.copyWithin(B.eyeR * 4, B.eyeL * 4, B.eyeL * 4 + 4);

    this.drop.body(rig, pose, s, cy, sy, this.yaw);
    this.tray.step(dt, s, pose, this.yaw, world); this.passes(dt, s, mode, world); this.relax(dt, s, mode); this.arms(dt, s, hold, mix(relYaw, aimYaw, Math.max(s.zoom, this.levels)), gunMotion, speed, mode); this.own?.hands(dt, s);
    if (!this.act && this.sinceShot > 0.32) this.drop.hands(rig, pose, s, world, cy, sy, this.handWas);
    // Thumbs and old finger bones have low numbers, but hang from hands that have only now been placed.
    rig.solve(pose, B.fingAL, B.clavR); rig.solve(pose, B.fingAR, B.thighL); this.dangle(dt, s, cy, sy); rig.solve(pose, 28, BONES); this.express(dt, s, mode, speed);
    if (this.deck.on && !whole) { this.kneels(); this.fence(s, cy, sy); this.shins(s, cy, sy); }
    this.finish(s, cy, sy);
    this.tell(s);
    if (ground && !whole && !this.drop.catching) this.water.legs(rig, pose, s, this.going.down);
    this.creases();
  }
  /** The folds of bent arms and knees, from the pose that is drawn, whoever made it. */
  private creases() {
    const { pose } = this;
    const reach = (A: number, C: number) => Math.hypot(pose.p[A * 3] - pose.p[C * 3], pose.p[A * 3 + 1] - pose.p[C * 3 + 1], pose.p[A * 3 + 2] - pose.p[C * 3 + 2]);
    this.folds[0] = clamp((0.472 - (reach(B.upperarmL, B.handL) + reach(B.upperarmR, B.handR)) / 2) / 0.12); { const high = clamp((pose.p[B.forearmR * 3 + 1] + pose.p[B.forearmL * 3 + 1]) / 2 - (pose.p[B.upperarmR * 3 + 1] + pose.p[B.upperarmL * 3 + 1]) / 2 + 0.2, 0, 0.13) / 0.13, all = this.folds[0]; this.folds[3] = all * high; this.folds[0] = all * (1 - high); } this.folds[1] = clamp((0.865 - reach(B.thighL, B.footL)) / 0.28); this.folds[2] = clamp((0.865 - reach(B.thighR, B.footR)) / 0.28);
    const w = (a: number, b: number) => { qinvmul(q0, 0, pose.q, a * 4, pose.q, b * 4); return clamp(Math.acos(clamp(Math.abs(q0[3]), 0, 1)) * 2 / 2.2); };
    this.bends[0] = w(B.upperarmL, B.forearmL); this.bends[1] = w(B.upperarmR, B.forearmR); this.bends[2] = w(B.thighL, B.calfL); this.bends[3] = w(B.thighR, B.calfR);
  }
  /** Small life when nothing is happening: weight from leg to leg, a look at a friend, a nod, a magazine, cold feet. */
  private idle(dt: number, s: Shown, speed: number) {
    const p = s.state, quiet = this.waits, still = speed < 0.3 && p.stance === 'stand' && !p.aiming && !p.reloading && !this.act && this.sinceShot > 3 && this.hurt < 0.05 && s.zoom < 0.05 && !s.seat;
    wished(p.motion?.wish, WISH); const asked = !still || Math.hypot(WISH.x, WISH.z) > 0.1 || Math.abs(wrap(s.yaw - this.facedYaw)) + Math.abs(s.pitch - this.facedPitch) > 0.0004; this.facedYaw = s.yaw; this.facedPitch = s.pitch;
    this.danger = s.safe && this.sinceShot > 4 ? Math.max(0, this.danger - dt) : 6; if (this.danger > 0 && this.danger < dt * 1.5 && s.safe) this.relief = 3.5; this.relief = Math.max(0, this.relief - dt);
    const can = CAN; can.length = 0; if (s.safe && (this.rest > 0.8 || this.calm > 0.8)) {
      if (s.friend) { can.push('look', 'nod'); if (s.watched) can.push('nod', 'nod', 'nod'); }
      can.push('glance', 'glance', 'roll'); if (!p.holding && !p.dragging) can.push('strap', 'cap'); if (!s.lowered && !p.unarmed && HOLDS[p.weapon].load === 'magazine' && HOLDS[p.weapon].kind !== 'hand' && this.carries < 0.5) can.push('check'); if (s.cold) can.push('stamp', 'stamp');
    }
    quiet.step(dt, asked, can); this.lean2 = quiet.weight; this.gesture = quiet.now;
    const g = this.gesture, noise = quiet.noise, at = noise ?? (g && (g.kind === 'look' || g.kind === 'nod') ? s.friend : null), looks = at || g?.kind === 'check' || g?.kind === 'glance' ? 1 : g?.kind === 'strap' ? 0.7 : 0;
    if (g?.kind === 'check') { this.glanceYaw = this.yaw + 0.25 * this.side; this.glancePitch = -0.62; } else if (g?.kind === 'glance') { this.glanceYaw = s.yaw + quiet.yaw; this.glancePitch = quiet.pitch; } else if (g?.kind === 'strap') { this.glanceYaw = this.yaw + 0.35; this.glancePitch = -0.42; }
    else if (at) { const x = at[0] - s.position[0], z = at[2] - s.position[2]; this.glanceYaw = Math.atan2(-x, -z); this.glancePitch = clamp(Math.atan2(at[1] - s.position[1] - 1.62, Math.hypot(x, z)), -0.5, 0.4); }
    // The hand goes up in half a second and down again in as long. When he has to be off it lets go at once.
    const up = g && (g.kind === 'strap' || g.kind === 'cap') ? smooth(0, 0.55, g.t) * smooth(LASTS[g.kind], LASTS[g.kind] - 0.6, g.t) : 0; if (up > 0 && this.fetch < 0.02) this.toCap = g!.kind === 'cap' ? 1 : 0; this.fetch = up > 0 ? up : ease(this.fetch, 0, 16, dt);
    this.behind(dt, s, speed);
    this.glance = ease(this.glance, this.peek > 0.18 ? 1 : g && g.t < LASTS[g.kind] - 0.4 ? looks : 0, this.peek > 0 ? 13 : 6.5, dt);
  }
  /** Danger: somebody is after him, something comes down behind him, it burns beside him, the ground shakes. He leans more into it, and does by himself what motion/peril.ts says. */
  private behind(dt: number, s: Shown, speed: number) {
    const p = s.state, d = this.danger_, c = this.walk?.carriage, toward = (q: readonly number[]) => wrap(Math.atan2(-(q[0] - s.position[0]), -(q[2] - s.position[2])) - this.yaw), far = (q: readonly number[]) => Math.hypot(q[0] - s.position[0], q[2] - s.position[2]);
    const free = (this.mode === 'ground' || this.mode === '') && (p.stance === 'stand' || p.stance === 'crouch') && !p.aiming && !p.reloading && s.zoom < 0.05 && this.sinceShot > 1.2 && !this.act && !s.seat && !p.netTicks && !p.carrying && p.dragging === undefined, runs = !!this.walk?.on && speed > 3 && p.stance === 'stand';
    // What falls on him counts more than who runs after him.
    const alarm = s.alarm, after = [alarm?.chase, s.threat && far(s.threat) < 26 ? s.threat : null].find((q) => q && Math.abs(toward(q)) > 1.9) ?? null;
    d.free = free; d.runs = runs; d.quake = alarm?.quake ?? 0; d.heat = alarm?.heat ?? 0; d.heatAt = d.heat > 0 ? toward(alarm!.fire) : 0; d.chased = !!after; if (after) { d.chaseAt = toward(after); d.chaseUp = Math.atan2(after[1] - s.position[1] - 1.6, Math.max(1, far(after))); }
    { const stands = (this.mode === 'ground' || this.mode === '') && (p.stance === 'stand' || p.stance === 'crouch') && !this.act && !s.seat && !p.netTicks; d.point = stands && s.threat && Math.abs(s.threat[1] - s.position[1] - 1.6) < 1.2 ? far(s.threat) : undefined; d.pointAt = d.point === undefined ? 0 : toward(s.threat!); }
    const f = this.peril; f.step(dt, d); this.shock.step(dt, s.zoom); this.flees = ease(this.flees, runs && free && (after || d.heat > 0.3) ? 1 : 0, 3, dt); this.peek = Math.max(Math.abs(f.back), f.up);
    if (f.back || f.up) { this.glanceYaw = this.yaw + clamp(f.back * 1.6, -1.35, 1.35); this.glancePitch = f.up ? clamp(d.chaseUp, 0, 0.6) : -0.02; }
    if (c) { c.flees = this.flees; c.look = ease(c.look, f.back * 0.4, 14, dt); }
  }

  /** How the chest is thrown about, for the gun that hangs from it. What swings on him is in hang.ts. */
  private dangle(dt: number, s: Shown, cy: number, sy: number) {
    const { pose } = this, c = B.chest * 3, at = this.chestAt, v = this.chestV, a = this.chestA, local = pose.local, inv = 1 / Math.max(dt, 1 / 240);
    const x = s.position[0] + pose.p[c] * cy + pose.p[c + 2] * sy, y = s.position[1] + pose.p[c + 1], z = s.position[2] - pose.p[c] * sy + pose.p[c + 2] * cy, now = [x, y, z];
    const jump = Math.hypot(x - at[0], y - at[1], z - at[2]) > 1; for (let i = 0; i < 3; i++) { const speed = jump ? 0 : (now[i] - at[i]) * inv, old = v[i]; v[i] = ease(v[i], speed, 24, dt); a[i] = jump ? 0 : ease(a[i], (v[i] - old) * inv, 18, dt); at[i] = now[i]; }
  }

  /** What the face shows, and where the eyes go. */
  private express(dt: number, s: Shown, mode: string, speed: number) {
    const f = this.face, p = s.state, dead = mode === 'dead';
    if ((this.nextBlink -= dt) <= 0) { this.blink = 0; this.nextBlink = 1.6 + Math.random() * 4.4 * (p.aiming ? 1.6 : 1); if (Math.random() < 0.15) this.nextBlink = 0.32; } this.blink = Math.min(1, this.blink + dt / 0.2);
    if ((this.nextLook -= dt) <= 0) { const wide = p.aiming ? 0.012 : this.glance > 0.5 ? 0.03 : 0.17; this.eyeToX = (Math.random() - 0.5) * 2 * wide; this.eyeToY = (Math.random() - 0.6) * wide; if (Math.abs(this.eyeToX - this.eyeX) > 0.16 && Math.random() < 0.5) this.nextBlink = 0; this.nextLook = 0.35 + Math.random() * 1.9; }
    // Eyes get there before the head does.
    const lead = clamp((wrap(this.glanceYaw - this.yaw) - this.headYaw()) * this.glance, -0.45, 0.45) + clamp(this.turnRate * 0.06, -0.3, 0.3); this.eyeX = ease(this.eyeX, this.eyeToX + lead, 45, dt); this.eyeY = ease(this.eyeY, this.eyeToY, 45, dt);
    this.cry = Math.max(0, this.cry - dt); const busy = mode === 'mantle' || mode === 'vault' || mode === 'ladder' || mode === 'slide' || mode === 'dive' || this.act !== null || ((this.stunt !== null || this.towed) && this.stunts.effort > 0.6) || p.dragging !== undefined || !!p.arming, hurt = mode === 'downed' ? 0.55 + 0.25 * Math.sin(this.time * 1.7) : this.hurt;
    const pain = clamp(hurt * 1.2), shout = Math.max(this.burst > 1.1 && this.sinceShot < 0.3 ? 0.55 : 0, smooth(0, 0.25, this.cry) * 0.9) * (1 - pain), effort = (1 - Math.max(pain, shout)) * Math.max(busy ? 0.85 : 0, smooth(5.5, 7.5, speed) * 0.5, p.aiming ? 0.22 : 0, this.net * 0.7, this.load * 0.35);
    const relief = this.gesture?.kind === 'nod' ? 0.55 : clamp(this.relief / 2) * 0.6, rate = 11; f[1] = ease(f[1], dead ? 0 : effort, rate, dt); f[2] = ease(f[2], dead ? 0.15 : pain, 14, dt); f[3] = ease(f[3], dead ? 0.12 : shout, 14, dt); f[4] = ease(f[4], dead || effort > 0.3 ? 0 : relief, 4, dt);
    // Lids hang lower when he is tired and follow the eyes down; looking up they open wider.
    const down = clamp(-this.eyeY * 1.9 - 0.04, 0, 0.45), heavy = this.tired * (0.08 + 0.05 * Math.sin(this.time * 0.37));
    f[0] = dead ? 0.55 : clamp(Math.max(Math.sin(Math.PI * this.blink), smooth(0, 0.6, this.dazzle) * 0.92, down + heavy) * (1 - 0.5 * f[2]));
    // Single muscles. A face at rest is never quite still and never quite even: one thought after another crosses the brows.
    if ((this.nextQuirk -= dt) <= 0) { this.nextQuirk = 1.2 + Math.random() * 3.5; this.quirkTo = Math.random() < 0.45 ? 0 : (Math.random() - 0.4) * 0.5; } this.quirk = ease(this.quirk, dead ? 0 : this.quirkTo, 4, dt); this.still = ease(this.still, dead ? 0 : 1, 3, dt);
    const lookAt = this.glance * 0.22, aim = p.aiming ? 0.35 : 0, set = (k: number, v: number, rate_ = 9) => { f[k] = ease(f[k], dead ? 0 : clamp(v), rate_, dt); };
    set(FACE.browsUp, Math.max(this.quirk, 0) + lookAt + clamp(this.eyeY * 1.4, 0, 0.3)); set(FACE.browsDown, Math.max(-this.quirk, 0) + aim * 0.6); set(FACE.worry, pain * 0.4 + (s.safe ? 0 : 0.18) + this.tired * 0.12); set(FACE.squint, aim + this.tired * 0.10); set(FACE.wide, s.safe || p.aiming ? 0 : 0.2);
    set(FACE.jaw, smooth(4.5, 7, speed) * 0.28); set(FACE.stretch, 0); set(FACE.round, 0); set(FACE.press, Math.max(0, -this.quirk) * 0.5 + aim * 0.4); set(FACE.part, (0.05 + 0.05 * Math.sin(this.time * 1.6)) * this.still);
  }
  /** Where the sling or holster sits on the current pose, in body space. */
  sling(hold: Hold, at: Flat, turn: Flat) {
    const { pose } = this, hip = hold.kind === 'short' || hold.kind === 'hand', b = hip ? B.pelvis : B.chest;
    qeuler(turn, 0, hip ? 0 : 0.5, hip ? -1.45 : -0.95, hip ? 0 : 1.35);
    qmul(turn, 0, pose.q, b * 4, turn, 0);
    rotate(at, 0, pose.q, b * 4, hip ? 0.24 : 0.02, hip ? 0.05 : 0.16, hip ? 0 : hold.kind === 'pole' ? 0.2 : 0.21);
    for (let k = 0; k < 3; k++) at[k] += pose.p[b * 3 + k];
  }
  /** Has the gun in his hands rather than on his back. */
  get armed() { return this.stow < 0.6; }
  private headYaw() { rotate(v0, 0, this.pose.q, B.head * 4, 0, 0, -1); return Math.atan2(-v0[0], -v0[2]); }

  private follow = 1; private even = false; private rough = false; private wind = 0; private shown = false; private fall: Clip | null = null;

  /** The hands and the last foot that pushes go on from where they were drawn. */
  private vaultBegins(mode: string, was: string, s: Shown, world: World | null, inv: number) {
    const m = s.state.motion; if ((mode !== 'vault' && mode !== 'mantle') || !world || !m) { if (this.vaults.on) { this.vaults.end(); this.handOver = true; } return; }
    this.vaults.begin(world, s.position, m, this.pace); if (!this.vaults.on) return; this.handOver = true;
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw), { p } = this.pose, X = s.position[0] - this.vx / inv, Z = s.position[2] - this.vz / inv, foot = (b: number) => [X + p[b * 3] * c + p[b * 3 + 2] * n, s.position[1] + p[b * 3 + 1], Z - p[b * 3] * n + p[b * 3 + 2] * c];
    if (was === 'ground' && this.shown) this.vaults.plants(foot(B.footL), foot(B.footR));
  }

  private pick(mode: string, p: PlayerState): Clip {
    if (mode === 'dead') return this.fall ?? this.find('dive'); if (mode === 'downed') return this.find('crawl', 'crouch'); if (mode === 'swim') return this.pace > 0.6 ? this.find('swim', 'fall') : this.find('tread', 'fall'); if (mode === 'ladder') return this.find('ladder', 'mantle');
    if (mode === 'floored') return this.find('knockdown', 'dive');
    if (mode === 'roll') return this.find('roll', 'crouch'); if (mode === 'dive') return this.clock < 0.5 ? this.find('dive') : this.find('dive'); void p; return this.find(mode);
  }

  /** `goes_`: he was drawn by the recorded body until now. Of a fall it has watched he knows how high it was. */
  private begin(s: Shown, goes_ = false) {
    this.water.forget(); if (!goes_) this.drop.forget(); this.follows = false;
    const goes = this.crossed && this.shown, yaw = this.yaw, legs = this.legs, phase = this.phase; this.crossed = false;
    this.started2 = false; this.swung = 0; this.lies = false; this.trunk.forget(); this.yielded.forget(); this.sway.forget();
    this.own?.forget(); this.started = true; this.shown = false; this.last = [...s.position]; this.vx = this.vz = this.ax = this.az = 0; this.yaw = this.lastYaw = s.yaw; this.settle = 9; this.fresh = false; this.legs = 0; this.phase = 0.05; this.mode = ''; for (const f of this.feet) { f.planted = false; f.step = 1; f.ox = f.oz = f.oyaw = f.ground = f.tilt = f.slope = 0; f.set = f.loose = false; f.fx = s.position[0]; f.fz = s.position[2]; f.fyaw = s.yaw; } this.sink = 0;
    this.fresh = false; this.inertia.fill(0); this.inertiaV.fill(0); this.inertiaRoot.fill(0); this.inertiaRootV.fill(0);
    if (goes) { this.shown = true; this.yaw = yaw; this.legs = legs; this.phase = phase; this.walk?.forget(); this.jolt(0.3); this.moved_ = true;
      const c = Math.cos(yaw), n = Math.sin(yaw), { p } = this.pose; for (const f of this.feet) { const o = (f.S === 'L' ? B.toeL : B.toeR) * 3; v0[0] = p[o]; v0[1] = p[o + 1]; v0[2] = p[o + 2]; if (this.lay) rotate(v0, 0, this.lay, 0, p[o], p[o + 1], p[o + 2]); f.fx = s.position[0] + v0[0] * c + v0[2] * n; f.fz = s.position[2] - v0[0] * n + v0[2] * c; f.fyaw = yaw; const o_ = this.own?.feet.foot[f.S === 'L' ? 0 : 1]; if (o_) { o_.x = f.fx; o_.z = f.fz; o_.yaw = yaw; o_.down = true; } } }
  }

  /** Feet: stretched and turned to the real direction of travel, locked where they land, resting on the real ground. */
  private stand(dt: number, s: Shown, world: World | null, toBody: (x: number, z: number, out: Flat) => void, cy: number, sy: number, stretch: number, grounded: number) {
    const { rig, pose, base } = this, y = s.position[1], hips = wrap(this.angle - wrap(this.yaw - s.yaw)), turn = hips * this.legs, ct = Math.cos(turn), st = Math.sin(turn);
    // Where the clip has its feet, before anything moved the hips.
    v1[0] = pose.root[0]; rig.solve(pose, B.thighL, B.toeR + 1); void base;
    // The hips follow the lower foot, down or up.
    let down = 0.42; const target = TARGETS;
    for (let n = 0; n < 2; n++) {
      const f = this.feet[n], foot = f.S === 'L' ? B.footL : B.footR, side = f.S === 'L' ? -1 : 1, o = (foot + 1) * 3, w = this.legs, wide = 0.095 + this.low * 0.03;
      let fx = pose.p[o], fz = pose.p[o + 2]; /* The hips give on landing, the ground doesn't: so the knees bend. */ const height = pose.p[foot * 3 + 1] - this.gives, ball = pose.p[o + 1] - this.gives, hx = pose.p[foot * 3] - fx, hz = pose.p[foot * 3 + 2] - fz;
      // Turn and lengthen the swing of the foot, not its distance from the middle.
      const bx = side * wide, dx = (fx - bx) * mix(1, 0.8, w), fast = smooth(3.8, 7.2, this.pace) * w * (this.back ? 0 : 1), reach = (fz - 0.13 * fast) * mix(1, stretch, w), dz = reach > 0.5 ? 0.5 + 0.24 * (1 - Math.exp(-(reach - 0.5) / 0.24)) : reach; fx = bx + dx * ct + dz * st; fz = -dx * st + dz * ct;
      // Body to world.
      // A wider target makes the planted foot take its ordinary corrective
      // step. Never translate the planted sole along with the hips.
      fx += side * this.reaction.balance * 0.145 * (1 - w);
      const wx = s.position[0] + fx * cy + fz * sy, wz = s.position[2] - fx * sy + fz * cy, wyaw = this.yaw + turn * 0.45;
      const quick = smooth(2.2, 5, this.pace), length = this.window[n * 2 + 1], into = (this.phase - this.window[n * 2] - length * 0.2 * quick + 2) % 1, stepping = w > 0.5, due = into < length * (1 - 0.36 * quick), plant = grounded > 0 && (stepping ? due && !f.loose : f.step >= 1); if (!due || !stepping) f.loose = false;
      // After a change of clip or direction the foot carries on from where it was drawn.
      if (this.absorb) { f.ox = clamp(f.fx - wx, -0.9, 0.9); f.oz = clamp(f.fz - wz, -0.9, 0.9); f.oyaw = wrap(f.fyaw - wyaw); f.planted = false; }
      // Coming to a stop, a foot in the air finishes its step to where it will stand.
      else if (this.strode && !stepping && !f.planted) { f.ox = f.fx - wx; f.oz = f.fz - wz; f.oyaw = wrap(f.fyaw - wyaw); f.step = 0; f.sx = f.ox; f.sz = f.oz; f.syaw = f.oyaw; f.took = 0.27; }
      if (!grounded) { f.planted = false; f.ox = ease(f.ox, 0, 10, dt); f.oz = ease(f.oz, 0, 10, dt); f.oyaw = ease(f.oyaw, 0, 10, dt); f.step = 1; }
      else if (plant) {
        if (!f.planted) { f.planted = true; f.x = wx + f.ox; f.z = wz + f.oz; f.yaw = wyaw + f.oyaw; }
        f.ox = f.x - wx; f.oz = f.z - wz; f.oyaw = wrap(f.yaw - wyaw);
        const far = Math.hypot(f.ox, f.oz), room = stepping ? 0.3 : 0.4; if (stepping && far > 0.36) { f.loose = true; f.planted = false; this.since = Math.min(this.since, 0.08); } else if (far > room) { const k = 1 - (1 - room / far) * (1 - Math.exp(-22 * dt)); f.ox *= k; f.oz *= k; f.x = wx + f.ox; f.z = wz + f.oz; }
        if (!stepping) { const other = this.feet[1 - n]; const urgent = far > 0.24 || Math.abs(f.oyaw) > 0.95; if ((far > 0.1 || Math.abs(f.oyaw) > 0.42) && (other.step >= 1 || (urgent && other.step > 0.55))) { f.step = 0; f.planted = false; f.vx = f.vz = 0; f.sx = f.ox; f.sz = f.oz; f.syaw = f.oyaw; f.took = urgent ? 0.17 : 0.25; } }
      } else {
        if (f.planted) f.planted = false;
        const rate = stepping ? 13 * smooth(0, 0.16, this.since) : 0; if (stepping) { f.ox = ease(f.ox, 0, rate, dt); f.oz = ease(f.oz, 0, rate, dt); f.oyaw = ease(f.oyaw, 0, rate, dt); f.step = 1; }
        else if (f.step < 1) { f.step = Math.min(1, f.step + dt / f.took); const t = f.step, a = (1 + 2 * t) * (1 - t) * (1 - t), b = t * (1 - t) * (1 - t) * f.took; f.ox = f.sx * a + f.vx * b; f.oz = f.sz * a + f.vz * b; f.oyaw = f.syaw * a; } else f.ox = f.oz = f.oyaw = 0;
      }
      f.up = ease(f.up, f.loose ? 0.09 : 0, 16, dt); const cold = this.gesture?.kind === 'stamp' && !stepping ? Math.max(0, Math.sin(this.gesture.t * 9.2 + (n ? Math.PI : 0))) * smooth(0, 0.3, this.gesture.t) * smooth(2.4, 2.1, this.gesture.t) * 0.055 : 0;
      f.lift = f.up + cold + (!stepping && f.step < 1 ? Math.sin(Math.PI * f.step) * 0.075 : 0);
      if (plant && !f.set && world) {
        // Not with the toes in the next riser: the whole shoe goes on the tread.
        f.set = true; const ax = -Math.sin(f.yaw) * 0.1, az = -Math.cos(f.yaw) * 0.1, here = world.groundHeight(f.x, f.z, y + 0.45); if (world.groundHeight(f.x + ax, f.z + az, y + 0.45) - here > 0.07) { f.x -= ax; f.z -= az; f.ox -= ax; f.oz -= az; }
      } else if (!plant) f.set = false;
      const gx = wx + f.ox, gz = wz + f.oz, still = 1 / Math.max(dt, 1e-3); if (f.planted || f.step >= 1) { f.vx = clamp((gx - f.fx) * still, -5, 5); f.vz = clamp((gz - f.fz) * still, -5, 5); } f.fx = gx; f.fz = gz; f.fyaw = wyaw + f.oyaw;
      if (grounded && world) {
        // A foot in the air already clears the step it is coming to. On a slope the sole lies flat on it.
        // Uphill on a steep floor the ground can lie above what is asked for, and then there seems to be none. He keeps what he had.
        const found = world.groundHeight(gx, gz, y + 0.45), h = found < y - 0.9 ? y + f.ground : found, ax = -Math.sin(f.fyaw), az = -Math.cos(f.fyaw); let want = h;
        if (this.even === (n === 0) || this.rough) { const ahead = f.planted ? 0.07 : 0.17, front = world.groundHeight(gx + ax * ahead, gz + az * ahead, y + 0.45), rear = f.planted ? world.groundHeight(gx - ax * 0.15, gz - az * 0.15, y + 0.45) : h, rise = f.planted ? (front - rear) / 0.22 : (front - h) / ahead; f.slope = Math.abs(rise) < 0.55 && Math.abs(h - (f.planted ? (front + rear) / 2 : h)) < 0.05 ? Math.atan(rise) : 0; f.front = front; this.rough = Math.abs(front - y) > 0.03 || Math.abs(h - y) > 0.03; }
        if (!f.planted && f.front - h > 0.05) want = Math.max(h, f.front);
        f.ground = ease(f.ground, clamp(want - y, -0.45, 0.45), want - y > f.ground ? 34 : f.planted ? 30 : 15, dt);
      } else f.ground = 0;
      f.tilt = ease(f.tilt, grounded ? f.slope : 0, 16, dt);
      toBody(gx - s.position[0], gz - s.position[2], v0); const spin = turn * 0.45 + f.oyaw, cs = Math.cos(spin), ss = Math.sin(spin); target[n * 5] = v0[0] + hx * cs + hz * ss; target[n * 5 + 1] = height + f.ground + f.lift; target[n * 5 + 2] = v0[2] - hx * ss + hz * cs;
      if (Math.abs(f.tilt) > 0.004) { const bx_ = target[n * 5] - v0[0], bz_ = target[n * 5 + 2] - v0[2], l = Math.hypot(bx_, bz_) || 1, e = height - ball, ct_ = Math.cos(f.tilt), st_ = Math.sin(f.tilt), k = (l * ct_ + e * st_) / l; target[n * 5] = v0[0] + bx_ * k; target[n * 5 + 2] = v0[2] + bz_ * k; target[n * 5 + 1] += e * (ct_ - 1) - l * st_; } target[n * 5 + 3] = spin; target[n * 5 + 4] = foot; // The hips follow the foot that carries them; one that is only being pulled up behind counts for little.
      down = Math.min(down, f.planted || !this.strode ? f.ground : f.ground * 0.3 + (f.ground > 0 ? 0 : -0.02));
    }
    this.even = !this.even; this.since = this.absorb ? 0 : this.since + dt; this.absorb = false; this.strode = this.legs > 0.5; this.sink = ease(this.sink, down * grounded, 12, dt);
    pose.root[1] += this.sink - this.legs * Math.max(0, stretch - 1) * 0.07; rig.solve(pose, 0, 1); rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    for (let n = 0; n < 2; n++) {
      const S = n ? 'R' : 'L', foot = target[n * 5 + 4], toe = foot + 1, yaw = target[n * 5 + 3]; q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); qaxis(q0, 0, 0, 1, 0, yaw); qmul(q1, 0, q0, 0, q1, 0); qmul(q2, 0, q0, 0, q2, 0);
      // Knees point where the shin of the clip pointed, turned with the foot.
      // Shin and thigh together: one of them alone can point along the leg when it is folded, and then the knee would flip.
      rotate(v0, 0, pose.q, (foot - 1) * 4, 0, 0, -1); rotate(v1, 0, pose.q, (foot - 2) * 4, 0, 0, -1); for (let k = 0; k < 3; k++) v0[k] += v1[k]; const kx = v0[0] * Math.cos(yaw) + v0[2] * Math.sin(yaw) + (n ? 0.055 : -0.055) * (1 + this.low * 2.2), kz = -v0[0] * Math.sin(yaw) + v0[2] * Math.cos(yaw);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, target[n * 5], target[n * 5 + 1], target[n * 5 + 2], kx, v0[1], kz);
      // While it carries weight the toe stays flat and the shoe bends at the ball.
      const f = this.feet[n]; f.flat = ease(f.flat, f.planted ? 1 : 0, f.planted ? 26 : 12, dt); if (f.flat > 0.01) { rotate(v0, 0, q1, 0, 0, 0, -1); if (v0[1] < -0.02) { qaxis(q0, 0, 0, 1, 0, Math.atan2(-v0[0], -v0[2])); qblend(q2, 0, q2, 0, q0, 0, f.flat); } }
      if (Math.abs(f.tilt) > 0.004) { rotate(v0, 0, q1, 0, 0, 0, -1); const l = Math.hypot(v0[0], v0[2]) || 1; qaxis(q0, 0, -v0[2] / l, 0, v0[0] / l, f.tilt); qmul(q1, 0, q0, 0, q1, 0); qmul(q2, 0, q0, 0, q2, 0); }
      // A leg that cannot reach its foothold lets go of it instead of dragging the shoe.
      const missed = Math.hypot(target[n * 5] - pose.p[foot * 3], target[n * 5 + 2] - pose.p[foot * 3 + 2]); if (missed > 0.012 && f.planted && this.legs > 0.5) { const dx = pose.p[foot * 3] - target[n * 5], dz = pose.p[foot * 3 + 2] - target[n * 5 + 2]; f.ox += dx * cy + dz * sy; f.oz += dz * cy - dx * sy; f.fx += dx * cy + dz * sy; f.fz += dz * cy - dx * sy; f.loose = true; f.planted = false; this.since = Math.min(this.since, 0.05); }
      rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
  }

  /** On a leaning piece that he is not drawn in the frame of: no shoe goes into its boards, whatever clip has his legs. It comes up at once and goes down again slowly. */
  private planks(dt: number, s: Shown, world: World | null, on: boolean, cy: number, sy: number) {
    const { rig, pose, shod } = this, { p } = pose, c = world?.course, [x, y, z] = s.position; if (!on || !c?.def.pieces || c.under(s.state.position, s.state.clock ?? c.now) < 0) { shod[0] = shod[1] = 0; return; }
    for (let n = 0; n < 2; n++) {
      const hip = n ? B.thighR : B.thighL, foot = hip + 2, toe = hip + 3, h = hip * 3, k = h + 3, f = h + 6, t = h + 9, over = (o: number, room: number) => { const g = world!.groundHeight(x + p[o] * cy + p[o + 2] * sy, z - p[o] * sy + p[o + 2] * cy, y + 0.8); return g < y - 1.5 ? 0 : g - y + room - p[o + 1]; };
      const up = shod[n] = Math.max(Math.min(Math.max(0, over(t, 0), over(f, 0.03)), shod[n] + 6 * dt), ease(shod[n], 0, 10, dt)); if (up < 0.004) continue;
      q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); const kx = p[k] - (p[h] + p[f]) / 2, ky = p[k + 1] - (p[h + 1] + p[f + 1]) / 2, kz = p[k + 2] - (p[h + 2] + p[f + 2]) / 2 - 0.03;
      rig.reach(pose, hip, hip + 1, foot, 'leg', n ? 'R' : 'L', p[f], p[f + 1] + up, p[f + 2], kx, ky, kz); rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
  }
  /** Metres each shoe is held up out of the boards, left and right. */ private readonly shod = [0, 0];
  /** 0 to 1: how much of a duck his knees take. Whoever lands in the middle of one goes into it, and is not in it at once. */ private bows = 1;

  /** A jump is a push, a gathering and a reach for the ground, all by how fast he really rises or falls. */
  private spring(dt: number, air: boolean, up: number) {
    const { base } = this, push = air && up > 0.8 ? smooth(0.20, 0.03, this.clock) : 0, reach = air ? smooth(-1.5, -4.5, up) : 0, tuck = air ? smooth(3.4, 0.6, up) * (1 - reach) : 0; if (air) this.fell = Math.max(0, -up);
    this.rises = ease(this.rises, air ? up : 0, 10, dt); this.springs = ease(this.springs, Math.max(push, reach * 0.7), push || !air ? 40 : 12, dt); this.tucks = ease(this.tucks, tuck, 11, dt);
    if (this.springs < 0.01 && this.tucks < 0.01) return;
    for (const S of ['L', 'R'] as const) {
      // Never both legs alike.
      const t = B[`thigh${S}`] * 4, c = t + 4, f = t + 8, own = S === 'L' ? 0.75 : 1.15; qblend(base.local, t, base.local, t, ONE, 0, this.springs * 0.72); qblend(base.local, c, base.local, c, ONE, 0, this.springs * 0.85);
      qeuler(q0, 0, 0, 0.42 * this.tucks * own, 0); qmul(base.local, t, base.local, t, q0, 0); qeuler(q0, 0, 0, -0.62 * this.tucks * own, 0); qmul(base.local, c, base.local, c, q0, 0); qeuler(q0, 0, 0, (push ? -0.62 : 0.10) * this.springs - 0.25 * this.tucks, 0); qmul(base.local, f, base.local, f, q0, 0);
    }
    base.root[1] += 0.035 * (push ? this.springs : 0);
  }
  /** Is there a lip ahead that he is about to catch? Then the hands go to it already. */
  private seesLip(s: Shown, world: World): boolean {
    const course = world.course!, [x, y, z] = s.position; let best = 1.9, found = -1;
    course.def.edges?.forEach((def, i) => { if (!course.open(def)) return; const e = course.edge(i), flat = Math.hypot(e.tx, e.tz) || 1, u = ((x - e.a[0]) * e.tx + (z - e.a[2]) * e.tz) / flat, out = (x - e.a[0]) * e.ox + (z - e.a[2]) * e.oz; if (u < 0 || u > e.length || out < 0 || this.vx * e.ox + this.vz * e.oz > -0.6 || e.a[1] + e.ty * u - y > HANG + 0.4 || e.a[1] + e.ty * u - y < -0.6 || out >= best) return; best = out; found = i; });
    if (found < 0) return false; const e = course.edge(found), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), high = clamp(e.a[1] - y, 1.0, HANG + 0.1);
    for (const S of ['L', 'R'] as const) { this.stunts.reachFor(this.rig, S, high, -Math.max(OFF, Math.min(best, 0.62))); } void cy; void sy; return true;
  }
  /** The bar his hands are on, as it lies and moves. */
  private readonly bar: Flat = new Float32Array(6);
  /** Fills `base` with the pose of whatever holds him. Returns how much of his arms belongs to it: less when he has the pistol out. */
  private stuntPose(dt: number, s: Shown, st: NonNullable<PlayerState['stunt']>, kind: StuntKind, world: World | null, toBody: (x: number, z: number, out: Flat) => void): number {
    const { rig, base, doing: d } = this, p = s.state, inv = 1 / Math.max(dt, 1e-3), one = (kind === 'hang' && !this.edgeGrip) || kind === 'climb' || kind === 'held' || kind === 'grip', out = one && (p.aiming || this.sinceShot < 1.1 || p.reloading) ? 1 : 0;
    this.gunOut = ease(this.gunOut, out, out ? 14 : 9, dt);
    // Speed along the lip comes from the hold itself: the whole building may be moving with him.
    const course = world?.course; let at = st.u; if (course && (kind === 'hang' || kind === 'pull')) { const e = course.edge(st.on); at = (s.position[0] - e.a[0]) * e.tx + (s.position[1] + HANG - e.a[1]) * e.ty * (kind === 'hang' ? 1 : 0) + (s.position[2] - e.a[2]) * e.tz; }
    const same = this.alongOn === st.on && this.clock > dt * 1.5 && Math.abs(at - this.along) < 0.05 + PUT * dt, du = same ? (at - this.along) * inv : 0; this.alongOn = st.on; this.along = at; let way = 1, slope = 0;
    if (course && (kind === 'hang' || kind === 'pull' || kind === 'leap' || kind === 'held' || kind === 'lift')) { const e = course.edge(st.on); toBody(e.tx, e.tz, v0); way = v0[0] < 0 ? -1 : 1; slope = (e.ty / (Math.hypot(e.tx, e.tz) || 1)) * way; }
    if (course && kind === 'squeeze') { const l = course.line(st.on).points, a = l[0], b = l[l.length - 1]; toBody(b[0] - a[0], b[2] - a[2], v0); way = v0[0] < 0 ? -1 : 1; }
    d.kind = kind; d.time = this.clock; d.part = st.n ? clamp((this.clock * TICK_RATE) / st.n) : 0; d.slope = slope; d.armed = out > 0; d.out = this.gunOut; d.up = kind === 'grip' ? (this.lift = this.clock < 0.1 ? 0 : Math.max(this.lift, ease(this.lift, s.lifting ?? 0, 30, dt))) : kind === 'lift' ? d.part : 0; d.look = wrap(s.yaw - this.yaw); d.lift = s.pitch;
    if (kind === 'climb') { d.rise = ease(d.rise, du, 9, dt); d.side = 0; } else { d.side = ease(d.side, kind === 'hang' || kind === 'squeeze' ? du * way : 0, 9, dt); d.rise = 0; } this.gone += Math.abs(du) * dt; d.shift = kind === 'hang' ? du * way * dt : 0;
    d.deep = course && world && kind === 'swept' && course.def.lines![st.on].afloat ? Math.max(0.05, world.waterHeight(s.position[0], s.position[2]) - s.position[1]) : 0;
    d.as = course && kind === 'swept' ? course.def.lines![st.on].as : undefined;
    // Pulled up a ladder he skips rungs: no arms go as fast as the rope.
    if (d.as === 'rungs') { d.rise = Math.min(2.3, du); d.side = 0; }
    d.top = 9; if (course && (kind === 'climb' || d.as === 'rungs')) { let y = -1e9; for (const q of course.line(st.on).points) y = Math.max(y, q[1]); d.top = y - s.position[1]; }
    d.rail = undefined; const bar = course && kind === 'climb' ? course.def.lines![st.on] : undefined;
    if (bar?.rail && bar.on !== undefined) {
      const i = course!.piece(bar.on), at = course!.pose(i), out = this.bar, v = course!.speedAt(i, s.position as never);
      const up = bar.raise ? clamp(st.u / course!.line(st.on).length, 0, 1) : 0;
      bar.rail.forEach((q, n) => { const w = toWorld(at, up ? [q[0] + bar.raise![0] * up, q[1] + bar.raise![1] * up, q[2] + bar.raise![2] * up] : q); toBody(w[0] - s.position[0], w[2] - s.position[2], v0); out[n * 3] = v0[0]; out[n * 3 + 1] = w[1] - s.position[1]; out[n * 3 + 2] = v0[2]; });
      toBody(v[0], v[2], v0); d.rail = out; d.rush = Math.max(0, -v0[2]); d.who = p.id;
    }
    // How far the lip still is above his feet while he goes up.
    let high = 0; if (course && (kind === 'pull' || kind === 'lift' || kind === 'held')) { const e = course.edge(st.on); high = clamp(e.a[1] + e.ty * st.u - s.position[1], 0, HANG + 0.4); }
    d.plane?.orient(this.yaw);
    this.stunts.show(kind, rig, base, d, dt, high, this.gone); return 1 - this.gunOut;
  }

  /** In a seat from which he may shoot he has the gun in his hands: aiming, shooting, loading, and while he takes another one. */
  private gunUp(s: Shown) { const p = s.state; return !!s.seat?.gunner && !p.unarmed && !s.lowered && (p.aiming || p.reloading || this.sinceShot < 1.5 || this.shows_ > 0); }
  private sit(s: Shown) {
    const { rig, pose } = this, seat = s.seat!, ride = seat.pose === 'ride';
    for (let n = 0; n < 2; n++) {
      const S = n ? 'R' : 'L', foot = n ? B.footR : B.footL, f = seat.feet[n], out = n ? 1 : -1; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, f[0], f[1] + 0.08, f[2], out * (ride ? 0.9 : 0.25), 1, ride ? -0.8 : -0.4); qeuler(q0, 0, -out * (ride ? 0.3 : 0.12), ride ? 0.12 : 0.3, 0); rig.place(pose, foot, q0, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
    }
  }

  /** Each wrist on wheel, bars or reins: place, turn, and how much it belongs there. */
  private readonly wheel = { L: new Float32Array(8), R: new Float32Array(8) }; private readonly toWheel = new Leans();
  /** Places the gun, then both hands on it. */
  private arms(dt: number, s: Shown, hold: Hold, relYaw: number, motion: GunMotion | null, speed: number, mode: string) {
    const { rig, pose } = this, p = s.state, spec = WEAPON_STATS[p.weapon], ticks = TICK_RATE, side = this.side, c = this.carry;
    rig.solve(pose, B.clavL, B.thighL);
    for (let k = 0; k < 3; k++) centre[k] = (pose.p[B.upperarmL * 3 + k] + pose.p[B.upperarmR * 3 + k]) / 2;
    const zoom = s.zoom, level = this.levels, runs = this.sprint * (1 - level), eased = this.rest * (1 - runs) * (1 - zoom) * (1 - level), ready = Math.max(0, 1 - zoom - runs - eased);
    // Jogging, a small gun comes half across the chest, close enough for the left elbow to work. A long one stays low, its muzzle at the ground ahead.
    const trots = hold.kind === 'long' && (this.walk?.weight ?? 0) > 0.5;
    const near = Math.max(runs, (this.walk?.weight ?? 0) * (1 - level) * (1 - zoom) * smooth(2.2, 3.2, speed) * (trots ? 0.9 : 0.5)), eased_ = this.rest * (1 - near) * (1 - zoom) * (1 - level), ready_ = Math.max(0, 1 - zoom - near - eased_);
    const put = (key: 'x' | 'y' | 'z' | 'yaw' | 'pitch' | 'roll', get: (h: Carry) => number) => { const want = get(hold.aim) * zoom + get(trots ? LOW : hold.run) * near + get(hold.rest) * eased_ + get(hold.ready) * ready_; c[key] = ease(c[key], want, 26 + 40 * level, dt); };
    put('x', (h) => h.at[0]); put('y', (h) => h.at[1]); put('z', (h) => h.at[2]); put('yaw', (h) => h.yaw ?? 0); put('pitch', (h) => h.pitch ?? 0); put('roll', (h) => h.roll ?? 0);
    // Weight of the gun: it swings a little behind the body and bobs with each step.
    const step = this.phase * Math.PI * 4, bob = this.legs * mix(0.006, 0.02, clamp(speed / 7)) * (1 - zoom * 0.7), draw = this.swap < 0.3 ? smooth(0, 0.3, this.swap) : 1 - smooth(0.3, 1, this.swap);
    const lag = clamp(this.turnRate * 0.012, -0.09, 0.09) * (1 - zoom * 0.6);
    qeuler(aimQ, 0, relYaw - lag + this.wind * 0.55, s.pitch, 0); qeuler(q0, 0, c.yaw * side, c.pitch - draw * 0.9, c.roll * side + this.roll * 0.4); qmul(gunQ, 0, aimQ, 0, q0, 0);
    // A gun that is held up has weight: when a step lifts the shoulders or carries them aside, the muzzle comes a twentieth of a second later, about a degree, and is back on its man before the next one.
    { const y = this.tread, still = this.legs < 0.02 || dt <= 0, x_ = centre[0], y_ = centre[1]; const vx = still || !y[4] ? 0 : clamp((x_ - y[0]) / dt, -0.5, 0.5), vy = still || !y[4] ? 0 : clamp((y_ - y[1]) / dt, -0.5, 0.5); y[0] = x_; y[1] = y_; y[4] = 1; const k = 1 - Math.exp(-18 * dt); y[2] += (vx - y[2]) * k; y[3] += (vy - y[3]) * k;
      const much = this.legs * clamp(zoom + level + ready_ * 0.6) * (hold.kind === 'hand' ? 0.7 : 1); qeuler(q3, 0, y[2] * HEFT[0] * much, -y[3] * HEFT[1] * much, y[2] * HEFT[2] * much); qmul(gunQ, 0, gunQ, 0, q3, 0); }
    // At rest the gun hangs from the chest and stops following the pitch of the eyes.
    if (eased + runs > 0.001) { qeuler(q1, 0, relYaw * (1 - runs) + this.wind * 0.8, s.pitch * 0.25, 0); qblend(q1, 0, aimQ, 0, q1, 0, clamp(eased + runs)); } else q1.set(aimQ);
    // Walking and running, the gun hangs from shoulders that turn and tip, and its weight comes a moment late.
    // An arm sets off softly: a weight that eases towards its goal is fastest in its first picture.
    const swung = smooth(0, 1, this.walk?.weight ?? 0) * (1 - zoom) * (1 - level); if (swung > 0.001) { const c4 = B.chest * 4; rotate(v1, 0, pose.q, c4, 0, 0, -1); const cy_ = Math.atan2(-v1[0], -v1[2]); rotate(v1, 0, pose.q, c4, 1, 0, 0); qeuler(q2, 0, cy_ * mix(0.85, 0.55, runs) + this.hang[0] * 1.6, s.pitch * 0.15 + this.hang[1] * 2.4, -Math.asin(clamp(v1[1], -1, 1)) * -0.7); qblend(q1, 0, q1, 0, q2, 0, swung); }
    if (eased + runs > 0.001 || swung > 0.001) qmul(gunQ, 0, q1, 0, q0, 0);
    rotate(v0, 0, q1, 0, c.x * side + Math.sin(step / 2) * bob * 0.8, c.y + Math.cos(step) * bob - draw * 0.24 + this.breath * 0.003 * (1 - zoom * 0.5), c.z + draw * 0.06 + (motion?.body ? 0 : this.push * 0.02)); v0[1] -= clamp(this.rises * 0.014, -0.07, 0.06) * (1 - zoom * 0.7); for (let k = 0; k < 3; k++) gun[k] = centre[k] + v0[k];
    this.weigh(dt, hold.kind === 'hand' ? 6 : hold.kind === 'short' ? 4.6 : hold.kind === 'heavy' ? 2.3 : 3.1); for (let k = 0; k < 3; k++) gun[k] += this.hang[k] * swung;

    // Somebody stands nearer than the barrel is long: he takes the gun to his chest and the muzzle goes up past the man, not through him. A shot or the sights bring it down at once.
    { const t = s.threat, dx = t ? t[0] - s.position[0] : 0, dz = t ? t[2] - s.position[2] : 0, long = hold.kind === 'hand' ? NEAR[0] : hold.kind === 'short' ? NEAR[1] : NEAR[2], off = t ? Math.abs(wrap(Math.atan2(-dx, -dz) - this.yaw - relYaw)) : 9, want = t && Math.abs(t[1] - s.position[1] - 1.6) < 1 ? smooth(long, long - 0.3, Math.hypot(dx, dz)) * smooth(1.25, 0.9, off) * (1 - runs) * (1 - zoom) * (1 - level) : 0; this.tight = ease(this.tight, want, want > this.tight ? 9 : level > 0.1 || zoom > 0.1 ? 26 : 6, dt); const k = this.tight; if (k > 0.002) { /* Upright before his chest, wherever it hung before: raised by half it would only point at the man's belly. */ qeuler(q0, 0, relYaw, 1.22, 0.28 * side); qblend(gunQ, 0, gunQ, 0, q0, 0, smooth(0, 1, k)); rotate(v0, 0, q1, 0, 0, -0.03 * k, 0.09 * k); for (let i = 0; i < 3; i++) gun[i] += v0[i]; } }
    // Checking the magazine: the gun comes up, tips over and he looks down at it.
    if (this.gesture?.kind === 'check') { const k = smooth(0, 0.5, this.gesture.t) * smooth(2.6, 2.05, this.gesture.t); qeuler(q0, 0, 0.5 * side, 0.35, 0.75 * side); qmul(q0, 0, aimQ, 0, q0, 0); qblend(gunQ, 0, gunQ, 0, q0, 0, k); gun[1] += 0.13 * k; gun[2] -= 0.03 * k; }

    const held = rig.grips[p.weapon];
    // The gun may instead belong to the hand of a full-body action.
    const taken = this.handsFull;
    // Where the clip itself has the hands, before anything reaches for the gun.
    for (const S of ['L', 'R'] as const) { handP[S].set(pose.p.subarray(B[`hand${S}`] * 3, B[`hand${S}`] * 3 + 3)); handQ[S].set(pose.q.subarray(B[`hand${S}`] * 4, B[`hand${S}`] * 4 + 4)); const u = B[`upperarm${S}`] * 3, e = B[`forearm${S}`] * 3, h = B[`hand${S}`] * 3; for (let k = 0; k < 3; k++) elbow[S][k] = pose.p[e + k] - (pose.p[u + k] + pose.p[h + k]) / 2; }
    // At ease a long gun hangs in the right hand, walking and jogging, and the left arm is free. A small gun or none leaves both arms to run with.
    const small = hold.kind === 'hand' || hold.kind === 'short' || !!p.unarmed, low = Math.max(smooth(0, 1, this.carries * (small ? 1 : this.strolls)), smooth(0, 1, this.dash), this.brace), runsFree = smooth(0, 1, this.frees = ease(this.frees, Math.max(this.carries * (small ? 1 : this.strolls) * this.legs * Math.max(smooth(2, 3.2, speed), (this.walk?.treads ?? 0) * 0.8), this.dash), 14, dt)), jogs = small ? 0 : runsFree * (1 - this.dash);
    // The clock of the steps jumps when a run ends or another clip begins. An arm does not.
    { const want = Math.cos(this.phase * Math.PI * 2), most = 18 * dt; this.pumps += clamp(want - this.pumps, -most, most); }
    this.inBend = ease(this.inBend, this.walk?.on ? this.walk.bend.much : 0, 9, dt);
    if (runsFree > 0.01) for (const S of ['L', 'R'] as const) this.pump(S, S === 'L' || small ? runsFree * (1 - (this.walk?.laid ?? 0)) : runsFree, speed, S === 'R' && !small ? mix(0.5, 0.75, jogs) : 1, /* The arm with the rifle is that from the first picture on. Blended in, it swung like the free one for a quarter of a second and threw the gun before his chest. */ S === 'R' && !small ? 1 : 0);
    // Standing, both arms hang from the shoulders, the one with the rifle nearly straight: the clips were made for a gun that is held.
    { const k = small ? 0 : low * (1 - this.dash) * (1 - this.legs) * (1 - this.brace) * smooth(0.5, 1, this.rest); if (k > 0.01) for (const S of ['L', 'R'] as const) { const o = B[`upperarm${S}`] * 3, r = S === 'R', sgn = r ? 1 : -1, l = rig.length[`upper${S}`] + rig.length[`fore${S}`], P = handP[S], E = elbow[S], x = sgn * (r ? 0.075 : 0.07), y = -l * (r ? 1.025 : 0.995), z = r ? -0.03 : -0.075; P[0] = mix(P[0], pose.p[o] + x, k); P[1] = mix(P[1], pose.p[o + 1] + y, k); P[2] = mix(P[2], pose.p[o + 2] + z, k); E[0] = mix(E[0], sgn * 0.025, k); E[1] = mix(E[1], 0, k); E[2] = mix(E[2], 0.1, k); } }
    // Setting off, the free arm is flung out and back while he sinks, and swings from there (Ellie, reel 125.78 to 125.98 s).
    { const w = this.walk, t = w?.on ? w.strides.leaves : 9; if (t < 0.6 && this.act?.clip.name !== 'throw') { const k = smooth(0.01, 0.17, t) * smooth(0.5, 0.26, t) * smooth(1.8, 3, Math.hypot(w!.wish.x, w!.wish.z)) * low * (1 - taken) * (1 - this.low); if (k > 0.002) { const P = handP.L, E = elbow.L; P[0] -= FLINGS[0] * k; P[1] += FLINGS[1] * k; P[2] += FLINGS[2] * k; E[0] -= 0.1 * k; E[2] += 0.04 * k; } } }
    // Whatever the arm of the take does, a rifle in one hand is never thrown up before the chest: it stays under the ribs.
    if (!small && low > 0.01) { const top = pose.p[B.thighR * 3 + 1] + RIBS[0], over = handP.R[1] - top; if (over > 0) handP.R[1] = mix(handP.R[1], top + RIBS[1] * Math.tanh(over / RIBS[1]), low); }
    // Setting off it comes up with the first step and is not flung there.
    if (!small) { const hip = pose.p[B.thighR * 3 + 1], over = handP.R[1] - hip, w = this.walk; if (w?.on && low > 0.5 && w.strides.leaves < 0.7 && !Number.isNaN(this.slung)) handP.R[1] = hip + Math.min(over, this.slung + SLINGS * dt); this.slung = low > 0.5 ? handP.R[1] - hip : NaN; }
    // A throw with a gun in hand is made with the other arm: the clip's right hand, mirrored.
    const lefty = this.act?.clip.name === 'throw' && hold.kind !== 'hand', gunTaken = lefty ? 0 : Math.max(taken, low);
    if (lefty) { const q = handQ.R; handP.L[0] = -handP.R[0]; handP.L[1] = handP.R[1]; handP.L[2] = handP.R[2]; handQ.L[0] = q[0]; handQ.L[1] = -q[1]; handQ.L[2] = -q[2]; handQ.L[3] = q[3]; }
    if (gunTaken > 0.001) {
      qmulinv(q2, 0, handQ.R, 0, held.main.R.q, 0); if (low > 0.01 && taken < 0.5) this.hangs(q2, small ? 1 - runsFree * 0.7 : 1, hold); const p0 = held.main.R.p; rotate(v0, 0, q2, 0, p0[0], p0[1], p0[2]); qblend(gunQ, 0, gunQ, 0, q2, 0, gunTaken); for (let k = 0; k < 3; k++) gun[k] = mix(gun[k], handP.R[k] - v0[k], gunTaken);
    }
    // Thrown, he takes it up before his chest, clear of the cab; and over a kerb its muzzle comes a moment after him.
    if (this.deck.on) {
      const r = this.ride, l = r.lag * (1 - zoom) * (1 - level); if (Math.abs(l) > 0.001) { qaxis(q0, 0, Math.cos(relYaw), 0, -Math.sin(relYaw), l); qmul(gunQ, 0, q0, 0, gunQ, 0); }
      if (r.port > 0.001) { qeuler(q2, 0, relYaw + 0.35 * side, 1.05, 0.25 * side); qblend(gunQ, 0, gunQ, 0, q2, 0, r.port); rotate(v0, 0, pose.q, B.chest * 4, 0.13 * side, -0.16, -0.25); for (let k = 0; k < 3; k++) gun[k] = mix(gun[k], centre[k] + v0[k], r.port); }
      // At ease and thrown the muzzle passes over the roof of the cab, not through its window. Who aims has it where he aims.
      const c_ = Math.cos(this.yaw), s_ = Math.sin(this.yaw), bore = SOCKETS[p.weapon].muzzle; rotate(v0, 0, gunQ, 0, 0, 0, -1); const flat = Math.hypot(v0[0], v0[2]) || 1, to = r.over(this.deck.walls, s.position[2] - gun[0] * s_ + gun[2] * c_, gun[1] + bore[1], (v0[2] * c_ - v0[0] * s_) / flat, Math.atan2(v0[1], flat), -bore[2], dt) * (1 - Math.max(zoom, level));
      if (to > 0.002) { qaxis(q0, 0, -v0[2] / flat, 0, v0[0] / flat, to); qmul(gunQ, 0, q0, 0, gunQ, 0); }
    }
    // With both hands needed elsewhere, a long gun goes on its sling across the back and a small one to the hip.
    const away = ((this.stunt !== null || this.towed) && this.gunOut < 0.5) || mode === 'ladder' || (mode === 'mantle' && !(this.vaults.on && !this.vaults.climbs)) || mode === 'swim' || mode === 'revive' || this.calm > 0.3 || ((mode === 'drive' || mode === 'ride') && !this.gunUp(s)) ? 1 : 0; this.stow = ease(this.stow, away, away ? 14 : 10, dt);
    if (this.stow > 0.01) {
      this.sling(hold, v0, q0);
      qblend(gunQ, 0, gunQ, 0, q0, 0, this.stow);
      for (let k = 0; k < 3; k++) gun[k] = mix(gun[k], v0[k], this.stow);
    }
    // Over an edge with one hand on it, the other one keeps the gun by its grip and carries it over. From where it was drawn last, so that it does not leap when the clip changes.
    const keeps = this.vaults.on && !this.vaults.climbs && !p.unarmed && !lefty; this.overs = keeps ? Math.min(1, this.overs + dt / 0.2) : ease(this.overs, 0, 9, dt); if (this.overs < 0.004) this.overs = 0;
    // Dip the free mount before the return blend. The vault owns the grip
    // and muzzle clearance while a hand is planted on the edge.
    const dip = this.droops * (1 - this.stow) * (1 - zoom);
    if (!keeps && dip > 0 && !p.aiming && !p.reloading) {
      gun[1] -= dip * 0.095;
      qaxis(q0, 0, 1, 0, 0, -0.23 * dip);
      qmul(gunQ, 0, q0, 0, gunQ, 0);
    }
    if (keeps) {
      if (!this.overWas) { this.keptAt.set(this.slungAt); this.keptTurn.set(this.slungTurn); } const k = smooth(0, 1, this.overs); this.vaults.carries(pose, -SOCKETS[p.weapon].muzzle[2], gun, gunQ);
      for (let i = 0; i < 3; i++) gun[i] = mix(this.keptAt[i], gun[i], k); qblend(gunQ, 0, this.keptTurn, 0, gunQ, 0, k); this.vaults.clears(-SOCKETS[p.weapon].muzzle[2], gun, gunQ);
    } else if (this.overs > 0) { const k = this.overs; for (let i = 0; i < 3; i++) gun[i] = mix(gun[i], this.slungAt[i], k); qblend(gunQ, 0, gunQ, 0, this.slungTurn, 0, k); }
    this.overWas = keeps; this.slungAt.set(gun); this.slungTurn.set(gunQ);
    const seated = s.seat && s.seat.pose !== 'stand' ? s.seat : null;
    if (seated) {
      const T: Side = this.side > 0 ? 'R' : 'L', O: Side = T === 'R' ? 'L' : 'R', main = held.main[T].p; rotate(v0, 0, gunQ, 0, main[0], main[1], main[2]); for (let k = 0; k < 3; k++) v0[k] += gun[k];
      if (this.stow < 0.5) within(gun, v0, pose.p, B[`upperarm${T}`] * 3, (rig.length[`upper${T}`] + rig.length[`fore${T}`]) * 0.96);
      // The other hand: a long gun comes back to it a little, and one that a single hand can hold it lets go of.
      const other = held.support?.[O].p, arm = rig.length[`upper${O}`] + rig.length[`fore${O}`], two = hold.kind !== 'short'; this.strain &&= !two;
      if (other && this.stow < 0.5) { rotate(v0, 0, gunQ, 0, other[0], other[1], other[2]); for (let k = 0; k < 3; k++) v0[k] += gun[k]; const u = B[`upperarm${O}`] * 3; if (two) within(gun, v0, pose.p, u, arm * STRETCH); else this.strain = Math.hypot(v0[0] - pose.p[u], v0[1] - pose.p[u + 1], v0[2] - pose.p[u + 2]) > arm * (this.strain ? LETS[0] : LETS[1]); }
    }
    // Before a wall, a car or a friend the muzzle gives way, whatever holds the gun.
    if (!this.clear.off) { const w = this.clear, c_ = Math.cos(this.yaw), s_ = Math.sin(this.yaw), at = s.position; rotate(v0, 0, gunQ, 0, 0, 0, -1); const l = Math.hypot(v0[0], v0[2]) || 1, ax = -v0[2] / l, az = v0[0] / l, bore = SOCKETS[p.weapon].muzzle, up = this.seen || w.floor ? 1 : 0;
      AXIS[0] = at[0]; AXIS[1] = at[1]; AXIS[2] = at[2]; HAND3[0] = at[0] + gun[0] * c_ + gun[2] * s_; HAND3[1] = at[1] + gun[1] + bore[1]; HAND3[2] = at[2] + gun[2] * c_ - gun[0] * s_; MUZZLE[0] = v0[0] * c_ + v0[2] * s_; MUZZLE[1] = v0[1]; MUZZLE[2] = v0[2] * c_ - v0[0] * s_;
      w.step(dt, this.seen, AXIS, HAND3, MUZZLE, -bore[2], (gunTaken > 0.5 && taken < 0.5) || v0[1] < -0.35, zoom > 0.4 || level > 0.4, up > 0 && (!s.seat || !!w.floor) && this.stow < 0.3 && mode !== 'dead' && mode !== 'swim' && !(p.unarmed && this.carries > 0.9), s.cars, s.beside, taken > 0.5 ? 0.7 : 9);
      const k = 1 - this.stow; if (k > 0.01 && Math.abs(w.turn) > 0.002) { Clear.tip(gunQ, ax, az, w.turn * k); /* In a dive or a roll the hand belongs to the clip, and the wrist gives way with the gun. */ if (taken > 0.01) Clear.tip(handQ.R, ax, az, w.turn * k * taken); } /* Upright it would stand in his face: then he holds it lower and the muzzle leans out, past his ear. */ const past = k * smooth(0.55, 1.15, Math.asin(clamp(v0[1], -1, 1)) + w.turn) * smooth(0, 0.3, w.turn); if (past > 0.002) { const out = side * past * w.lean(dt, this.seen, HAND3, MUZZLE, -bore[2], side, s.cars, s.beside); Clear.tip(gunQ, az, -ax, OUT * out); gun[0] += ax * ASIDE * out; gun[2] += az * ASIDE * out; gun[1] -= LOWER * past; } if (w.back > 0.002) { const f = Math.hypot(gun[0], gun[2]) || 1; gun[0] -= gun[0] / f * w.back * k; gun[2] -= gun[2] / f * w.back * k; } /* While he aims, the hand under the barrel stays as high as it was: raised with it, it would stand before the crosshair. */ if (w.turn > 0.002) { const p_ = Math.asin(clamp(v0[1], -1, 1)); gun[1] -= FORE * (Math.sin(p_ + w.turn) - Math.sin(p_)) * k * smooth(0.1, 0.5, Math.max(zoom, level)); } const on = k * smooth(0.02, 0.25, Math.abs(w.turn) + w.back); Clear.apart(gun, gunQ, pose.p, B.pelvis, B.head, -bore[2], side, on); if (side > 0) Clear.apart(gun, gunQ, pose.p, B.thighR, B.calfR, -bore[2], side, on, THIGH); else Clear.apart(gun, gunQ, pose.p, B.thighL, B.calfL, -bore[2], side, on, THIGH); }
    this.mountPosition.set(gun); this.mountQuaternion.set(gunQ);

    // ---- what the hands do: hold, load, work the action
    let open = 0, insert = 0, chamber = 0; const look = this.gesture?.kind === 'check' ? smooth(0.1, 0.5, this.gesture.t) * smooth(2.5, 2.0, this.gesture.t) : 0;
    const clock = motion?.load; if (clock) { clock.step(p, dt); clock.moved = true; open = clock.open; insert = clock.insert; chamber = clock.chamber; }
    else if (p.reloading && spec.reload.length) { const [a, b, d] = spec.reload; if (this.reload === 0) this.inserts = spec.perShell ? Math.max(1, Math.min(p.reserve, spec.magazine - p.ammo)) : 1; this.reload += dt * ticks; const end = a.ticks + b.ticks * this.inserts; open = clamp(this.reload / a.ticks); insert = this.reload >= end ? 1 : clamp(((this.reload - a.ticks) % b.ticks) / b.ticks); if (this.reload < a.ticks) insert = 0; chamber = clamp((this.reload - end) / d.ticks); } else this.reload = 0;
    const sockets = SOCKETS[p.weapon], after = this.sinceShot, work = hold.cycle ? Math.sin(Math.PI * clamp((after - 0.11) / Math.min(0.59, 46 / spec.rpm))) : 0, rack = Math.sin(Math.PI * chamber);
    // Gun parts in the gun's frame, moved by recoil and reload tilt.
    const g0 = motion ? motion.quaternion : ONE, gp = motion ? motion.position : ZERO; qmul(q3, 0, gunQ, 0, g0, 0); const inGun = (x: number, y: number, z: number, out: Flat) => { rotate(out, 0, g0, 0, x, y, z); rotate(out, 0, gunQ, 0, out[0] + gp[0], out[1] + gp[1], out[2] + gp[2]); for (let k = 0; k < 3; k++) out[k] += gun[k]; };
    // How far the trigger hand has left the gun for something else. It lets go quickly and comes back a little slower.
    const leaves = ((this.stunt !== null || this.towed) && this.gunOut < 0.5) || ((mode === 'vault' || mode === 'mantle') && !keeps) || mode === 'ladder' || mode === 'dead' || mode === 'swim' || mode === 'revive' || mode === 'dive' || mode === 'roll' || (this.act !== null && !lefty) || this.calm > 0.5; this.bare = ease(this.bare, leaves ? 1 : 0, leaves ? 18 : 11, dt);
    if (this.handOver) this.handFade = 0; this.handFade = Math.min(2, this.handFade + dt / 0.24);
    // The thing off the street is in the free hand, except while the gun needs both. Then it hangs at the belt.
    const swapT = clamp(side * 0.5 + 0.5), spareS: Side = swapT > 0.5 ? 'L' : 'R', needs = p.arming || this.fling < 1 ? 0 : hold.support !== null && (p.aiming || this.sinceShot < 1.2 || p.reloading || runs > 0.5) || this.stunt || this.towed || p.dragging !== undefined || (this.act !== null && !lefty) ? 1 : 0;
    this.bring = ease(this.bring, (p.holding || p.arming) && !needs ? 1 : 0, p.holding ? 9 : 20, dt); this.junk.hand = spareS; this.junk.held = this.bring;
    if (this.haul > 0.01 && s.other) { const o = s.other, dx = o[0] - s.position[0], dz = o[2] - s.position[2], d = Math.hypot(dx, dz) || 1, near = Math.max(0.28, d - 0.50), c_ = Math.cos(this.yaw), s_ = Math.sin(this.yaw), wx = dx / d * near, wz = dz / d * near; this.stunts.collar(rig, spareS, wx * c_ - wz * s_, 0.40 + o[1] - s.position[1], wx * s_ + wz * c_); }
    const swung_ = smooth(0, 1, this.walk?.weight ?? 0) * (1 - zoom), oneHand = hold.support === null || (hold.kind === 'short' && (runs > 0.5 || p.stance === 'downed'));
    // Wheel, bars or reins: where each wrist belongs there, and as much of his back as his arms are too short for.
    for (const S of ['L', 'R'] as const) {
      const o = this.wheel[S]; o[7] = seated ? smooth(0, 1, Math.max(taken, (S === 'R' ? 1 - swapT : swapT) * this.saddle.off)) : 0; if (!seated) continue;
      const h = seated.hands[S === 'L' ? 0 : 1]; qturn(q2, 0, rig.fist[S], rig.forward[S], (S === 'R' ? 1 : -1) * -0.35, 0.9, 0.1, 0, -0.1, -1); o.set(q2, 3); rotate(v1, 0, q2, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); for (let k = 0; k < 3; k++) o[k] = h[k] - v1[k];
    }
    this.toWheel.step(dt, rig, pose, seated ? this.wheel : null);
    for (const S of ['L', 'R'] as const) {
      const main = S === 'R' ? swapT : 1 - swapT, i = B[`hand${S}`], sgn = S === 'R' ? 1 : -1;
      // Trigger hand.
      let mx = sockets.right[0], my = sockets.right[1], mz = sockets.right[2]; const bolt = hold.cycle === 'bolt' ? Math.max(work, rack) : 0; if (bolt > 0) { const e = smooth(0, 0.35, bolt); mx = mix(mx, sockets.port[0] + 0.03, e); my = mix(my, sockets.port[1] - 0.01, e); mz = mix(mz, sockets.port[2] + 0.05 + bolt * 0.06, e); } if (hold.cycle === 'lever') my -= Math.max(work, rack) * 0.055;
      const mainHand = held.main[S], sideX = S === 'R' ? 1 : -1; qmul(q1, 0, q3, 0, mainHand.q, 0); inGun(mainHand.p[0] + (mx - sockets.right[0]) * sideX, mainHand.p[1] + my - sockets.right[1], mainHand.p[2] + mz - sockets.right[2], v0); const ax = v0[0], ay = v0[1], az = v0[2];
      let x = ax, y = ay, z = az, loose = bolt * 0.6, reachIt = 1, fist = 0;
      if (main < 0.999) {
        if (!oneHand) {
          const h = hold.support!, other = held.support![S]; let lx = h[0], ly = h[1], lz = h[2], away = 0; if (look > 0 && hold.load === 'magazine') { const m = sockets.magazine; lx = mix(lx, m[0] - 0.02, look); ly = mix(ly, m[1] - 0.05 - 0.03 * smooth(0.9, 1.2, this.gesture!.t) * smooth(1.7, 1.45, this.gesture!.t), look); lz = mix(lz, m[2] + 0.01, look); away = look * 0.6; } if (hold.cycle === 'pump') lz += 0.089 * Math.max(work, rack);
          if (open > 0 && clock) { const h_ = offHand(p.weapon, clock, reachFor); lx = mix(lx, h_.at[0], h_.reach); ly = mix(ly, h_.at[1], h_.reach); lz = mix(lz, h_.at[2], h_.reach); away = h_.reach * 0.6; }
          else if (open > 0) {
            // Hand to the magazine or port, down with it, back up, then home.
            const reachMag = smooth(0.15, 0.7, open) * smooth(0.75, 0.2, chamber), m = hold.load === 'magazine' || hold.load === 'belt' ? sockets.magazine : sockets.port, removal = open - insert, pouch = hold.load === 'magazine' ? 0 : Math.sin(Math.PI * clamp(1 - insert)) * smooth(0.6, 1, open);
            const drop = hold.load === 'magazine' ? 0.31 * removal * smooth(0.6, 1, open) : 0.2 * pouch; lx = mix(lx, m[0] - 0.02 - (hold.load === 'magazine' ? 0.037 * removal : 0.06 * pouch), reachMag); ly = mix(ly, m[1] - 0.045 - drop, reachMag); lz = mix(lz, m[2] + 0.01 + (hold.load === 'magazine' ? 0.036 * removal : 0.12 * pouch), reachMag); away = reachMag * 0.6;
            if (!hold.cycle && hold.kind !== 'short') { const k = rack * smooth(0, 0.3, chamber); lx = mix(lx, sockets.port[0] - 0.03, k); ly = mix(ly, sockets.port[1] + 0.02, k); lz = mix(lz, sockets.port[2] + 0.06 + 0.05 * k, k); }
          }
          // Everything above moves the hand from where it holds the gun. On its way to the magazine it opens and turns a little.
          qmul(q2, 0, q3, 0, other.q, 0); if (away > 0) { qaxis(q0, 0, 0, 0, 1, sideX * -0.5 * away); qmul(q0, 0, q3, 0, q0, 0); qmul(q2, 0, q0, 0, other.q, 0); }
          inGun(other.p[0] + (lx - h[0]) * -sideX, other.p[1] + ly - h[1], other.p[2] + lz - h[2], v0);
          x = mix(v0[0], ax, main); y = mix(v0[1], ay, main); z = mix(v0[2], az, main); qblend(q1, 0, q2, 0, q1, 0, main); loose = Math.max(loose, away * 0.75 * (1 - main));
        } else {
          // A free arm: elbows bent, swinging against the legs.
          const swing = Math.sin((this.phase + (S === 'L' ? 0.0 : 0.5)) * Math.PI * 2) * this.legs * mix(0.10, 0.26, clamp(speed / 7)); rotate(v0, 0, pose.q, B.chest * 4, sgn * mix(0.25, 0.17, runs), mix(-0.42, -0.24, clamp(this.legs * speed / 5)) + Math.abs(swing) * 0.25, -0.10 + swing * -1 - runs * 0.08);
          qturn(q2, 0, rig.forward[S], rig.fist[S], -sgn * 0.15, mix(-0.9, 0.1, clamp(this.legs * speed / 5)), -0.6, -sgn * 0.2, 0.5, -0.8); x = mix(centre[0] + v0[0], ax, main); y = mix(centre[1] + v0[1], ay, main); z = mix(centre[2] + v0[2], az, main); qblend(q1, 0, q2, 0, q1, 0, main); loose = 1 - main;
        }
      }
      const own = (S === 'L' ? Math.max(taken, low) : lefty ? 0 : Math.max(taken, this.bare) * this.bare) * reachIt;
      if (own > 0.001) { x = mix(x, handP[S][0], own); y = mix(y, handP[S][1], own); z = mix(z, handP[S][2], own); qblend(q1, 0, q1, 0, handQ[S], 0, own); loose = Math.max(loose, own * (S === 'L' || lefty ? 1 : Math.max(this.calm, this.stow))); }
      // The hand that has nothing to hold: a loose fist.
      // Half open while he walks; from a jog on it closes, within a quarter of a second.
      this.closing[S] = ease(this.closing[S], (p.unarmed ? 0.95 : S === 'L' ? 0.95 * Math.max(low, runsFree) : 0) * smooth(1.4, 2.4, speed), 15, dt); fist = Math.max(fist, this.closing[S]);
      // The free hand: up against a blinding light, or steadying a friend across the shoulders.
      const spare = (1 - main) * Math.max(this.dazzle, this.load) * (1 - taken);
      if (spare > 0.01) {
        const l = this.load > this.dazzle, h = l ? B[`upperarm${S}`] * 3 : B.head * 3;
        // Scoop low beside his hip before bringing the forearm round both legs.
        if (l) {
          const take = this.burden ? smooth(0.28, 0.84, this.gather) : 1;
          v0[0] = sgn * mix(0.23, 0.15, take);
          v0[1] = mix(-0.5, -0.25, take);
          v0[2] = mix(0.22, -0.24, take);
        } else rotate(v0, 0, pose.q, B.head * 4, sgn * 0.09, 0.055, -0.17);
        qturn(q2, 0, rig.forward[S], rig.fist[S], l ? -sgn * 0.75 : -sgn * 0.8, l ? 0.1 : 0.12, l ? -0.25 : -0.1, l ? 0.1 : 0.0, l ? 0.9 : 0.55, l ? -0.2 : 0.8); x = mix(x, pose.p[h] + v0[0], spare); y = mix(y, pose.p[h + 1] + v0[1], spare); z = mix(z, pose.p[h + 2] + v0[2], spare); qblend(q1, 0, q1, 0, q2, 0, spare); loose = Math.max(loose, spare); }
      // Waiting: a hand at the strap on his shoulder, or at his cap.
      const fetch = S === 'L' && spareS === 'L' ? this.fetch * (1 - taken) * (1 - s.zoom) : 0;
      if (fetch > 0.001) { const c = this.toCap, pull = Math.sin(this.time * 5) * 0.008 * smooth(0.9, 1, fetch); if (c) { const h = B.head * 3; rotate(v0, 0, pose.q, B.head * 4, -0.125, 0.01 + pull, -0.165); for (let k = 0; k < 3; k++) v0[k] += pose.p[h + k]; rotate(v1, 0, pose.q, B.head * 4, 0.7, 0.7, 0.1); rotate(v2, 0, pose.q, B.head * 4, -0.7, 0.7, 0); } else { const h = B.upperarmL * 3; rotate(v0, 0, pose.q, B.chest * 4, -0.01, -0.12 + pull * 1.5, -0.17); for (let k = 0; k < 3; k++) v0[k] += pose.p[h + k]; rotate(v1, 0, pose.q, B.chest * 4, 0.8, 0.25, 0.2); rotate(v2, 0, pose.q, B.chest * 4, -0.2, 0.95, 0.1); }
        // On its way it goes out in front of him, not through his chest.
        const out = Math.sin(Math.PI * fetch) * 0.09; qturn(q2, 0, rig.forward[S], rig.fist[S], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]); x = mix(x, v0[0], fetch) - out * 0.4; y = mix(y, v0[1], fetch); z = mix(z, v0[2], fetch) - out; qblend(q1, 0, q1, 0, q2, 0, fetch); loose = Math.max(loose, fetch); fist = mix(fist, 0.55, fetch); }
      // Reins, wheel or knee: both hands at ease, and with a pistol up the one that does not shoot.
      const h = this.wheel[S], holds = h[7];
      if (holds > 0.001) { x = mix(x, h[0], holds); y = mix(y, h[1], holds); z = mix(z, h[2], holds); qblend(q1, 0, q1, 0, h, 3, holds); loose = mix(loose, 0, holds); fist = mix(fist, 1, holds); }
      const asks = WISHED; asks.x = x; asks.y = y; asks.z = z; asks.loose = loose; asks.fist = fist; this.shields(S, spareS, s, pose, asks); ({ x, y, z, loose, fist } = asks);
      // On a bed that hits something: the roof of the cab, the rim of the side.
      const clutch = this.deck.on && S === spareS ? this.ride.hand * (1 - taken) : 0;
      if (clutch > 0.001) {
        const r = this.ride, c_ = Math.cos(this.yaw), s_ = Math.sin(this.yaw), dx = r.hold[0] - s.position[0], dz = r.hold[2] - s.position[2], hx = dx * c_ - dz * s_, hz = dx * s_ + dz * c_, arc = Math.sin(Math.PI * clutch) * 0.06; /* The palm down on it, the fingers over the edge. */ const ox = r.side * c_, oz = r.side ? r.side * s_ : -c_, fx = r.side ? ox : s_, fz = r.side ? oz : -c_;
        qturn(q2, 0, rig.forward[S], rig.fist[S], fx, -0.25, fz, fx * -0.25, -1, fz * -0.25); x = mix(x, hx - fx * 0.07, clutch); y = mix(y, r.hold[1] + 0.045, clutch) + arc; z = mix(z, hz - fz * 0.07, clutch); qblend(q1, 0, q1, 0, q2, 0, clutch); loose = Math.max(loose, clutch); fist = mix(fist, 0.45, clutch);
      }
      asks.x = x; asks.y = y; asks.z = z; asks.loose = loose; asks.fist = fist; const cover = this.covers(S, s, pose, asks, (1 - clutch) * (1 - main)); this.fends(S, spareS, s, pose, asks); ({ x, y, z, loose, fist } = asks);
      // On a lip, a pipe or somebody's wrist.
      if (S === spareS && (this.bring > 0.01 || this.fling < 1)) {
        // Carried low beside the leg; behind the ear before a throw.
        const f = this.fling, flies = f < 1 ? 1 - smooth(0.62, 1, f) : 0, c_ = f < 1 ? 1 : this.cock, k = Math.max(this.bring * (lefty ? 0 : 1), flies), swing = Math.sin((this.phase + 0.5) * Math.PI * 2) * this.legs * 0.16; rotate(v0, 0, pose.q, B.chest * 4, sgn * mix(0.27, 0.36, c_), mix(-0.45 + Math.abs(swing) * 0.2, 0.27, c_), mix(-0.13 - swing, 0.13, c_)); qturn(q2, 0, rig.forward[S], rig.fist[S], -sgn * mix(0.1, 0.25, c_), mix(-0.95, 0.9, c_), mix(-0.3, 0.35, c_), mix(0, sgn * 0.6, c_), mix(0.3, 0.2, c_), mix(-1, -0.7, c_));
        // Over the shoulder, out at arm's length, and down across the body.
        if (f < 1) { const t = smooth(0, 0.55, f), u = 1 - t, a = u * u, b = 2 * u * t, c2 = t * t; rotate(v0, 0, pose.q, B.chest * 4, sgn * (0.36 * a + 0.30 * b + 0.02 * c2), 0.27 * a + 0.62 * b - 0.16 * c2, 0.13 * a - 0.42 * b - 0.52 * c2); qturn(q2, 0, rig.forward[S], rig.fist[S], -sgn * 0.3 * t, mix(0.9, -0.75, t), mix(0.35, -0.6, t), sgn * mix(0.6, -0.4, t), 0.3, -0.6); }
        x = mix(x, centre[0] + v0[0], k); y = mix(y, centre[1] + v0[1], k); z = mix(z, centre[2] + v0[2], k); qblend(q1, 0, q1, 0, q2, 0, k); loose = Math.max(loose, k); fist = mix(fist, f < 1 ? 0.1 : 0.62, k);
      }
      const own_ = this.stunt || this.towed || this.vaults.on || this.reachOut > 0.01 || (S === spareS && this.haul > 0.01) ? this.stunts.hands[S] : null, on = own_ ? (this.stunt || this.towed || this.vaults.on ? own_.on : Math.max(this.reachOut, S === spareS ? this.haul : 0)) : 0; if (own_ && on > 0) { x = mix(x, own_.p[0], on); y = mix(y, own_.p[1], on); z = mix(z, own_.p[2], on); qblend(q1, 0, q1, 0, own_.q, 0, on); loose = Math.max(loose, on); fist = mix(fist, own_.fist, on); }
      const wall = this.wall, laid = wall.k > 0.001 && wall.S === S ? smooth(0, 1, wall.k) : 0;
      if (laid) {
        // The palm on the wall, the fingers up and ahead, the wrist a hand's length behind them; on its way it swings out in front of him.
        const c_ = Math.cos(this.yaw), s_ = Math.sin(this.yaw), W_ = (a: ArrayLike<number>, o: Flat) => { o[0] = a[0] * c_ - a[2] * s_; o[1] = a[1]; o[2] = a[0] * s_ + a[2] * c_; }; W_(wall.normal, N3); W_(wall.way, U3); PAIR1[0] = wall.at[0] - s.position[0]; PAIR1[1] = wall.at[1] - s.position[1]; PAIR1[2] = wall.at[2] - s.position[2]; W_(PAIR1, P3);
        const fx = U3[0] * 0.68, fy = 0.73, fz = U3[2] * 0.68, tx = (N3[1] * fz - N3[2] * fy) * -sgn, ty = (N3[2] * fx - N3[0] * fz) * -sgn, tz = (N3[0] * fy - N3[1] * fx) * -sgn, arc = Math.sin(Math.PI * laid) * 0.05;
        qturn(q2, 0, rig.forward[S], rig.fist[S], fx - N3[0] * 0.12, fy - N3[1] * 0.12, fz - N3[2] * 0.12, tx, ty, tz); qblend(q1, 0, q1, 0, q2, 0, laid);
        x = mix(x, P3[0] - fx * 0.1 + N3[0] * 0.035, laid) + (N3[0] + U3[0]) * arc; y = mix(y, P3[1] - fy * 0.1, laid); z = mix(z, P3[2] - fz * 0.1 + N3[2] * 0.035, laid) + (N3[2] + U3[2]) * arc; loose = Math.max(loose, laid); /* An open palm belongs to a wall. On its way there and home it is a loose hand like any other. */ fist = mix(fist, 0, smooth(0.8, 1, wall.k));
      }
      // Hands go from one hold to the next on a way of their own, from where they were drawn last.
      const off = this.handOff[S], now = this.handWas[S];
      if (this.handOver) { off[0] = now[0] - x; off[1] = now[1] - y; off[2] = now[2] - z; for (let k = 3; k < 7; k++) off[k] = now[k]; }
      // The hand that keeps the gun goes where the gun goes: that comes over smoothly itself.
      /* The one that lets go of the lip while a friend has him by the other wrist takes twice as long: it gives up, it does not snatch. */ const over = S === 'R' && mode === 'held' ? 2 : 1; if (this.handFade < over && !(main > 0.5 && this.overs > 0 && this.bare < 0.02)) { const k = 1 - smooth(0, 1, this.handFade / over); x += off[0] * k; y += off[1] * k; z += off[2] * k; qblend(q1, 0, q1, 0, off, 3, k); }
      if (this.vaults.on) y += this.vaults.wrist(x, y, z);
      // Sliding down a ladder he has a rail in each hand.
      if (this.rails > 0.01) { x = mix(x, sgn * 0.34, this.rails); z = mix(z, -0.37, this.rails); fist = mix(fist, 0.75, this.rails); }
      now[0] = x; now[1] = y; now[2] = z; now.set(q1, 3);
      // The shoulder blade follows a far reach.
      const cl = B[`clav${S}`], ua = B[`upperarm${S}`]; let rx = x - pose.p[ua * 3], ry = y - pose.p[ua * 3 + 1], rz = z - pose.p[ua * 3 + 2]; const far = Math.hypot(rx, ry, rz), k = smooth(0.32, 0.56, far) * 0.055 + 0.01; rx /= far; ry /= far; rz /= far;
      let cx = pose.p[ua * 3] - pose.p[cl * 3], cyy = pose.p[ua * 3 + 1] - pose.p[cl * 3 + 1], cz = pose.p[ua * 3 + 2] - pose.p[cl * 3 + 2]; const from_ = [cx, cyy, cz]; cyy -= this.breath * (0.007 * this.rest * (1 - this.legs) + 0.036 * this.puffs); cyy += this.shock.shrug; if (motion?.body && main > 0.01) { rotate(v0, 0, aimQ, 0, 0, 0, motion.body.shoulder * main); cx += v0[0]; cyy += v0[1]; cz += v0[2]; } PAIR0[0] = from_[0]; PAIR0[1] = from_[1]; PAIR0[2] = from_[2]; qturn(q2, 0, PAIR0, UP, cx + rx * k, cyy + ry * k, cz + rz * k, 0, 1, 0); qmul(q2, 0, q2, 0, pose.q, cl * 4); rig.place(pose, cl, q2, 0); rig.joint(pose, cl); rig.joint(pose, ua);
      // Elbows hang down and out; the trigger elbow lifts a little when aiming a long gun.
      const flare = main * zoom * (hold.kind === 'long' ? 0.35 : 0.1); rotate(v0, 0, pose.q, B.chest * 4, sgn * (0.42 - 0.2 * swung_ + flare), -0.85 + flare * 0.8, 0.28); const bent = Math.hypot(elbow[S][0], elbow[S][1], elbow[S][2]); /* The arm with the rifle too: its hand alone does not say where the elbow is, and it hung straight down between two swings. */ const led = S === 'R' && !lefty && !small ? Math.max(own, low * runsFree * (1 - this.bare)) : own; if (led > 0.001 && bent > 0.004) for (let k = 0; k < 3; k++) v0[k] = mix(v0[k], elbow[S][k] / bent, led); if (own_ && on > 0) for (let k = 0; k < 3; k++) v0[k] = mix(v0[k], own_.pole[k], on); if (laid) { const into = mix(-0.35, 0.55, smooth(0.35, 0.6, wall.out)); v0[0] = mix(v0[0], -N3[0] * into - U3[0] * 0.5, laid); v0[1] = mix(v0[1], -0.8, laid); v0[2] = mix(v0[2], -N3[2] * into - U3[2] * 0.5, laid); } if (cover > 0.001 && !laid && !own_) {
        v0[0] = mix(v0[0], sgn * 0.43, cover); v0[1] = mix(v0[1], -0.68, cover); v0[2] = mix(v0[2], -0.7, cover);
      }
      if (this.walk || newGait.on) this.steady(S, dt, x - pose.p[ua * 3], y - pose.p[ua * 3 + 1], z - pose.p[ua * 3 + 2]); rig.reach(pose, ua, B[`forearm${S}`], i, 'arm', S, x, y, z, v0[0], v0[1], v0[2]);
      rig.place(pose, i, q1, 0); rig.joint(pose, i);
      // The turn of the wrist is shared with the forearm.
      const f = B[`forearm${S}`], ax_ = rig.bone[`fore${S}`]; qinvmul(q2, 0, pose.q, f * 4, q1, 0); const d = q2[0] * ax_[0] + q2[1] * ax_[1] + q2[2] * ax_[2], n = Math.hypot(d, q2[3]) || 1, sign = q2[3] < 0 ? -1 : 1; let half = 2 * Math.atan2((d * sign) / n, (q2[3] * sign) / n) * 0.75; half = clamp(half, -1.6, 1.6); qaxis(pose.local, B[`twist${S}`] * 4, ax_[0], ax_[1], ax_[2], half);
      this.fingers(S, p.weapon, main, loose, fist, main > 0.5 ? (this.sinceShot < 0.1 ? 1 : zoom > 0.5 || this.sinceShot < 1 ? 0.8 : 0) : 0, own * onGround(pose.p[i * 3 + 1], q1, rig, S), Math.max(own_ ? own_.wall * on : 0, laid), main < 0.5 && clock ? carries(p.weapon, clock) : 0);
      // The top of the upper arm swings with it but does not twist.
      const up = rig.bone[`upper${S}`], r = B[`rootarm${S}`] * 4; const w0 = pose.local[ua * 4] * up[0] + pose.local[ua * 4 + 1] * up[1] + pose.local[ua * 4 + 2] * up[2], a0 = 2 * Math.atan2(w0, pose.local[ua * 4 + 3]); qaxis(q0, 0, up[0], up[1], up[2], -a0); qmul(pose.local, r, pose.local, ua * 4, q0, 0);
    }
    this.handOver = false;
  }

  /** What a hand that is free of the gun does in danger. Asked by both bodies, the older gait's and the recorded one; the turn of the palm is in `q1`, where the hand was goes in with `r` and where it has to be comes out. */
  private shields(S: 'L' | 'R', spareS: 'L' | 'R', s: Shown, pose: Pose, r: typeof WISHED) {
    const { rig } = this;
    // In danger: the forearm before his face, over his head, or thrown out for balance.
    const fears = this.peril, guard = S === 'L' && spareS === 'L' ? Math.max(fears.arm, fears.fling) * (1 - s.zoom) * (1 - this.full) : 0;
    if (guard > 0.001) {
      const o = fears.arm ? fears.over : 0, h = B.head * 3, side = clamp(-fears.away * 2.2, -1, 1), arc = Math.sin(Math.PI * Math.min(1, guard)) * 0.07;
      if (fears.arm) { rotate(v0, 0, pose.q, B.chest * 4, mix(-0.03 - 0.1 * Math.max(0, side), -0.07, o), mix(0.11, 0.17, o), mix(-0.25, -0.1, o)); for (let k = 0; k < 3; k++) v0[k] += pose.p[h + k]; rotate(v1, 0, pose.q, B.chest * 4, mix(0.75, 0.6, o), mix(0.62, 0.5, o), mix(-0.1, 0.35, o)); rotate(v2, 0, pose.q, B.chest * 4, mix(-0.1, -0.5, o), mix(0.2, 0.75, o), mix(1, 0.3, o)); }
      else { rotate(v0, 0, pose.q, B.chest * 4, -0.46, -0.16, -0.2); const u = B.upperarmL * 3; for (let k = 0; k < 3; k++) v0[k] += pose.p[u + k]; rotate(v1, 0, pose.q, B.chest * 4, -0.85, 0.1, -0.45); rotate(v2, 0, pose.q, B.chest * 4, 0.1, 0.95, 0.1); }
      qturn(q2, 0, rig.forward[S], rig.fist[S], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]); r.x = mix(r.x, v0[0], guard) - arc; r.y = mix(r.y, v0[1], guard); r.z = mix(r.z, v0[2], guard) - arc; qblend(q1, 0, q1, 0, q2, 0, guard); r.loose = Math.max(r.loose, guard); r.fist = mix(r.fist, 0.15, guard);
    }
  }
  private covers(S: 'L' | 'R', s: Shown, pose: Pose, r: typeof WISHED, free: number): number {
    const { rig } = this, p = s.state, sgn = S === 'L' ? -1 : 1;
    // Free forearm crosses the eyes. On a jolt the hand goes out first,
    // then finds the rail if the shoulder can reach it.
    const response = this.reaction, cover = Math.max(response.guard, response.spread, response.rail) *
      free * (1 - s.zoom) * smooth(0.03, 0.24, this.sinceShot);
    if (cover > 0.001 && !p.reloading && !p.arming && !p.carrying && p.dragging === undefined) {
      const balance = response.spread > response.guard, joint = (balance ? B[`upperarm${S}`] : B.head) * 3;
      rotate(v0, 0, pose.q, B.chest * 4, sgn * (balance ? 0.32 : -0.055), balance ? -0.23 : 0.09, balance ? -0.2 : -0.19);
      const rail = S === 'L' ? response.rail : 0;
      for (let k = 0; k < 3; k++) v0[k] = mix(pose.p[joint + k] + v0[k], response.hand[k], rail);
      r.x = mix(r.x, v0[0], cover) + sgn * Math.sin(cover * Math.PI) * 0.035;
      r.y = mix(r.y, v0[1], cover); r.z = mix(r.z, v0[2], cover);
      qturn(q2, 0, rig.forward[S], rig.fist[S], balance ? sgn * 0.6 : -sgn * 0.78, balance ? -0.2 : 0.58, -0.35, 0, balance ? -1 : 0.2, 1);
      qblend(q1, 0, q1, 0, q2, 0, cover);
      r.loose = Math.max(r.loose, cover); r.fist = mix(r.fist, 0.17 + rail * 0.46, cover);
    }
    return cover;
  }
  private fends(S: 'L' | 'R', spareS: 'L' | 'R', s: Shown, pose: Pose, r: typeof WISHED) {
    // Under a blow: where the hand of the man was who did it.
    const wards = S === 'L' && spareS === 'L' ? this.yielded.arm * (1 - s.zoom) * (1 - this.full) : 0;
    if (wards > 0.001) { const u = B.upperarmL * 3, h = this.yielded.hand; rotate(v0, 0, pose.q, B.chest * 4, h[0], h[1], h[2]); qmul(q2, 0, pose.q, B.chest * 4, this.yielded.palm, 0); r.x = mix(r.x, pose.p[u] + v0[0], wards); r.y = mix(r.y, pose.p[u + 1] + v0[1], wards); r.z = mix(r.z, pose.p[u + 2] + v0[2], wards); qblend(q1, 0, q1, 0, q2, 0, wards); r.loose = Math.max(r.loose, wards); r.fist = mix(r.fist, 0.3, wards); }
  }
  /**
   * The hand that does not shoot leaves the gun for what it is needed for, on the body the game draws, after the gun has been given to both hands. This is the one place for it:
   * whoever wants a hand somewhere adds it here. Until 31 December 2026 only the older gait asked, so nobody covered his face or took hold of a rail.
   */
  reaches(dt: number, s: Shown, world: World | null, pose: Pose) {
    const { rig } = this, p = s.state, S = s.shoulder === 1 ? 'L' as const : 'R' as const, c = Math.cos(this.yaw), n = Math.sin(this.yaw), i = B[`hand${S}`], f = i - 1, ua = i - 2, r = WISHED, o = i * 3;
    this.drop.impact = 0; this.drop.step(dt, s, world, this.yaw, !this.deck.on && !this.towed && !s.recovering);
    /* Here and not earlier: only now it is known where he is turned to in this picture, and both hands go with the tray. */ this.tray.step(dt, s, pose, this.yaw, world); if (p.holding === 'tray') { this.own?.hands(dt, s); return; }
    if (p.floored || p.reloading || p.holding || p.carrying || p.arming) return;
    r.x = pose.p[o]; r.y = pose.p[o + 1]; r.z = pose.p[o + 2]; r.loose = r.fist = 0; q1.set(pose.q.subarray(i * 4, i * 4 + 4));
    const px = pose.p[f * 3] - (pose.p[ua * 3] + r.x) / 2, py = pose.p[f * 3 + 1] - (pose.p[ua * 3 + 1] + r.y) / 2, pz = pose.p[f * 3 + 2] - (pose.p[ua * 3 + 2] + r.z) / 2;
    this.shields(S, S, s, pose, r); const cover = this.covers(S, s, pose, r, 1); this.fends(S, S, s, pose, r);
    if (r.loose > 0.001) {
      const sgn = S === 'L' ? -1 : 1, l = Math.hypot(px, py, pz) || 1, k = cover;
      rig.reach(pose, ua, f, i, 'arm', S, r.x, r.y, r.z, mix(px / l, sgn * 0.43, k), mix(py / l, -0.68, k), mix(pz / l, -0.7, k)); rig.place(pose, i, q1, 0); rig.joint(pose, i);
      for (let j = 0; j < 15; j++) { const b = FINGERS[S][j] * 4; q2.fill(0); q2[3] = 1; rest(rig, S, j, q2, 1, r.fist, 0, 0); qblend(pose.local, b, pose.local, b, q2, 0, r.loose); }
    }
    if (S === 'L' && !s.uses) this.drop.holds(rig, pose, s, world, c, n, this.handWas);
    this.own?.hands(dt, s);
  }

  /** Where the gun hangs behind the movement of the chest, metres in the body frame: right, up, back. Heavy ones come later and go further. */
  private closing = { L: 0, R: 0 }; private hang = new Float32Array(3); private hangV = new Float32Array(3);
  private weigh(dt: number, beat: number) {
    if (!this.walk) return; const a = this.chestA, c = Math.cos(this.yaw), s = Math.sin(this.yaw), h = Math.min(dt, 1 / 30), k = (2 * Math.PI * beat) ** 2, pull = [clamp(a[0] * c - a[2] * s, -20, 20), clamp(a[1], -20, 20), clamp(a[0] * s + a[2] * c, -20, 20)];
    for (let i = 0; i < 3; i++) { this.hangV[i] += (-this.hang[i] * k - this.hangV[i] * 2 * 0.42 * 2 * Math.PI * beat - pull[i] * 0.85) * h; this.hang[i] = clamp(this.hang[i] + this.hangV[i] * h, -0.045, 0.045); }
  }

  /**
   * At ease: long guns hang in the right hand beside the leg, the other arm swings free. 3 s after the last aim, shot or blow, and only while
   * nobody dangerous is near. The gun comes up at once: the shot is never late, only the picture of the arm.
   */
  private carries = 0; private quiet = 0; private lifts = 0; private strolls = 1;
  /** A gun that hangs in the hand points forwards and to the ground, whatever the wrist of the take does, and swings with the arm a little. */
  private hangs(Q: Flat, much: number, hold: Hold) { const long = hold.kind === 'long' || hold.kind === 'pole', d = long ? this.dash : 0; rotate(v1, 0, this.pose.q, B.chest * 4, 0, 0, -1); const chest = Math.atan2(-v1[0], -v1[2]); rotate(v1, 0, Q, 0, 0, 0, -1); const yaw = Math.atan2(-v1[0], -v1[2]), up = Math.asin(clamp(v1[1], -1, 1)); qeuler(q0, 0, clamp(yaw, -0.5, 0.5) * 0.35 * (1 - d) - 0.06 + d * (chest * 0.75 + 0.14) + this.hang[0] * (1 + d * 2), clamp(up, -1.2, 0.6) * 0.3 * (1 - d) - (long ? mix(0.62, 0.52, d) : 0.95) + this.hang[1] * 3, 0.12); qblend(Q, 0, Q, 0, q0, 0, 0.85 * much); }
  /**
   * An arm that runs: elbow at about a right angle, the hand passes the hip and comes up to the chest, the upper arm no further out than 30
   * degrees, each against the leg of its side. Written over the hands of the take, because a man in a studio hardly uses his.
   */
  private tilt = new Float32Array(2); private inBend = 0; /** 0 to 1: somebody stands so near that the barrel has to go up. */ private tight = 0;
  private pump(S: Side, much: number, speed: number, swings = 1, beside = 0) {
    const { rig, pose } = this, sgn = S === 'R' ? 1 : -1, l1 = rig.length[`upper${S}`], l2 = rig.length[`fore${S}`], beat = this.pumps * sgn, held = (this.walk?.brake ?? 0) * (beside ? smooth(0.8, 3.6, speed) : smooth(0.2, 1.4, speed)), /* In a bend his chest is turned to the lens and a hand that swings high looks like a greeting: it stays low. */ bends = this.inBend * (1 - this.dash), a = mix(mix(mix(-0.12, -0.7, this.dash), mix(0.12, -0.6, this.dash), beside) + beat * swings * (1 + (this.walk?.treads ?? 0) * (1 - this.dash) * 0.45) * (1 - (beat > 0 ? 0.55 : 0.2) * bends) * mix(0.62, mix(1, beside ? 2.5 : 0.85, this.dash), clamp((speed - 3) / 3)) * this.alive, beside ? 0.05 : 0.42, held * 0.5), o = B[`upperarm${S}`] * 3, c = Math.cos(a), n = Math.sin(a);
    // Forwards is -z. In a sprint the elbow goes out as it goes back and the hand comes in front of the chest: only that is seen from behind.
    // The upper arm swings about the shoulder, the forearm stands on it and closes a little in front.
    // Sprinting the arms work behind him: the elbow goes back past the pack and hardly comes before the ribs, and the hand hangs under it (RDR2 from behind, elbows up and down 50 and 39 % of the trunk; he 43 and 36).
    // `beside`: it carries a long gun past the hip. In front of the belly nobody behind him would see that he has one.
    const w = mix(mix(mix(0.42 - 0.08 * n, 0.36 - 0.08 * n, this.dash), mix(0.4 - 0.1 * n, 0.42 - 0.1 * n, this.dash), beside), beside ? 0.5 : 0.8, held * (beside ? 0.8 : 1)), h_ = Math.sqrt(1 - w * w), ux = sgn * w, uy = -c * h_, uz = -n * h_, e = mix(0.12 - 0.27 * this.dash - 0.38 * bends + 0.3 * Math.max(0, n) * (1 - bends) + 0.1 * Math.max(0, -n) * this.dash, -0.85 + OPENS[0] * Math.max(0, n) + mix(OPENS[1], 0.3, this.dash) * Math.max(0, -n), beside), fx = sgn * mix(-0.16 - 0.3 * Math.max(0, n) + 0.06 * Math.max(0, -n) * this.dash, 0.1 - 0.1 * Math.max(0, -n) * this.dash, beside), fy = n * Math.cos(e) + c * Math.sin(e), fz = -c * Math.cos(e) + n * Math.sin(e), l = Math.hypot(fx, fy, fz), P = handP[S], E = elbow[S], x = ux * l1 + (fx / l) * l2, y = uy * l1 + (fy / l) * l2, z = uz * l1 + (fz / l) * l2;
    P[0] = mix(P[0], pose.p[o] + x, much); P[1] = mix(P[1], pose.p[o + 1] + y, much); P[2] = mix(P[2], pose.p[o + 2] + z, much); E[0] = mix(E[0], ux * l1 - x / 2, much); E[1] = mix(E[1], uy * l1 - y / 2, much); E[2] = mix(E[2], uz * l1 - z / 2, much);
    qturn(q2, 0, rig.forward[S], rig.fist[S], fx / l, fy / l, fz / l, -ux * 0.4, -uy, -uz); qblend(handQ[S], 0, handQ[S], 0, q2, 0, much);
  }

  /**
   * From 5 metres a second a long gun goes into the right hand and the left arm runs, in danger too: that is what tells a sprint from a jog from
   * behind. Whoever aims, shoots or reloads has both hands back as quickly as from the carry at ease.
   */
  private dash = 0; private dashes = false; /** Metres the hand with the rifle was over his hips in the picture before. */ private slung = NaN;
  /** Metres, in the world: the ground as his hips take it, over kerbs, stairs and blocks. They begin down before the game's own height falls and rise after it has jumped. A lens that keeps to this sees no hop. NaN while he does not walk. */
  get floor() { if (this.mover?.active) return this.mover.floor; const w = this.walk; return w?.on && w.weight > 0.5 ? w.strides.rides : NaN; }
  /** He leans on what stopped him: the left hand is free for it, see Touch in stage/film. In a door frame it goes there only if it holds nothing. */
  get leans(): '' | 'along' | 'held' | 'frame' { return this.walk?.against === 'held' && this.wall.k < 0.05 ? 'held' : ''; }
  /** Over an edge the gun stays in the other hand: how much of that, whether it was so in the last picture, where the gun was as it began and where it was drawn last. */ private overs = 0; private overWas = false; private readonly keptAt = new Float32Array(3); private readonly keptTurn = new Float32Array(4); private readonly slungAt = new Float32Array(3); private readonly slungTurn = Float32Array.of(0, 0, 0, 1);
  private wasAt = 0; private brace = 0; private pumps = 1; /** How much the arms run. A wall takes his speed in one step, and the arms not. */ private frees = 0;
  /** Beside a wall and in a door the near hand leaves the gun: the left one always, the right one only while the left one can hold a long gun alone. */
  private passes(dt: number, s: Shown, mode: string, world: World | null) {
    const p = s.state, w = this.walk, may = !!w && w.on && w.weight > 0.5 && w.brake < 0.3 && w.against !== 'held' && mode === 'ground' && !p.aiming && !p.reloading && s.zoom < 0.05 && this.sinceShot > 1.5 && this.act === null && !p.arming && !p.carrying && !p.holding && p.dragging === undefined && !p.netTicks && this.swap >= 1 && p.stance === 'stand' && HOLDS[p.weapon].kind !== 'heavy' && s.seat === null && s.shoulder === 1;
    // The floor may give way under him for one step of the simulation, in a crack or on a stair. His hand on the wall does not.
    if (!w) return; const c = B.upperarmL * 3, since = this.wasAt - s.position[1]; this.wasAt = s.position[1]; // The shoulders are those of the last picture.
    const rides = w.on && !Number.isNaN(w.strides.rides) ? w.strides.rides - s.position[1] : 0, high = rides + clamp((this.pose.p[c + 1] + this.pose.p[B.upperarmR * 3 + 1]) / 2 + (Math.abs(since) < 0.5 ? since : 0) - 0.13 - rides, 0.9, 1.35);
    this.wall.step(dt, s.position, this.vx, this.vz, high, world?.blocked ? (x, y, z, r, h) => world.blocked(x, y, z, r, h) || atTrim(world, x, y, z, r, h) : undefined, may, may && (!!p.unarmed || (HOLDS[p.weapon].kind === 'long' && this.dash < 0.1 && this.carries * this.strolls < 0.3)), w.against === 'along', may && HOLDS[p.weapon].kind === 'long' && this.dash < 0.1, world && 'boxes' in world ? (x, y, z) => bare(world, x, y, z) : undefined);
    this.glances = ease(this.glances, this.wall.looks(w.door), 14, dt); this.ducks = ease(this.ducks, w.frame ? 0.09 : 0, 12, dt);
  }
  private relax(dt: number, s: Shown, mode: string) {
    { const p = s.state, near = ((this.walk?.against === 'held' && this.pace < 2.6) || (this.wall.S === 'L' && this.wall.state !== 'free' && this.wall.state !== 'back')) && mode === 'ground' && !p.aiming && !p.reloading && this.sinceShot > 0.7 && this.act === null && !p.arming && !p.carrying && p.dragging === undefined && p.stance === 'stand' && HOLDS[p.weapon].kind !== 'heavy' && s.seat === null; this.brace = ease(this.brace, near ? 1 : 0, near ? (this.wall.k > 0 ? 14 : 7) : p.aiming || this.sinceShot < 0.2 ? 20 : 8, dt); }
    { const p = s.state, may = this.walk && this.walk.weight > 0.3 && mode === 'ground' && !p.aiming && !p.reloading && s.zoom < 0.05 && this.sinceShot > 0.7 && !p.arming && p.dragging === undefined && !p.carrying && !p.netTicks && this.swap >= 1 && this.act === null && this.handsFull < 0.3 && p.stance === 'stand' && HOLDS[p.weapon].kind !== 'heavy' && s.seat === null; this.dashes = !!may && this.pace > (this.dashes ? (this.walk!.brake > 0.2 ? 2.3 : 4.3) : 5); this.dash = ease(this.dash, this.dashes ? 1 : 0, this.dashes ? 7 : p.aiming || this.sinceShot < 0.2 ? 20 : 8, dt); }
    const p = s.state, busy = !this.walk || p.aiming || p.reloading || s.zoom > 0.05 || this.sinceShot < 3 || this.hurt > 0.05 || !!p.arming || p.dragging !== undefined || !!p.carrying || !!p.netTicks || this.swap < 1 || this.act !== null || !s.safe || mode !== 'ground' || p.stance !== 'stand' || HOLDS[p.weapon].kind === 'heavy' || s.seat !== null;
    this.quiet = busy ? 0 : this.quiet + dt; this.lifts = busy ? this.lifts + dt : 0; const on = this.quiet > (p.motion?.wish ? 0.4 : 3) + (this.sinceShot < 9 ? 1.5 : 0); this.carries = ease(this.carries, on ? 1 : 0, on ? 4.5 : mix(7, 22, smooth(0, 0.1, this.lifts)), dt);
    // As long as nobody dangerous is near he jogs as he walks. Only the wall on his right asks for that hand, and the left one takes the gun first.
    this.strolls = ease(this.strolls, this.wall.asksR ? 0 : 1, this.wall.asksR ? 15 : 4, dt);
  }

  /**
   * Which way the elbow points (v0) comes from a clip, from the gun or from a hold, and on the way from one to the other it can tip over in a
   * single picture. An elbow swings round the line from shoulder to hand no faster than 22 radians a second. The hand is where it was asked for.
   */
  private elbowWas = { L: new Float32Array(3), R: new Float32Array(3) };
  private steady(S: Side, dt: number, ax: number, ay: number, az: number) {
    const was = this.elbowWas[S], l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    const flat = (v: Flat) => { const k = v[0] * ax + v[1] * ay + v[2] * az, x = v[0] - k * ax, y = v[1] - k * ay, z = v[2] - k * az, n = Math.hypot(x, y, z); if (n < 0.02) return false; v[0] = x / n; v[1] = y / n; v[2] = z / n; return true; };
    const old = flat(was), now = flat(v0); if (!now) { if (old) v0.set(was); return; }
    if (old) {
      const most = 22 * dt, cos = clamp(was[0] * v0[0] + was[1] * v0[1] + was[2] * v0[2], -1, 1);
      if (Math.acos(cos) > most) { const cx = was[1] * v0[2] - was[2] * v0[1], cy = was[2] * v0[0] - was[0] * v0[2], cz = was[0] * v0[1] - was[1] * v0[0], side = cx * ax + cy * ay + cz * az < 0 ? -1 : 1, c = Math.cos(most), n = Math.sin(most) * side; v0[0] = was[0] * c + (ay * was[2] - az * was[1]) * n; v0[1] = was[1] * c + (az * was[0] - ax * was[2]) * n; v0[2] = was[2] * c + (ax * was[1] - ay * was[0]) * n; }
    }
    was.set(v0);
  }

  /** Fingers from the solved grips, opened by `loose`, with the forefinger between the frame and the trigger. */
  private fingers(S: Side, weapon: PlayerState['weapon'], main: number, loose: number, fist: number, press: number, ground: number, wall: number, load: number) {
    const { rig, pose } = this, g = rig.grips[weapon], a = g.main[S].fingers, b = g.support?.[S].fingers, bones = FINGERS[S];
    for (let i = 0; i < 15; i++) {
      const o = i * 4, bone = bones[i] * 4;
      if (b && main < 0.999) qblend(q0, 0, b, o, a, o, main); else q0.set(a.subarray(o, o + 4));
      if (g.trigger && i < 3 && press > 0.01) qblend(q0, 0, q0, 0, g.trigger[S], o, press * main);
      // A hand that holds nothing has a shape of its own, see hands.ts.
      const open = Math.max(loose, fist, b || main > 0.5 ? 0 : 1); if (open > 0.01) rest(rig, S, i, q0, open, fist, ground, wall);
      if (load > 0.01) clasp(rig, S, i, q0, weapon, load);
      pose.local.set(q0, bone);
    }
  }

  /** The mount in world space, for the combat module. */
  /** On a floor that drives: is there room for him between its boards? */
  private roomy(x: number, z: number) { const w = this.deck.walls; return x - w[0] > 0.24 && w[1] - x > 0.24 && z - w[2] > 0.24 && w[3] - z > 0.24; }
  /** On the bed of a truck no shoe goes through the boards or the tailgate: heel and tip stay inside, whoever put the foot there, and the knee gives. */
  private fence(s: Shown, cy: number, sy: number) {
    const { rig, pose } = this, { p } = pose, w = this.deck.walls, X = (x: number, z: number) => s.position[0] + x * cy + z * sy, Z = (x: number, z: number) => s.position[2] - x * sy + z * cy, gap = (low: number, high: number, a: number, b: number) => (high > b - SHOE[2] ? b - SHOE[2] - high : low < a + SHOE[2] ? a + SHOE[2] - low : 0);
    for (const S of ['L', 'R'] as const) {
      const hip = B[`thigh${S}`], foot = hip + 2, toe = hip + 3, h = hip * 3, k = h + 3, f = h + 6, t = h + 9, fx = p[t] - p[f], fz = p[t + 2] - p[f + 2], l = Math.max(0.1, Math.hypot(fx, fz)), ux = fx / l, uz = fz / l, ax = p[f] - ux * SHOE[0], az = p[f + 2] - uz * SHOE[0], bx = p[t] + ux * SHOE[1], bz = p[t + 2] + uz * SHOE[1];
      const x0 = X(ax, az), x1 = X(bx, bz), z0 = Z(ax, az), z1 = Z(bx, bz), dx = gap(Math.min(x0, x1), Math.max(x0, x1), w[0], w[1]), dz = gap(Math.min(z0, z1), Math.max(z0, z1), w[2], w[3]); if (!dx && !dz) continue;
      q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); const kx = p[k] - (p[h] + p[f]) / 2, ky = p[k + 1] - (p[h + 1] + p[f + 1]) / 2, kz = p[k + 2] - (p[h + 2] + p[f + 2]) / 2 - 0.03;
      rig.reach(pose, hip, hip + 1, foot, 'leg', S, p[f] + dx * cy - dz * sy, p[f + 1], p[f + 2] + dx * sy + dz * cy, kx, ky, kz); rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
  }
  /** Thrown on his knee: it goes to the floor, the heel comes up and the ball of the foot stays where it is. */
  private kneels() {
    const k = this.ride.knee; if (k < 0.01) return; const { rig, pose } = this, { p } = pose, S = this.ride.kneels ? 'R' : 'L', hip = B[`thigh${S}`], foot = hip + 2, toe = hip + 3, f = foot * 3, t = toe * 3, h = hip * 3;
    q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); const x = p[t], y = p[t + 1], z = p[t + 2]; rotate(v0, 0, pose.q, B.pelvis * 4, 1, 0, 0); const l = Math.hypot(v0[0], v0[2]) || 1; qaxis(q0, 0, v0[0] / l, 0, v0[2] / l, -HEEL * k); qmul(q1, 0, q0, 0, pose.q, foot * 4);
    rotate(v1, 0, q0, 0, p[f] - x, p[f + 1] - y, p[f + 2] - z); const ax = x + v1[0], ay = y + v1[1], az = z + v1[2], kx = p[h + 3] - (p[h] + p[f]) / 2, kz = p[h + 5] - (p[h + 2] + p[f + 2]) / 2, m = Math.hypot(kx, kz) || 1; const bends = (down: number) => rig.reach(pose, hip, hip + 1, foot, 'leg', S, ax, ay, az, kx / m, down, kz / m);
    bends(-3 * k); if (p[h + 4] < KNEECAP) { let low = -3 * k, high = 2; for (let i = 0; i < 7; i++) { const mid = (low + high) / 2; bends(mid); if (p[h + 4] < KNEECAP) low = mid; else high = mid; } bends(high); }
    rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.joint(pose, toe); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
  }
  /** A knee that comes to the wall of the cab or to a side goes aside along it, outwards if both ways are open. */
  private shins(s: Shown, cy: number, sy: number) {
    const w = this.deck.walls, [x, , z] = s.position; if (w[2] > -9) this.aside(z - w[2] - KNEECAP, -sy, cy, 0.56); if (w[0] > -9) this.aside(x - w[0] - KNEECAP, cy, sy, RIM[0] + KNEECAP); if (w[1] < 9) this.aside(w[1] - x - KNEECAP, -cy, -sy, RIM[0] + KNEECAP);
  }
  /** One wall: `base` metres he stands from it, `gx gz` the way away from it as he sees it, `high` metres it goes up. */
  private aside(base: number, gx: number, gz: number, high: number) {
    const { rig, pose } = this, { p } = pose;
    for (const S of ['L', 'R'] as const) {
      const hip = B[`thigh${S}`], h = hip * 3, k = h + 3, f = h + 6; if (base + p[k] * gx + p[k + 2] * gz >= 0 || p[k + 1] > high) continue;
      const ux = p[f] - p[h], uy = p[f + 1] - p[h + 1], uz = p[f + 2] - p[h + 2], l = ux * ux + uy * uy + uz * uz, t = ((p[k] - p[h]) * ux + (p[k + 1] - p[h + 1]) * uy + (p[k + 2] - p[h + 2]) * uz) / l, mx = p[h] + ux * t, my = p[h + 1] + uy * t, mz = p[h + 2] + uz * t, rx = p[k] - mx, ry = p[k + 1] - my, rz = p[k + 2] - mz, ahead = rx * gx + rz * gz, room = -(base + mx * gx + mz * gz); if (ahead > -0.02) continue;
      const n = 1 / Math.sqrt(l), side = S === 'L' ? -1 : 1; let ax = (uy * rz - uz * ry) * n, ay = (uz * rx - ux * rz) * n, az = (ux * ry - uy * rx) * n; let off = ax * gx + az * gz; if (Math.abs(off) > 0.03 ? off < 0 : ax * side < 0) { ax = -ax; ay = -ay; az = -az; off = -off; }
      let turn = 0.05; while (turn < 1.9 && ahead * Math.cos(turn) + off * Math.sin(turn) < room) turn += 0.02; const cos = Math.cos(turn), sin = Math.sin(turn);
      const foot = hip + 2, toe = hip + 3; q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); rig.reach(pose, hip, hip + 1, foot, 'leg', S, p[f], p[f + 1], p[f + 2], rx * cos + ax * sin, ry * cos + ay * sin, rz * cos + az * sin); rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
  }
  private finish(s: Shown, cy: number, sy: number) {
    const m = this.mountPosition; /* On a floor that drives as well: whoever draws him puts it into the world with him. */ if (this.deck.on || s.seat && s.seat.pose !== 'stand') return;
    const x = m[0], z = m[2]; m[0] = s.position[0] + x * cy + z * sy; m[1] += s.position[1]; m[2] = s.position[2] - x * sy + z * cy; qaxis(q0, 0, 0, 1, 0, this.yaw); qmul(this.mountQuaternion, 0, q0, 0, this.mountQuaternion, 0);
  }
}
/** Metres from his middle to the one before him, within which a pistol, a short gun and a long one have no room any more. */
const NEAR = [1, 1.2, 1.5] as const;
/** From the hips to the top of the head and a finger's breadth of air, sitting upright. */
const SITS = 0.885;
/** Running sideways or backwards one takes short, quick steps, or the legs do the splits: seconds of a stride against forwards. How flat they are: LOW in motion/player.ts. */
const TROT = 0.68;
/** Ticks for which a fast stream turns somebody over whom it has just taken. After that he has his head out and swims. */
const ROLLED = 27;
const STUNT = new Set(['hang', 'pull', 'leap', 'climb', 'squeeze', 'swept', 'borne', 'held', 'lift', 'grip']);
/** Actions that move the feet themselves. */
/** Metres over the hips from which the hand with a long gun is held back, and how many more it gets at most. */
const RIBS = [0.13, 0.05];
/** Radians the elbow with a long gun closes in front of him, and opens behind him jogging and sprinting. Closing behind him as well, it kept the hand on one spot beside the hip (GTA V, gta5-moves 193.6 to 194.3 s). */
const OPENS = [0.5, -0.2, -0.1] as const;
/** Radians the trunk goes along with legs that lean at most, and how much of their lean. */
const ALONG = [0.2, 0.9] as const;
/** Metres the free hand goes out, up and back in the first fifth of a second. */
const FLINGS = [0.17, 0.05, 0.24] as const;
/** Metres a second the hand with the rifle rises over his hips while he sets off. */
const SLINGS = 1.6;
/** Seconds from the key to the blow. */ const LANDS = 0.1;
const WHOLE = new Set(['roll', 'getUp', 'kick']); /** Seconds into the roll at which a heel is down. */ const ROSE = 0.46;
/** Lengths of his arm from which the hand under the barrel takes hold again, and lets go: the shoulder blade gives it some more. */ const LETS = [1.2, 1.26], STRETCH = 1.12;
const SPINE: [number, number][] = [[1, 0.3], [2, 0.62], [3, 1]], SAVED = new Float32Array(BONES * 4), UP = Float32Array.of(0, 1, 0), PAIR0 = new Float32Array(3), PAIR1 = new Float32Array(3), N3 = new Float32Array(3), U3 = new Float32Array(3), P3 = new Float32Array(3), TARGETS = new Float32Array(10), ZERO = new Float32Array(3);
const q3save = (i: number) => { SAVED.set(q3, i * 4); };

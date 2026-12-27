import type * as THREE from 'three/webgpu';
import { ClimbPlane } from '../characters/players/climb-plane.ts';
import { rotate } from '../characters/players/maths.ts';
import { eyeHeight } from '../../shared/movement.ts';
import { depthAt, lensDip } from '../../shared/under.ts';
import { sway } from '../../shared/stunts.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { ANIMS } from '../../shared/constants.ts';
import type { PlayerState, SoldierView, Vec3, VehicleId, VehicleState, WeaponId } from '../../shared/types.ts';
import { handling, vehicleHeight, withinVehicle } from '../../shared/vehicle.ts';
import { arm, blocks, CHARGE, gap, HORSE, touches, whole } from './near.ts';
import { Steady } from './steady.ts';
import { DriveEye } from '../vehicles/view.ts';
import type { World } from '../../sim/world.ts';
import { aimPoint, anglesTo, climbAim, direction, solidRay as solid } from './aim.ts';
import { kickCurve, SIGNATURES } from '../combat/signatures.ts';
import { settings } from './settings.ts';
import { awnings } from './awnings.ts';
import { atLeaf, folk } from './leaves.ts';
import { FallLens, GIVES, type Around, type Culprit, type Down, follow, type Hit, TURNS } from './fallen.ts';
import { inCar, inMan, inside, sunk } from './solid.ts';
import { cover, covered, surface } from './surface.ts';
import { BlowLens, Strikes, rides, type Sees, type Strike } from './strikes.ts';
import { toLocal, type Course } from '../../shared/course.ts';

function support(player: PlayerState, at: Vec3, course: Course, tick: number): number {
  const stunt = player.stunt;
  const on = stunt && (stunt.kind === 'climb' || stunt.kind === 'carried' || stunt.kind === 'swept' || stunt.kind === 'squeeze')
    ? course.def.lines?.[stunt.on]?.on : undefined;
  return on === undefined ? course.under(at,tick) : course.piece(on);
}

// The warning for a car about to hit a pedestrian can also fire for
// the truck carrying him. Its bed can be a child piece of the vehicle.
function aboard(player: PlayerState, at: Vec3, course: Course | undefined, tick: number): boolean {
  if (player.vehicle !== null || player.deck !== undefined) return true;
  if (!course?.def?.pieces?.length) return false;
  const floor = support(player, at, course, tick);
  if (floor < 0) return false;
  for (let i = floor; ; ) {
    const piece = course.def.pieces[i];
    if (piece.vehicle !== undefined) return true;
    if (piece.on === undefined) break;
    i = course.piece(piece.on);
  }
  return course.moving(floor,tick) && course.speedAt(floor,at,tick)[1] < -0.1;
}

const SCOPED: Partial<Record<WeaponId, number>> = { huntingRifle: 0.42, battleRifle: 0.5, fiftyCal: 0.36 };
/** How far back and how high the camera rides, in metres. */
const SEAT: Record<VehicleId, [back: number, height: number]> = {
  pickup: [5.6, 2], sedan: [5.3, 1.85], suburban: [5.8, 2.1], golfCart: [4.6, 1.9], dirtBike: [3.9, 1.7], bus: [12.5, 3.9], glassBoat: [8.5, 3.4], horse: [5.7, 2.35],
};
/** Asked for less motion: nothing but the mouse moves the view. */
const calm = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)');
/** Half width, height and half length of the engines, in the order of their kind. */
const ENGINES = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2.2, 11, 2.65], [1.1, 2.1, 0.3]];
const DEATH = ANIMS.indexOf('death');
/** Seconds after the touch that the lens which has gone aside stays there if he keeps his feet. */
const STAYS = 0.6;
/** Before the touch: seconds from now at which it is asked where it stands. Not where it is now, the lens is not there sooner; and long enough that its whole way past him counts, or the lens goes to one side and back again. */
const AHEADS = [0.3, 0.45, 0.6, 0.75, 0.9, 1.05, 1.2];
const clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (value: number, target: number, rate: number, dt: number) => value + (target - value) * (1 - Math.exp(-rate * dt));

/** On foot, metres per second: how fast the lens may come in, unless a wall would really stand between them, and how fast it goes out again. */
export const IN = 3, OUT = 1;
/** Metres behind him between walls and under a ceiling: one distance for a whole flat or stairwell. */
export const ROOM = 1.7;
/** Metres from the lens to him, never less: under a roof as near as The Last of Us Part II goes (he is as large as ours at 1.4 to 1.7 m, tlou2-ellie 31 to 50 s), in the open as the lead said. */
export const NEAREST = [1.4, 1.9] as const;
/** With a wall at his back the lens goes round him and up: radians tried to both sides, and up. */
const ROUND = [0, -0.4, 0.4, -0.75, 0.75, -1.1, 1.1, -1.45, 1.45] as const, RAISE = [0, 0.35, 0.7, 1] as const;
/** So far from the middle of the picture he may stand for that, as a share of its half width, and his head so far under the middle, of its half height. */
const EDGE = 0.78, SINKS = 0.55;
/** Radians the picture may look past where the hand looks for that: what he looks at must stay in the picture, or he could not walk or shoot at it. Beyond that the lens rather goes up, and nearer. */
export const PAST = 0.5;
/** Where it has to, it comes nearer or goes away by this share of its distance in a second: 4 % from one picture to the next at 30 a second. */
const QUICK = 1.25;
/** Metres a second the lens comes in at most after he got out of something, on its way from the distance of a car to that of a man. */
const LEAVES = 13;
/** Metres it stands lower in there. Level with his eyes it cut him off at the hips: from the height of his shoulders his knees are in the picture. */
const LOW = 0.16;
/** Radians the view goes down at most for something less than a metre and a half beside his feet. */
const UNDER = 0.7;
/** Seconds after which it has made up its mind where to stand beside somebody who stands and looks. */
const SETTLES = 1.2;
/** Where the picture begins when nothing is in the way, metres from the lens. */
export const NEAR = 0.08;
/** And with room before the lens: a handlebar, a rail or a twig right at it lies across the whole picture, and most of what stands about belongs to its house and cannot be taken away by itself. No wall, floor or part of him is nearer than that then. */
export const CLEARS = 0.9;
/** Parts of him the lens has to see, times his height standing: the first that is not itself in a wall, while he climbs through an edge. */
const FREES = [1.2, 1.6, 0.8, 1.9, 0.3];
/** Metres it steps at once at most. Further it reads as a cut, and that is worse than a stone cut open for a moment. */
const STRIDE = 0.4;
/** Ways it steps out of a wall: to him, to its sides, up and down, and back, in shares of the step. */
const STEPS = [[0, 0, 1], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0, 0.7, 0.7], [0, -0.7, 0.7], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1], [0.7, 0, -0.7], [-0.7, 0, -0.7]] as const;
/** Where across the picture it asks for that, as shares of its half width and height. */
const VIEWS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Places on him that a wall may not cover: across and up, metres. */
const BODY = [[0, 1.62], [0, 1.2], [0.27, 1.35], [-0.27, 1.35], [0, 0.9]] as const;
/** Seconds a wall takes to go away before he is really behind it. */
const SWEEPS = 0.12;
/** How thick the side of a door frame is that only a ray from the lens meets, see `stands`. */
const JAMB = 0.3;
/** What of the picture before him always stays, metres from his middle, as long as nobody says how he is drawn: tools without a body. In the game his body says it in every picture, and the picture begins so much sooner than his nearest part. */
const CLEAR = 0.3, SKIN = 0.03;
/** Parts of the way to his shoulder it tries, the usual one first. */
const PARTS = [1, 0.6, 0.25, 0] as const;
/** Radians the view might turn next, and how much of the way in there is time for meanwhile. No nearer than SNUG for that. */
const FAN = [[-0.45, 0.3], [0.45, 0.3], [-0.9, 0.55], [0.9, 0.55]] as const, SNUG = 1.45;
/** How much larger he may become in a second, as a share: 4 % from one picture to the next at 30 a second. And as wide as the picture gets for that, degrees. */
export const GROWS = 1.0, WIDEST = 86;
/** Seconds the lens looks ahead along his way. */
export const AHEAD = [0, 0.2, 0.4] as const;
/** While he runs a scene tilts the view by no more than this: 5 degrees. And between walls it never turns it further from his way than this, or the way out is not in the picture. */
export const TILT = 0.087, WAY = 0.6;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Aiming, his head bends to the gun, which is in the hand of the shoulder one chose: metres, measured -0.05 to 0.2. And crouched it stands higher than otherwise. */
/** Metres that beams, brackets and lamps hang down from a ceiling. */
const HANGS = 0.85;
/** Seconds that nothing but a place steeply over him may be free before the lens goes to his shoulder instead. */
const STEEP = 0.12;
const BENDS = 0.07, UPRIGHT = 0.3;
/** Aiming: metres from the line behind his head to the lens, sideways and up taken together, that it keeps with room behind him (0) and with a wall at his back (1). Not reckoned from where the lens is just now, or the two would chase each other. Then neither head nor cap comes within 6 degrees of the crosshair, see tools/characters/locomotion/aims.ts. */
export const beyond = (tight: number) => 0.48 - 0.19 * tight;
/** Seconds the lens stays at the other shoulder at least once it has gone there for a wall. */
const OTHER = 0.6;
const hair = (v: number) => Math.round(v * 1e4) / 1e4;

/** Eight places across the picture, as tangents. */
const ACROSS = [-0.82, -0.59, -0.35, -0.12, 0.12, 0.35, 0.59, 0.82], /** Of the sixteen rays. */ FILLED = 8;

/** What the lens cannot look through: what the world knows, and what only is drawn, see surface.ts. */
const solidRay: typeof solid = (world, o, d, limit, eye) => covered(o, d, solid(world, o, d, limit, eye));
/** How fast the lens goes after his height, 1/s: two thirds of a step in 0.16 s, and never more than a tenth of it in one picture. */
export const CLIMBS = 15;
/** Metres of air under the lens where the ground rises behind him: more than the back of a seat. */
const ABOVE = 1.15;
/** The river has him: he lies in it among everybody else it carries. Metres above his feet the lens turns round, and radians it looks down at least, or it swims under them and through the reeds. */
const FLOATS = 1.5, DIPS = 0.14;
const swept = (p: PlayerState) => p.stunt?.kind === 'swept' || p.stunt?.kind === 'borne';

/** Over-the-shoulder camera. `yaw` and `pitch` are where the player means to look; recoil and shake only move the picture. */
/** Metres the lens stands behind him at least while he aims and is still getting up. */
const BEHIND = 1.5;
/** Metres between the lens and the water in a scene about swimming, and from the lens at most to where the picture begins there. */
const OVER_WATER = 0.62, NEAR_WATER = 0.4;
/** Radians a second the picture goes up or down at most while he falls, and altogether, sides and height. */
const NODS = 5.8, WHIRL = 6;
export class ChaseCamera {
  yaw = 0;
  pitch = 0;
  shoulder: 1 | -1 = 1;
  /** -1 while he aims and the lens is at his other shoulder, because a wall stands at the usual one. Seconds since it went there or back. */
  private other: 1 | -1 = 1; private swapped = 9;
  /** 0 at the hip, 1 fully aimed. */
  zoom = 0;
  readonly position: Vec3 = [0, 0, 0];
  private side = 1;
  private height = 1.6;
  private floor: number | null = null; private readonly climbs = { v: 0 };
  private back = 2.4;
  private pace = 0;
  private low = 0;
  /** Whoever and whatever can get between him and the lens and is no wall: cars, horses, neighbours, friends. The game hands them over each frame. */
  others: { tick?: number; vehicles: readonly VehicleState[]; people?: readonly { position: Vec3; mode?: string }[]; players: readonly PlayerState[] } | null = null;
  /** Seconds something has hidden him, how far the lens has risen over it, and how near it had to come. */
  private hidden = 0;
  private over = 0;
  private before = 9;
  /** Radians a scene has tilted the view since a hand last moved it. */
  private tilted = 0;
  /** 0 with room behind him, 1 with a wall at his back. The lens then comes in over the shoulder, higher and wider, and nearer to his head: further out he would be beside the picture. */
  private tight = 0;
  /** The same for the lens as it stands: near to his head it sees wider. */
  private close = 0;
  private wait = 0;
  /** Seconds it has been sliding behind his head instead of coming in. */
  private slides = 0;
  /** For how long it has been getting tighter. */
  private pressing = 0;
  /** How much of the usual way to the side the lens may take and still see his head past the end of a wall. */
  private sees = 1;
  /** Metres the lens hangs behind him, x and z. */
  private trail = [0, 0];
  /** Siege engines are soldiers to the simulation, so rays through the world don't meet them. The game hands them over here. */
  army: SoldierView | null = null;
  /** 1 in the middle of a crowd. The lens then rises and looks over the heads, or the picture is full of other men's backs. */
  private crush = 0;
  private lift = 0;
  /** How far the raised lens looks down, in radians. What was under the crosshair a few steps ahead stays under it. Belongs to the aim. */
  tip = 0;
  /** Radians the lens has gone round him and up because there is no room behind him, where it is going, as a yaw in the world, and how long it has wanted to. */
  /** Seconds for which the lens still moves slowly after the river has let him go. */ private swims = 0;
  private round = 0; private raise = 0; /** Where he stood and looked when he last moved, whether he aimed, and seconds since. */ private held = [0, 0, 0, 0, 0, 0]; private going: [yaw: number, raise: number] | null = null; private turning = 0;
  /** Radians the picture looks past where the hand points, so that he stays in it. `tip` has the ones up and down. Belongs to the aim. */
  glance = 0; private bows = 0; private aimed = false; private frees = 1; private lifted = 0;
  /** 0 between walls or under a low ceiling, 1 outdoors. */
  private open = 1; private roofed = false; private asked = 9; private known_ = false;
  /** Under a roof? Asked eight times a second. A door frame, a balcony or an awning he passes is none yet. */
  private roofs(dt: number, world: World | null, p: Vec3) {
    if ((this.asked += dt) > 0.12) {
      this.asked = 0; let over = 0; for (const [x, z] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) if (solidRay(world, [p[0], p[1] + 1.55, p[2]], [x, 1.2, z].map((q) => q / Math.hypot(x, 1.2, z)) as Vec3, 3.4, true) < 3.3) over++;
      this.roofed = over >= (this.roofed ? 3 : 4); if (!this.known_) { this.known_ = true; this.open = this.roofed ? 0 : 1; }
    }
    this.open = this.open + Math.max(-dt / 0.45, Math.min(dt / 1.1, (this.roofed ? 0 : 1) - this.open));
  }
  /** 0 to 1: he runs. */
  private runs = 0;
  /** Seconds he has stood still. With a wall at his back the lens may then go right up to it. */
  /** Seconds neither he nor the view has moved, and where he looked then. */ private stays = 0; private faced = [0, 0];
  private rests = 0;
  /** 0 to 1: what the scene is about is far out of the picture. */
  private missed = 0;
  /** Radians by which a scene has turned the view since he set off. The keys keep meaning what they meant, or the scene would bend his way. The hand takes it back, and so does standing still. */
  bent = 0;
  /** The turn of the hand, radians a second, and where the view was in the last picture. */
  private spins = 0; private yawed = NaN;
  /** Which part of the way to his shoulder the lens takes, how long his head has been hidden, and what is left of the haste after aiming. */
  private part = 1; private behindWall = 0; private haste = 0;
  private kick = [0, 0];
  private kickTarget = [0, 0];
  /** The blow of the last shot: metres back, radians up, radians of roll, and how long it takes to settle. */
  private blow = [0, 0, 0];
  private settle = 0.2;
  private sinceShot = 1;
  private streak = 0;
  private swing = [0, 0];
  private trauma = 0;
  private time = 0;

  /** What the moment is about, in the world. The view leans towards it while the player neither aims nor looks around. */
  guide: { at: Vec3; pull: number; wider: number; back: number; /** Metres the lens stands lower. */ low?: number; /** The lens leaves his shoulder and stands here, for a scene that is behind him while he has only one way to run. */ stands?: Vec3 } | null = null;
  /** 0 to 1: how far it has left his shoulder for that, and the place. */
  private movingSubject = false;
  private apart = 0; private spot: Vec3 = [0, 0, 0];
  /** No key is pressed: from now on they mean what the view shows. Not while the lens stands apart, or the next step would lead back into what he runs from. */
  letGo() { if (this.apart < 0.3) this.bent = 0; }
  /** The way up from a floor that tips under him, or null. The picture leans with it, slowly, by a quarter of it and never more than 4 degrees. */
  slope: Vec3 | null = null;
  private slant = 0;
  private slantTo = 1;
  private tips(dt: number) {
    const n = this.slope, tilt = n && !calm.matches ? Math.asin(Math.min(1, Math.hypot(n[0], n[2]))) : 0, side = n && tilt > 0.01 ? (n[0] * Math.cos(this.yaw) - n[2] * Math.sin(this.yaw)) / Math.sin(tilt) : 0;
    // Looking straight up or down the slope it leans on to the side it leant to before, a little less.
    if (Math.abs(side) > 0.3) this.slantTo = side > 0 ? -1 : 1;
    this.slant = ease(this.slant, this.slantTo * Math.min(0.07, tilt * 0.26) * Math.max(0.6, Math.abs(side)), 1.1, dt);
  }
  private idle = 0;
  /** Metres the lens is still further away than on foot since he got out of something. */
  private left = 0;
  /** How the lens follows whoever sits at the wheel: vehicles/view.ts. */
  private readonly wheel = new DriveEye();
  private dip = 0;
  private lean = 0;
  private wider = 0;
  private further = 0;
  private sunk = 0;
  /** How far a swimmer's lens is lifted to stand clear of the water. */
  private floats = 0;

  /** How fast the view is rising for a scene, radians a second, and how high something overhead lets it look. */
  private rising = 0;
  private roof = 0.6;
  private looked = 9;
  /** 0 to 1: the lens stands lower and further back than the view alone would put it, so that what is up there is over his head and not behind it. */
  private under = 0;
  private follow(dt: number, player: PlayerState, shown: Vec3, world: World | null) {
    this.rolls = false; const { engine, count } = this.army ?? { engine: undefined, count: 0 }; if (engine) for (let i = 0; i < count && !this.rolls; i++) this.rolls = engine[i] > 0;
    const g = calm.matches ? null : this.guide;
    this.idle += dt; const v = player.velocity, pace = Math.hypot(v[0], v[2]); this.rests = pace < 0.3 ? this.rests + dt : 0; this.runs = ease(this.runs, pace > 2.6 && player.vehicle === null ? 1 : 0, 5, dt);
    let stands = g?.stands ?? null;
    if (g && stands && world?.course?.state?.gaze?.on) {
      // When the subject moves away from a ledge, the authored viewpoint
      // can ride the falling piece. Keep the edge and its witness in front
      // of us. Look across one shoulder, leaving the other side open.
      const dx = g.at[0]-shown[0], dz = g.at[2]-shown[2];
      const length = Math.hypot(dx,dz);
      if (length > 0.5) {
        const x = dx/length, z = dz/length;
        const at: Vec3 = [shown[0],shown[1]+1.35,shown[2]];
        const back: Vec3 = [-x*4.25-z*1.45,1.35,-z*4.25+x*1.45];
        const range = Math.hypot(...back);
        const ray: Vec3 = [back[0]/range,back[1]/range,back[2]/range];
        const room = Math.max(0,solidRay(world,at,ray,range+0.22,true)-0.22);
        stands = [at[0]+room*ray[0],at[1]+room*ray[1],at[2]+room*ray[2]];
      }
    }
    if (stands) {
      this.spot = stands;
      this.movingSubject = !!world?.course?.state?.gaze?.on;
    } else if (!this.apart) this.movingSubject = false;
    // The long, fixed shot needs room to accelerate before it arrives.
    // On input give the hand the destination immediately. The travel
    // budget still applies to the return journey.
    const steady = stands && !this.movingSubject;
    const take = stands && !player.aiming && this.sinceShot > 0.5 && this.idle > (steady ? 0.31 : 0.45) && player.vehicle === null;
    this.apart = ease(this.apart, take ? 1 : 0, steady && !take ? 9 : stands ? 2.2 : 3, dt);
    if (this.apart < 0.002) this.apart = 0;
    // The scene is over: the view goes back behind him, the way he has been running.
    if (!stands && this.apart && this.bent && this.idle > 0.45) { const back = this.bent * (1 - Math.exp(-5 * dt)); this.yaw -= back; this.bent -= back; }
    if (pace < 0.4 || player.vehicle !== null) { if (this.apart < 0.3 || player.vehicle !== null) this.bent = 0; } else if (player.aiming || this.sinceShot < 0.5) this.bent = ease(this.bent, 0, 8, dt);
    this.wider = ease(this.wider, g && !player.aiming ? g.wider : 0, 1.6, dt);
    this.further = ease(this.further, g && !player.aiming ? g.back : 0, 1.6, dt);
    this.sunk = ease(this.sunk, g && !player.aiming ? (g.low ?? 0) : 0, 1.6, dt);
    // The mouse always wins. Half a second after it rests the pull comes back, softly.
    const want = g && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45 ? g.pull : 0;
    this.lean = ease(this.lean, want, want > this.lean ? 2 + 4 * this.missed : 14, dt);
    this.looked += dt;
    if (!g && this.tilted && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45) {
      // It is over: down again to where he had it, as softly as it went up.
      this.crane(-this.tilted, 2.6 + 2 * this.runs, dt);
      if (Math.abs(this.tilted) < 0.004 && Math.abs(this.rising) < 0.01) this.tilted = this.rising = 0;
      return;
    }
    if (!g || (this.lean < 0.01 && !want)) { this.rising = this.missed = 0; return; }
    const from = stands ? [stands[0], stands[1] - 1.6, stands[2]] : shown, x = g.at[0] - from[0], y = g.at[1] - from[1] - 1.6, z = g.at[2] - from[2], flat = Math.hypot(x, z);
    if (Math.hypot(x, y, z) < 1) return;
    const turn = Math.atan2(-x, -z) - this.yaw, side = Math.atan2(Math.sin(turn), Math.cos(turn)), sheer = Math.atan2(y, flat);
    // Who runs needs the ground before him: then the view goes up or down by five degrees at most, and what is higher the wide lens shows over his head.
    const high = stands ? sheer : mix(sheer, Math.max(-TILT, Math.min(TILT, sheer)), this.runs);
    if (this.looked > 0.2) { this.looked = 0; this.roof = this.above(world, shown, turn + this.yaw, Math.min(0.6, high), Math.hypot(x, y, z)); }
    // What gives way under his own feet he sees from where he stands: looked at straight down, the lens would go up above him, into whatever the floor hangs from.
    const down = stands ? -1.15 : mix(-UNDER, -1.15, clamp(flat - 1.5)), up = Math.max(down, Math.min(this.roof, high)) - this.pitch;
    // A few degrees off is close enough. Beyond that never faster than a person turns the head.
    // Far out of sight it is a hand on the shoulder: a second, whatever the pull.
    const lost = Math.max(0, Math.min(1, (Math.max(Math.abs(side), Math.abs(up) * 1.4) - 0.6) / 0.8)); this.missed = lost; const lean = this.lean / Math.max(0.05, g.pull) * (g.pull + (1 - g.pull) * lost);
    const step = (v: number, slack: number, most: number) => Math.sign(v) * Math.min(Math.max(0, Math.abs(v) - slack) * 2.4, most * (1 + lost)) * lean * dt;
    // Almost straight above or below there is no side to turn to: he runs beneath it, and the view would swing right round.
    const beneath = clamp((1.15 - Math.abs(sheer)) / 0.25) * clamp((flat - 0.8) / 0.8); let to = side;
    // In a house his way stays in the picture: a door he cannot see he runs past.
    if (this.runs > 0.01 && this.open < 1 && !stands) { const way = Math.atan2(-v[0], -v[2]) - this.yaw, off = Math.atan2(Math.sin(way), Math.cos(way)); to = mix(to, Math.max(off - WAY, Math.min(off + WAY, side)), this.runs * (1 - this.open)); }
    const turned = step(to, 0.08, 1.7) * beneath; this.yaw += turned; if (pace >= 0.4 || this.apart > 0.05) this.bent += turned;
    // Up and down like somebody at a crane: it sets off gently, takes about a second and comes to rest gently.
    this.crane(Math.sign(up) * Math.max(0, Math.abs(up) - 0.03), 1.2 + 3.6 * lean, dt);
  }
  private crane(way: number, w: number, dt: number) {
    this.rising = Math.max(-0.9, Math.min(0.9, this.rising + (way * w * w - 2 * w * this.rising) * dt));
    this.pitch += this.rising * dt;
    this.tilted += this.rising * dt;
  }
  /** The highest the view may go without looking at a ceiling. A thing that is far off and high up stands in the open; a roof is close. */
  private above(world: World | null, shown: Vec3, yaw: number, high: number, far: number) {
    const from: Vec3 = [shown[0], shown[1] + 1.6, shown[2]], near = Math.min(4.5, far * 0.5);
    for (let up = high; up > 0.087; up -= 0.08) if (solidRay(world, from, direction(yaw, up), near + 0.5, true) >= near) return up;
    return Math.min(high, 0.087);
  }

  turn(yaw: number, pitch: number) {
    if (Math.abs(yaw) + Math.abs(pitch) > 0.0004) this.idle = this.tilted = this.rising = 0;
    this.pushed[0] += yaw; this.pushed[1] += pitch; this.yaw += yaw; this.bent -= Math.sign(this.bent) * Math.min(Math.abs(this.bent), Math.abs(yaw));
    this.pitch = Math.max(-1.35, Math.min(1.3, this.pitch + pitch));
  }

  /** Follows the same climb the simulation gives the bullets, so the crosshair stays honest. */
  shot(weapon: WeaponId, aiming: boolean) {
    const w = WEAPON_STATS[weapon];
    if (this.sinceShot > 0.3) this.streak = 0;
    const next = w.recoil[(this.streak + 1) % w.recoil.length];
    this.streak++;
    const climb = Math.min(aiming ? (w.pellets > 1 ? 0.72 : 1.2) : 2.3, this.streak * 0.26);
    this.kickTarget = [next[0] * climb, next[1] * climb];
    // What is left of the shot before adds to this one, so rapid fire builds up and then holds.
    const [back, climb_, roll, settle] = SIGNATURES[weapon].view, left = kickCurve(this.sinceShot, this.settle), side = this.streak % 2 ? 1 : -1;
    [back, climb_, roll * side].forEach((v, i) => { this.blow[i] = Math.max(-2.2 * Math.abs(v), Math.min(2.2 * Math.abs(v), this.blow[i] * left + v)); });
    this.settle = settle;
    this.sinceShot = 0;
    this.shake(Math.min(0.3, back * 2.2));
  }

  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }

  update(dt: number, player: PlayerState, shown: Vec3, world: World | null, camera: THREE.PerspectiveCamera, vehicle: VehicleId | null = null, again = false, /** The car, if he drives it himself. */ car: VehicleState | null = null): void {
    // A recorded walk sets the look directly between pictures. Apply it just
    // like the stick, before follow() adds its own correction.
    // Compare two incoming samples. The corrected direction at the end
    // of the last frame includes the mission's pull, which is not input.
    // The orbit needs the full recorded turn. Only treat it as an override
    // of a guided impact while he is on his feet: during a catch that would
    // also take away the wide view as the other hand reaches for him.
    if (!again) this.elapsed = dt;
    let input = this.pushed;
    if (!again) {
      const prev = this.previousLook;
      if (prev && !this.pushed[0] && !this.pushed[1] && (this.yaw !== prev[2] || this.pitch !== prev[3])) {
        const low = this.guide?.pull && player.vehicle === null && !player.aiming ? -0.34 : -Math.PI/4;
        input = [wrap(this.yaw-prev[0]), Math.max(low,this.pitch)-Math.max(low,prev[1])];
        if (this.guide?.pull && !player.stunt && (player.stance === 'stand' || player.stance === 'crouch')) this.pushed = input;
      }
      this.previousLook = [this.yaw, this.pitch, this.yaw, this.pitch];
    }
    this.time += dt;
    this.sinceShot += dt;
    this.follow(dt, player, shown, world);
    const road = car && !calm.matches ? this.wheel.update(dt, car, this.yaw, this.idle <= dt * 1.5 || this.lean > 0.01, player.aiming || this.sinceShot < 1, this.pitch) : null;
    if (!car) this.wheel.leaves();
    if (road) { this.yaw += road.turn; this.pitch += road.tip; }
    const driving = player.vehicle !== null, down = player.stance === 'downed' || player.stance === 'dead';
    const speed = Math.hypot(player.velocity[0], player.velocity[2]), seat = SEAT[vehicle ?? 'pickup'];
    // The picture takes a third of a second. The gun is on target at once, so the first shot is never late.
    this.zoom = ease(this.zoom, player.aiming && !driving && !down ? (player.reloading ? 0.8 : 1) : 0, player.aiming ? 10 : 8, dt);
    if (driving || !(player.aiming || this.zoom > 0.4 || this.cramped)) this.other = 1; this.cramp = ease(this.cramp, this.cramped ? 1 : 0, 9, dt); this.swapped += dt;
    this.side = ease(this.side, driving ? 0 : this.shoulder * this.other, 11, dt);
    this.pace = ease(this.pace, !driving && speed > 5 ? 1 : 0, 4, dt);
    // Somebody who crouches keeps their head lower than the eyes the simulation gives them. The lens goes down with it, or only the cap is in the picture.
    // Between two things that stand still he is on straight legs, though the game counts him as crouching: at the supper in Mission 3 the lens stood behind the back of his bench. Who sits in a car that is carried along keeps the low lens.
    const line = player.stunt?.kind === 'squeeze' ? (world?.course ?? this.course)?.def.lines?.[player.stunt.on] : undefined;
    const upright = !!line && line.on === undefined, low = !driving && player.stance === 'crouch' && !player.under && !upright;
    const wasHigh = this.height;
    this.height = ease(this.height, driving ? seat[1] + 0.2 * this.further - (road?.lower ?? 0) : low ? 1 + UPRIGHT * this.zoom : swept(player) ? FLOATS : /* Thrown, he counts as lying at once, and his body is still up there: the way down is the other lens's (fallen.ts). */ (upright || (player.floored && player.stance === 'dive') ? eyeHeight({ ...player, stance: 'stand' }) : eyeHeight(player)) + 0.08, !driving && this.left ? 7 : this.swims ? 4 : 12, dt); this.swims = swept(player) ? 0.5 : Math.max(0, this.swims - dt);
    // A sloping edge can cause just one tick of skid. Let a sustained skid
    // lower the shoulder, without dipping to the knees on a passing contact.
    if (!driving && player.stunt?.kind === 'skid' && player.stance === 'slide') this.height = Math.max(this.height, wasHigh - 2.4 * dt);
    this.low = ease(this.low, low ? 1 : 0, 10, dt);
    // Stairs and kerbs glide instead of stepping. Falls and jumps are followed directly.
    if (this.floor === null || Math.abs(shown[1] - this.floor) > 1.2 || player.stance === 'air') { this.floor = shown[1]; this.climbs.v = 0; }
    // The game puts him on a block or a stair in one step, his body takes 0.17 s to rise (motion/). The lens sets off as softly as he does.
    // While he walks, the ground as his hips take it: stepping down they sink before the game's own height falls, and his head would dip in the picture. It is smooth already.
    const rides = this.down?.floor ?? NaN, walks = !driving && Math.abs(rides - shown[1]) < 0.6; this.floor = follow(this.floor, walks ? rides : shown[1], this.climbs, walks ? CLIMBS * 3 : CLIMBS, dt);

    this.roofs(dt, world, shown); if (Number.isNaN(this.yawed)) this.yawed = this.yaw; this.spins = ease(this.spins, Math.atan2(Math.sin(this.yaw - this.yawed), Math.cos(this.yaw - this.yawed)) / Math.max(dt, 1e-3), 14, dt); this.yawed = this.yaw;
    if (this.sinceShot > 0.3) this.kickTarget = [0, 0];
    const rate = this.sinceShot > 0.12 ? 9 : 34;
    this.kick[0] = ease(this.kick[0], this.kickTarget[0], rate, dt);
    this.kick[1] = ease(this.kick[1], this.kickTarget[1], rate, dt);
    const punch = kickCurve(this.sinceShot - dt, this.settle) * (0.35 + 0.65 * settings.shake), [shove, climb, cant] = this.blow;
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const jolt = (this.trauma * this.trauma + (road?.tremble ?? 0)) * settings.shake * 0.045, t = this.time * 31;
    // The same swing the simulation gives the shots of somebody who hangs by one hand.
    const swing = sway(player);
    this.swing[0] = ease(this.swing[0], swing[0], 20, dt);
    this.swing[1] = ease(this.swing[1], swing[1], 20, dt);
    // He stops aiming with a wall at his back: the lens stays at his shoulder until he moves or turns. On its way to the middle he would cross the picture for a moment, half gone.
    if (!player.aiming && this.aimed && !driving && !down && this.tight > 0.5 && this.back < 1.1) { this.cramped = true; this.crampedAt = [shown[0], shown[2], this.yaw, 0]; this.steep = 0; this.going = null; }
    // The picture looks past the hand and he begins to aim: the hand takes over what the picture shows, so that the crosshair stays on what it was on.
    if (player.aiming && !this.aimed && (this.glance || this.bows)) { this.fallen.handed(this.glance); this.yaw += this.glance; this.bent += this.glance; this.round = wrap(this.round - this.glance); this.pitch -= this.bows; this.raise -= this.bows; this.glance = this.bows = 0; this.going = null; } this.aimed = player.aiming;
    this.moves(dt, player);
    const yaw = this.round + this.yaw + this.swing[0] + this.kick[0] - cant * punch * 0.4 + jolt * (Math.sin(t) + Math.sin(t * 2.3 + 1)) * 0.5;
    let pitch = -this.raise + this.pitch - this.lifted + this.swing[1] + this.kick[1] + climb * punch + jolt * (Math.sin(t * 1.3 + 2) + Math.sin(t * 2.9)) * 0.5;

    // A wider shot alone leaves the shoulder free to follow the look.
    const guided = this.guide?.pull && !driving && !player.aiming && !player.swimming && !player.under && !this.apart;
    // Tilt down to see the player amid a crowd without sending the eye
    // uphill behind him. Keep a free stick outside the guided shot.
    if (guided) pitch = Math.max(-0.34, pitch);
    const z = this.zoom, look = direction(yaw, pitch), right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
    // He sets off first and the lens after him; when he stops it comes up and settles. Aiming, it is on him to the millimetre.
    const lag = driving || calm.matches ? 0 : 0.05; for (const i of [0, 1]) this.trail[i] = ease(this.trail[i], player.velocity[i * 2] * lag, 5.5, dt);
    const hangs = (1 - z) * (1 - this.tight), pivot: Vec3 = [shown[0] - this.trail[0] * hangs, this.floor + this.height - this.sunk, shown[2] - this.trail[1] * hangs];
    const usual = driving ? 0 : 0.5 + 0.12 * z, wantSide = driving ? 0 : Math.min(mix(usual, player.aiming || z > 0.4 || this.cramped ? beyond(this.tight) + BENDS * this.other : 0.14, this.tight), usual * this.sees) * this.side, sign = Math.sign(wantSide) || 1, beside = this.beside(world, pivot, right, sign, Math.abs(wantSide), driving);
    const side = sign * beside;
    this.crush = ease(this.crush, driving ? 0 : this.pressed(pivot, look), 2.2, dt);
    const over = [pivot[0] + right[0] * side, pivot[1] - (0.06 + 0.07 * this.tight) * (1 - z), pivot[2] + right[2] * side] as Vec3;
    // How tight it is, is asked of his usual place at the shoulder and never of the place the lens has just now, neither to the side nor in height.
    // Asked of that one, a door frame behind the shoulder sends it behind his head, there it has room and goes back to the shoulder, and so on in every picture.
    const room = usual * Math.abs(this.side), most = driving ? 0 : this.beside(world, pivot, right, sign, room, false), narrow = driving ? 0 : 1 - most / Math.max(0.01, room);
    const others = this.crush * (0.65 + 0.45 * this.low) * (1 - 0.6 * z) + this.over + (driving ? 0 : this.uphill(world, shown, over, yaw, pitch + this.lifted, 2.3 + 0.78 * this.open) * (1 - z));
    let rise = others + 0.2 * narrow * (1 - this.tight) * (1 - 0.7 * z);
    // Outdoors a standing man fills six tenths of the picture's height, a running one half of it, as in The Last of Us and GTA V.
    // From further away nobody sees the weight on his feet.
    const far = mix(ROOM, 3.08, this.open * this.open * (3 - 2 * this.open)); let want = driving ? Math.max(seat[0] * 0.6, seat[0] + this.further + (road?.back ?? 0)) : far + (mix(1.25, 1.75, this.open) - far) * z + (0.32 * this.pace * this.open + this.further * (0.3 + 0.7 * this.open) + 0.9 * this.under + 0.5 * this.crush) * (1 - z);
    // From the surface the swimmer has only a head and shoulders to
    // follow. Keep land distance even as the room goes under behind him.
    if (player.swimming && !driving) want = Math.min(want,3.08);
    // Out of a car and aiming at once: the lens comes in from eight metres in half a second, and not from one picture to the next.
    if (driving) this.left = 1; else if (this.left) { const more = this.back - want; this.left = this.known_ && more > 0.05 && Math.hypot(shown[0] - this.stood[0], shown[2] - this.stood[2]) < 2.5 ? more - Math.min(more * 8, LEAVES) * dt : 0; if (player.aiming || z > 0.4 || this.cramped) want += Math.max(0, this.left); }
    // Looking up for a scene: his head goes into the lower third of the picture.
    const lifts = this.guide && !calm.matches && !driving ? clamp((this.pitch - 0.04) / 0.3) : 0;
    this.under = ease(this.under, lifts * (1 - z), 3, dt);
    // Limit the orbit before checking the wall. Capping only the final rotation
    // still lets a steep look carry the eye up the stairs behind the player.
    const orbit = driving || player.aiming || player.under || player.swimming ? pitch : Math.max(guided ? -0.055 : -Math.PI / 4, pitch);
    const back_ = direction(yaw, orbit - 0.27 * this.under), behind: Vec3 = [-back_[0], -back_[1], -back_[2]];
    // The same way without the tip of a raised lens, for whatever decides about raising it.
    const level = direction(yaw, orbit + this.lifted - 0.27 * this.under), plain: Vec3 = [-level[0], -level[1], -level[2]];
    const jumped = !this.known_ || Math.hypot(shown[0] - this.stood[0], shown[1] - this.stood[1], shown[2] - this.stood[2]) > 2.5;
    const strict = driving || player.aiming || z > 0.4 || this.cramped; let base: Vec3, free: number, out = most, least = 9;
    if (strict) {
    // Beside the end of a wall there may be room at the shoulder and room behind it, and the wall is still between the lens and his head. Then nearer to
    // the line behind his head, until it sees him.
    const shoulder = (way: number, room: number): [out: number, least: number] => { let out = room, least = 9; for (const part of [1, 0.6, 0.25]) {
      out = Math.min(room, usual * part);
      const at: Vec3 = [pivot[0] + right[0] * way * out, pivot[1] - 0.06 * (1 - z), pivot[2] + right[2] * way * out];
      least = this.reach(world, at, right, plain, want, 0.22, 0.15, false);
      const back = Math.max(0.12, least), to: Vec3 = [at[0] + plain[0] * back - pivot[0], at[1] + plain[1] * back - pivot[1], at[2] + plain[2] * back - pivot[2]], l = Math.hypot(...to);
      if (solidRay(world, pivot, [to[0] / l, to[1] / l, to[2] / l], l, true) > l - 0.05) break;
    } return [out, least]; };
    if (!driving) {
      [out, least] = shoulder(sign, most);
      // A wall at this shoulder: over to the other one, if there is clearly more room.
      const worth = (out: number, least: number) => Math.min(1, out / 0.4) + Math.min(1, least / 1.15), here = worth(out, least);
      if (here < 1.6 && this.swapped > OTHER && sign === Math.sign(this.shoulder * this.other)) { const [o, l] = shoulder(-sign, this.beside(world, pivot, right, -sign, usual, false)); if (worth(o, l) > here + 0.35) { this.other = this.other === 1 ? -1 : 1; this.swapped = 0; } }
    }
    this.sees = ease(this.sees, driving ? 1 : out < most - 0.001 ? out / usual : 1, 16, dt);
    // What is behind the lens is not in the picture, so with a wall at his back it may stand close to that.
    const spare = driving ? 0.22 : mix(0.22, 0.09, this.tight), wide = mix(0.15, 0.08, this.tight);
    // Up over his shoulder where it is narrow, but only if the lens can stand as far back up there as down here: under a lintel it cannot.
    if (rise > others + 0.01 && this.reach(world, [over[0], over[1] + rise, over[2]], right, plain, want, spare, wide, driving) < this.reach(world, over, right, plain, want, spare, wide, driving) - 0.1) rise = others;
    // Under a ceiling only as far as there is room.
    this.lift = rise < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 8, dt), solidRay(world, over, [0, 1, 0], rise + 0.3, true) - 0.3));
    // No room at either side, or on its way from one to the other: over his head instead of behind it. Never for more than its usual place at the shoulder gives him: with room it does not rise at all.
    const round = driving ? 0 : Math.sqrt(Math.max(0, Math.min(beyond(this.tight), usual - BENDS * this.other) ** 2 - (side - BENDS * this.shoulder) ** 2)) * Math.max(clamp((z - 0.15) / 0.5), this.cramp); if (round > this.lift) this.lift = Math.max(this.lift, Math.min(round, solidRay(world, over, [0, 1, 0], round + 0.2, true) - 0.15));
    this.lifted = Math.atan(this.lift / 7);
    base = [over[0], over[1] + this.lift, over[2]];
    free = this.reach(world, base, right, behind, want, spare, wide, driving);
    // A door frame beside his shoulder, and behind his head there is room: the lens slides over there and keeps its distance. It takes a sixth of a
    // second for that. Come in for so short a time, and he is out of the picture.
    this.slides = !driving && free < this.back - 0.25 && this.slides < 0.25 && !this.crowded(world, base, behind, this.back, wide) && this.reach(world, [pivot[0] + right[0] * 0.14 * sign, base[1], pivot[2] + right[2] * 0.14 * sign], right, behind, want, spare, wide, false) > this.back - 0.1
      ? this.slides + dt : free < this.back - 0.25 ? 1 : 0;
    if (this.slides > 0 && this.slides < 0.25) free = this.back;
    free = this.beforeEngines(base, behind, free);
    if (!driving) {
      // Where it would stand if it had not risen over anything, for up there it may have more room, and then it would come down again, and so on.
      const unrisen: Vec3 = [over[0], over[1] + Math.max(0, rise - this.over), over[2]], far = this.over > 0.01 ? this.beforeEngines(unrisen, plain, this.reach(world, unrisen, right, plain, want, spare, wide, false)) : free;
      free = Math.min(free, this.dodge(dt, world, player, shown, unrisen, plain, far, z));
    }
    // He is through a door and the lens still in the room before it: then the frame is most of the picture. It goes after him, up to the opening.
    if (!driving) {
      let to = free; if (z < 0.5) for (; to > 1.15 && this.framed(world, base, behind, right, to); to = Math.max(1.15, to - 0.25));
      this.after = ease(this.after, free - to, to < free - this.after ? 11 : 5, dt); free -= Math.min(this.after, Math.max(0, free - 1.15));
    }
    // Closer than that and the lens would leave the room.
    free = Math.max(driving ? 0.35 : 0.12, free);
    // Out of a corner it hurries, or he walks out of the picture before it has got behind him.
    // Something it has just come in for may be there again in the next picture: it stays in for a moment before it goes out again.
    this.wait = free < this.back - 0.04 ? 0.15 : Math.max(0, this.wait - dt);
    this.back = free < this.back ? free : this.wait > 0 ? this.back : ease(this.back, free, 6 + 9 * this.tight, dt);
    // Past a door frame his shoulder has no room for two pictures, and the lens has three metres of it: then it takes its time, or the picture twitches.
    const press = driving ? 0 : clamp((1.15 - least) / 0.75);
    this.pressing = press > this.tight + 0.02 ? this.pressing + dt : 0;
    this.tight = ease(this.tight, press, press > this.tight && this.back > 1.15 ? 16 * clamp(this.pressing / 0.12) : 16, dt);
    this.close = ease(this.close, driving ? 0 : clamp((1.15 - Math.min(this.back, free)) / 0.75), 16, dt);
    this.part = usual > 0.01 ? clamp(beside / usual) : 1; this.haste = driving ? 0 : 1; this.behindWall = 0;
    } else {
      // On foot, not aiming: nothing leaps. What it needs in 0.2 and 0.4 s along his way it begins to do now.
      this.haste = Math.max(0, this.haste - dt / 0.7);
      const room_ = Math.abs(this.side) * usual, high = -(0.06 + 0.07 * this.tight + LOW * (1 - this.open)) * (1 - z), views = this.soon(world, player, pivot, yaw, orbit);
      if (rise > others + 0.01 && this.stands(world, pivot, right, plain, usual * this.part, high + rise, want) < this.stands(world, pivot, right, plain, usual * this.part, high + others, want) - 0.1) rise = others;
      this.lift = rise < 0.01 && this.lift < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 6, dt), solidRay(world, over, [0, 1, 0], Math.max(rise, this.lift) + 0.3, true) - 0.3));
      this.lifted = Math.atan(this.lift / 7);
      // As far to his shoulder as it can be without coming nearer for it, now and soon.
      let best = -9, much = want, take = this.part; for (const part of PARTS) {
        let far = want; for (const s of views) { const most_ = part ? this.beside(world, s.pivot, s.right, sign, room_ * part, false) : 0; far = Math.min(far, this.stands(world, s.pivot, s.right, s.behind, sign * most_, high + this.lift, want) + s.t * this.goes() * 0.85); if (far < best - 0.5) break; }
        const worth = far - 0.3 * (1 - part) + (part === this.chosen ? 0.12 : 0); if (worth > best) { best = worth; much = far; take = part; } if (far > want - 0.02) break;
      }
      if (this.aside) { take = this.chosen; much = Math.min(want, this.stands(world, pivot, right, plain, sign * this.beside(world, pivot, right, sign, room_ * take, false), high + this.lift, want)); }
      // Its place and how tight it finds it there each change the other, on a knife's edge for ever. Once he and the view have been still for a moment, both stay as they are.
      this.stays = this.rests < 0.1 || Math.abs(Math.sin((yaw - this.faced[0]) / 2)) > 0.002 || Math.abs(pitch - this.faced[1]) > 0.004 ? 0 : this.stays + dt; if (!this.stays) this.faced = [yaw, pitch]; const settled = this.stays > SETTLES; if (settled && !this.aside) take = this.chosen;
      this.chosen = take; this.part += Math.max(-4.4 * dt, Math.min(3 * dt, (Math.min(take, mix(1, 0.28, this.tight)) - this.part) * (1 - Math.exp(-12 * dt)) * 2));
      const across = sign * this.beside(world, pivot, right, sign, room_ * this.part, false); base = [pivot[0] + right[0] * across, pivot[1] + high + this.lift, pivot[2] + right[2] * across];
      // Where a turn of the view would sweep it into a wall it stands nearer beforehand: that is what makes one distance for a whole narrow place.
      if (this.open < 0.99) { let snug = 9; for (const [turn, spare_] of FAN) { const d = direction(yaw + turn, orbit + this.lifted), c = Math.cos(yaw + turn), n = -Math.sin(yaw + turn); snug = Math.min(snug, this.stands(world, pivot, [c, 0, n], [-d[0], -d[1], -d[2]], sign * room_ * 0.25, high, want) + spare_); } this.snug = ease(this.snug, Math.max(mix(SNUG, 1, this.tight), Math.min(want, snug)), snug < this.snug ? 6 : 1.2, dt); much = Math.min(much, mix(this.snug, want, this.open)); }
      // Beside or above him because of a wall it is no further away than it need be.
      much = Math.min(much, mix(want, this.least() + 0.25, clamp(Math.max(Math.abs(wrap(this.round)), this.raise) / 0.35)));
      least = much; free = this.beforeEngines(base, behind, much);
      const unrisen: Vec3 = [base[0], base[1] - this.over, base[2]], far_ = this.over > 0.01 ? this.beforeEngines(unrisen, plain, Math.min(this.stands(world, pivot, right, plain, across, high + this.lift - this.over, want), this.open < 0.99 ? mix(this.snug, want, this.open) : want)) : free;
      free = Math.max(0.12, Math.min(free, this.dodge(dt, world, player, shown, unrisen, plain, far_, z)));
      // Something stood in its way when it went out: it stays in front of that until he or the view has moved.
      if (this.stop < 9) { if (Math.hypot(shown[0] - this.stopAt[0], shown[2] - this.stopAt[1]) > 0.25 || Math.abs(Math.sin((this.yaw - this.stopAt[2]) / 2)) > 0.05 || Math.abs(this.pitch - this.stopAt[3]) > 0.1 || Math.abs(this.part - this.stopAt[4]) > 0.1) { this.stop = 9; this.aside = false; } else free = Math.min(free, this.stop); }
      // In at 3 m/s and out at 1, and near to him slower still: what counts is how much larger he becomes.
      if (free < this.back) { this.wait = 0.4; this.back = Math.max(free, this.back - this.goes() * dt * Math.min(1, 0.2 + (this.back - free) * 6)); }
      else if (this.back < this.least() - 0.05) this.back = Math.min(free, this.back * (1 + QUICK * dt));
      else if ((this.wait -= dt * (1 + 9 * this.haste)) <= 0) this.back = Math.min(free, this.back + Math.min(OUT + 1.6 * this.open * this.open + 5 * this.haste, 0.1 + 1.1 * this.back + 5 * this.haste) * dt * Math.min(1, (free - this.back) * 3 + 0.05));
      // On his way such a wall is left out of the picture, see `thin`. Where he and the view stand still the lens comes in and stays there.
      // Only a wall that really is between them, or one the lens would stand in, brings it in at once. An edge that passes in a tenth of a second does not.
      let now = this.stands(world, pivot, right, behind, across, high + this.lift, this.back); const in_ = now < this.back - 0.02;
      // Nearer, but no nearer than it may be, he would be seen: then it goes there quickly, and no wall need be left out.
      if (in_ && now >= this.least() - 0.05) { this.back = Math.max(now, this.back * (1 - QUICK * dt)); if (settled) { this.stop = now - 0.01; this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; } }
      this.sided += dt; this.cut = ''; this.behindWall = in_ ? this.behindWall + dt : 0; if (jumped) this.back = Math.min(want, now); else if (in_ && (this.stays > 0 || this.shut > 0.03) && (this.behindWall > 0.12 || (this.behindWall > 0.02 && !this.passes(world, views, sign * this.beside(world, views[1].pivot, views[1].right, sign, room_ * this.part, false), high + this.lift)))) { this.cut = `${this.back.toFixed(2)} to ${now.toFixed(2)}, ${this.behindWall > 0.1 ? 'hidden' : 'in a wall'}, part ${this.part.toFixed(2)} of ${take}, soon ${much.toFixed(2)}, turns ${this.spins.toFixed(1)}`;
        // Nearer to his shoulder or behind his head it may keep its distance: a hand's breadth aside is seen far less than twice his size.
        // But only once in a while: if that is undone at once, the two would take turns for ever.
        const again = this.sided < 0.5; if (now < this.back - 0.25 && !again) for (const part of PARTS) { const aside = sign * this.beside(world, pivot, right, sign, room_ * part, false), there = this.stands(world, pivot, right, behind, aside, high + this.lift, this.back); if (there > now + 0.2) { now = there; this.part = this.chosen = part; this.aside = true; this.sided = 0; for (const i of [0, 2]) base[i] = pivot[i] + right[i] * aside; } }
        // A post with room behind it, and he fills the picture: once over it to the other side. Otherwise it stays on this one.
        const over_ = now < 0.8 && free > now + 0.3 ? this.stands(world, pivot, right, behind, across, high + this.lift, free) : 0; if (over_ > now + 0.3) this.back = over_; else if (this.aside && now > this.back - 0.02) { this.stop = 8; this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; } else { this.back = now; this.stop = Math.max(0.12, now - 0.01); this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; }
        this.behindWall = 0; }
      if (!settled) this.tight = ease(this.tight, clamp((1.15 - Math.min(least, this.before)) / 0.75), 7, dt); this.close = clamp((1.15 - this.back) / 0.75);
    }
    for (let i = 0; i < 3; i++) this.stood[i] = shown[i];
    // The blow drives the lens back too, as far as there is room.
    const ridden = driving ? this.back : Math.min(this.back + shove * punch, Math.max(this.back, free + 0.12));
    for (let i = 0; i < 3; i++) this.position[i] = base[i] + behind[i] * ridden;
    if (this.apart) { const k = this.apart * this.apart * (3 - 2 * this.apart); for (let i = 0; i < 3; i++) this.position[i] = mix(this.position[i], this.spot[i], k); }
    // Under water with him, and out of it with him. Not a lens that stands apart, or one that a scene has raised above the surface.
    if (world?.under) {
      const separate = driving || this.apart > 0.3 || (this.guide?.low ?? 0) < 0;
      const previous = this.dip;
      this.dip = ease(previous, separate ? 0 : lensDip(world, base, this.position), 12, dt);
      // At the edge of the flood the water behind him may be higher than at his shoulder.
      // Lift at up to 2.4 m/s. Even a long frame should add at most 4 cm at the bank.
      // Check the whole rise for headroom before starting it.
      if (!separate && !player.under && !player.swimming && !player.stunt && !player.aiming && depthAt(world, ...shown) > 0 && depthAt(world, ...base) < -0.12) {
        const [x, y, z] = this.position, rise = depthAt(world, x, y, z) + 0.45;
        if (rise > this.dip && rise > 0 && !world.blocked(x, y + rise - 0.1, z, 0.15, 0.2) && solidRay(world, this.position, [0, 1, 0], rise + 0.1, true) >= rise) {
          // His step and the water correction share the same rise budget.
          const room = Math.min(previous, this.hangs - y) + Math.min(0.04, 2.4 * dt);
          this.dip = Math.max(this.dip, Math.min(rise, room));
        }
      }
      this.position[1] += this.dip;
    }
    awnings().duck(base, this.position, world);
    // He climbs on a rail or a sill with a ceiling over it: he rises by a metre in a moment, and the lens would go with him through the beam over the door and what hangs
    // under the ceiling. It stays under that and looks up at him a little.
    // Not when he falls: past the floors below there is always a ceiling, and the lens has to go down with him.
    let stoops = 0; if (world && !strict && !world.under && player.velocity[1] > -3 && (player.stance === 'mantle' || this.stoop)) {
      const low = shown[1] + 0.8, roof = low + solidRay(world, [this.position[0], low, this.position[2]], [0, 1, 0], 3, true); if (roof < low + 2.99) stoops = Math.max(0, this.position[1] - Math.max(low, roof - HANGS)); }
    // No quicker than it would rise: it stays where it was, it does not duck.
    stoops = Math.min(stoops, this.stoop + Math.max(0, this.position[1] - this.hangs)); this.hangs = this.position[1];
    this.stoop = Math.max(stoops, this.stoop < 0.005 ? 0 : ease(this.stoop, 0, 6, dt)); this.position[1] -= this.stoop;
    // Never under what one sees of the ground: over the lawn of the stadium lies mud that nobody's feet know of.
    if (world && !driving && !world.under) this.position[1] = Math.max(this.position[1], surface(null, this.position[0], this.position[2], this.position[1] + 0.6) + 0.12);
    // In the water with him, but not of it: with the surface a hand under the lens, what is left out of the picture before it (see `thin`) is the water he swims in, and one looks at the bed.
    const swims = !driving && this.apart < 0.3 && (this.guide?.low ?? 0) < 0 && world?.under ? 1 : 0, top_ = swims ? world!.waterHeight(this.position[0], this.position[2], this.position[1] + 1) : -Infinity;
    this.floats = ease(this.floats, Number.isFinite(top_) ? Math.max(0, top_ + OVER_WATER - this.position[1]) : 0, 5, dt); this.position[1] += this.floats;

    camera.position.fromArray(this.position);
    this.tips(dt); const hand = [yaw - this.round, pitch + this.raise]; this.shows(dt, hand[0], hand[1], shown, player); if (this.stoop && !player.aiming) { this.bows -= Math.atan(this.stoop / 1.6); this.tip = this.lifted + this.bows; }
    // It cuts to another place: then this picture is taken from there already, and not once more from inside him.
    if (!again) { const why = this.sidles(dt, world, player, shown, pivot, sign, usual, base[1] - pivot[1], strict, driving, jumped); if (why) { this.update(0, player, shown, world, camera, vehicle, true); this.cut = why; return; } }
    const lies = this.lies(dt, player, shown, world, hand); if (lies) camera.position.fromArray(this.position);
    if (this.lifts(dt, player, shown, world, hand[0] + this.glance, hand[1] - this.bows, driving)) camera.position.fromArray(this.position);
    const base_ = { at: [...this.position] as Vec3, yaw: hand[0] + this.glance, pitch: hand[1] - this.bows }, blow = this.blows(dt, player, shown, world, hand, base_); if (blow) camera.position.fromArray(this.position);
    this.about = world;
    const falling = !driving && !player.under && !player.swimming && !!(this.down?.falls || player.floored || down);
    const stunt = player.stunt, ledge = world?.course;
    // Start the catch on the slide. Waiting for contact leaves too little
    // time to get around the tipping deck at the normal turn rate.
    if (jumped || driving || player.under || player.swimming || stunt && stunt.kind !== 'skid') this.sliding = 0;
    else if (stunt?.kind === 'skid' && ledge) {
      const i = ledge.def.edges?.findIndex(e => e.holds && e.on !== undefined && ledge.piece(e.on) === stunt.on && ledge.open(e)) ?? -1;
      if (i >= 0) {
        const edge = ledge.edge(i);
        if (edge.ox*player.velocity[0] + edge.oz*player.velocity[2] > 1) {
          this.sliding = 0.65;
          this.rim = Math.atan2(edge.ox,edge.oz);
        }
      }
    }
    let grip: { lip: Vec3; normal: number; slide?: boolean } | undefined;
    if (stunt && ledge && (stunt.kind === 'hang' || stunt.kind === 'held' || stunt.kind === 'lift' || stunt.kind === 'pull') &&
        ledge.def.edges?.[stunt.on]) {
      const edge = ledge.edge(stunt.on), u = stunt.u ?? 0;
      grip = { lip: [edge.a[0]+edge.tx*u, edge.a[1]+edge.ty*u, edge.a[2]+edge.tz*u], normal: Math.atan2(edge.ox,edge.oz) };
    } else if (this.sliding > 0) {
      this.sliding -= dt;
      // Until the catch, frame his sliding torso, then his shoulders in the air.
      grip = { lip: [shown[0],shown[1]+(stunt ? 0.75 : 1.35),shown[2]], normal: this.rim, slide: true };
    }
    // In a crowd the wide impact view can climb over the witnesses before
    // the hit. Approach on the same low arc used to follow the fall.
    const crowded = !!(guided && this.strike && this.strike.secs > 0 && this.strike.secs < 1.55 &&
      folk.filter(q => Math.hypot(q[0]-shown[0], q[1]-shown[1], q[2]-shown[2]) < 4).length >= 3);
    const ahead = crowded || !!(this.fallen.before && this.culprit?.car) || !!(this.strike && !driving && !player.aiming && this.strike.secs > 0 && this.strike.secs < 0.38 && this.strike.within(shown));
    // In a narrow room moves() already steers the eye and shows() keeps him
    // inside the frame. A second lag on the view alone would lose him.
    const sidling = !lies && (blow ? !this.guide?.pull : !!(this.round || this.raise));
    // A rider needs the normal chase height even if a blow was already
    // expected before takeoff. Keep the catch orbit for somebody hanging.
    const riding = !grip && (falling || ahead || this.steady.holding) &&
      aboard(player, shown, ledge, this.drawTick ?? ledge?.now ?? 0);
    if (riding) this.steady.release();
    const [heading, elevation] = this.steady.frame(dt,shown,this.down,falling && !riding,this.position,hand[0]+this.glance,hand[1]-this.bows,input[0],input[1],this.clearFall,jumped,ahead && !riding,grip,sidling,crowded && !riding);
    this.glance = wrap(heading-hand[0]); this.bows = hand[1]-elevation; this.tip = this.lifted+this.bows;
    camera.position.fromArray(this.position);
    const roll = cant * punch + (road?.roll ?? 0) + this.slant * (driving ? 0 : 1);
    camera.rotation.set(elevation, heading, roll, 'YXZ');
    const scope = SCOPED[player.weapon] ?? 0.72;
    let fov = settings.fov * (1 + (scope - 1) * z) + 3 * this.pace + this.wider * (1 - z) + this.close * (17 - 6 * z) + (road ? road.wider : driving ? Math.min(8, speed * 0.3) : 0);
    // A wall brought it in at once: then the picture grows wider for that moment, and he becomes larger little by little and not by a leap.
    const half = (v: number) => Math.tan((v * Math.PI) / 360), size = 1 / (Math.max(0.12, ridden) * half(fov)); if (strict || jumped) this.size = size; else {
      this.size = Math.max(this.size * (1 - GROWS * dt), Math.min(this.size * (1 + GROWS * dt), size)); if (size > this.size) { const need = (Math.atan(1 / (Math.max(0.12, ridden) * this.size)) * 360) / Math.PI; fov = Math.max(fov, Math.min(WIDEST, need)); this.size = 1 / (Math.max(0.12, ridden) * half(fov)); }
    }
    fov = mix(mix(fov, settings.fov, lies), Math.max(settings.fov, Math.min(fov, settings.fov + 8)) + this.blowLens.wider, blow);
    fov += (Math.min(fov,48)-fov)*this.steady.closeUp;
    let near = driving || down || lies || blow || this.apart > 0.05 || !world ? NEAR : Math.min(swims ? NEAR_WATER : Infinity, this.thin(dt, world, player, shown, hand[1] - this.bows, hand[0] + this.glance, fov));
    const eye: Vec3 = [...this.position];
    if (world && this.cleans) {
      // What follows is only for the picture: where the lens would stand without it goes on by itself, or one would push the other.
      this.widened = Math.max(this.widened - 25 * dt, 0); fov = Math.min(Math.max(fov, WIDEST), fov + this.widened); this.wider_ = 0; near = this.began = this.clean(dt, eye, world, near, shown, player, hand[1] - this.bows, hand[0] + this.glance, fov, driving, !driving && (player.aiming || z > 0.05));
      // Nearer to him for that he is not larger at once: the picture grows wider and narrows again within a second.
      fov = Math.min(Math.max(fov, WIDEST), fov + this.wider_); }
    if (this.previousLook) { this.previousLook[2] = this.yaw; this.previousLook[3] = this.pitch; }
    climbAim.delete(camera);
    if (world && stunt?.kind === 'climb') {
      const climbing = this.climbView(camera, world, player, shown, stunt.on, fov, eye);
      if (climbing !== undefined) { fov = climbing; near = NEAR; }
    }
    if (world?.under && !driving && (player.swimming || player.under || swept(player))) {
      // The bank slopes. Sample the water at the corrected lens after
      // collision, since his head can be on the other side of a sill.
      const depth = depthAt(world,...eye);
      if (Number.isFinite(depth)) {
        const lift = player.under ? Math.min(0,depth-0.32) : Math.max(0,depth+0.48);
        const end: Vec3 = [eye[0],eye[1]+lift,eye[2]];
        if (lift && !inside(world,end) && !sunk(world,shown,end) &&
          solidRay(world,eye,[0,Math.sign(lift),0],Math.abs(lift)+0.12,true) > Math.abs(lift)+0.1) {
          eye[1] = end[1];
        }
        near = Math.min(near,0.16);
      }
    }
    if (world && this.cleans) {
      const mounted = vehicle === 'horse' && !player.aiming;
      if (!mounted) this.track.length = 0;
      if (mounted && this.saddle(world,shown,player,eye,camera)) near = NEAR;
      if (this.rideView(world,shown,player,eye,camera)) near = NEAR;
      // Come off a wide climb gradually. A single frame from 93 to 43
      // degrees is a cut even if the lens barely moved.
      if (!jumped && this.down && !SCOPED[player.weapon] && this.lastDraw) fov = Math.max(fov,this.high-96*this.elapsed);
      const framed = !driving && !!this.down && !SCOPED[player.weapon] && player.aiming &&
        (this.lastDraw?.moving || this.outside(eye,shown,heading,elevation,fov,camera.aspect || 16/9) ||
         this.outside(eye,shown,heading,elevation,fov,camera.aspect || 16/9,true));
      const follow = (!driving || mounted) && ((!!this.down && (!player.aiming || framed)) || climbAim.has(camera)) &&
        (!this.apart || this.movingSubject);
      // The room solver can explicitly cut to the opposite shoulder
      // if the old one starts behind a wall. Before we have a body
      // pose, keep that cut instead of interpolating through the wall.
      if (!this.down && !driving && (again || this.cut) && !climbAim.has(camera)) this.lastDraw = undefined;
      if (this.travel(world,this.elapsed,shown,eye,camera.rotation.y ?? heading,camera.rotation.x ?? elevation,camera.rotation.z ?? roll,camera,follow,fov,input)) near = NEAR;
      if (framed && !climbAim.has(camera)) {
        // An obstacle shifted the shoulder. Project the same gun target as
        // on a climb, so the reticle follows it during the move.
        const origin: Vec3 = [player.position[0],player.position[1]+eyeHeight(player)-0.09,player.position[2]];
        climbAim.set(camera,aimPoint(world,this.army ?? undefined,DEATH,this.position,
          direction(this.yaw+this.glance,this.pitch-this.tip),origin));
      }
    } else this.lastDraw = undefined;
    this.steady.remember(eye);
    camera.position.fromArray(eye);
    this.high = fov;
    if (Math.abs(camera.fov - fov) > 0.01 || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  // On a descent the next horse is still on the high ground. Step to
  // the open side before its head passes between camera and saddle.
  private track: Vec3[] = [];
  private saddle(world: World, feet: Vec3, player: PlayerState, eye: Vec3, camera: THREE.PerspectiveCamera) {
    const at: Vec3 = [feet[0],feet[1]+1.65,feet[2]];
    const [yaw] = anglesTo(eye,at);
    const x = Math.sin(yaw), z = Math.cos(yaw);
    const radius = Math.hypot(eye[0]-at[0],eye[2]-at[2]);
    // In a low passage the path just taken by the rider is a better
    // guide to the opening than extending a line through the corner.
    const track = this.track, last = track[0];
    const step = last ? Math.hypot(feet[0]-last[0],feet[2]-last[2]) : Infinity;
    if (step > 2) track.length = 0;
    if (step > 0.16) {
      track.unshift([...feet] as Vec3);
      if (track.length > 23) track.pop();
    }
    const low = solidRay(world,at,[0,1,0],2.45,true) < 2.4;
    if (low && world.course && this.others?.vehicles.some(v => v.id !== player.vehicle && v.kind === 'horse' &&
      Math.hypot(v.position[0]-feet[0],v.position[2]-feet[2]) < 6)) {
      for (let i=track.length-1;i>=0;i--) {
        const point = track[i];
        const a = point[0]-at[0], b = point[2]-at[2], l = Math.hypot(a,b);
        if (l > 2.85 || l < 1.25) continue;
        const d: Vec3 = [a/l,0,b/l];
        const h = Math.min(0.59,solidRay(world,at,[0,1,0],0.88,true)-0.26);
        const q: Vec3 = [point[0],at[1]+h,point[2]];
        if (inside(world,q) || solidRay(world,q,[-d[0],0,-d[2]],l,true) < l-0.03) continue;
        for (let i=0;i<3;i++) eye[i] = q[i];
        const [turn,tilt] = anglesTo(eye,at);
        camera.rotation.set(tilt,turn,0,'YXZ');
        return true;
      }
    }
    if (radius < 2.5) return false;
    let back = radius;
    for (const horse of this.others?.vehicles ?? []) {
      if (horse.kind !== 'horse' || horse.id === player.vehicle || horse.health <= 0) continue;
      const dx = horse.position[0]-at[0], dz = horse.position[2]-at[2];
      const along = dx*x + dz*z, side = Math.abs(dx*z - dz*x);
      if (along < 1 || along > back+1.8 || side > 1.55 || Math.abs(horse.position[1]-feet[1]) > 4) continue;
      back = Math.min(back,Math.max(2.8,along-1.12) + 0.5*side);
    }
    if (back >= radius) return false;
    const r = Math.min(radius,Math.max(back,3.65)), high = Math.max(0.35,eye[1]-at[1]);
    for (const side of [1.45,-1.45,0]) {
      const out = side ? r : back;
      const l = Math.hypot(out,side,high);
      const d: Vec3 = [(x*out+z*side)/l,high/l,(z*out-x*side)/l];
      if (solidRay(world,at,d,l+0.17,true) < l+0.16) continue;
      for (let i=0;i<3;i++) eye[i] = at[i]+l*d[i];
      const [face,pitch] = anglesTo(eye,at);
      camera.rotation.set(pitch,face,0,'YXZ');
      return true;
    }
    return false;
  }

  // Over the bed the cab roof is between him and any view from the
  // bonnet. Walk round the open side of the truck before the turn.
  private rideView(world: World, feet: Vec3, player: PlayerState, eye: Vec3, camera: THREE.PerspectiveCamera) {
    const course = world.course;
    if (!course || player.vehicle !== null || player.aiming || climbAim.has(camera) || player.floored) return;
    const truck = this.others?.vehicles.find(v => v.held !== undefined && v.kind === 'pickup' &&
      Math.hypot(v.position[0]-feet[0],v.position[2]-feet[2]) < 4);
    if (truck?.held === undefined) return;
    const tick = this.drawTick ?? course.now, floor = support(player,feet,course,tick);
    if (floor !== truck.held && (floor<0 || !rides(course,floor,truck.held))) return;
    const pose = course.poseAt(truck.held,tick);
    const [x,,z] = toLocal(pose,feet);
    const rear = Math.atan2(pose.r[6],pose.r[8]);
    const previous = this.lastDraw ? anglesTo(this.lastDraw.eye,this.lastDraw.feet)[0] : rear;
    const side = Math.sign(x) || Math.sign(wrap(previous-rear)) || 1;
    const want = wrap(camera.rotation.y-rear);
    // When the shot calls for both the cab and the person on the bed,
    // stay on the side of the handrail he is gripping. Keep a little
    // space above the load to see the landing and the knees.
    const gaze = course.state?.gaze;
    const carried = course.def?.pieces?.[truck.held];
    const aboard = !!gaze?.on && carried?.id === gaze.on;
    // See over the end of the bed as the weight comes down. A truck
    // may have several knocks; only the first hard landing takes us up.
    const hit = aboard && carried?.cues?.find(c => c.what === 'hit' && (c.energy ?? 0.5) >= 0.7);
    const remaining = hit ? hit.t-course.age(truck.held,tick) : Infinity;
    const high = clamp((1.12-remaining)/0.85) * clamp((remaining+0.9)/0.6);
    const angle = aboard ? side*1.15 : Math.abs(want) > 1.7 ? 1.22*side : Math.max(-1.3,Math.min(1.3,want));
    const body: Vec3 = [feet[0],feet[1]+0.96,feet[2]];
    let best = Infinity;
    for (const offset of [angle,side*1.23,side*0.78,0,-side*0.78,-side*1.23]) {
      const turn = rear+offset;
      const score = Math.abs(angle-offset)*(aboard ? 0.7 : 0.28) + Math.abs(wrap(turn-previous))*0.48;
      if (score>=best) continue;
      const slope = aboard ? 0.37 + high*0.64 : 0.16;
      const scale = 1/Math.hypot(1,slope);
      const ray: Vec3 = [Math.sin(turn)*scale,slope*scale,Math.cos(turn)*scale];
      const reach = (aboard ? 4.1-high*0.85 : 3.65)/scale;
      const r = Math.min(reach,solidRay(world,body,ray,reach+0.25,true)-0.24);
      if (r < 2.3) continue;
      const q: Vec3 = [body[0]+r*ray[0],body[1]+r*ray[1],body[2]+r*ray[2]];
      const cost = score+(reach-r)*0.4+Math.max(0,1.5-z)*Math.max(0,0.6-Math.abs(offset));
      if (cost>=best || inside(world,q) || sunk(world,body,q)) continue;
      best = cost;
      for (let i=0;i<3;i++) eye[i]=q[i];
    }
    if (!Number.isFinite(best)) return;
    const [face,tilt] = anglesTo(eye,body);
    camera.rotation.set(tilt,face,0,'YXZ');
    return true;
  }

  // clean(), a climb and the fall can each choose a new position in one
  // picture. Budget their combined travel here, after the last choice. The
  // uncorrected gun ray stays in this.position for the next simulation step.
  private lastDraw?: { eye: Vec3; feet: Vec3; yaw: number; pitch: number; speed: number; lag: number; moving: boolean };
  private elapsed = 0;
  private missing = 0;

  private outside(eye: Vec3, feet: Vec3, yaw: number, pitch: number, fov: number, aspect: number, hips = false) {
    if (!this.down) return false;
    const head = hips ? this.down.hips : this.down.head;
    const x = feet[0]+head[0]-eye[0], y = feet[1]+head[1]-eye[1], z = feet[2]+head[2]-eye[2];
    const side = x*Math.cos(yaw)-z*Math.sin(yaw), ahead = -x*Math.sin(yaw)-z*Math.cos(yaw);
    const up = y*Math.cos(pitch)-ahead*Math.sin(pitch);
    const depth = y*Math.sin(pitch)+ahead*Math.cos(pitch);
    return Math.max(Math.abs(side)/aspect,Math.abs(up)) > 0.8*depth*Math.tan(fov*Math.PI/360);
  }

  private travel(world: World, dt: number, feet: Vec3, eye: Vec3, yaw: number, pitch: number,
    roll: number, camera: THREE.PerspectiveCamera, follow: boolean, fov: number, input: readonly number[]) {
    const last = this.lastDraw;
    const frame: NonNullable<typeof this.lastDraw> = this.lastDraw = { eye, feet: [...feet] as Vec3, yaw, pitch, speed: 0, lag: 0, moving: false };
    if (!last) { this.missing = 0; return false; }
    const step: Vec3 = [feet[0]-last.feet[0],feet[1]-last.feet[1],feet[2]-last.feet[2]];
    const walk = Math.hypot(...step);
    if (walk > 2.5) { this.missing = 0; return false; } // checkpoint or cut
    const old = last.eye;
    const from: Vec3 = [old[0]+step[0],old[1]+step[1],old[2]+step[2]];
    // As he drops past a ledge, the previous shoulder may still be
    // standing on the upper floor. Check the sight line a short fall
    // ahead and get over the opening while there is still headroom.
    let dropping = false;
    if (follow && dt > 0 && step[1] < -1.8*dt && !climbAim.has(camera) && !this.track.length) {
      const ahead = Math.min(3,0.32*(-step[1]/dt)+0.5);
      const lower: Vec3 = [feet[0],feet[1]+1.15-ahead,feet[2]];
      const l = Math.hypot(from[0]-lower[0],from[1]-lower[1],from[2]-lower[2]);
      const ray: Vec3 = [(from[0]-lower[0])/l,(from[1]-lower[1])/l,(from[2]-lower[2])/l];
      if (l > 1 && solidRay(world,lower,ray,l,true) < l-0.15 &&
          solidRay(world,lower,[0,1,0],ahead+3.4,true) > ahead+3.2) {
        eye[0] = feet[0]+0.35*ray[0];
        eye[1] = feet[1]+3.65;
        eye[2] = feet[2]+0.35*ray[2];
        dropping = true;
      }
    }
    const dx = eye[0]-from[0], dy = eye[1]-from[1], dz = eye[2]-from[2];
    const gap = Math.hypot(dx,dy,dz), stride = Math.hypot(dx+step[0],dy+step[1],dz+step[2]);
    // A late picture can be followed almost immediately by the next.
    // Allow at most a stride in one draw. If the carrier itself covers
    // more, keep enough travel to stay within a metre of its pace.
    const limit = 20.7*dt;
    const far = Math.max(walk-limit,Math.min(0.82,22*dt),walk-Math.max(0,1.3-last.lag));
    frame.lag = Math.max(0,last.lag+walk-far);
    const turn = Math.min(4*dt,Math.abs(input[0])), orbit = Math.abs(wrap(Math.atan2(eye[0]-feet[0],eye[2]-feet[2])-Math.atan2(from[0]-feet[0],from[2]-feet[2])));
    const crossing = follow && gap > 3*dt && orbit > 1.6*dt+turn;
    const swing = follow && Math.hypot(wrap(yaw-last.yaw-input[0]),pitch-last.pitch-input[1]) > 2*dt;
    const distance = (a: Vec3,b: Vec3) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    // Test where the lens will be in a tenth of a second. A ray down
    // the middle alone misses the jamb until the near plane crosses it.
    const warn = (p: Vec3) => {
      const length = distance(old,p);
      if (length < 0.015 || !dt) return 0;
      const d: Vec3 = [(p[0]-old[0])/length,(p[1]-old[1])/length,(p[2]-old[2])/length];
      const range = length + Math.min(1.8,0.12*length/dt);
      const x = Math.cos(last.yaw)*0.16, z = -Math.sin(last.yaw)*0.16;
      let room = solidRay(world,old,d,range,true);
      for (const side of [-1,1]) {
        const q: Vec3 = [old[0]+side*x,old[1],old[2]+side*z];
        room = Math.min(room,solidRay(world,q,d,range,true));
      }
      return range-room;
    };
    // Use elapsed seconds, including late frames. A hand on the stick
    // can briefly put him at the edge. A held view needs the shoulder.
    const lost = follow && this.outside(eye,feet,yaw,pitch,fov,camera.aspect || 16/9);
    if (!follow) this.missing = 0;
    const low = follow && this.outside(eye,feet,yaw,pitch,fov,camera.aspect || 16/9,true);
    const wall = follow && walk > 2*dt ? warn(eye) : 0;
    // The cab travels with the bed. A point can clear the wall of the
    // garage and still be inside its windscreen. Use the drawn truck pose,
    // including the pitch of the ramp.
    const truck = follow && world.course && this.others?.vehicles.find(v => v.held !== undefined &&
      v.kind === 'pickup' && Math.hypot(v.position[0]-feet[0],v.position[2]-feet[2]) < 4);
    const pose = truck && world.course?.poseAt(truck.held!,this.drawTick ?? world.course.now);
    // During the tumble from a pickup carried by a tipping deck the
    // shoulder can descend under the chassis before the body gets out.
    const tumble = truck && world.course?.def?.pieces?.[truck.held!]?.on;
    const cabin = (p: Vec3, pad = 0.15) => {
      if (!pose || !truck) return false;
      const [x,y,z] = toLocal(pose,p), car = handling[truck.kind];
      return Math.abs(x) < car.width+pad && z > -car.length-pad && z < car.length+0.55+pad &&
        y > 0 && y < vehicleHeight[truck.kind]+pad;
    };
    // Even an unremarkable two-centimetre move can enter a panel
    // when the panel itself is moving.
    if (gap <= limit && stride <= far && !last.moving && !crossing && !swing && !wall &&
        !cabin(eye,0.32) && !lost && !low && !inside(world,eye) && !sunk(world,feet,eye)) {
      this.missing = 0;
      frame.speed = dt ? gap/dt : 0;
      return false;
    }

    // Accelerate into the move and brake over its last metre. The first
    // sphere travels with the player, the second stays in world space.
    const speed = Math.min(this.apart && !this.movingSubject ? 20.7 : 20, Math.max(7,last.speed+120*dt), Math.sqrt(320*gap));
    const approach = (a: Vec3,b: Vec3,k: number): Vec3 =>
      [mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
    // Keep the previous shoulder until both the turn and the move can
    // be made together. A chord through his back would lose him halfway.
    const chest: Vec3 = [feet[0],feet[1]+1.15,feet[2]];
    if (this.down) for (let i=0;i<3;i++) chest[i] = feet[i]+mix(this.down.hips[i],this.down.head[i],0.55);
    const target: Vec3 = [...eye];
    if (follow) {
      const [a] = anglesTo(from,chest), [b] = anglesTo(eye,chest);
      const before = Math.hypot(from[0]-chest[0],from[2]-chest[2]);
      const wanted = Math.hypot(eye[0]-chest[0],eye[2]-chest[2]);
      const reach = 1.45*dt+(pose ? Math.min(turn,2.6*dt) : turn);
      const angle = a+Math.max(-reach,Math.min(reach,wrap(b-a)));
      const inward = step[0]*Math.sin(angle)+step[2]*Math.cos(angle) > 0;
      const safe = wall && inward && wanted > 1.5 ? Math.max(1.5,wanted-wall) : wanted;
      const radius = pose ? Math.max(2.4,safe) : safe;
      const close = dropping ? 13 : Math.min(18,7 + 5*Math.max(0,before-radius-0.5));
      const r = Math.max(before-close*dt,Math.min(before+5*dt,radius));
      target[0] = chest[0]+Math.sin(angle)*r;
      target[2] = chest[2]+Math.cos(angle)*r;
      const level = tumble ? Math.max(eye[1],feet[1]+2.35) : eye[1];
      target[1] = Math.max(from[1]-5*dt,Math.min(from[1]+5*dt,level));
    }
    const remaining = distance(from,target);
    const aim = approach(from,target,remaining ? Math.min(1,speed*dt/remaining) : 1);
    const span = distance(old,aim);
    if (span > far) {
      // The player's step may already exceed the world budget. Project
      // from a point on it that belongs to both spheres of allowed travel.
      const anchor = walk <= far ? from : approach(old,from,far/walk);
      let lo = 0, hi = 1;
      for (let i=0;i<9;i++) {
        const t = (lo+hi)/2;
        if (distance(old,approach(anchor,aim,t)) > far) hi = t;
        else lo = t;
      }
      for (let i=0;i<3;i++) aim[i] = mix(anchor[i],aim[i],lo);
    }

    // A straight interpolation can cut a corner even when both ends
    // are clear. Feel along the travel direction and around either side.
    const clear = (p: Vec3) => !cabin(p) && !inside(world,p) && !sunk(world,chest,p) &&
      (!!world.boxes || !world.blocked(p[0],p[1]-0.02,p[2],0.02,0.04));
    const trapped = !clear(old);
    const path = (p: Vec3) => {
      const length = distance(old,p);
      if (trapped || length < 0.001) return clear(p);
      const ray: Vec3 = [(p[0]-old[0])/length,(p[1]-old[1])/length,(p[2]-old[2])/length];
      return solidRay(world,old,ray,length+0.07,true) >= length+0.065 && clear(p);
    };
    const blocked = (p: Vec3) => {
      const length = distance(p,chest);
      if (length<0.35) return false;
      const d: Vec3 = [(chest[0]-p[0])/length,(chest[1]-p[1])/length,(chest[2]-p[2])/length];
      return solidRay(world,p,d,length,true) < length-0.18;
    };
    let next = aim;
    if (!path(aim) || follow && (blocked(aim) || wall || cabin(aim,0.32))) {
      let best = Infinity;
      // Try sliding along the face, then a shorter step, then holding.
      const tryStep = (p: Vec3) => {
        if (distance(p,from)>limit+1e-6 || distance(p,old)>far+1e-6) return;
        let cost = distance(p,aim)+0.1*distance(p,eye);
        const extra = distance(p,chest)-Math.max(4,distance(eye,chest));
        if (extra > 0) cost += 1.5*extra;
        if (cost >= best || !path(p)) return;
        if (cabin(p,0.32)) cost += 0.5;
        if (follow && blocked(p)) cost += 1.4;
        // The warning is in metres ahead, the cost is in metres this
        // frame. Charging a whole lookahead to a single step rewards
        // standing still forever, especially at high frame rates.
        if (wall && cost < best) cost += Math.min(0.45*span,0.36*warn(p));
        if (cost >= best) return;
        best = cost;
        next = [...p];
      };
      tryStep(aim);
      tryStep(old);
      tryStep(from);
      const direct = distance(from,chest);
      if (direct > 1.5) tryStep(approach(from,chest,Math.min(limit,direct-1.5)/direct));
      if (walk>far) tryStep(approach(old,from,far/walk));
      for (const t of [1,0.5]) {
        const r = limit*t;
        tryStep(approach(old,aim,t*0.8));
        for (let i=0;i<3;i++) for (const sign of [-1,1]) {
          const p: Vec3 = [...aim];
          p[i] = old[i];
          tryStep(p);
          p[i] = from[i]+sign*r;
          tryStep(approach(from,p,Math.min(1,r/(distance(p,from)||1))));
        }
      }
      // A scripted reposition can leave no clear point in the
      // intersection. Stop at the last clear step instead of pushing
      // the lens through a wall along the rejected straight line.
      if (!Number.isFinite(best) && !trapped) {
        next = old;
        for (const fraction of [0.9,0.75,0.5,0.25]) {
          const shorter = approach(old,aim,fraction);
          if (path(shorter)) { next = shorter; break; }
        }
      }
    }
    frame.speed = dt ? distance(from,next)/dt : 0;
    frame.moving = distance(next,eye)>0.001;
    for (let i=0;i<3;i++) eye[i] = next[i];
    if (follow) {
      // Hold the man inside the frame while the old shoulder catches up.
      const [face,tilt] = anglesTo(eye,chest);
      const half = Math.tan(fov*Math.PI/360);
      const excess = (a: number,k: number) => Math.sign(a)*Math.max(0,Math.abs(a)-Math.atan(k*half));
      const preferred = yaw, elevation = pitch;
      if (dropping || this.missing >= 0.3 && !climbAim.has(camera)) { yaw = face; pitch = tilt; }
      if (pose && truck && !climbAim.has(camera)) {
        const [feetYaw,feetTilt] = anglesTo(eye,feet);
        const centre = world.course?.state?.gaze;
        const wide = centre?.on && world.course?.def?.pieces?.[truck.held!]?.id === centre.on;
        yaw = wide ? anglesTo(eye,[chest[0]-pose.r[6]*0.65,chest[1],chest[2]-pose.r[8]*0.65])[0] : feetYaw;
        pitch = Math.min(tilt,feetTilt+Math.atan(0.75*half));
      }
      const crossingLip = dropping || climbAim.has(camera);
      yaw += excess(wrap(face-yaw),crossingLip ? 0.22 : 0.44);
      pitch += excess(tilt-pitch,crossingLip ? 0.14 : 0.26);
      const base = last.yaw+(pose ? 0 : Math.sign(input[0])*turn);
      const high = last.pitch+(pose ? 0 : Math.max(-4*dt,Math.min(4*dt,input[1])));
      const x = wrap(yaw-base), y = pitch-high;
      // At a lip the lens goes from above him to beside him. Start
      // matching that angle before his head reaches the edge.
      const error = Math.hypot(wrap(face-base),tilt-high);
      const chase = Math.max(crossingLip ? 1.6*clamp((error-0.22)/0.36) : 0,
        2.6*clamp((error-0.52)/0.39), 2*clamp(this.missing/0.3));
      const scale = Math.min(1,dt*(Math.PI/2+chase)/(Math.hypot(x,y)||1));
      frame.yaw = base + x*scale;
      frame.pitch = high + y*scale;
      // When a ceiling forces us closer the same turn fills more of
      // the frame. Keep both ends of the torso in the safe rectangle.
      if (this.down) {
        const to = face, up = tilt;
        const body = Math.asin(Math.min(1,0.55*distance(this.down.head,this.down.hips)/Math.max(0.01,distance(eye,chest))));
        const across = Math.max(0,Math.atan(0.74*(camera.aspect || 16/9)*half)-body);
        const above = Math.max(0,Math.atan(0.74*half)-body);
        const off = wrap(to-frame.yaw);
        frame.yaw += off-Math.max(-across,Math.min(across,off));
        frame.pitch = Math.max(up-above,Math.min(up+above,frame.pitch));
      }
      // A new pose can change the safe rectangle all at once. Ease
      // into it, retaining the hard recovery if his head has been lost.
      const pan = wrap(frame.yaw-base), rise = frame.pitch-high;
      const ease = Math.min(1,(2.2+chase)*dt/(Math.hypot(pan,rise)||1));
      if (ease < 1 && this.missing < 0.3) {
        frame.yaw = base+pan*ease;
        frame.pitch = high+rise*ease;
        frame.moving = true;
      }
      // Measure the picture we actually drew. The proposed shoulder
      // can see him while the travelling camera is still losing him.
      this.missing = this.outside(eye,feet,frame.yaw,frame.pitch,fov,camera.aspect || 16/9) ? this.missing+dt : 0;
      frame.moving ||= Math.hypot(x,y)*(1-scale)>0.002 || Math.hypot(wrap(preferred-frame.yaw),elevation-frame.pitch)>0.002;
      camera.rotation.set(frame.pitch,frame.yaw,roll,'YXZ');
    }
    return frame.moving;
  }

  private readonly plane = new ClimbPlane();
  private readonly axis = new Float32Array(3);

  /** A climber's torso follows the slope. The hand and gun keep their
   * original ray. Only the picture moves around the drawn body. */
  private climbView(camera: THREE.PerspectiveCamera, world: World, player: PlayerState, shown: Vec3, line: number, fov: number, eye: Vec3) {
    const course = world.course, plane = this.plane;
    if (!course || !plane.read(course, line, shown, this.drawTick)) return;
    plane.orient(0);
    const v = this.axis;
    rotate(v, 0, plane.rotation, 0, 0, 1.2, 0.25 - plane.gap);
    const chest: Vec3 = [...shown];
    for (let i = 0; i < 3; i++) chest[i] += this.down ? mix(this.down.hips[i], this.down.head[i], 0.56) : v[i];

    // Keep the gun's target, including when he looks down the ramp from
    // under its lip. Stand back on the free side of the plane.
    const origin: Vec3 = [player.position[0], player.position[1]+eyeHeight(player)-0.09, player.position[2]];
    const target = aimPoint(world, this.army ?? undefined, DEATH, this.position,
      direction(this.yaw+this.glance, this.pitch-this.tip), origin);
    const [yaw,pitch] = anglesTo(chest,target);
    rotate(v, 0, plane.rotation, 0, 0, 0, 1);
    // Looking down the length of a steep slab, the edge above his
    // head masks his grip. Move across the slope before reaching it.
    const back = Math.sin(yaw)*v[0]+Math.cos(yaw)*v[2];
    const weight = clamp((-back-0.38)/0.36);
    const old = this.lastDraw?.eye;
    const previous = old ? (old[2]-shown[2])*v[0] - (old[0]-shown[0])*v[2] : 0;
    const hand = Math.cos(yaw)*v[0]-Math.sin(yaw)*v[2];
    const side = Math.sign(Math.abs(previous)>0.3 && Math.abs(hand)<0.35 ? previous : hand) || 1;
    const shoulder = yaw + side*weight*1.24;
    const x = Math.sin(shoulder), z = Math.cos(shoulder), along = x*v[0]+z*v[2];
    const lift = Math.min(1.38, Math.max(-pitch, Math.atan2(-along,v[1]) + 0.14));
    const ray: Vec3 = [x*Math.cos(lift), Math.sin(lift), z*Math.cos(lift)];
    const shift = 0.42*this.zoom*this.shoulder;
    chest[0] += z*shift;
    chest[2] -= x*shift;
    const distance = Math.max(0.1, solidRay(world, chest, ray, 3.98, true)-0.18);
    for (let i=0;i<3;i++) eye[i] = chest[i]+distance*ray[i];

    // Fit his body and the sight line in one picture. Leave the reticle on
    // the target even when the camera must look between him and the target.
    const [face,tilt] = anglesTo(eye,target);
    const gap = tilt+lift, body = Math.atan2(0.85,distance);
    const half = Math.max(0,(Math.abs(gap)-body)*0.5);
    const turn = Math.sign(gap)*half;
    const shared = wrap(face-shoulder)*0.5;
    camera.rotation.set(turn-lift,shoulder+shared,0,'YXZ');
    climbAim.set(camera,target);
    const need = Math.min(1.25, Math.max(half+body,
      Math.atan(Math.tan(Math.min(1.35,Math.abs(shared)+body))/(camera.aspect || 16/9))));
    return Math.min(108,Math.max(fov,360/Math.PI*Math.atan(Math.tan(need)/0.75)));
  }

  /** What hit him, until half a second after he is up again: a car or a horse. It stays in the picture and does not fade, see near.ts. */
  /** A shove can be reported every half second for as long as the same car pushes him. */
  private shoving: Culprit | null = null;
  private get shoved(): boolean { return !!this.shoving && this.shoving === this.culprit; }
  culprit: Culprit | null = null; private since_ = 0; private readonly it: Hit = { at: [0, 0, 0], v: [0, 0, 0] }; private known = false;
  /** Something has touched him. Whoever draws the game says so, and whoever measures the lens. */
  touched(e: { what: string; cause?: string; by?: number; at?: Vec3 }): void {
    if (!['fall', 'shove', 'stagger', 'dead', 'drop'].includes(e.what)) return; const at = e.at ?? this.shown_, had = this.culprit; let found: Culprit | null = null;
    if (e.cause === 'vehicle') { let best = 6; for (const v of this.others?.vehicles ?? []) { const d = Math.hypot(v.position[0] - at[0], v.position[2] - at[2]); if (d < best && v.kind !== 'glassBoat') { best = d; found = { car: true, id: v.id }; } } }
    else if (e.by !== undefined && this.army) { const v = this.army; for (let i = 0; i < v.count; i++) if (v.id[i] === e.by && v.flags[i] & 8) found = { car: false, id: e.by }; }
    const known = !!found && !!had?.whole && had.id === found.id && had.car === found.car;
    if (found && (found.id !== this.culprit?.id || found.car !== this.culprit.car)) { this.culprit = found; this.known = false; }
    if (found && this.culprit) {
      this.shoving = found.car && (e.what === 'shove' || e.what === 'stagger') ? this.culprit : null;
      this.threw = known || e.what !== 'stagger'; this.since_ = 0; this.touch = 0;
    }
  }
  /** Seconds since the touch, 9 before it. */ private touch = 9; /** It struck him. A horse that walks into him and only makes him stagger was not seen coming, and is no blow: it goes for the lens like any other. */ private threw = false; /** It is about to touch him and would stand in the view: the lens goes aside. */ private steps = false;
  /** Riders near him: where they were, at which step of the game, and metres a second. */ private readonly riders = new Map<number, { x: number; z: number; tick: number; v: Vec3 }>();
  /**
   * What will run into him in a moment, a car or a horse. From then on it counts as what hit him: it stays whole, and if it comes through the lens or between the lens and him the lens is on its way
   * aside before that. Asked with `position` where the walking lens has it.
   */
  private comes(dt: number, player: PlayerState, shown: Vec3): void {
    this.touch = Math.min(9, this.touch + dt); const his = player.velocity, { others, army } = this, may = player.vehicle === null && !player.floored && !this.down?.falls && player.stance !== 'dead' && player.stance !== 'downed' && this.touch > 0.5; let soon = Infinity, found: Culprit | null = null, bars = false;
    const ask = (car: boolean, id: number, at: Vec3, yaw: number, half: readonly [number, number], tall: number, v: Vec3, reach = 0) => {
      if (this.culprit && this.culprit.id === id && this.culprit.car === car && this.touch < 9) { const hips: Vec3 = this.down ? [shown[0] + this.down.hips[0], shown[1], shown[2] + this.down.hips[2]] : shown; this.culprit.met = true; this.culprit.whole = this.threw && whole(gap(at, yaw, half, hips), this.touch, (hips[0] - at[0]) * (v[0] - his[0]) + (hips[2] - at[2]) * (v[2] - his[2]) > 1); }
      // Below the knockdown speed in sim/cars.ts, keep the shoulder from the outset.
      // A faster glancing shove is also settled once reported, until this contact expires.
      if (!may || (car && (Math.hypot(v[0], v[2]) < 15 / 3.6 || (this.shoved && this.culprit?.id === id)))) return;
      const t = touches(at, yaw, half, v, shown, his, reach); if (t >= CHARGE) return; if (t < soon) { soon = t; found = { car, id, whole: true }; } const sure = touches(at, yaw, half, v, shown, his, reach, 0.5); if (sure < CHARGE && blocks(at, yaw, half, tall, v, shown, his, this.position, sure)) bars = true;
    };
    // A vehicle taken over by the course no longer sets player.deck.
    // The feet are on a child piece (the bed) or attached by a grip.
    // Compare both on the same clock, before predicting a collision.
    for (const v of others?.vehicles ?? []) {
      if (v.kind === 'glassBoat' || v.id === player.deck || Math.hypot(v.position[0]-shown[0],v.position[2]-shown[2]) >= 30) continue;
      if (v.held !== undefined && this.course) {
        const floor = support(player, shown, this.course, this.drawTick ?? this.course.now);
        if (floor === v.held || (floor >= 0 && rides(this.course, floor, v.held))) continue;
      }
      ask(true, v.id, v.position, 2 * Math.atan2(v.rotation[1], v.rotation[3]), [handling[v.kind].width, handling[v.kind].length], vehicleHeight[v.kind], v.velocity);
    }
    const now = others?.tick; if (army && now !== undefined) for (let i = 0; i < army.count; i++) {
      const id = army.id[i], x = army.x[i], z = army.z[i]; if (!(army.flags[i] & 8) || army.anim[i] === DEATH || army.engine?.[i] || Math.hypot(x - shown[0], z - shown[2]) > 16) { if (this.riders.size) this.riders.delete(id); continue; }
      let r = this.riders.get(id); if (!r) this.riders.set(id, (r = { x, z, tick: now, v: [0, 0, 0] })); const went = now - r.tick; if (went < 0 || went > 15) r.v[0] = r.v[2] = 0; else if (went) { r.v[0] = ((x - r.x) / went) * 30; r.v[2] = ((z - r.z) / went) * 30; } r.x = x; r.z = z; r.tick = now;
      ask(false, id, [x, army.y[i], z], army.yaw[i], HORSE, 2.5, r.v, arm(army.anim[i]));
    }
    const next = found as Culprit | null; if (next) { if (this.culprit?.id !== next.id || this.culprit.car !== next.car) this.known = false; this.culprit = next; this.since_ = 0.5; this.touch = 9; }
    if (this.shoved && !player.floored && !this.down?.falls && player.stance !== 'dead' && player.stance !== 'downed') this.steps = false;
    this.steps = !!this.culprit && (this.touch === 9 ? this.steps || bars : this.steps && this.touch < STAYS); this.fallen.keeps = this.steps || (this.fallen.keeps && !!this.culprit); this.fallen.before = this.steps && this.touch === 9;
  }
  /** Where he was drawn last. */ private readonly shown_: Vec3 = [0, 0, 0];
  /** Where what hit him is now. */
  private hits(dt: number, lost: boolean, shown: Vec3): Hit | null {
    for (let i = 0; i < 3; i++) this.shown_[i] = shown[i]; const c = this.culprit, { it } = this; if (!c) return null; this.since_ = lost && this.since_ < 9 ? Math.min(this.since_ + dt, 0.3) : this.since_ + dt; if (this.since_ > 0.8) { this.culprit = null; return null; }
    let x = 0, y = 0, z = 0; if (c.car) { const v = this.others?.vehicles.find((q) => q.id === c.id); if (!v) { this.culprit = null; return null; } [x, y, z] = v.position; y += vehicleHeight[v.kind] / 2; for (let i = 0; i < 3; i++) it.v[i] = v.velocity[i]; }
    else { const v = this.army; let i = 0; while (v && i < v.count && v.id[i] !== c.id) i++; if (!v || i === v.count || v.anim[i] === DEATH) { this.culprit = null; return null; } x = v.x[i]; y = v.y[i] + 1.1; z = v.z[i]; const r = this.riders.get(c.id); if (r) for (let n = 0; n < 3; n++) it.v[n] = r.v[n]; else if (this.known) { const k = 1 - Math.exp(-10 * dt); [x, y, z].forEach((p, n) => { it.v[n] += ((p - it.at[n]) / Math.max(dt, 1e-3) - it.v[n]) * k; }); } else it.v.fill(0); }
    it.car = c.car; it.at[0] = x; it.at[1] = y; it.at[2] = z; this.known = true; return it;
  }
  /** Metres along a line to the side of a horse with somebody on it, at most `far`. One he lies under does not count. */
  private mounts(from: Vec3, d: Vec3, far: number): number {
    const v = this.army; if (!v) return far; for (let i = 0; i < v.count; i++) {
      if (!(v.flags[i] & 8) || v.anim[i] === DEATH || v.engine?.[i]) continue; const X = from[0] - v.x[i], Y = from[1] - v.y[i], Z = from[2] - v.z[i]; if (X * X + Z * Z > (far + 2) ** 2) continue; const c = Math.cos(v.yaw[i]), s = Math.sin(v.yaw[i]), a = [X * c - Z * s, Y, X * s + Z * c], b = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c], before = this.steps && this.touch === 9, half = before ? [0.55, 0, 1.4] : [0.4, 0, 1.3];
      // The one that hit him rides on: where it will be in a moment counts as well, or the lens steps into its way.
      const own = this.culprit && !this.culprit.car && this.culprit.id === v.id[i], [vx, , vz] = this.it.v; for (const ahead of own && Math.hypot(vx, vz) > 1 ? (before ? AHEADS : [0, 0.2, 0.4]) : [0]) {
      const sx = (vx * c - vz * s) * ahead, sz = (vx * s + vz * c) * ahead; let near = 0, away = far; for (let k = 0; k < 3; k++) { const o = k === 0 ? sx : k === 2 ? sz : 0, low = k === 1 ? 0 : o - half[k], high = k === 1 ? 2.3 : o + half[k]; if (Math.abs(b[k]) < 1e-9) { if (a[k] < low || a[k] > high) away = -1; continue; } const p = (low - a[k]) / b[k], q = (high - a[k]) / b[k]; near = Math.max(near, Math.min(p, q)); away = Math.min(away, Math.max(p, q)); } if (away >= near && near > 0.02) far = Math.min(far, near); }
    } return far;
  }
  /** Hips and head of the picture before, see context.ts. */
  down: Down | null = null; private fallen = new FallLens(); private turned: [hand: number, yaw: number, high: number, pitch: number] | null = null;
  /** He is thrown, lies or gets up: then the other lens takes the picture over, and gives it back when he runs or aims. Returns how much of it. */
  private lies(dt: number, player: PlayerState, shown: Vec3, world: World | null, hand: number[]): number {
    this.comes(dt, player, shown); this.about = world;
    const f = this.fallen, body = this.down, left = (player.floored ?? 0) / 30, out = player.stance === 'dead' || player.stance === 'downed';
    const lost = out || left > 0 || !!body?.falls, free = player.vehicle === null && !player.swimming && !player.stunt && !player.under && player.hooked === undefined;
    // The shoulder can take over before he gets up, unless a wall has pushed it against him
    // or the car is still passing over him. In either case keep the view from the side for now.
    const blocked = body?.falls && left <= GIVES && (Math.hypot(this.position[0] - shown[0], this.position[1] - shown[1] - 1, this.position[2] - shown[2]) < 2 ||
      this.others?.vehicles.some(v => v.kind !== 'glassBoat' && withinVehicle(v, shown[0], shown[2], 0.25)));
    const on = (out || left > GIVES || !!blocked || this.steps) && (!player.aiming || (!!body?.falls && this.sinceShot > 0.4)) && free;
    f.update(dt, body, on, shown, [hand[0], hand[1]], this.position, this.around, (!lost && this.shoved) || player.aiming || (!left && Math.hypot(player.velocity[0], player.velocity[2]) > 2), this.hits(dt, lost, shown));
    const k = f.much, frame = body?.falls && free && !player.aiming && left <= GIVES;
    if (!k && !frame) { this.turned = null; return 0; }
    for (let i = 0; i < 3; i++) this.position[i] = mix(this.position[i], f.place[i], k); {
      // Rather out of the middle for a moment than a whirl. Only the player's own hand turns the picture faster. Up and down comes first, that is where he falls to; what is left of the turn goes to the sides.
      let to = hand[0] + mix(this.glance, this.glance + wrap(f.yaw - hand[0] - this.glance), k), tilt = hand[1] - mix(this.bows, hand[1] - f.pitch, k);
      // His drawn hips can still be on the ground for seconds after he gets control.
      // Look at them from the walking position, easing back to his aim as they rise.
      if (frame && k < 1) {
        const x = this.position[0] - shown[0] - body.hips[0], y = this.position[1] - shown[1] - body.hips[1] - 0.12, z = this.position[2] - shown[2] - body.hips[2];
        const aim = (1 - k) * clamp((1.03 - body.hips[1]) / 0.35);
        to += wrap(Math.atan2(x, z) - to) * aim;
        tilt = mix(tilt, Math.atan2(-y, Math.hypot(x, z)), aim);
      }
      const was = this.turned ?? [hand[0], to, hand[1], hand[1] - this.bows];
      const nods = NODS * dt, pitch = was[3] + Math.max(-nods - Math.abs(hand[1] - was[2]), Math.min(nods + Math.abs(hand[1] - was[2]), tilt - was[3])), left = Math.min(TURNS * dt, Math.sqrt(Math.max(0, (WHIRL * dt) ** 2 - Math.min(nods, Math.abs(pitch - was[3])) ** 2)));
      const most = left + Math.abs(wrap(hand[0] - was[0])), yaw = was[1] + Math.max(-most, Math.min(most, wrap(to - was[1])));
      this.glance = wrap(yaw - hand[0]); this.bows = hand[1] - pitch; this.turned = [hand[0], yaw, hand[1], pitch];
    } this.tip = this.lifted + this.bows; return k;
  }
  private lowers = 0; private drawnBack = 0; /** Degrees the picture was high. */ private high = 60;
  /**
   * He may aim as soon as the rules let him, and his body is still on its way up for half a second: the lens at his shoulder would look over him, and he would be out of the picture.
   * Where the gun points stays as it is. The lens only stands lower and further back, just so much that his head and his hips are at the lower edge, and comes up with him.
   */
  private lifts(dt: number, player: PlayerState, shown: Vec3, world: World | null, yaw: number, pitch: number, driving: boolean): boolean {
    const d = this.down, on = !!d?.falls && this.fallen.much < 0.5 && player.aiming && !driving && !player.under; let low = 0, back = 0; const f = direction(yaw, pitch), up: Vec3 = [-f[1] * -Math.sin(yaw), Math.cos(pitch), -f[1] * -Math.cos(yaw)], at = this.position;
    if (on) {
      const from = (p: Vec3, back_: number) => [shown[0] + p[0] - at[0] + f[0] * back_, shown[1] + p[1] - at[1] + f[1] * back_, shown[2] + p[2] - at[2] + f[2] * back_], along = (v: number[], a: Vec3) => v[0] * a[0] + v[1] * a[1] + v[2] * a[2];
      const chest: Vec3 = [(d!.head[0] + d!.hips[0]) / 2, (d!.head[1] + d!.hips[1]) / 2, (d!.head[2] + d!.hips[2]) / 2]; back = 1.6 * clamp((BEHIND - along(from(chest, 0), f)) / 1.6); if (world) back = Math.min(back, Math.max(0, solidRay(world, at, [-f[0], -f[1], -f[2]], back + 0.2, true) - 0.2));
for (const p of [d!.head, d!.hips]) { const v = from(p, back); low = Math.max(low, (-along(v, up) - Math.max(0.5, along(v, f)) * 0.82 * Math.tan((this.high * Math.PI) / 360)) / Math.max(0.5, up[1])); } low = Math.min(low, 1.3);
    }
    // At once on the way down: the lens for somebody on the ground stands low as well, so this only keeps it from rising past him.
    this.drawnBack = ease(this.drawnBack, back, on ? 45 : 5, dt); this.lowers = ease(this.lowers, low, on ? 45 : 5, dt); if (this.lowers + this.drawnBack < 0.004) { this.lowers = this.drawnBack = 0; return false; }
    for (let i = 0; i < 3; i++) at[i] -= f[i] * this.drawnBack; const floor = surface(world, at[0], at[2], at[1] + 0.3) + 0.25; at[1] = Math.max(Math.min(at[1], floor), at[1] - this.lowers); return true;
  }
  private previousLook?: [number, number, number, number];
  private steady = new Steady();
  private sliding = 0;
  private rim = 0;
  private readonly clearFall = (at: Vec3, eye: Vec3, wallOnly = false) => {
    const d: Vec3 = [eye[0]-at[0],eye[1]-at[1],eye[2]-at[2]], l = Math.hypot(...d);
    if (l < 0.1) return false;
    for (let i=0;i<3;i++) d[i] /= l;
    if (this.glass.ray(at,d,l+0.16) < l+0.15) return false;
    if (wallOnly) return true;
    if (this.around.cars(at,d,l+0.1) < l+0.09) return false;
    for (let t=0.5;t<l;t+=0.35) if (inMan(this.army,[at[0]+t*d[0],at[1]+t*d[1],at[2]+t*d[2]],DEATH)) return false;
    return true;
  };

  /** A checkpoint can replay the very same piece and hit ID. Forget the old fall and the player's override of that one shot. */
  resetImpacts() {
    this.track.length = 0;
    this.lastDraw = undefined;
    this.missing = 0;
    this.previousLook = undefined;
    this.steady = new Steady();
    this.sliding = 0;
    this.strike = this.shoving = this.culprit = this.down = this.turned = null;
    this.touch = 9; this.steps = this.threw = this.known = false;
    this.riders.clear();
    this.pushed = [0, 0];
    this.finds = new Strikes();
    this.blowLens = new BlowLens();
    this.fallen = new FallLens();
  }
  private drawTick?: number;
  /** The big blow: where it is and when, see strikes.ts. The game says it before each picture, and so does whoever measures the lens. */
  strikes(course: Course | null | undefined, tick: number, feet: Vec3, dt: number): void { this.drawTick = tick; this.finds.poor = this.blowLens.poor; this.strike = this.finds.find(course, tick, feet, dt); this.course = course ?? null; }
  /** This mission has a lens of its own in its big moment: what it wants to be seen comes before the blow. */ own = false;
  /** What his mouse has turned since the last picture. */ private pushed: [number, number] = [0, 0];
  /** Who stands here hides what comes down, see near.ts. Empty as long as nothing does. */ hides(eye: Readonly<Vec3>): Vec3[] { return this.blowLens.before(eye, this.strike, this.apart > 0.5); }
  /** Metres to what comes down while the picture is about it, otherwise 0: the dust before it thins out. */ nearest(eye: Readonly<Vec3>): number { const s = this.strike; return s && (this.blowLens.much || this.apart > 0.5) ? Math.max(0, Math.hypot(s.at[0] - eye[0], s.at[1] - eye[1], s.at[2] - eye[2]) - s.radius * 0.5) : 0; }
  strike: Strike | null = null; private course: Course | null = null; finds = new Strikes(); private blowLens = new BlowLens();
  /** The lens goes where it sees him and what comes down. His hand, his gun and a scene that has a place of its own for the lens come first. Returns how much of the picture it has. */
  private blows(dt: number, player: PlayerState, shown: Vec3, world: World | null, hand: number[], base: { at: Vec3; yaw: number; pitch: number }): number {
    const f = this.blowLens, turned = this.pushed; this.pushed = [0, 0]; const may = world !== null && player.vehicle === null && !player.under && this.apart < 0.05 && !this.guide?.stands && !(this.own && this.guide) && !calm.matches; if (!may) { f.reset(); return 0; } this.about = world;
    const his = { aims: player.aiming || this.zoom > 0.3, shoots: this.sinceShot < 0.4, turned }, d = this.down, low = player.stance === 'crouch' ? 0.65 : player.stance === 'downed' || player.stance === 'dead' ? 0.3 : 1, lies = d?.falls === true;
    const part = (y: number): Vec3 => [shown[0], shown[1] + y * low, shown[2]], at = (p: Readonly<Vec3>, q: Readonly<Vec3>, k: number, up = 0): Vec3 => [0, 1, 2].map((i) => shown[i] + p[i] * (1 - k) + q[i] * k + (i === 1 ? up : 0)) as Vec3, him = lies ? { lies, chest: at(d.hips, d.hips, 0, 0.3), parts: [at(d.head, d.hips, 0), at(d.head, d.hips, 0.5), at(d.head, d.hips, 1), /* His legs. */ at(d.head, d.hips, 1.6, 0.1)], low: at(d.head, d.hips, 1.9) } : { chest: part(1.3), parts: [part(1.6), part(1.2), part(0.8)], low: part(0) };
    f.update(dt, this.strike, his, him, [hand[0], hand[1]], base, settings.fov, this.glass, this.guide?.at ?? null); const k = f.much; if (!k) return 0;
    for (let i = 0; i < 3; i++) this.position[i] = mix(base.at[i], f.place[i], k); const turn = wrap(base.yaw - hand[0]), up = base.pitch - hand[1];
    this.glance = turn + wrap(f.turn - turn) * k; this.bows = -mix(up, f.up, k); this.tip = this.lifted + this.bows; return k;
  }
  /** What it asks: walls, whatever moves, and the boards of engines, which only the army knows. */
  private readonly glass: Sees = {
    ray: (from, d, far) => this.boards(from, d, solidRay(this.about, from, d, far, true)),
    free: (from, to, own) => { const d: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], l = Math.hypot(...d); if (l < 0.3) return true; for (let i = 0; i < 3; i++) d[i] /= l; const slack = own >= 0 ? 0.35 : 0.16, hit = solidRay(this.about, from, d, l, true); if (hit < l - slack) { const { course } = this; if (own < 0 || !course) return false; const c = course.ray(...from, ...d, l, true); if (c < 0 || course.distance > hit + 0.05 || (c !== own && !rides(course, c, own))) return false; } return this.boards(from, d, l) > l - slack; },
    room: (p) => !this.about?.blocked(p[0], p[1] - 0.1, p[2], 0.2, 0.2, false, true) && !this.inEngine(...p),
    ground: (p) => surface(this.about, p[0], p[2], p[1] + 0.6),
  };
  /** Is there an engine at all? Asked once in a picture: most games have none. */
  private rolls = false;
  /** Walls, and the boards of an engine: where he walks along a siege tower the lens at his shoulder stood in it. */
  private hard(world: World | null, o: Vec3, d: Vec3, far: number, thin = true): number { const free = solidRay(world, o, d, far, thin); return this.rolls ? this.boards(o, d, free) : free; }
  /** Metres along a line to the side of an engine, at most `far`. A tower that has gone over stands up in walls: its floors. */
  private boards(o: Vec3, d: Vec3, far: number): number {
    const v = this.army; if (!v?.engine) return far; for (let i = 0; i < v.count; i++) {
      const kind = v.engine[i]; if (!kind || kind > ENGINES.length) continue; const X = o[0] - v.x[i], Y = o[1] - v.y[i], Z = o[2] - v.z[i]; if (X * X + Z * Z > (far + 14) ** 2) continue; if (this.strike && Math.hypot(v.x[i] - this.strike.at[0], v.z[i] - this.strike.at[2]) < 3) continue;
      const c = Math.cos(v.yaw[i]), s = Math.sin(v.yaw[i]), a = [X * c - Z * s, Y, X * s + Z * c], b = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c], [w, h, l] = ENGINES[kind - 1], boxes = kind === 4 && v.anim[i] === DEATH ? [2.9, 5.6, 8.3].map((f) => [[f - 0.06, 0, -2.4], [f + 0.06, 4.2, 2.4]]) : [[[-w, 0, -l], [w, h, l]]];
      for (const [low, high] of boxes) { let near = 0, away = far; for (let k = 0; k < 3; k++) { if (Math.abs(b[k]) < 1e-9) { if (a[k] < low[k] || a[k] > high[k]) away = -1; continue; } const p = (low[k] - a[k]) / b[k], q = (high[k] - a[k]) / b[k]; near = Math.max(near, Math.min(p, q)); away = Math.min(away, Math.max(p, q)); } if (away >= near && near > 0) far = Math.min(far, near); }
    } return far;
  }
  private about: World | null = null;
  /** What the lens for somebody lying there asks: walls, and cars and horses, for he lies beside what threw him. */
  private readonly around: Around = {
    ray: (from, d, far) => solidRay(this.about, from, d, far, true),
    cars: (from, d, far) => {
      // One that drives counts where it is and where it will be in a moment: it goes past between them, and the lens had better be on his other side by then.
      // The way has to widen towards the lens, or it looks along the side of the car he lies against and has a wing in the picture.
      // Bonnet and boot are lower than the roof, as in near.ts: he lies on the bonnet, and the roof hides him.
      let free = far; for (const v of this.others?.vehicles ?? []) {
        if (v.kind === 'glassBoat' || Math.hypot(v.position[0] - from[0], v.position[2] - from[2]) > free + 12) continue; const low = v.position[1], tall = vehicleHeight[v.kind], body = v.kind === 'bus' ? tall : tall * 0.62, on = withinVehicle(v, from[0], from[2], 0.05); if (on && from[1] < low + body - 0.1) continue;
        const [x, , z] = v.velocity, quick = Math.hypot(x, z) > 1, { length, width } = handling[v.kind], s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2;
        for (const ahead of quick && !on ? (this.steps && this.touch === 9 ? AHEADS : [0, 0.25, 0.5]) : [0]) {
          // A fast car will throw him clear. A prediction centred on his old position
          // would block every direction and drive the camera into his head before impact.
          if (ahead && this.fallen.before && Math.hypot(x, z) >= 15 / 3.6 && withinVehicle(v, from[0] - x * ahead, from[2] - z * ahead, 0.35)) continue;
          for (let t = 0.1; t < free; t += 0.15) {
            const y = from[1] + d[1] * t - low; if (y >= tall || y <= 0) continue; const px = from[0] + d[0] * t - x * ahead, pz = from[2] + d[2] * t - z * ahead, pad = Math.min(0.4, 0.05 + 0.25 * t); if (!withinVehicle(v, px, pz, on ? 0 : pad)) continue;
            if (y > body) { const X = px - v.position[0], Z = pz - v.position[2], side = Math.abs(X * c - Z * s), along = X * s + Z * c; if (side > width * 0.85 + pad || along < -length * 0.35 - pad || along > length * 0.75 + pad) continue; }
            free = t; break;
          }
        }
      } return this.mounts(from, d, free);
    },
    under: (from, d) => {
      let most = 0; for (const v of this.others?.vehicles ?? []) { if (v.kind === 'glassBoat' || !withinVehicle(v, from[0], from[2], 0.05)) continue; const top = v.position[1] + vehicleHeight[v.kind]; let t = 0; while (t < 3 && from[1] + d[1] * t < top && withinVehicle(v, from[0] + d[0] * t, from[2] + d[2] * t, 0.05)) t += 0.15; most = Math.max(most, t); } return most;
    },
    // Benches count only where it is above them already or among them: in a way in with a wall beside it there is no ground up there.
    top: (x, z, below) => { const y = surface(this.about, x, z, below), rows = cover(x, z); return rows > y && rows < below + 0.9 ? rows : y; },
  };
  /** Where he would stand if his chest were at what the lens looks at, see `seen` in context.ts. */
  sights(shown: Readonly<Vec3>, out: Vec3): void { const k = this.fallen.much, { at } = this.fallen; for (let i = 0; i < 3; i++) out[i] = k ? mix(shown[i], at[i] - (i === 1 ? 1.1 : 0), k) : shown[i]; }

  /**
   * Is there room for the lens where the hand puts it, no nearer to him than NEAREST? If not it goes round him and up, to the place that turns the picture
   * least: he may stand further to its edge for it. Aiming, the picture is not turned at all. Asked of the usual place, now and in a moment.
   */
  private sidles(dt: number, world: World | null, player: PlayerState, shown: Vec3, pivot: Vec3, sign: number, usual: number, up: number, strict: boolean, driving: boolean, jumped: boolean): string {
    const aims = player.aiming || this.zoom > 0.4 || this.cramped, least = this.least(), leans = Math.atan2(usual, least) * sign;
    // How far the picture has to turn after the lens. He stands to the left of a lens at his right shoulder, so it may go further to the left.
    const turns = (round: number, raise: number, off: number) => { const down = raise - this.pitch; return this.frames(Math.abs(round + off), least * Math.cos(down), 0.1 - least * Math.sin(down), this.pitch); };
    this.hung = up; const choose = () => {
      const v = player.velocity, speed = Math.hypot(v[0], v[2]), way = speed > 0.3 ? Math.min(0.25, Math.max(0, solidRay(world, pivot, [v[0] / speed, 0, v[2] / speed], 1.6, true) - 0.35) / speed) : 0, soon: Vec3 = [pivot[0] + v[0] * way, pivot[1], pivot[2] + v[2] * way];
      const turns_ = Math.abs(this.spins) > 0.5 && !this.going ? Math.max(-0.5, Math.min(0.5, this.spins * 0.15)) : 0;
      const room = (round: number, raise: number, want: number) => { const now = this.fits(world!, pivot, this.yaw + round, this.pitch - raise, sign * usual, want); return (way || turns_) && now > 0.5 ? Math.min(now, this.fits(world!, soon, this.yaw + round + turns_, this.pitch - raise, sign * usual, want)) : now; };
      const stays = this.going !== null, plain = room(0, 0, least + (stays ? 0.2 : 0)), enough = plain >= least + (stays ? 0.19 : -0.08);
      this.turning = enough === stays ? this.turning + dt : 0;
      if (enough) { this.steep = 0; if (stays && (this.turning > 0.25 || jumped)) this.going = null; }
      // Where it stands in the world it stays while he turns, as long as there is room and the picture need not turn too far for it.
      else if (stays || this.turning > 0.03 || jumped || this.back < least - 0.3) {
        const at = wrap(this.round), now: [number, number][] = [[at, this.raise]]; if (this.going) now.push([wrap(this.going[0] - this.yaw), this.going[1]]); for (const raise of RAISE) for (const round of ROUND) now.push([round, raise]);
        let best = -99, to: [number, number] = [0, 0]; for (const [i, [round, raise]] of now.entries()) {
          // Reckoned first for the easier of his shoulder and the middle of his back, to leave out what cannot be the best, and then for where it really hangs.
          const costs = (off: number) => { const [turn, down] = turns(round, raise, off), bow = -down; return aims && turn + bow > 0.03 ? 999 : 1.1 * turn + bow + 8 * Math.max(0, turn - PAST) + 3 * Math.max(0, bow - PAST) + 0.1 * Math.abs(round) + 0.1 * raise + 0.25 * Math.abs(round - at) + 0.2 * Math.abs(raise - this.raise) - (i === 1 && this.going ? 0.25 : 0); };
          if (3 - costs(round * leans < 0 ? leans : 0) <= best) continue;
          this.chest = true; this.off = leans; const has = room(round, raise, least); if (aims && has < 1.15 && Math.abs(round) + raise > 0.01) continue; const worth = (this.chest ? 0 : -0.6) - 0.5 * clamp(1 - Math.abs(round + this.off) / 0.2) + 3 * Math.min(1, has / least) - (has < least - 0.06 ? 0.4 : 0) - 4 * Math.max(0, 1.15 - has) - costs(this.off); if (worth > best + 1e-6) { best = worth; to = [round, raise]; }
        }
        // Walls on three sides: the only place with room hangs so steeply over him that he is below the picture. Then to his shoulder, as when he aims.
        if (this.frames(Math.abs(to[0] + this.off), least * Math.cos(to[1] - this.pitch), 0.1 - least * Math.sin(to[1] - this.pitch), this.pitch)[1] < -PAST - 0.2) this.steep += dt; else this.steep = 0;
        if (this.steep > STEEP) { this.steep = 0; this.cramped = true; this.crampedAt = [shown[0], shown[2], this.yaw, 0]; this.going = null; return; }
        if (this.steep) return;
        // What stopped it where it was does not count any more on another way.
        if (Math.abs(wrap(to[0] - this.round)) + Math.abs(to[1] - this.raise) > 0.05) this.stop = 9; this.going = [this.yaw + to[0], to[1]];
      }
    };
    // Aiming, it comes in beside his head instead, see `beyond`: turned round him, his head would lie over the crosshair.
    // Until he or the view has moved on, and then it looks round again.
    if (this.cramped) { const c = this.crampedAt; c[3] += dt; if (driving || !world || player.aiming || jumped || (c[3] > 0.8 && (Math.hypot(shown[0] - c[0], shown[2] - c[1]) > 0.35 || Math.abs(Math.sin((this.yaw - c[2]) / 2)) > 0.2))) this.cramped = false; }
    if (driving || !world || aims || this.apart > 0.05 || player.under || !(player.stance === 'stand' || player.stance === 'crouch' || player.stance === 'air')) this.going = null;
    // Its place and the room it finds there may each change the other for ever. He and the view have been still for a while: it stays where it is.
    else if (jumped || Math.hypot(pivot[0] - this.held[0], pivot[2] - this.held[1]) > 0.01 || Math.abs(wrap(this.yaw - this.held[2])) > 0.004 || Math.abs(this.pitch - this.held[3]) > 0.004 || aims !== this.held[4] > 0) { this.held = [pivot[0], pivot[2], this.yaw, this.pitch, +aims, 0]; choose(); }
    else if ((this.held[5] += dt) < SETTLES) choose();
    const to = this.going ? [wrap(this.going[0] - this.yaw), this.going[1]] : [0, 0];
    // He would be right before it, or behind a wall: then a cut to the new place, for a lens inside him is worse than that.
    // Asked of the very place it would stand in, or it is thrown in again in the next picture, and cuts again, and so on.
    this.since += dt; let cuts = false, why = ''; if (world && !driving && !aims && !this.steep && !this.cramped && this.apart < 0.05 && !player.under && ((jumped && (this.going !== null || this.back < least - 0.05)) || (this.held[5] < SETTLES && this.back < least * (this.going ? 0.66 : 0.5)))) {
      const yaw = this.yaw + to[0], d = direction(yaw, this.pitch - to[1]), right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)], behind: Vec3 = [-d[0], -d[1], -d[2]]; let best = 0, take = 1;
      for (const part of PARTS) {
        const across = sign * this.beside(world, pivot, right, sign, usual * part, false), far = strict ? this.reach(world, [pivot[0] + right[0] * across, pivot[1] + up, pivot[2] + right[2] * across], right, behind, least, 0.22, 0.15, false) : this.stands(world, pivot, right, behind, across, up, least);
        if (far > best + 0.1) { best = far; take = part; } if (best > least - 0.02) break;
      }
      if (jumped || (best > this.back + 0.3 && (this.back < 0.6 || (best > least - 0.15 && this.since > 0.5)))) { this.since = 0; cuts = true; this.stop = 9; this.aside = false; this.wait = 0; this.back = best; this.part = this.chosen = take; why = `cut to ${to.map((q) => q.toFixed(2))} at ${best.toFixed(2)}`; }
    }
    if (cuts) { this.round = to[0]; this.raise = to[1]; } return why;
  }
  /** On its way round him to the place it chose, before the lens is put down: moved after it, the way of a long picture was only drawn in the short one that followed, and at an uneven rhythm the picture shook. */
  private moves(dt: number, player: PlayerState) {
    const rate = player.aiming || this.zoom > 0.4 || this.cramped ? 12 : 8, ease_ = (from: number, to: number, speed = 3) => Math.abs(to - from) < 0.002 ? to : from + Math.max(-speed * dt, Math.min(speed * dt, (to - from) * (1 - Math.exp(-rate * dt))));
    // Come off a corner before the next wall, without snapping back as fast as we entered.
    this.round = this.going ? ease_(wrap(this.round), wrap(this.going[0] - this.yaw)) : ease_(wrap(this.round), 0, 2.4); this.raise = ease_(this.raise, Math.max(this.going ? this.going[1] : 0, swept(player) && !player.aiming ? this.pitch + DIPS : 0));
  }
  /** Where the picture looks: with the hand, and only so far past it that he stays in it, no further from the middle than EDGE and SINKS. */
  private shows(dt: number, yaw: number, pitch: number, shown: Vec3, player: PlayerState) {
    const on = clamp(Math.abs(this.round) / 0.25), up = clamp(this.raise / 0.25), head = swept(player) ? 0.35 : player.stance === 'crouch' ? 1.02 : 1.6; let turn = 0, bow = 0;
    if (on || up) {
      const x = shown[0] - this.position[0], y = shown[1] + head - this.position[1], z = shown[2] - this.position[2], flat = Math.hypot(x, z), he = flat > 0.1 ? wrap(Math.atan2(-x, -z) - yaw) : 0, to = this.frames(Math.abs(he), flat, y, pitch, swept(player) ? 2 * PAST : PAST);
      turn = Math.sign(he) * to[0] * Math.max(on, up); bow = to[1] * Math.max(on, up);
    }
    // Aiming, the picture is the hand's.
    this.frees = player.aiming ? 0 : ease(this.frees, 1, 6, dt); this.glance = turn * this.frees; this.bows = -bow * this.frees; this.tip = this.lifted + this.bows;
  }
  /** Radians the picture has to turn to the side and down so that he stays in it: he is so far off to the side, `flat` away and his head `y` over the lens. Off to the side he is less deep in the picture, and stands so much lower in it. */
  private frames(aside: number, flat: number, y: number, pitch: number, most = 9): [turn: number, bow: number] {
    const sinks = Math.atan(SINKS * Math.tan((settings.fov * Math.PI) / 360)); let turn = 0, bow = 0;
    for (let i = 0; i < 2; i++) { bow = Math.max(-most, Math.min(0, Math.atan2(y, Math.max(0.1, flat * Math.cos(aside - turn))) - pitch + sinks)); turn = this.past(aside, flat, -y, pitch + bow); }
    return [turn, bow];
  }
  /** Radians the picture has to turn towards him so that he stands no further from its middle than EDGE. `aside`: how far off he is to the side, `flat` away and `under` the lens, and `pitch` of the picture: looking down, he is nearer to the middle than he is to the side. */
  private past(aside: number, flat: number, under: number, pitch: number) {
    const most = EDGE * Math.tan((settings.fov * Math.PI) / 360) * 1.7, off = (a: number) => { const deep = flat * Math.cos(a) * Math.cos(pitch) - under * Math.sin(pitch); return deep <= 0.05 || flat * Math.sin(a) > most * deep; }; if (!off(aside)) return 0;
    let low = 0, high = aside; for (let i = 0; i < 9; i++) { const m = (low + high) / 2; if (off(aside - m)) low = m; else high = m; } return high;
  }
  /** Does the lens see his chest too from the place `fits` found last? */ private chest = true; /** Radians it hangs to his side there. */ private off = 0;
  private least() { return mix(NEAREST[0], NEAREST[1], clamp(this.open * 2)); }
  /** Metres from him, at most `want`, at which the lens has room there: nothing between them, and nothing it would stand in. */
  private fits(world: World, pivot: Vec3, yaw: number, pitch: number, across: number, want: number) {
    const d = direction(yaw, pitch), cos = Math.cos(yaw), sin = -Math.sin(yaw), p: Vec3 = [0, 0, 0], e: Vec3 = [0, 0, 0]; let most = 0;
    // No further to the side than it gets there: right beside a stone it hangs behind his head, however much room there is past the stone.
    const sign = Math.sign(across) || 1; across = sign * this.beside(world, pivot, [cos, 0, sin], sign, Math.abs(across), false); this.chest = false; for (const share of [1, 0.4]) for (let far = want; far > Math.max(0.3, most + 0.1); far -= 0.25) {
      const side = across * share, back = Math.sqrt(Math.max(0, far * far - side * side)); p[0] = cos * side - d[0] * back; p[1] = this.hung - d[1] * back; p[2] = sin * side - d[2] * back; const l = Math.hypot(...p); for (let i = 0; i < 3; i++) { p[i] = hair(p[i] / l); e[i] = -p[i]; }
      if (this.hard(world, pivot, p, l + 0.2, true) < l + 0.13) continue; const at: Vec3 = [pivot[0] + p[0] * l, pivot[1] + p[1] * l, pivot[2] + p[2] * l]; // A gap between two battlements no deeper than the lens itself is no place: the next step throws it out again.
      if (this.crowded(world, pivot, p, l, 0.13) || this.crowded(world, pivot, p, l - 0.15, 0.13) || this.hard(world, at, e, l, true) < l - 0.02) continue; if (far > most) { most = far; this.off = Math.atan2(side, back); const c: Vec3 = [at[0] - pivot[0], at[1] - pivot[1] + 0.45, at[2] - pivot[2]], m = Math.hypot(...c); this.chest = this.hard(world, [pivot[0], pivot[1] - 0.45, pivot[2]], [c[0] / m, c[1] / m, c[2] / m], m, true) > m - 0.02; } break;
    }
    return most;
  }
  /** Metres behind him at which something stopped it on its way out, and where he stood and looked then: x, z, yaw, pitch, and how far at his shoulder it was. */
  private aside = false; private stop = 9; private stopAt = [0, 0, 0, 0, 0];
  private snug = ROOM; private size = 1;
  /** Metres a second it may come in now: near to him less, for there every hand's breadth makes him much larger. */
  private goes() { return Math.min(IN, 0.12 + this.back); }
  /** Metres from the lens at which the picture begins, and seconds he has been behind a wall that could not be left out. */
  private near = NEAR; private free = NEAR; private shut = 0; /** Seconds since it stepped aside for a wall. */ private sided = 9;
  /**
   * He is through a door, the view turns, and the wall beside the frame sweeps between him and the lens. Then the picture begins behind that wall
   * and not before it: he is never hidden, and the lens need not leap after him. Never nearer to him than his own back, and never so far that the floor
   * or a ceiling before the lens would be left out as well. Returns where the picture begins.
   */
  private thin(dt: number, world: World, player: PlayerState, shown: Vec3, pitch: number, yaw: number, fov: number) {
    const eye = this.position, look = direction(yaw, pitch), rx = Math.cos(yaw), rz = -Math.sin(yaw), tall = player.stance === 'crouch' ? 0.65 : 1, d: Vec3 = [0, 0, 0], at: Vec3 = [0, 0, 0]; let need = 0, middle = 0, him = 9;
    for (const [side, up] of BODY) {
      at[0] = shown[0] + rx * side; at[1] = this.floor! + up * tall; at[2] = shown[2] + rz * side; let l = 0, deep = 0; for (let i = 0; i < 3; i++) { d[i] = eye[i] - at[i]; deep -= d[i] * look[i]; l += d[i] * d[i]; } l = Math.sqrt(l); if (l < 0.3 || deep < 0.3) continue;
      if (!side) him = Math.min(him, deep); for (let i = 0; i < 3; i++) d[i] /= l; let hit = solidRay(world, at, d, l, true), more = 0.07; if (hit >= l - 0.02) { for (let i = 0; i < 3; i++) d[i] = -d[i]; const there = solidRay(world, eye, d, l, true); if (there < l - 0.02) { hit = l - there; more = JAMB; } } if (hit < l - 0.02 && hit > 0.03) { const from = Math.min(deep * (1 - hit / l) + more, more === JAMB ? Math.max(him - JAMB, deep * (1 - hit / l) + 0.07) : 9); need = Math.max(need, from); if (!side) middle = Math.max(middle, from); }
    }
    const half = (fov * Math.PI) / 360, his = this.fore(shown, look, rx, rz, Math.tan(half)); let most = (his ?? him - CLEAR) - (his === null ? 0 : SKIN); for (const way of [-1, 1]) { const a = way * pitch + half; if (a > 0.05) { const gap = way < 0 ? eye[1] - this.floor! : solidRay(world, [shown[0], this.floor! + 1.2 * tall, shown[2]], [0, 1, 0], 4) + this.floor! + 1.2 * tall - eye[1]; most = Math.min(most, (Math.max(0, gap) / Math.sin(a)) * Math.cos(half) * 0.93); } }
    this.shut = middle > most + 0.05 ? this.shut + dt : 0; const to = Math.max(NEAR, Math.min(need, most));
    // A wall that covers his shoulder goes away from its near end on, within SWEEPS; at once only when it covers his head and chest. Back again a little later than the wall.
    this.near = to > this.near ? (middle > this.near ? Math.max(middle, Math.min(to, this.near + (to / SWEEPS) * dt)) : Math.min(to, this.near + (to / SWEEPS) * dt)) : ease(this.near, to, 14, dt); if (this.near < NEAR + 0.004) this.near = NEAR;
    let free = Math.min(mix(NEAR, CLEARS, clamp(this.open * 2 - 1)), him - 0.55, most); if (free > NEAR + 0.01) { const cp = Math.cos(pitch), sp = Math.sin(pitch), tan = Math.tan(half); for (const [a, b] of VIEWS) {
      const X = a * tan * 1.78, Y = b * tan, l = Math.hypot(1, X, Y); d[0] = (look[0] + rx * X + sp * Math.sin(yaw) * Y) / l; d[1] = (look[1] + cp * Y) / l; d[2] = (look[2] + rz * X + sp * Math.cos(yaw) * Y) / l;
      const far = (CLEARS + 0.15) * l, hit = solidRay(world, eye, d, far, true); if (hit < far) free = Math.min(free, hit / l - 0.12); if (free <= NEAR) break; } }
    // Out it goes in a quarter of a second, back at once.
    this.free = Math.max(NEAR, Math.min(free, this.free + dt * 4)); return Math.max(this.free, Math.min(this.near, Math.max(NEAR, most)));
  }
  /** For the measure: off, and it is as it was before there was `clean`. */ cleans = true; /** Pictures so far: clean as they were, after moving the plane, after moving the lens, and not at all. */ readonly cleaned = [0, 0, 0, 0];
  /**
   * The plane on which the picture begins may not go through anything, or one looks into a wall that is cut open. If it does, the picture begins a little
   * later, behind the whole wall, or sooner, before it: whatever is nearest and hides nothing of him that was to be seen. Returns where it begins.
   */
  private clean(dt: number, eye: Vec3, world: World, near: number, shown: Vec3, player: PlayerState, pitch: number, yaw: number, fov: number, driving: boolean, aims: boolean): number {
    const f = direction(yaw, pitch), rx = Math.cos(yaw), rz = -Math.sin(yaw), ux = -rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1], tan = Math.tan((fov * Math.PI) / 360), q: Vec3 = [0, 0, 0], cars = this.others?.vehicles ?? [], tall = player.stance === 'crouch' ? 0.65 : 1, part = FREES.find((up) => !inside(world, [shown[0], shown[1] + up * tall, shown[2]])), chest: Vec3 = [shown[0], shown[1] + (part ?? 1.2) * tall, shown[2]];
    const engines = !!this.army?.engine && !this.inEngine(...chest);
    // Whoever stands right at the lens goes away for it: a plane that misses him too is better, but the lens does not move for him.
    const good = (n: number, men = true) => { for (const [a, b] of VIEWS) { const X = a * tan * 1.78 * n, Y = b * tan * n; q[0] = eye[0] + f[0] * n + rx * X + ux * Y; q[1] = eye[1] + f[1] * n + uy * Y; q[2] = eye[2] + f[2] * n + rz * X + uz * Y; if (inside(world, q) || (b < 1 && sunk(world, chest, q)) || (engines && this.inEngine(q[0], q[1], q[2])) || inCar(cars, q, driving || men) || (men && inMan(this.army, q, DEATH))) return false;
      // A sheet of metal is thinner than the way from one such place to the next: is one between the lens and a corner?
      if (a && b && n < 0.3) { const e: Vec3 = [q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]], m = Math.hypot(...e); for (let i = 0; i < 3; i++) e[i] /= m; if (solidRay(world, eye, e, m, true) < m) return false; } } return true; };
    // How far from the lens the last thing ends that stands before his head or his chest, 0 if nothing does. Asked from the lens too: a ray that begins right at a stone may leave through it unnoticed.
    const behind = (): number => {
      let far = 0; for (const up of part === FREES[0] ? [part, 1.6] : part ? [part] : []) { const d: Vec3 = [eye[0] - shown[0], eye[1] - shown[1] - up * tall, eye[2] - shown[2]], m = Math.hypot(...d), deep = -d[0] * f[0] - d[1] * f[1] - d[2] * f[2]; for (let i = 0; i < 3; i++) d[i] /= m;
        const open = solidRay(world, [shown[0], shown[1] + up * tall, shown[2]], d, m + 0.09, true); if (open < m + 0.08) { far = Math.max(far, ((m - open) / m) * deep, 0.02); continue; } for (let i = 0; i < 3; i++) d[i] = -d[i]; const there = solidRay(world, eye as Vec3, d, m, true); if (there < m - 0.05) far = Math.max(far, (there / m) * deep + JAMB); }
      return far;
    };
    // His head and both shoulders, all of them in sight from the lens?
    const bare = () => [[0, 1.6], [0.2, 1.35], [-0.2, 1.35]].every(([x, y]) => { const d: Vec3 = [shown[0] + rx * x - eye[0], shown[1] + y * tall - eye[1], shown[2] + rz * x - eye[2]], m = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= m; return solidRay(world, eye, d, m, true) > m - 0.05; });
    // It has stepped aside for a wall: back to its place little by little, as far as that is free.
    const from: Vec3 = [eye[0], eye[1], eye[2]], at = (x: number, y: number, z: number) => { eye[0] = from[0] + rx * x + ux * y + f[0] * z; eye[1] = from[1] + uy * y + f[1] * z; eye[2] = from[2] + rz * x + uz * y + f[2] * z; }, /** Where the picture may begin from there, or 0: he is to be seen, and what stands between is left out as before. */ begins = () => {
      // Aiming, it comes no nearer to the line behind his head than it is: his cap would lie over the crosshair.
      if (aims) { const X = eye[0] - from[0], Y = eye[1] - from[1], Z = eye[2] - from[2], h: Vec3 = [shown[0] - from[0], shown[1] + 1.6 * tall - from[1], shown[2] - from[2]], a = h[0] * rx + h[2] * rz, b = h[0] * ux + h[1] * uy + h[2] * uz; if (Math.hypot(a - X * rx - Z * rz, b - X * ux - Y * uy - Z * uz) < Math.min(0.6, Math.hypot(a, b) - 0.01)) return 0; }
      const e: Vec3 = [eye[0] - chest[0], eye[1] - chest[1], eye[2] - chest[2]], m = Math.hypot(...e), deep = -e[0] * f[0] - e[1] * f[1] - e[2] * f[2]; if (m < 0.45) return 0;
      // And in the picture he stays, unless he was out of it already.
      const out = (x: number, y: number, z: number) => { const d = x * f[0] + y * f[1] + z * f[2]; return d < 0.2 ? 9 : Math.max(Math.abs(x * rx + z * rz) / (d * tan * 1.78), Math.abs(x * ux + y * uy + z * uz) / (d * tan)); }; if (out(-e[0], -e[1], -e[2]) > Math.max(0.8, out(chest[0] - from[0], chest[1] - from[1], chest[2] - from[2]))) return 0;
      for (let i = 0; i < 3; i++) e[i] /= m;
      const wall = behind(), free = !wall; if (!free && (near <= NEAR || near > deep - 0.45 || near < wall - 0.02)) return 0;
      // Never where the game itself says wall, and no wall before his shoulders that had been left out.
      if (world.blocked(eye[0], eye[1] - 0.02, eye[2], 0.02, 0.04, false, true)) return 0; const sooner = () => free && (near < NEAR + 0.02 || bare()) && good(NEAR, false);
      // It began right at the lens in the last picture, and that is still possible: then it does so again, or a post beside him comes and goes.
      return this.began < NEAR + 0.01 && near > 0.5 && sooner() ? NEAR : good(near) ? near : sooner() ? NEAR : 0;
    }, a = this.nudge;
    if (Math.hypot(...a) > 0.01) for (const k of [Math.exp(-5 * dt), 1]) { at(a[0] * k, a[1] * k, a[2] * k); const n = begins(); if (n) { for (let i = 0; i < 3; i++) a[i] *= k; this.cleaned[2]++; return n; } }
    at(0, 0, 0); const held = Math.hypot(...a) > 0.3, aside = Math.hypot(...a) > 0.05; if (good(near) && !aside) { a.fill(0); this.cleaned[0]++; return near; }
    // No nearer to him than his own skin, and no wall before him that the plane had left out.
    const to: Vec3 = [chest[0] - eye[0], chest[1] - eye[1], chest[2] - eye[2]], deep = to[0] * f[0] + to[1] * f[1] + to[2] * f[2], l = Math.hypot(...to), most = driving ? 1 : Math.min(deep - 0.45, (this.fore(shown, f, rx, rz, tan) ?? 9) - SKIN);
    const wall = l > 0.3 ? behind() : 0;
    // At its usual place, only the picture begins elsewhere: then the step aside is over. Kept in mind, it would step out again in the next picture and shake.
    const home = (): number | null => { for (const men of [true, false]) { if (!men && good(near, false)) { a.fill(0); this.cleaned[0]++; return near; }
      for (let step = 0.06; step < 1.6; step += step < 0.4 ? 0.06 : 0.15) for (const n of [near + step, near - step]) if (n >= NEAR && n < most && n > wall - 0.02 && good(n, men)) { a.fill(0); this.cleaned[1]++; return n; }
      if (near > NEAR && wall < NEAR && good(NEAR, men)) { a.fill(0); this.cleaned[1]++; return NEAR; } } return null; };
    if (!aside) { const n = home(); if (n !== null) return n; }
    // The lens stands in it itself, or it goes on right up to him: then it steps aside or comes nearer, whichever is less.
    // And from there no further than it must: a place near the one it had in the last picture, also when its usual one is free again.
    const ways: [number, number, number, number][] = aside ? [[0, 0, 0, Math.hypot(...a)]] : []; for (const far of [0.08, 0.16, 0.25, 0.35, 0.5, 0.7, 0.95, 1.25, 1.6, 2, 2.5, 3]) for (const [x, y, z] of STEPS) if ((far < 0.75 || z === 1) && far * z < l - 0.45) for (const o of aside && far < 0.75 ? [0, 1] : [0]) { const X = x * far + a[0] * o, Y = y * far + a[1] * o, Z = z * far + a[2] * o; ways.push([X, Y, Z, 0.5 * Math.hypot(X, Y, Z) + Math.hypot(X - a[0], Y - a[1], Z - a[2])]); }
    for (const [X, Y, Z] of ways.sort((p, q) => p[3] - q[3])) {
      if (Math.hypot(X - a[0], Y - a[1], Z - a[2]) > STRIDE) continue;
      at(X, Y, Z); const n = begins(); if (!n) continue;
      this.cleaned[2]++;
      const now = Math.hypot(chest[0] - eye[0], chest[1] - eye[1], chest[2] - eye[2]), was = Math.hypot(chest[0] - from[0] - rx * a[0] - ux * a[1] - f[0] * a[2], chest[1] - from[1] - uy * a[1] - f[1] * a[2], chest[2] - from[2] - rz * a[0] - uz * a[1] - f[2] * a[2]); this.nudge = [X, Y, Z]; if (now > was - 0.03) return n; const wide = Math.min(WIDEST, (Math.atan((tan * was) / now) * 360) / Math.PI) - fov; if (wide > 0) { this.wider_ = wide; this.widened += wide; } return n;
    }
    // No place beside it either: back at once, if that is not far.
    at(0, 0, 0); if (aside && !held) { const n = home(); if (n !== null) return n; }
    // Nothing helps: then rather something whole before him, the side of the truck he climbs, than the same thing cut open. But not a wall over which only his head is to be seen.
    at(0, 0, 0);
    for (const n of [near, NEAR]) if ((n === near ? held : bare()) && good(n, false)) { this.cleaned[n === near ? 0 : 1]++; a.fill(0); return n; }
    // And not back at once: that would be a leap for nothing.
    this.cleaned[3]++; for (let i = 0; i < 3; i++) a[i] *= Math.exp(-5 * dt); at(a[0], a[1], a[2]); if (Math.hypot(...a) < 0.05 || behind() > near) { a.fill(0); at(0, 0, 0); } return near;
  }
  /** Metres it has stepped aside for that. */ private nudge: Vec3 = [0, 0, 0];
  private widened = 0; private wider_ = 0;
  /** Where the picture began last time, metres from the lens. */ private began = NEAR;
  /** Metres from the lens to the plane that touches the nearest part of him in the picture, as he was drawn last. */
  private fore(shown: Vec3, look: Vec3, rx: number, rz: number, tan: number): number | null {
    const o = this.down?.outer, eye = this.position; if (!o?.length) return null; let least = 9;
    // Up in the picture: across the way it looks and its right side.
    const ux = -rz * look[1], uy = rz * look[0] - rx * look[2], uz = rx * look[1];
    for (let i = 0; i < o.length; i += 4) {
      const x = shown[0] + o[i] - eye[0], y = shown[1] + o[i + 1] - eye[1], z = shown[2] + o[i + 2] - eye[2], r = o[i + 3], deep = x * look[0] + y * look[1] + z * look[2]; if (deep < r || deep - r > least) continue;
      if (Math.abs(x * rx + z * rz) - r < deep * tan * 1.78 && Math.abs(x * ux + y * uy + z * uz) - r < deep * tan) least = deep - r;
    }
    return least < 9 ? least : null;
  }
  /** Why the lens was brought in at once, for the measure. */ cut = ''; /** Seconds since it last cut to another place, and how far over his eyes it hangs. */ private since = 9; private hung = -0.1;
  /** Metres it stays lower than he would have it, under a ceiling he climbs up to. */ private stoop = 0; private hangs = 0;
  /** No place round him from which he could be seen: the lens stands at his shoulder though he does not aim. Since where and how long. */ private cramped = false; private cramp = 0; private crampedAt = [0, 0, 0, 0]; private steep = 0;
  private chosen = 1; private readonly stood: Vec3 = [0, 0, 0];
  /** Where he and the view will be, if both go on as they do. No further than the next wall. */
  private soon(world: World | null, player: PlayerState, pivot: Vec3, yaw: number, pitch: number) {
    const v = player.velocity, speed = Math.hypot(v[0], v[2]), way: Vec3 = [v[0] / (speed || 1), 0, v[2] / (speed || 1)], room = speed > 0.3 ? Math.max(0, solidRay(world, pivot, way, speed * 0.4 + 0.4, true) - 0.35) : 0;
    return AHEAD.map((t) => { const far = Math.min(speed * t, room), turn = yaw + Math.max(-0.8, Math.min(0.8, this.spins * t * 0.8)), d = direction(turn, pitch); return { t, pivot: [pivot[0] + way[0] * far, pivot[1], pivot[2] + way[2] * far] as Vec3, right: [Math.cos(turn), 0, -Math.sin(turn)] as Vec3, behind: [-d[0], -d[1], -d[2]] as Vec3 }; });
  }
  /** Is what hides him now only an edge that goes by? In a fifth of a second the lens would see him again from where it is. */
  private passes(world: World | null, views: { pivot: Vec3; right: Vec3; behind: Vec3 }[], across: number, up: number) { const v = views[1]; return this.stands(world, v.pivot, v.right, v.behind, across, up, this.back) > this.back - 0.02; }
  /** Metres behind him, at most `want`, at which the lens stands in the open and sees his head. What the way there passes beside his shoulder, a door frame, a post, does not count. */
  private stands(world: World | null, pivot: Vec3, right: Vec3, behind: Vec3, across: number, up: number, want: number) {
    if (!world) return want; const base: Vec3 = [pivot[0] + right[0] * across, pivot[1] + up, pivot[2] + right[2] * across].map(hair) as Vec3, back = behind.map(hair) as Vec3, d: Vec3 = [0, 0, 0], e: Vec3 = [0, 0, 0], at: Vec3 = [0, 0, 0];
    // And back again: a ray that goes into the opening of a door does not notice the jamb it leaves through. From the other side that is a wall.
    const back_ = (l: number) => { for (let i = 0; i < 3; i++) { at[i] = pivot[i] + d[i] * l; e[i] = -d[i]; } return this.hard(world, at, e, l, true) > l - 0.02; };
    const good = (far: number) => { let l = 0; for (let i = 0; i < 3; i++) { d[i] = base[i] + back[i] * far - pivot[i]; l += d[i] * d[i]; } l = Math.sqrt(l); if (l < 0.05) return true; for (let i = 0; i < 3; i++) d[i] /= l; const spare = this.rests > 0.4 ? Math.max(0.07, Math.min(0.13, 0.07 + (far - 0.25) * 0.6)) : 0.13; return this.hard(world, pivot, d, l + 0.2, true) > l + spare && !this.crowded(world, base, back, far, spare) && back_(l); };
    if (good(want)) return want; for (let far = want - 0.15; far > 0.12; far -= 0.15) if (good(far)) { let a = far, b = far + 0.15; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (good(m)) a = m; else b = m; } return a; }
    return 0.12;
  }

  /**
   * Something between the lens and him for more than a quarter of a second: a car roof, a low wall, a horse, somebody kneeling. The lens rises
   * until it sees his hips over it; what is too high for that it leaves behind itself. Judged from where the lens would be without that, or it
   * would go up and down. Returns the furthest it may stand.
   */
  private dodge(dt: number, world: World | null, player: PlayerState, shown: Vec3, from: Vec3, behind: Vec3, far: number, z: number) {
    const hips: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 0.55 : 0.95), shown[2]], head: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 1.05 : 1.6), shown[2]], up = player.stance === 'stand' || player.stance === 'crouch' || player.stance === 'air';
    const sees = (to: Vec3, rise: number, walls: boolean) => this.between(world, player, to, [from[0] + behind[0] * far, from[1] + behind[1] * far + rise, from[2] + behind[2] * far], walls);
    let rise = 0, near = 9, bar = 0;
    if (up && far > 0.9 && z < 0.5) {
      const free = far - 0.15, thing = sees(hips, 0, false); let body = sees(hips, 0, true);
      // A horse right before the lens fills the picture also from above. Then in front of it, if there is room between them.
      if (thing < free && thing > this.least() + 0.25 && far - thing < 1.9) near = thing - 0.25;
      else if (body < free) { for (rise = 0.3; rise < 1.15 && body < free; rise += 0.3) body = sees(hips, rise, true); rise = body < free ? 0 : rise - 0.3; }
      // A bar thinner than an arm keeps no lens away, but it lies across his back: on a catwalk the lens hangs outside the rail. It goes up until the bar passes under his hips.
      if (!rise && near === 9 && world) { const chest: Vec3 = [shown[0], shown[1] + 1.2, shown[2]]; const d: Vec3 = [from[0] + behind[0] * far - chest[0], from[1] + behind[1] * far - chest[1], from[2] + behind[2] * far - chest[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; if (solidRay(world, chest, d, l) < l - 0.02 && solidRay(world, chest, d, l, true) >= l - 0.02) bar = 0.24; /* With the tip of the view a third of a metre. */ }
      // His head is hidden too, and not by a wall: those keep the lens away anyway.
      if (!rise && near === 9) { const face = sees(head, 0, false); if (face < free) near = Math.max(this.least(), face - 0.3); }
    }
    if (!rise) rise = bar; this.hidden = rise || near < 9 ? Math.min(0.6, this.hidden + dt) : Math.max(0, this.hidden - dt * 0.8);
    const now = this.hidden > 0.25; if (now && rise) this.wants = rise; if (now && near < 9) this.before = near; if (!now) { this.wants = 0; this.before = 9; }
    this.over = ease(this.over, this.wants, this.wants > this.over ? 5 : 2.5, dt);
    return this.before;
  }
  private wants = 0;
  /**
   * The ground rises behind him: the rows of a stand, stairs he comes down, a bank. The lens would hang a hand over it, under the seats. It rises
   * with the ground instead. Only where the ground goes on as one: a table or a floor above it is something else.
   */
  private uphill(world: World | null, shown: Vec3, from: Vec3, yaw: number, pitch: number, far: number) {
    if (!world) return 0; const x = Math.sin(yaw), z = Math.cos(yaw), out = Math.cos(pitch) * far; let high = shown[1], last = 0, need = 0;
    for (let i = 1; i <= 4; i++) {
      const d = (out * i) / 4, h = world.groundHeight(from[0] + x * d, from[2] + z * d, high + 0.6); if (!(h - high < 0.55) || h < high - 0.1) break;
      high = h; last = h - shown[1]; need = last + ABOVE - (from[1] - Math.sin(pitch) * d - shown[1]);
    }
    const slope = clamp((last - 0.25) / 0.5); if (!slope || need <= 0) return 0;
    // Under a flight of stairs or the ceiling of a storey it stays as it is: raised there, close before a wall, it would look down on his cap.
    let roof = 9; for (const d of [0, 0.5, 1]) roof = Math.min(roof, solidRay(world, [from[0] + x * out * d, from[1] + 0.3 + last * d, from[2] + z * out * d], [0, 1, 0], 6, true)); return slope * clamp((roof - 2.2) / 0.8) * Math.max(0, Math.min(1.35, need / (1 + far / 7))); // Raised, the view tips down and takes the lens up once more.
  }
  /** Metres from a point on him towards the lens until something is in the way. */
  private between(world: World | null, me: PlayerState, a: Vec3, b: Vec3, walls: boolean) {
    const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= l;
    let free = walls ? Math.min(l, solidRay(world, a, d, l, true)) : l; const o = this.others; if (!o) return free;
    const post = (p: Vec3, r: number, h: number) => {
      const x = a[0] - p[0], z = a[2] - p[2], A = d[0] * d[0] + d[2] * d[2]; if (A < 1e-6 || x * x + z * z > (free + 2) ** 2) return; const B = x * d[0] + z * d[2], C = x * x + z * z - r * r, D = B * B - A * C; if (C < 0 || D < 0) return;
      const t = (-B - Math.sqrt(D)) / A, y = a[1] + d[1] * t - p[1]; if (t > 0 && t < free && y > 0 && y < h) free = t;
    };
    // Only a horse is something to look over: people, cars and what the stage puts down go away for the lens, see near.ts.
    for (const v of o.vehicles) {
      if (v.kind !== 'horse') continue;
      if (Math.hypot(v.position[0] - a[0], v.position[2] - a[2]) > free + 7) continue;
      const top = v.position[1] + (v.kind === 'horse' ? 1.75 : vehicleHeight[v.kind]);
      for (let t = 0.1; t < free; t += 0.12) if (a[1] + d[1] * t < top && a[1] + d[1] * t > v.position[1] && withinVehicle(v, a[0] + d[0] * t, a[2] + d[2] * t, 0.05)) { free = t; break; }
    }
    return free;
  }

  /** Metres to his side the lens has room for, up to `most`. */
  private beside(world: World | null, pivot: Vec3, right: Vec3, sign: number, most: number, driving: boolean) {
    let beside = Math.max(0, Math.min(most, this.hard(world, pivot, [right[0] * sign, 0, right[2] * sign], most + 0.2, true) - 0.2));
    // Next to a window the ray goes through the opening, and the point beside the shoulder stands inside the wall.
    while (!driving && beside > 0 && world?.blocked(pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside, 0.15, 0.2, false, true)) beside = Math.max(0, beside - 0.08);
    // Nor behind the boards of an engine.
    while (!driving && beside > 0 && !this.inEngine(...pivot) && this.inEngine(pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside)) beside = Math.max(0, beside - 0.08);
    return beside;
  }
  /** Metres the lens can go back from there. Five rays stand in for its width, so walls never cut into the picture. They fan out from his shoulder: a door frame right beside it is not in the way of a lens a metre behind. */
  private reach(world: World | null, base: Vec3, right: Vec3, behind: Vec3, want: number, spare: number, wide: number, driving: boolean) {
    // To a tenth of a millimetre: a ray right along an edge hits or misses it by its last digits, and a lens that is still settling by a hair would go in and out for ever.
    base = base.map(hair) as Vec3; behind = behind.map(hair) as Vec3;
    let free = want;
    for (const [across, up] of [[0, 0], [wide, 0], [-wide, 0], [0, wide * 0.85], [0, -wide * 0.85]]) {
      const k = 0.75 / want, d: Vec3 = [behind[0] + right[0] * across * k, behind[1] + up * k, behind[2] + right[2] * across * k], l = Math.hypot(d[0], d[1], d[2]); for (let i = 0; i < 3; i++) d[i] /= l;
      free = Math.min(free, this.hard(world, [base[0] + right[0] * across * 0.25, base[1] + up * 0.25, base[2] + right[2] * across * 0.25], d, (want + 0.25) * l, true) / l - spare);
    }
    // Rays can slip past the edge of a doorway or a stair wall. Come forward until the lens itself stands in the open.
    if (!driving) for (let i = 0; i < 16 && free > 0.12 && this.crowded(world, base, behind, free, wide); i++) free -= free > 0.6 ? 0.2 : 0.08;
    return free;
  }
  /** Metres the lens has gone after him through a door. */
  private after = 0;
  /** Do walls stand before more than half of the picture, between a lens so far behind him and him? Up to there it is a corner, and that is how a corner looks. */
  private framed(world: World | null, base: Vec3, behind: Vec3, right: Vec3, d: number) {
    const at: Vec3 = [base[0] + behind[0] * d, base[1] + behind[1] * d, base[2] + behind[2] * d], far = d - 0.35;
    const shut = (x: number, up: number) => { const l = Math.hypot(1, x, up), to: Vec3 = [(-behind[0] + right[0] * x) / l, (-behind[1] + up) / l, (-behind[2] + right[2] * x) / l]; return solidRay(world, at, to, far * l, true) < far * l - 0.01; };
    let n = 0; for (const x of ACROSS) for (const up of [0, 0.32]) if (shut(x, up)) n++; return n > FILLED;
  }
  private crowded(world: World | null, base: Vec3, behind: Vec3, d: number, wide: number) {
    const x = base[0] + behind[0] * d, y = base[1] + behind[1] * d, z = base[2] + behind[2] * d;
    return (world?.blocked(x, y - 0.1, z, wide, 0.2, false, true) ?? false) || atLeaf(x, y, z, wide) || (this.rolls && !this.inEngine(...base) && this.inEngine(x, y, z));
  }
  /** How closely men stand around the player and in front of the lens: 0 for one or two, 1 for a crowd. */
  private pressed(pivot: Vec3, look: Vec3) {
    const v = this.army, flat = Math.hypot(look[0], look[2]) || 1, bx = -look[0] / flat, bz = -look[2] / flat;
    if (!v) return 0;
    let men = 0;
    for (let i = 0; i < v.count; i++) {
      const x = v.x[i] - pivot[0], z = v.z[i] - pivot[2];
      if (x * x + z * z > 25 || v.anim[i] === DEATH || v.engine?.[i] || Math.abs(v.y[i] - pivot[1] + 1.6) > 1.5) continue;
      const along = Math.max(0, Math.min(3.8, x * bx + z * bz)), gap = Math.hypot(x - bx * along, z - bz * along);
      // Somebody in the line of sight hides the player. Somebody beside it only takes room.
      men += Math.max(0, Math.min(1, (1.7 - gap) / 0.9)) * (along > 0.3 ? 1 : 0.5);
    }
    return Math.max(0, Math.min(1, (men - 1) / 2.5));
  }

  /** How far back the lens can go before it stands inside a trebuchet, ballista, ram, tower or mantlet. */
  private beforeEngines(from: Vec3, d: Vec3, far: number) {
    if (!this.army?.engine) return far;
    // Whoever pushes against one is a hand's breadth inside it for a moment, until the host has put him back. That is not a
    // wall behind his back: first out of it, and only then does it count.
    let within = this.inEngine(...from);
    for (let t = 0; t < far; t += 0.1) {
      const hit = this.inEngine(from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t);
      if (hit && !within) return Math.max(0, t - 0.25);
      if (!hit) within = false;
    }
    // All the way through boards: really in there.
    return within ? 0 : far;
  }
  private inEngine(px: number, py: number, pz: number) {
    const v = this.army;
    if (!v?.engine) return false;
    for (let i = 0; i < v.count; i++) {
      const kind = v.engine[i];
      if (!kind || (v.x[i] - px) ** 2 + (v.z[i] - pz) ** 2 > 200) continue;
      // A tower that has gone over lies beside its wheels, on its right side. The box is the one of 04-new-year/siege.ts.
      const lies = kind === 4 && v.anim[i] === DEATH, [w, h, l] = lies ? [5.1, 3.6, 2.8] : ENGINES[kind - 1], off = lies ? 6.8 : 0, cos = Math.cos(v.yaw[i]), sin = Math.sin(v.yaw[i]);
      const x = px - v.x[i], y = py - v.y[i], z = pz - v.z[i];
      if (y > 0.3 && y < h && Math.abs(x * cos - z * sin - off) < w && Math.abs(x * sin + z * cos) < l) return true;
    }
    return false;
  }
}

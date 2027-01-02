import type * as THREE from 'three/webgpu';
import { ClimbPlane } from '../characters/players/climb-plane.ts';
import { rotate } from '../characters/players/maths.ts';
import { SHIN } from '../../physics/space.ts';
import { canUseWeaponInSeat, seatEye } from '../../shared/boards.ts';
import { eyeHeight } from '../../shared/movement.ts';
import { depthAt, LENS_GAP, lensDip } from '../../shared/under.ts';
import { sway } from '../../shared/stunts.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { ANIMS } from '../../shared/constants.ts';
import { Button, type PlayerState, type SoldierView, type Vec3, type VehicleId, type VehicleState, type WeaponId } from '../../shared/types.ts';
import { handling, outline, vehicleHeight, withinVehicle } from '../../shared/vehicle.ts';
import { arm, blocks, CHARGE, gap, HORSE, touches, whole } from './near.ts';
import { Steady } from './steady.ts';
import { Arm, LEANS, SIDE, type Free } from './arm.ts';
import { DriveEye, FOLLOW_TURN } from '../vehicles/view.ts';
import type { World } from '../../sim/world.ts';
import { atTrim, trimRay } from './trims.ts';
import { aimPoint, anglesTo, climbAim, direction, solidRay as solid } from './aim.ts';
import { kickCurve, SIGNATURES } from '../combat/signatures.ts';
import { settings } from './settings.ts';
import { awnings } from './awnings.ts';
import { atLeaf, crowd, folk } from './leaves.ts';
import { overHim, SHOOTS } from './lying.ts';
import { FallLens, GIVES, type Around, type Culprit, type Down, follow, type Hit, TURNS } from './fallen.ts';
import { inCar, inMan, inside, sunk } from './solid.ts';
import { cover, covered, surface } from './surface.ts';
import { BlowLens, Strikes, rides, type Sees, type Strike } from './strikes.ts';
import type { Course } from '../../shared/course.ts';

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
/** How far back and how high the camera rides, in metres. Behind the bus so high that the road shows over its roof from about twenty metres before it on, and not from a hundred. The boat: see `rail`. */
const SEAT: Record<VehicleId, [back: number, height: number]> = {
  pickup: [5.6, 2], sedan: [5.3, 1.85], suburban: [5.8, 2.1], golfCart: [4.6, 1.9], dirtBike: [3.9, 1.7], bus: [12.5, 6], glassBoat: [4.2, 1.45], horse: [5.7, 2.35],
};
/** The glass boat has an awning over a hull as wide as a room. Under it roof and boards were most of the picture, over it he was hidden. So the lens hangs outside her rail, on his side: metres from her middle to there, so far that the line to his head passes between two posts of the roof, her bow from her origin, and metres a second it changes sides at most, through the open boat, when he looks across. */
const RAIL = 2.9, BOW = 4.85, CROSSES = 5;
/** Radians of the hand that are a no to a scene, and metres to what it shows from which it is another one. */
const REFUSES = 0.2, ELSEWHERE = 6, /** After a no: seconds the hand has to rest before the scene asks again, radians a second it turns the view then at most (without a no it is twice that), and how fast that begins. */ QUIET = 0.6, SOFTLY = 1.7, BEGINS_ = 3;
/** On foot: `arm` is the lens of arm.ts, `ours` the one before it, kept beside it until somebody independent has accepted the new one: `?lens=ours`, or KOM_LENS for the tools. See docs/audit/reuse-camera.md. */
export const LENS = { way: ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.KOM_LENS ?? (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('lens')) ?? 'arm') as 'arm' | 'ours' };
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
export const CLEARS = 0.9; /** Metres from the middle of somebody to the end of his arm. */ const ARM = 0.75;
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
/** Metres to his head and chest it keeps when it steps aside for a wall, and metres nearer than which it does not stay beside him if there is a better place to cut to. */
const CLEAR_OF = 0.65, PINCHED = 0.8;
/** Parts of the way to his shoulder it tries, the usual one first. */
const PARTS = [1, 0.6, 0.25, 0] as const;
/** Metres past the lens up to which a man behind him counts, for he would stand in it, and metres before him at which the lens stands then. */
const AT_LENS = 0.45, IN_FRONT = 0.42;
/** Metres it leaves under what hangs over him when it goes up. */
const HEADROOM = 0.45;
/** A ceiling less than this over his shoulders makes a place a low one. In a higher room it goes round him: at his shoulder there it came so near that he was gone from the picture for most of a second. */
const ROOF = 2.2;
/** Metres over his feet the lens stands at least while he looks up, on his feet and crouching, and metres it comes in for that at most. */
const KNEE = [0.6, 0.42] as const, SNUGLY = 1.35;
/** Seconds a raised lens is over everybody behind him before it goes back out. */
const FREED = 0.3;
/** Radians a raised lens looks further down at most, so that he stays in the picture. */
const NOD = 0.6;
/** Metres from his eyes down to his chest, and how far under the middle that may be then, of half the picture's height. */
const CHEST = 0.35, LOWEST = 0.85;
/** Where his head may be at most when he is on his feet and does not aim, as shares of half the width and half the height of the picture, and radians the picture turns after him at most for that. */
const HOLDS = [0.84, 0.72] as const, HELD = 0.7;
/** Aiming: how far under the middle of the picture a raised lens may leave his head, as a share of half its height. */
const SIGHTS = 0.56;
/** Metres behind his shoulder. Less, and the lens is in his neck and he is taken out of the picture (`SELF` in near.ts): then a cut is better after all. */
const NECK = 0.5;
/** Metres it may stand elsewhere from one picture to the next. More than that, and it glides, unless it cuts. */
const LEAP = 0.3;
/** A man stands between them: metres from his middle, to either side, at which the lens looks past that man, never further to the side than this share of its distance, or the player stands at the edge of the picture. */
const PASSES = [0.5, 0.7, 0.9, 1.1] as const, SKIRTS = 0.6;
/** How far the lens rises over men, as a share of its distance: 20 degrees over his eyes. Higher, with a wall behind it and a metre and a half away, one sees his cap and nobody who strikes at him. */
const OVER_MEN = 0.36;
/** Metres within which somebody can strike at him, and degrees the picture may open for that one beyond the player's own width while he aims. */
/** Metres the lens keeps from him as he is drawn, and how far it stands off for that at most. */
const OFF = 0.18, SHY = 0.3;
/** His head as the lens beside him follows it: metres it may hang away from where he stands, from the joint of his head up to its middle, and the least height over his feet the lens turns about. So far below the middle it may stand for each metre before the lens, half the way to the edge of the usual picture, and right before it not at all; metres a second down with him, and up again. */
/** Metres from the lens: nearer than that the cross holds on to nothing while the lens moves. */ const MARK = 1.5; /** Radians the view turns at most to hold the cross there: the 18 cm it goes aside to aim are 7 degrees at 1.5 m. For more, as it has to go to the other shoulder or over his head, the view stays the hand's. */ const YIELDS = 0.13;
/** Degrees the picture opens for his head while he aims. */ const AIMS_ = 92, LAST_ = 112;
const TILTS = 0.75, /** What of that the lens leaves to him. */ PUSHED = 0.15, /** The picture opens for him: degrees from which that counts and up to which, the share of its half he may stand away from its middle; degrees a second out and back, and seconds between. */ WIDTHS = [55, 100], INNER = 0.8, OPENS_ = 260, SHUTS = 30, /* Blows come every 0.7 s. */ STAYS_ = 0.8, /** Metres behind him up to which it goes with the rest of it, and from which not at all. */ WITHIN_ = [0.8, 1.4], /** Metres a second it does that. */ FOLLOWS = 2, BROW = 0.06, LEAST = 0.75, FRAMED = 0.35, /** Metres from the middle of his head it does not go down into. */ SPARES_ = 0.36, DUCKS = 3, RISES = 1.5;
const BESET = 2.2, OPENS = 7, /** Degrees it may open when he does not aim: his back to a wall, the lens at his ear, and whoever strikes from the side is outside of 60. */ CORNER = 78;
/** Metres behind him, straight or half to a side, within which a wall counts as one at his back, and above him under which he is in a room. */
const BACKED = 5, ROOFED = 12;
/** Radians downward the hand takes over from the picture when he begins to aim. Only over men: the rest was to keep him in sight below a raised lens, and beside a wall the cross stays on what it was on. */
const BOWED = 0.12;
/** Radians beside the middle of the picture at which a rider stands when the lens is close beside him. */
const BESIDE = 0.5;
/** How fast it glides to his shoulder when there is no room behind him, 1/s, and how fast it comes in there, metres a second. */
const GLIDE = 7, CROWDS = 5, /** Metres it needs behind his shoulder for that, or his head is all one sees. */ SHOULDER = 0.7;
/** How fast it comes in at the beginning of aiming while it is still on its way round him, metres a second. */
const AIMS_IN = 9;
/** Radians the view might turn next, and how much of the way in there is time for meanwhile. No nearer than SNUG for that. */
const FAN = [[-0.45, 0.3], [0.45, 0.3], [-0.9, 0.55], [0.9, 0.55]] as const, SNUG = 1.45;
/** How much larger he may become in a second, as a share: 4 % from one picture to the next at 30 a second. And as wide as the picture gets for that, degrees. */
export const GROWS = 1.0, WIDEST = 86;

// On a landing the wall can push the eye past the usual aiming distance.
// Leave the gun's ray alone. Open just enough to keep the middle of the
// drawn head inside the same horizontal margin as an orbit round a wall.
export function shoulderField(eye: Vec3, feet: Vec3, head: Vec3, yaw: number, pitch: number, aspect: number): number {
  const x = feet[0] + head[0] - eye[0], z = feet[2] + head[2] - eye[2];
  if (x*x + z*z >= 1.6*1.6) return 0;
  const y = feet[1] + head[1] - eye[1], c = Math.cos(yaw), s = Math.sin(yaw);
  const depth = y * Math.sin(pitch) - (x*s + z*c) * Math.cos(pitch);
  if (depth <= 0.2) return 0;
  const side = Math.abs(x*c - z*s) / aspect;
  const up = Math.abs(y * Math.cos(pitch) + (x*s + z*c) * Math.sin(pitch));
  return Math.min(WIDEST, 360 / Math.PI * Math.atan(Math.max(side, up) / (depth * EDGE)));
}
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
const BENDS = 0.07, UPRIGHT = 0.25;
/** Aiming: metres from the line behind his head to the lens, sideways and up taken together, that it keeps with room behind him (0) and with a wall at his back (1). Not reckoned from where the lens is just now, or the two would chase each other. Then neither head nor cap comes within 6 degrees of the crosshair, see tools/characters/locomotion/aims.ts. */
export const beyond = (tight: number) => 0.48 - 0.19 * tight;
/** Seconds the lens stays at the other shoulder at least once it has gone there for a wall. */
const OTHER = 0.6;
const hair = (v: number) => Math.round(v * 1e4) / 1e4;

/** Screen columns, in pairs from the edge inwards. */
const COLUMNS = [-11,11,-9,9,-7,7,-5,5,-3,3,-1,1].map(x => x / 12);
const ACROSS = [-0.82, -0.59, -0.35, -0.12, 0.12, 0.35, 0.59, 0.82], /** Of the sixteen rays. */ FILLED = 8;

/** What the lens cannot look through: what the world knows, and what only is drawn, see surface.ts. */
const solidRay: typeof solid = (world, o, d, limit, eye) => { const far = covered(o, d, solid(world, o, d, limit, eye)); return eye ? trimRay(world, o, d, far) : far; };
/** Is the lens in something there? */
const stops = (world: World, x: number, y: number, z: number, r: number, h: number) => world.blocked(x, y, z, r, h, false, true) || atTrim(world, x, y, z, r, h);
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
/** Space for the lens and its near plane when the shoulder swings past a
 * stationary cab. Reach the roof before the lens reaches the metal. */
export function overCab(eye: Vec3, cars: readonly VehicleState[], margin = 0.28) {
  let rise = 0;
  for (const v of cars) {
    if (v.kind === 'horse' || v.kind === 'glassBoat' || Math.hypot(v.velocity[0], v.velocity[2]) > 3) continue;
    const dy = eye[1] - v.position[1], high = vehicleHeight[v.kind] + margin;
    if (dy < 0 || dy >= high) continue;
    const h = handling[v.kind], dx = eye[0] - v.position[0], dz = eye[2] - v.position[2];
    if (dx * dx + dz * dz > (h.length + h.width + 1) ** 2) continue;
    const [x, y, z, w] = v.rotation;
    const yaw = Math.atan2(2 * (y * w + x * z), 1 - 2 * (y * y + x * x)), c = Math.cos(yaw), t = Math.sin(yaw);
    const edge = Math.max(Math.abs(dx * c - dz * t) - h.width, Math.abs(dx * t + dz * c) - h.length);
    const fade = Math.min(1, Math.max(0, (0.98 - edge) / 0.7));
    rise = Math.max(rise, (high - dy) * fade * fade * (3 - 2 * fade));
  }
  return rise;
}

/** A vehicle taller than he is, which is a wall for the lens, and what of it is solid: half its width, its height, its length ahead and behind. The lens keeps HULL_GAP metres from it. What is lower it looks over (overCab). */
type Box = readonly [low: Readonly<Vec3>, high: Readonly<Vec3>];
interface Hull { id: number; x: number; y: number; z: number; c: number; s: number; box: Box }
/** Metres that a tree or a mast is thick at most, and how far beside it there has to be air. */
const TRUNK = 0.9;
/** A boat from her keel to her roof, for everybody who is not aboard. Whoever is has only her roof over him, as it is drawn (vehicles/specs.ts): he looks out at her sides. */
const HULL: Box = [[-1.5, -0.4, -4.7], [1.5, 2.55, 4.7]], CANVAS: Box = [[-1.5, 2.36, -4], [1.5, 2.48, 4.2]], COACH: Box = [[-outline.bus.wide, 0, -outline.bus.front], [outline.bus.wide, vehicleHeight.bus, outline.bus.back]], HULL_GAP = 0.12;
const inHull = (v: Hull, x: number, y: number, z: number, gap: number) => { const X = x - v.x, Z = z - v.z, up = y - v.y, along = X * v.s + Z * v.c, across = X * v.c - Z * v.s, [low, high] = v.box; return up > low[1] - gap && up < high[1] + gap && across > low[0] - gap && across < high[0] + gap && along > low[2] - gap && along < high[2] + gap; };

/** How fast the lens goes with his drawn head then. */ const HOLDS_ = 9, /** Metres from him it may stay behind. */ LEFT_ = 0.9, /** Metres of air over it there. */ AIR_ = 0.25, /** Degrees up to which the picture opens for a friend who pulls him up. */ FRIEND_ = 72;
export class ChaseCamera {
  yaw = 0;
  pitch = 0;
  shoulder: 1 | -1 = 1;
  /** -1 while he aims and the lens is at his other shoulder, because a wall stands at the usual one. Seconds since it went there or back. */
  private other: 1 | -1 = 1; private swapped = 9;
  /** 0 at the hip, 1 fully aimed. */
  zoom = 0;
  readonly position: Vec3 = [0, 0, 0];
  get visibleShoulder(): 1 | -1 { return this.side < 0 ? -1 : 1; }
  private focus?: Vec3;
  private focusFor = 0;
  /** The view as it was when that began, and radians it may turn for it. */ private focusTurn = [0, 0, 0];
  private lastShoulder = 1;
  private side = 1;
  private cornerHold = 0;
  private height = 1.6;
  private lastRide = NaN;
  private floor: number | null = null; private readonly climbs = { v: 0 };
  private back = 2.4;
  private pace = 0;
  private running = 0;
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
  private crush = 0; /** Degrees the picture stays wider while he aims, for somebody at arm's length beside him. */ private beset = 0;
  private lift = 0;
  private cabLift = 0;
  /** How far the raised lens looks down, in radians. What was under the crosshair a few steps ahead stays under it. Belongs to the aim. */
  tip = 0;
  /** Radians the lens has gone round him and up because there is no room behind him, where it is going, as a yaw in the world, and how long it has wanted to. */
  /** Seconds for which the lens still moves slowly after the river has let him go. */ private swims = 0;
  private round = 0; private raise = 0; /** Where he stood and looked when he last moved, whether he aimed, and seconds since. */ private held = [0, 0, 0, 0, 0, 0]; private going: [yaw: number, raise: number] | null = null; private turning = 0;
  /** Radians the picture looks past where the hand points, so that he stays in it. `tip` has the ones up and down. Belongs to the aim. */
  glance = 0; private bows = 0; private aimed = false; private frees = 1; private lifted = 0; /** Of `bows`, what the raised lens looks down further because it is near him. The hand never takes it over: he aims, and it is gone. */ private nod = 0;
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
  private apart = 0; private spot: Vec3 = [0, 0, 0];
  /** No key is pressed: from now on they mean what the view shows. Not while the lens stands apart, or the next step would lead back into what he runs from. */
  letGo() { if (this.apart < 0.3) this.bent = 0; }
  /** Radians the hand has turned since the scene began to show something, and where that is. */ private refused = 0; private sceneAt: Vec3 | null = null;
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
  /** Somebody else says in every picture where it looks: a recording, or a film. */
  taped = false;
  /** How the lens follows whoever sits at the wheel: vehicles/view.ts. */
  private readonly wheel = new DriveEye();
  private lastVehicle?: number | null;
  private transfer?: { delta: Vec3; time: number; duration: number };
  /** Seconds the lens stays with him at the door because he is still on his way to the seat. */
  private waits = 0;

  /** Follow the door walk as ordinary movement. The simulation switches
   * instantly to seat coordinates, while the body is still sitting down.
   * Ease only that change of origin, so vehicle motion stays live. */
  private board(dt: number, player: PlayerState, at: Vec3, ride: VehicleState | null) {
    if (this.lastVehicle !== player.vehicle) {
      this.transfer = undefined;
      if (this.lastVehicle !== undefined && this.previousLook) {
        const delta: Vec3 = [this.stood[0]-at[0], this.stood[1]-at[1], this.stood[2]-at[2]], gap = Math.hypot(...delta);
        // Up the steps of a bus takes longer than a car door. The picture stays on him until he is about to sit, and only then goes out to the bus.
        this.waits = player.vehicle !== null && this.lastVehicle === null && ride?.occupants[0] === player.id ? Math.max(0, (ride.settles ?? 0) / 30 - 0.45) : 0;
        if (gap < 7) this.transfer = { delta, time: 0, duration: this.waits ? 0.9 : Math.max(0.35, (ride?.settles ?? 0) / 30, gap / 6) };
        else this.waits = 0;
        // A horse goes where he looks, so the picture stays where it is.
        this.homes = this.transfer && player.vehicle !== null && this.lastVehicle === null && ride?.kind !== 'horse' ? 2.5 : 0;
        if (this.transfer && !this.waits && player.vehicle !== null && this.lastVehicle === null) this.besides(this.transfer.delta);
      }
      this.lastVehicle = player.vehicle;
    }
    const t = this.transfer;
    if (!t) return at;
    if (this.waits > 0) {
      this.waits = ride?.settles && player.vehicle !== null ? Math.max(0, this.waits - dt) : 0;
      if (!this.waits) this.besides(t.delta);
      else return [at[0] + t.delta[0], at[1] + t.delta[1], at[2] + t.delta[2]] as Vec3;
    }
    t.time += dt;
    const x = clamp(t.time / t.duration);
    if (x === 1) { this.transfer = undefined; return at; }
    const remain = 1 - x * x * (3 - 2 * x);
    return [at[0] + t.delta[0]*remain, at[1] + t.delta[1]*remain, at[2] + t.delta[2]*remain] as Vec3;
  }
  /** Radians a second at which the view goes round with him to the door of a vehicle, and behind it once he sits. */
  private swings = 0; /** Seconds it still takes to get behind the vehicle he has just sat down in. */ private homes = 0;
  /** He walks to the door by himself, and meanwhile the view goes to where he will look once he drives. The mouse is always right. */
  private escort(dt: number, player: PlayerState, ride: VehicleState | null) {
    let want: number | null = null;
    // He has looked somewhere himself: then the view stays there.
    if (player.vehicle === null || this.idle < 0.1 && !this.waits) this.homes = 0; else if (!this.waits) this.homes = Math.max(0, this.homes - dt);
    const b = player.boards, v = b ? this.others?.vehicles.find((v) => v.id === b.car) : ride;
    if (v && !this.taped && !calm.matches && !player.aiming && this.idle > 0.45) {
      const heading = 2 * Math.atan2(v.rotation[1], v.rotation[3]);
      // The shortest way to the view he drives with, from the first step on, whichever way he walks round to the door: he turns, the picture does not turn after him. A horse goes where he looks.
      if (b || this.waits > 0) want = v.kind === 'horse' ? null : heading;
      else if (this.homes > 0 && Math.abs(v.driveSpeed ?? 0) < 1) want = heading;
    }
    // Twelve metres behind him the same turn carries the lens four times as far.
    const most = Math.min(FOLLOW_TURN, 11 / Math.max(1, this.back));
    this.swings = ease(this.swings, want === null ? 0 : Math.max(-most, Math.min(most, wrap(want - this.yaw) * 3.4)), want === null ? 14 : 7, dt);
    if (Math.abs(this.swings) < 0.002) this.swings = 0;
    return this.swings * dt;
  }
  /** On foot the lens looks over his shoulder, behind a car from the middle: that half metre is part of the way too. */
  private besides(delta: Vec3) {
    const shoulder = 0.5 * this.part * this.side;
    delta[0] += Math.cos(this.yaw) * shoulder;
    delta[2] -= Math.sin(this.yaw) * shoulder;
  }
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
  // The star is at the tip of a 60 m mast. The ordinary rooftop guide
  // stops below it even with the full vertical field of view.
  private star = false;
  private looked = 9;
  /** 0 to 1: the lens stands lower and further back than the view alone would put it, so that what is up there is over his head and not behind it. */
  private under = 0;
  private follow(dt: number, player: PlayerState, shown: Vec3, world: World | null) {
    this.rolls = false; const { engine, count } = this.army ?? { engine: undefined, count: 0 }; if (engine) for (let i = 0; i < count && !this.rolls; i++) this.rolls = engine[i] > 0;
    // A boat and a bus are not in the town's walls either. Whoever is aboard looks out of them, everybody else sees them from outside, also from a gap narrower than the lens likes.
    // He went round the bus to its door, and the lens through its seats. And under the roof of a boat it rose into the canvas, and one saw nothing else.
    this.glidesOver = null; this.hulls.length = 0; if (player.vehicle === null && !this.apart) for (const v of this.others?.vehicles ?? []) {
      const boat = v.kind === 'glassBoat'; if (!boat && v.kind !== 'bus' || Math.hypot(v.position[0] - shown[0], v.position[2] - shown[2]) > 14) continue;
      const h = 2 * Math.atan2(v.rotation[1], v.rotation[3]), hull: Hull = { id: v.id, x: v.position[0], y: v.position[1], z: v.position[2], c: Math.cos(h), s: Math.sin(h), box: boat ? HULL : COACH };
      if (v.id === player.deck || inHull(hull, shown[0], shown[1] + 0.6, shown[2], 0) || inHull(hull, shown[0], shown[1] + 1.5, shown[2], 0)) { if (!boat) continue; hull.box = CANVAS; }
      this.hulls.push(hull);
    }
    this.rolls ||= this.hulls.length > 0;
    const g = calm.matches ? null : this.guide;
    // Another scene, or another part of it: it may show him something again.
    if (!g || !this.sceneAt || Math.hypot(g.at[0] - this.sceneAt[0], g.at[1] - this.sceneAt[1], g.at[2] - this.sceneAt[2]) > ELSEWHERE) this.refused = 0; this.sceneAt = g ? [...g.at] : null; const no = LENS.way === 'arm' && this.refused >= REFUSES, rests = this.sinceShot > 0.5 && this.idle > (no ? QUIET : 0.45);
    this.star = !!g && this.finds.mission === '10-epiphany' && g.pull >= 0.9 && g.at[1] - shown[1] > 16;
    this.idle += dt; const v = player.velocity, pace = Math.hypot(v[0], v[2]); this.rests = pace < 0.3 ? this.rests + dt : 0; /* In the air it stays as it was: thrown or sliding he does not run, and in 9 the view turned 66 degrees from the tear to where he flew. */ const thrown = LENS.way === 'arm' && player.stance === 'air'; if (!thrown) this.runs = ease(this.runs, pace > 2.6 && player.vehicle === null && !(LENS.way === 'arm' && player.stunt) ? 1 : 0, 5, dt);
    const stands = g?.stands ?? null; if (stands) this.spot = stands;
    this.apart = ease(this.apart, stands && rests && !player.aiming && player.vehicle === null ? 1 : 0, stands ? 2.2 : 3, dt); if (this.apart < 0.002) this.apart = 0;
    // The scene is over: the view goes back behind him, the way he has been running.
    if (!stands && this.apart && this.bent && this.idle > 0.45) { const back = this.bent * (1 - Math.exp(-5 * dt)); this.yaw -= back; this.bent -= back; }
    if (pace < 0.4 || player.vehicle !== null) { if (this.apart < 0.3 || player.vehicle !== null) this.bent = 0; } else if (player.aiming || this.sinceShot < 0.5) this.bent = ease(this.bent, 0, 8, dt);
    this.wider = ease(this.wider, g && !player.aiming ? g.wider : 0, 1.6, dt);
    this.further = ease(this.further, g && !player.aiming ? g.back : 0, 1.6, dt);
    this.sunk = ease(this.sunk, g && !player.aiming ? (g.low ?? 0) : 0, 1.6, dt);
    // The mouse always wins. Half a second after it rests the pull comes back. Who has turned away from the scene is left alone longer and then drawn back slowly, or he feels the mouse taken from him: in 9, while the building tips, the view went back 107 degrees within a second, again and again. But never asked again he does not see why the building falls.
    const want = g && rests && !player.aiming && !(LENS.way === 'arm' && player.stunt) ? g.pull : 0;
    this.lean = ease(this.lean, want, want > this.lean ? (no ? BEGINS_ : 2 + 4 * this.missed) : 14, dt);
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
    if (this.looked > 0.2) { this.looked = 0; this.roof = this.above(world, shown, turn + this.yaw, Math.min(this.star ? 1.25 : 0.6, high), Math.hypot(x, y, z)); }
    // What gives way under his own feet he sees from where he stands: looked at straight down, the lens would go up above him, into whatever the floor hangs from.
    const down = stands ? -1.15 : mix(-UNDER, -1.15, clamp(flat - 1.5)), up = Math.max(down, Math.min(this.roof, high)) - this.pitch;
    // A few degrees off is close enough. Beyond that never faster than a person turns the head.
    // Far out of sight it is a hand on the shoulder: a second, whatever the pull.
    const lost = Math.max(0, Math.min(1, (Math.max(Math.abs(side), Math.abs(up) * 1.4) - 0.6) / 0.8)); this.missed = lost; const lean = this.lean / Math.max(0.05, g.pull) * (g.pull + (1 - g.pull) * lost);
    const step = (v: number, slack: number, most: number) => Math.sign(v) * Math.min(Math.max(0, Math.abs(v) - slack) * 2.4, no ? Math.min(most, SOFTLY) : most * (1 + lost)) * lean * dt;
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

  /** How far the hand is slowed for aiming. He lets go, and it is free at once: the picture still widens for a third of a second, and in that time his turns came out too short. */
  get slows() { return this.aimed ? this.zoom : 0; }

  turn(yaw: number, pitch: number) {
    if (Math.abs(yaw) + Math.abs(pitch) > 0.0004) this.idle = this.tilted = this.rising = 0;
    if (this.guide?.pull) this.refused += Math.abs(yaw) + Math.abs(pitch); this.pushed[0] += yaw; this.pushed[1] += pitch; this.yaw += yaw; this.bent -= Math.sign(this.bent) * Math.min(Math.abs(this.bent), Math.abs(yaw));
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
    const ride = player.vehicle === null ? undefined : car ?? this.others?.vehicles.find(v => v.id === player.vehicle);
    const seated = player.vehicle !== null;
    const armedSeat = seated && !!ride?.occupants && canUseWeaponInSeat(player.id, ride) && !ride.settles;
    const shoulderView = armedSeat && (player.aiming || this.zoom > 0.05);
    if (!again) shown = this.board(dt, player, shown, ride ?? null);
    const hadEye = !!this.previousLook;
    const manualSwap = this.lastShoulder !== this.shoulder;
    if (!again) {
      if (manualSwap) { this.cornerHold = this.idle = this.swapped = 0; this.other = 1; }
      // Hold the world point under the cross through the short translation
      // into aim or across shoulders. Never track a person, resist a turn,
      // cancel recoil or steer a moving player.
      const still = player.aiming && (!seated || armedSeat) && !player.stunt && !player.floored &&
        !player.under && !player.swimming && Math.hypot(...player.velocity) < 0.2 && this.sinceShot > 0.3 &&
        !this.pushed[0] && !this.pushed[1] && this.previousLook?.[2] === this.yaw && this.previousLook[3] === this.pitch;
      if (still && (!this.aimed || this.lastShoulder !== this.shoulder || this.swapped === 0)) {
        const origin: Vec3 = [player.position[0], player.position[1] + (seatEye(ride) ?? eyeHeight(player)) - 0.09, player.position[2]];
        this.focus = aimPoint(world, this.army ?? undefined, DEATH, this.position,
          // No more of the bow that keeps him in the picture than BOWED: with all of it the cross and his hand stayed on the floor.
          direction(this.yaw + this.glance, this.pitch - this.tip + (this.manned ? Math.max(0, this.bows - BOWED) : 0)), origin);
        this.focusFor = 0.85;
        this.focusTurn = [this.yaw, this.pitch, this.lastShoulder !== this.shoulder ? 0.7 : YIELDS];
        // What is right before his nose is no mark: in a gap the view tipped 65 degrees to hold on to the wall beside the lens.
        if (Math.hypot(this.focus[0] - this.position[0], this.focus[1] - this.position[1], this.focus[2] - this.position[2]) < MARK) this.focus = undefined;
      }
      if (!still || (this.focusFor -= dt) < 0) this.focus = undefined;
      this.lastShoulder = this.shoulder;
    }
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
    // Steering still follows the road with reduced motion. Only the effects
    // of the suspension, acceleration and braking are optional. A recording
    // already includes the driver's turns and must not apply them twice.
    const looked = !!(input[0] || input[1]) || this.lean > 0.01;
    const drive = car ? this.wheel.update(dt, car, this.yaw, looked, (armedSeat && player.aiming) || this.sinceShot < 1, this.pitch) : null;
    if (!car) this.wheel.leaves();
    const road = calm.matches ? null : drive;
    const turn = this.taped ? 0 : (drive?.turn ?? 0) + this.escort(dt, player, ride ?? null), tip = this.taped ? 0 : road?.tip ?? 0;
    this.yaw += turn;
    this.pitch += tip;
    const driving = seated && !shoulderView && !(this.waits > 0), down = player.stance === 'downed' || player.stance === 'dead';
    // On a covered boat the free eye-height range is much smaller than
    // the radius of the chase view. Look up and down inside that gap.
    const cabin = driving && ride?.kind === 'glassBoat';
    if (cabin) this.pitch = Math.max(-0.42, Math.min(0.42, this.pitch));
    const speed = Math.hypot(player.velocity[0], player.velocity[2]), seat = SEAT[vehicle ?? 'pickup'];
    // Leave a full 30 Hz input tick inside the 0.2 s budget for 98% zoom.
    this.zoom = ease(this.zoom, player.aiming && !driving && !down ? (player.reloading ? 0.8 : 1) : 0, player.aiming ? 26 : 8, dt);
    // Keep the clear shoulder through the change from walking to aiming.
    if (player.aiming && !this.aimed && this.cornerHold > 0) this.other = -1;
    if (driving || !(player.aiming || this.zoom > 0.4 || this.cramped)) this.other = 1; this.cramp = ease(this.cramp, this.cramped ? 1 : 0, 9, dt); this.swapped += dt;
    // A clear view from the other shoulder must not start a return timer
    // while the player and their hand are still.
    this.cornerHold = driving || player.aiming || this.zoom > 0.4 || this.cramped ? 0
      : this.rests > 0.05 && this.idle > 0.15 && this.cornerHold > 0 ? OTHER : Math.max(0, this.cornerHold - dt);
    // The cramped orbit and the walking orbit have separate clearance
    // probes. Carry the last clear side across their handoff. Restarting on
    // the preferred side while idle can send the lens back into the jamb.
    if (!driving && !player.aiming && !manualSwap && this.rests > 0.05 && this.idle > 0.15 && this.side * this.shoulder < -0.8) {
      if (this.cramped || this.zoom > 0.4) this.other = -1;
      else this.cornerHold = OTHER;
    }
    this.side = ease(this.side, driving ? 0 : this.shoulder * (this.cornerHold > 0 ? -1 : this.other), 11, dt);
    // Keep the same framing through a doorway at a run. The collision
    // sweep still has the last word when the corridor is actually shallow.
    const sprinting = !driving && !player.aiming && !!((player.motion?.buttons ?? 0) & Button.sprint);
    this.running = ease(this.running, sprinting ? clamp((speed - 1.6) / 1.6) : 0, 3.4, dt);
    this.pace = ease(this.pace, !driving ? clamp((speed - 3.2) / 2) : 0, 4, dt);
    // Somebody who crouches keeps their head lower than the eyes the simulation gives them. The lens goes down with it, or only the cap is in the picture.
    // Between two things that stand still he is on straight legs, though the game counts him as crouching: at the supper in Mission 3 the lens stood behind the back of his bench. Who sits in a car that is carried along keeps the low lens.
    const line = player.stunt?.kind === 'squeeze' ? (world?.course ?? this.course)?.def.lines?.[player.stunt.on] : undefined;
    const upright = !!line && line.on === undefined, low = !driving && player.stance === 'crouch' && !player.under && !upright;
    const wasHigh = this.height;
    const tall = this.tall = driving ? seat[1] + 0.2 * Math.min(0, this.further) - (road?.lower ?? 0) : low ? 1 + UPRIGHT * this.zoom : swept(player) ? FLOATS : /* Thrown, he counts as lying at once, and his body is still up there: the way down is the other lens's (fallen.ts). */ (upright || (player.floored && player.stance === 'dive') ? eyeHeight({ ...player, stance: 'stand' }) : (seatEye(ride) ?? eyeHeight(player))) + 0.08; if (driving) this.rode = this.outOf = player.vehicle; this.outFor = driving ? 0 : this.outFor + dt; this.height = ease(this.height, tall, !driving && this.left ? 7 : this.swims ? 4 : 12, dt); this.swims = swept(player) ? 0.5 : Math.max(0, this.swims - dt);
    // Behind a bus it hangs four metres higher than at his shoulder: it climbs there no faster after he has sat down than while he does.
    if (this.transfer || (driving && hadEye)) this.height = Math.max(wasHigh - 5 * dt, Math.min(wasHigh + 5 * dt, this.height));
    // A sloping edge can cause just one tick of skid. Let a sustained skid
    // lower the shoulder, without dipping to the knees on a passing contact.
    if (!driving && player.stunt?.kind === 'skid' && player.stance === 'slide') this.height = Math.max(this.height, wasHigh - 2.4 * dt);
    this.low = ease(this.low, low ? 1 : 0, 10, dt);
    // Stairs and kerbs glide instead of stepping. Falls and jumps are followed directly.
    if (this.floor === null || Math.abs(shown[1] - this.floor) > 1.2 || player.stance === 'air' || /* Hands carry him, no step: softened, the place of his head was half a metre behind him and went through the edge he came over. */ (LENS.way === 'arm' && player.stunt && player.stunt.kind !== 'skid')) { this.floor = shown[1]; this.climbs.v = 0; }
    // The game puts him on a block or a stair in one step, his body takes 0.17 s to rise (motion/). The lens sets off as softly as he does.
    // While he walks, the ground as his hips take it: stepping down they sink before the game's own height falls, and his head would dip in the picture. It is smooth already.
    const rides = this.down?.floor ?? NaN, walks = !driving && Math.abs(rides - shown[1]) < 0.6;
    // The animator gives the camera the previous picture's eased floor.
    // On descent, follow its progress to this frame without filtering it
    // a second time. The actual landing is the lower bound.
    if (walks && rides > shown[1] && this.lastRide >= rides && this.lastRide - rides < 0.15) {
      this.floor = Math.max(shown[1], rides - (this.lastRide - rides));
      this.climbs.v = 0;
    } else this.floor = follow(this.floor, walks ? rides : shown[1], this.climbs, walks ? CLIMBS * 3 : CLIMBS, dt);
    this.lastRide = walks ? rides : NaN;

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
    if (!player.aiming && this.aimed && !driving && !down && this.tight > 0.5 && this.back < 1.1) { this.cramped = true; this.crampedAt = [shown[0], shown[2], this.yaw, 0, shown[1], this.pitch]; this.steep = 0; this.going = null; }
    // The picture looks past the hand and he begins to aim: the hand takes over what the picture shows, so that the crosshair stays on what it was on.
    if (player.aiming && !this.aimed && (this.glance || this.bows)) { const bows = this.manned ? Math.min(BOWED, this.bows - this.nod) : this.bows - this.nod; this.holds.fill(0); this.fallen.handed(this.glance); this.yaw += this.glance; this.bent += this.glance; this.round = wrap(this.round - this.glance); this.pitch -= bows; this.raise -= bows; this.glance = this.bows = 0; this.going = null; } this.aimed = player.aiming;
    if (!again && LENS.way === 'arm' && this.walks(player)) { this.walk(dt, player, shown, world, camera, punch, jolt, t); return; } this.onArm = false;
    // He fell out of it at speed: it drives on, and the lens comes down to him from over its roof and does not leap round it.
    if (this.outFor < 1.2) this.glidesOver = this.outOf;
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
    const lag = driving || calm.matches ? 0 : mix(0.05, 0.031, this.running); for (const i of [0, 1]) this.trail[i] = ease(this.trail[i], player.velocity[i * 2] * lag, 5.5, dt);
    const hangs = (1 - z) * (1 - this.tight), pivot: Vec3 = [shown[0] - this.trail[0] * hangs, this.floor + this.height - this.sunk, shown[2] - this.trail[1] * hangs];
    const usual = driving ? 0 : 0.5 + 0.12 * z, wantSide = driving ? /* A wall behind a rider who looks round: beside his head and not into his face. */ (ride?.kind === 'horse' ? 0.6 * clamp((2.2 - this.back) / 0.9) * this.shoulder : 0) : Math.min(mix(usual, player.aiming || z > 0.4 || this.cramped ? beyond(this.tight) + BENDS * this.other : 0.14, this.tight), usual * this.sees) * this.side, sign = Math.sign(wantSide) || 1, beside = this.beside(world, pivot, right, sign, Math.abs(wantSide), driving);
    /** So far to the side as it is, and past whoever stands behind him. */
    const skirts = (a: number) => { if (!this.skirt) return a; const to = a + this.skirt; return Math.sign(to) * this.beside(world, pivot, right, Math.sign(to) || 1, Math.abs(to), driving); };
    if (driving) this.skirt = 0; if (!cabin) this.boat = null;
    const side = sign * beside, past = skirts(side);
    this.crush = ease(this.crush, driving ? 0 : this.pressed(pivot, look), 2.2, dt);
    const over = [pivot[0] + right[0] * past, pivot[1] - (0.06 + 0.07 * this.tight) * (1 - z), pivot[2] + right[2] * past] as Vec3;
    // How tight it is, is asked of his usual place at the shoulder and never of the place the lens has just now, neither to the side nor in height.
    // Asked of that one, a door frame behind the shoulder sends it behind his head, there it has room and goes back to the shoulder, and so on in every picture.
    const room = usual * Math.abs(this.side), most = driving ? 0 : this.beside(world, pivot, right, sign, room, false), narrow = driving ? 0 : 1 - most / Math.max(0.01, room);
    // A crowd and the one right behind him are the same men: the lens rises once for both, and no steeper over him than OVER_MEN: over a crowd by the room the walls leave, for up there it stands back again, over one man by the distance it has. Over a car, a horse or a rail as far as it must.
    const heads = this.crush * (0.65 + 0.45 * this.low) * (1 - 0.6 * z), men = Math.max(Math.min(heads, OVER_MEN * Math.max(1, this.walled)), Math.min(this.manned || !this.wants ? this.over : 0, OVER_MEN * Math.max(1, mix(0.7, 0.9, clamp((this.crush - 0.3) / 0.3)) * this.walled)));
    const others = Math.max(men, this.over && !this.manned && this.wants ? this.over : 0) + (driving ? 0 : this.uphill(world, shown, over, yaw, pitch + this.lifted, 2.3 + 0.78 * this.open) * (1 - z));
    let rise = others + 0.2 * narrow * (1 - this.tight) * (1 - 0.7 * z);
    // Outdoors a standing man fills six tenths of the picture's height, a running one half of it, as in The Last of Us and GTA V.
    // From further away nobody sees the weight on his feet.
    const open = 1 - (1 - this.open) * (1 - this.running);
    const far = mix(ROOM, 3.08, open * open * (3 - 2 * open));
    // Road speed and a scene can request the same wide shot. Use the
    // wider request only once. Keep the projected height of the vehicle
    // by limiting the chase radius as the vertical field grows.
    const speedField = road?.wider ?? (driving && !calm.matches ? Math.min(8, speed * 0.3) : 0);
    const wide = driving ? Math.max(this.wider, speedField) + Math.min(0, this.wider) : this.wider * (1 - z);
    const field = (degrees: number) => Math.tan(degrees * Math.PI / 360);
    const framing = seat[0] * 1.12 * field(settings.fov) / field(settings.fov + Math.max(0,wide));
    // That bound is for whoever sits in the open, where the rider is what one sees. A car falls back at speed, as it does in every driving game: there it only keeps a scene from adding to that.
    const outside = vehicle === 'dirtBike' || vehicle === 'horse', speeds = seat[0] + (road?.back ?? 0);
    const chase = Math.min(outside ? framing : Math.max(framing, speeds), speeds + this.further);
    let want = driving ? Math.max(seat[0] * 0.6, chase) : far + (mix(1.25, 1.75, this.open) - far) * z + (0.14 * this.pace + this.further * (0.3 + 0.7 * this.open) + 0.9 * this.under + 0.5 * this.crush) * (1 - z);
    // Out of a car and aiming at once: the lens comes in from eight metres in half a second, and not from one picture to the next.
    if (shoulderView) {
      // The same zoom curve from a longer riding orbit. Releasing the
      // trigger returns to that orbit without changing the steering input.
      this.left = 0;
      want += (seat[0] - far) * (1 - z);
    } else if (driving) this.left = 1; else if (this.left) { const more = this.back - want; this.left = this.known_ && more > 0.05 && Math.hypot(shown[0] - this.stood[0], shown[2] - this.stood[2]) < 2.5 ? more - Math.min(more * 8, LEAVES) * dt : 0; if (player.aiming || z > 0.4 || this.cramped) want += Math.max(0, this.left); }
    // Looking up for a scene: his head goes into the lower third of the picture.
    const lifts = this.guide && !calm.matches && !driving ? clamp((this.pitch - 0.04) / 0.3) : 0;
    this.under = ease(this.under, lifts * (1 - z), 3, dt);
    // Limit the orbit before checking the wall. Capping only the final rotation
    // still lets a steep look carry the eye up the stairs behind the player.
    // Looking up, the lens goes down behind him, but no further round than the picture goes (`Steady.frame` stops at 45 degrees), and never lower than somebody's knee: from the floor one sees his trousers.
    // What is missing in height it comes nearer to his shoulder, down to SNUGLY, and beyond that he stands lower in the picture.
    const stands_ = !driving && !player.under && !player.swimming && !player.stunt && !world?.under && !this.star && !this.apart, hung = Math.max(0.05, pivot[1] - this.floor + this.lift - (0.06 + (player.aiming ? 0 : 0.07 * this.tight + LOW * (1 - this.open))) * (1 - z) - mix(KNEE[0], KNEE[1], this.low));
    const steepest = stands_ ? Math.min(Math.PI / 4, Math.asin(Math.min(1, hung / SNUGLY))) : Infinity;
    const orbit = cabin ? pitch * 0.25 : Math.min(steepest, driving || player.aiming || player.under || player.swimming ? pitch : Math.max(guided ? -0.055 : -Math.PI / 4, pitch));
    if (stands_ && orbit > 0.05) want = Math.min(want, hung / Math.sin(orbit));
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
      if (here < 1.6 && Math.abs(this.side) > 0.8 && this.swapped > OTHER && sign === Math.sign(this.shoulder * this.other)) { const [o, l] = shoulder(-sign, this.beside(world, pivot, right, -sign, usual, false)); if (worth(o, l) > here + 0.35) { this.other = this.other === 1 ? -1 : 1; this.swapped = 0; } }
    }
    this.sees = ease(this.sees, driving ? 1 : out < most - 0.001 ? out / usual : 1, 16, dt);
    // What is behind the lens is not in the picture, so with a wall at his back it may stand close to that.
    const spare = driving ? 0.22 : mix(0.22, 0.09, this.tight), wide = mix(0.15, 0.08, this.tight);
    // Up over his shoulder where it is narrow, but only if the lens can stand as far back up there as down here: under a lintel it cannot.
    if (rise > others + 0.01 && this.reach(world, [over[0], over[1] + rise, over[2]], right, plain, want, spare, wide, driving) < this.reach(world, over, right, plain, want, spare, wide, driving) - 0.1) rise = others;
    // Under a ceiling only as far as there is room.
    this.lift = rise < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 8, dt), solidRay(world, over, [0, 1, 0], rise + 0.3, true) - 0.3));
    // It had risen over a crowd or a man behind him, and he aims: the picture narrows and is the hand's, it cannot look down after him. So it comes down until his head is in it.
    if (!driving && z > 0.02) this.lift = Math.min(this.lift, mix(this.lift, SIGHTS * Math.tan((settings.fov * (1 + ((SCOPED[player.weapon] ?? 0.72) - 1) * z) * Math.PI) / 360) * Math.max(0.9, this.back), clamp(z / 0.9)));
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
      const unrisen: Vec3 = [pivot[0] + right[0] * side, over[1] + Math.max(0, rise - this.over), pivot[2] + right[2] * side], far = this.over > 0.01 ? this.beforeEngines(unrisen, plain, this.reach(world, unrisen, right, plain, want, spare, wide, false)) : free;
      free = Math.min(free, this.dodge(dt, world, player, shown, unrisen, plain, far, z, right, side));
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
    // He begins to aim while it stood round him: on its way back behind him it comes in as it goes, and is not at his ear in the next picture. Only as long as it sees his head from there.
    let comes = free; if (!driving && player.aiming && Math.abs(this.round) > 0.05 && free < this.back - AIMS_IN * dt) {
      const far = this.back - AIMS_IN * dt, to: Vec3 = [base[0] + behind[0] * far - pivot[0], base[1] + behind[1] * far - pivot[1], base[2] + behind[2] * far - pivot[2]], l = Math.hypot(...to); if (solidRay(world, pivot, [to[0] / l, to[1] / l, to[2] / l], l + 0.12, true) > l + 0.1) comes = far;
    }
    // The bus chase radius is several times the walking distance.
    // Do not spend that entire difference on the first seated frame.
    const lastBack = this.back;
    this.back = free < this.back ? (this.cramped && !player.aiming ? Math.max(free, this.back - CROWDS * dt) : comes) : this.wait > 0 ? this.back : ease(this.back, free, 6 + 9 * this.tight, dt);
    if (driving && hadEye) this.back = Math.min(this.back, lastBack + (this.homes > 0 ? 8 : 12) * dt);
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
      // A jamb may be behind him before a ray from his present shoulder
      // can see it. Start crossing while both sides are still open, only
      // when the other shoulder keeps its clearance along the walk.
      if (world && this.rests === 0 && !this.apart && !this.aside && !manualSwap &&
          !player.stunt && !player.swimming && Math.abs(this.spins) < 1 && Math.abs(this.round) < 0.15) {
        const far = Math.min(this.back, want), away = -this.shoulder * usual;
        const space = (v: typeof views[number], side: number) =>
          this.stands(world, v.pivot, v.right, v.behind, side, high + this.lift, far);
        if (far > 1 && (space(views[1], -away) < far - 0.45 || space(views[2], -away) < far - 0.45) &&
            views.every(v => space(v, away) > far - 0.12)) this.cornerHold = OTHER;
      }
      // As far to his shoulder as it can be without coming nearer for it, now and soon.
      let best = -9, much = want, take = this.part; for (const part of PARTS) {
        let far = want; for (const s of views) { const most_ = part ? this.beside(world, s.pivot, s.right, sign, room_ * part, false) : 0; far = Math.min(far, this.stands(world, s.pivot, s.right, s.behind, sign * most_, high + this.lift, want) + s.t * this.goes() * 0.85); if (far < best - 0.5) break; }
        const worth = far - 0.3 * (1 - part) + (part === this.chosen ? 0.12 : 0); if (worth > best) { best = worth; much = far; take = part; } if (far > want - 0.02) break;
      }
      if (this.aside) { take = this.chosen; much = Math.min(want, this.stands(world, pivot, right, plain, sign * this.beside(world, pivot, right, sign, room_ * take, false), high + this.lift, want)); }
      // Its place and how tight it finds it there each change the other, on a knife's edge for ever. Once he and the view have been still for a moment, both stay as they are.
      this.stays = this.rests < 0.1 || Math.abs(Math.sin((yaw - this.faced[0]) / 2)) > 0.002 || Math.abs(pitch - this.faced[1]) > 0.004 ? 0 : this.stays + dt; if (!this.stays) this.faced = [yaw, pitch]; const settled = this.stays > SETTLES; if (settled && !this.aside && !this.cornerHold) take = this.chosen;
      // Probe the preferred shoulder each time. Otherwise
      // the wall clears, the camera moves back and the wall returns.
      if (world && !this.aside && !this.apart && !player.swimming && !player.stunt && Math.abs(this.round) < 0.15 && much > 1.05) {
        const edge = Math.tan(settings.fov * Math.PI / 360) * (camera.aspect || 16 / 9) * 0.60;
        const across = sign * this.beside(world, pivot, right, sign, room_ * take, false);
        const trial: Vec3 = [pivot[0] + right[0] * across, pivot[1] + high + this.lift, pivot[2] + right[2] * across];
        const hit = this.cornerAt(world, trial, behind, right, much, edge);
        // A door frame or a prop across the lens can also interrupt both
        // rays. Only move aside for a wall running along the player's path.
        const wall = hit && this.alongWall(world, pivot, behind, right, hit, high + this.lift, much) ? hit : 0;
        if (wall === sign && Math.abs(across) > 0.01) {
          trial[0] = pivot[0]; trial[2] = pivot[2];
          const centred = this.stands(world, pivot, right, behind, 0, high + this.lift, much);
          if (centred >= Math.min(much, this.least())) {
            // Between two parallel walls the centre line keeps his back
            // over the sight for the whole corridor. Keep half a shoulder
            // whenever that still gives the same clear line.
            const offset = sign * this.beside(world, pivot, right, sign, room_ * 0.6, false);
            take = Math.abs(offset) > 0.2 && this.stands(world, pivot, right, behind, offset, high + this.lift, centred) >= centred - 0.02 ? 0.6 : 0;
            if (take) { trial[0] += right[0] * offset; trial[2] += right[2] * offset; }
            much = centred;
          }
          else { trial[0] += right[0] * across; trial[2] += right[2] * across; }
        }
        // When even the centre is beside the wall, check that there is
        // space behind the opposite shoulder before moving across.
        if (wall === this.shoulder || this.cornerHold > 0) {
          const centre: Vec3 = [pivot[0], trial[1], pivot[2]];
          if (this.cornerAt(world, centre, behind, right, much, edge) === this.shoulder) {
            const away = -this.shoulder * this.beside(world, pivot, right, -this.shoulder, usual, false);
            const safe = Math.min(much, this.least());
            if (Math.abs(away) > 0.3 && this.stands(world, pivot, right, behind, away, high + this.lift, much) >= safe) {
              centre[0] += right[0] * away; centre[2] += right[2] * away;
              if (this.cornerAt(world, centre, behind, right, safe, edge) !== -this.shoulder) this.cornerHold = OTHER;
            }
          }
        }
        if (wall) {
          let near = Math.min(much, this.least()), far = much;
          if (!this.cornerAt(world, trial, behind, right, far, edge)) near = far;
          else for (let k = 0; k < 3 && far - near > 0.08; k++) {
            const mid = (near + far) / 2;
            if (this.cornerAt(world, trial, behind, right, mid, edge)) far = mid; else near = mid;
          }
          much = near;
        }
      }
      this.chosen = take; this.part += Math.max(-4.4 * dt, Math.min(3 * dt, (Math.min(take, mix(1, 0.28, this.tight)) - this.part) * (1 - Math.exp(-12 * dt)) * 2));
      // Do not collapse the shoulder offset twice during a swap.
      const width = Math.min(room_, usual * this.part);
      const usual_ = sign * this.beside(world, pivot, right, sign, width, false), across = skirts(usual_); base = [pivot[0] + right[0] * across, pivot[1] + high + this.lift, pivot[2] + right[2] * across];
      // Where a turn of the view would sweep it into a wall it stands nearer beforehand: that is what makes one distance for a whole narrow place.
      if (open < 0.99) { let snug = 9; for (const [turn, spare_] of FAN) { const d = direction(yaw + turn, orbit + this.lifted), c = Math.cos(yaw + turn), n = -Math.sin(yaw + turn); snug = Math.min(snug, this.stands(world, pivot, [c, 0, n], [-d[0], -d[1], -d[2]], sign * room_ * 0.25, high, want) + spare_); } this.snug = ease(this.snug, Math.max(mix(SNUG, 1, this.tight), Math.min(want, snug)), snug < this.snug ? 6 : 1.2, dt); much = Math.min(much, mix(this.snug, want, open)); }
      // Beside or above him because of a wall it is no further away than it need be.
      much = Math.min(much, mix(want, this.least() + 0.25, clamp(Math.max(Math.abs(wrap(this.round)), this.raise) / 0.35)));
      least = much; free = this.beforeEngines(base, behind, much);
      const unrisen: Vec3 = [pivot[0] + right[0] * usual_, base[1] - this.over, pivot[2] + right[2] * usual_], far_ = this.over > 0.01 || this.skirt ? this.beforeEngines(unrisen, plain, Math.min(this.stands(world, pivot, right, plain, usual_, high + this.lift - this.over, want), open < 0.99 ? mix(this.snug, want, open) : want)) : free;
      free = Math.max(0.12, Math.min(free, this.dodge(dt, world, player, shown, unrisen, plain, far_, z, right, usual_)));
      // Something stood in its way when it went out: it stays in front of that until he or the view has moved.
      if (this.stop < 9 || this.aside) { if (Math.hypot(shown[0] - this.stopAt[0], shown[2] - this.stopAt[1]) > 0.25 || Math.abs(Math.sin((this.yaw - this.stopAt[2]) / 2)) > 0.05 || Math.abs(this.pitch - this.stopAt[3]) > 0.1 || Math.abs(this.part - this.stopAt[4]) > 0.1) { this.stop = 9; this.aside = false; } else if (this.stop < 9) free = Math.min(free, this.stop); }
      // In at 3 m/s and out at 1, and near to him slower still: what counts is how much larger he becomes.
      if (free < this.back) { this.wait = 0.4; this.back = Math.max(free, this.back - Math.max(this.goes() * Math.min(1, 0.2 + (this.back - free) * 6), /* Fourteen metres behind a bus are not walked back in four seconds. */ this.left ? Math.min(LEAVES, (this.back - free) * 5) : 0) * dt); }
      else if (this.back < this.least() - 0.05) this.back = Math.min(free, this.back * (1 + QUICK * dt));
      else if ((this.wait -= dt * (1 + 9 * this.haste)) <= 0) this.back = Math.min(free, this.back + Math.min(OUT + 1.6 * open * open + 5 * this.haste, 0.1 + 1.1 * this.back + 5 * this.haste) * dt * Math.min(1, (free - this.back) * 3 + 0.05));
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
        const over_ = now < 0.8 && free > now + 0.3 ? this.stands(world, pivot, right, behind, across, high + this.lift, free) : 0; if (over_ > now + 0.3) { this.back = over_; this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; } else if (this.aside && now > this.back - 0.02) { this.stop = 8; this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; } else { this.back = now; this.stop = Math.max(0.12, now - 0.01); this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; }
        this.behindWall = 0; }
      if (!settled) this.tight = ease(this.tight, clamp((1.15 - Math.min(least, this.before)) / 0.75), 7, dt); this.close = clamp((1.15 - this.back) / 0.75);
    }
    for (let i = 0; i < 3; i++) this.stood[i] = shown[i];
    // The blow drives the lens back too, as far as there is room.
    const ridden = driving ? this.back : Math.min(this.back + shove * punch, Math.max(this.back, free + 0.12));
    for (let i = 0; i < 3; i++) this.position[i] = base[i] + behind[i] * ridden;
    // It goes to his shoulder because there is no room, or away from there: the two places are not the same, and between them it glides. The same whenever it would be somewhere else in one picture without having cut:
    // he aims and a wall behind him would bring it to his ear, he jumps under a beam and the room beside his shoulder is gone for one picture. Where it stood is asked with the view turned as far as it has been since. Only through air from which it sees his head.
    const close_ = this.cramped && !player.aiming, turned = wrap(this.yaw - this.hungAt), ct = Math.cos(turned), st = Math.sin(turned), h = this.hung_, off: Vec3 = [h[0] * ct + h[2] * st + shown[0] - this.position[0], h[1] + shown[1] - this.position[1], h[2] * ct - h[0] * st + shown[2] - this.position[2]], much_ = Math.hypot(...off);
    if (jumped || !dt || driving || player.stunt || down) this.glides.fill(0);
    else if ((much_ > LEAP && much_ < 3) || (close_ !== this.wasClose && !player.aiming)) for (let i = 0; i < 3; i++) this.glides[i] = Math.max(-1.6, Math.min(1.6, off[i])) * Math.exp(-GLIDE * dt);
    else for (let i = 0; i < 3; i++) this.glides[i] *= Math.exp(-GLIDE * dt);
    this.wasClose = close_; if (Math.hypot(...this.glides) < 0.004) this.glides.fill(0);
    else if (world) for (let k = 0; k < 4; k++) { const to: Vec3 = [this.position[0] + this.glides[0] - pivot[0], this.position[1] + this.glides[1] - pivot[1], this.position[2] + this.glides[2] - pivot[2]], l = Math.hypot(...to); if (l < 0.05 || solidRay(world, pivot, [to[0] / l, to[1] / l, to[2] / l], l + 0.12, true) > l + 0.1) break; for (let i = 0; i < 3; i++) this.glides[i] *= k < 3 ? 0.6 : 0; }
    for (let i = 0; i < 3; i++) { this.position[i] += this.glides[i]; h[i] = this.position[i] - shown[i]; } this.hungAt = this.yaw;
    if (this.apart) { const k = this.apart * this.apart * (3 - 2 * this.apart); for (let i = 0; i < 3; i++) this.position[i] = mix(this.position[i], this.spot[i], k); }
    // Under water with him, and out of it with him. Not a lens that stands apart, or one that a scene has raised above the surface.
    let swimming = false;
    if (world?.under) {
      const separate = driving || this.apart > 0.3 || (this.guide?.low ?? 0) < 0;
      // Climbing out clears the swimming flag before the feet leave the water.
      swimming = !separate && (!!player.swimming || (player.stance === 'mantle' && depthAt(world, ...shown) > 0));
      const previous = this.dip;
      // Easing a swimmer's correction lets a quick turn cross the surface and trigger another plunge.
      const dip = separate ? 0 : lensDip(world, base, this.position, swimming ? !!player.under : undefined);
      this.dip = swimming ? dip : ease(previous, dip, 12, dt);
      // Coming off a boat the lens can still be metres up. Ease the approach while it is clear on the old side,
      // then cross in one frame. Use the last eye height, so a change of pitch cannot undo the approach.
      if (swimming && dip && hadEye && !jumped) {
        const [x, y, z] = this.position, target = y + dip, approach = ease(this.hangs, target, 14, dt);
        if ((target - approach) * Math.sign(dip) > 2 * LENS_GAP && !world.blocked(x, approach - 0.1, z, 0.15, 0.2)) this.dip = approach - y;
      }
      // At the edge of the flood the water behind him may be higher than at his shoulder.
      // Lift at up to 2.4 m/s. Even a long frame should add at most 4 cm at the bank.
      // Check the whole rise for headroom before starting it.
      if (!separate && !player.under && !swimming && !player.stunt && !player.aiming && depthAt(world, ...shown) > 0 && depthAt(world, ...base) < -0.12) {
        const [x, y, z] = this.position, rise = depthAt(world, x, y, z) + 0.25;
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
    if (world && !driving && !world.under) this.position[1] = Math.max(this.position[1], surface(null, this.position[0], this.position[2], this.position[1] + 0.6) + mix(KNEE[0], KNEE[1], this.low) - 0.05);
    // In the water with him, but not of it: with the surface a hand under the lens, what is left out of the picture before it (see `thin`) is the water he swims in, and one looks at the bed.
    const swims = !driving && this.apart < 0.3 && (this.guide?.low ?? 0) < 0 && world?.under ? 1 : 0, top_ = swims ? world!.waterHeight(this.position[0], this.position[2], this.position[1] + 1) : -Infinity;
    this.floats = ease(this.floats, Number.isFinite(top_) ? Math.max(0, top_ + OVER_WATER - this.position[1]) : 0, 5, dt); this.position[1] += this.floats;

    camera.position.fromArray(this.position);
    this.tips(dt); const hand = [yaw - this.round, pitch + this.raise]; this.shows(dt, hand[0], hand[1], shown, player); if (this.stoop && !player.aiming) { this.bows -= Math.atan(this.stoop / 1.6); this.tip = this.lifted + this.bows; }
    // It cuts to another place: then this picture is taken from there already, and not once more from inside him.
    if (!again) { const why = this.sidles(dt, world, player, shown, pivot, sign, usual, base[1] - pivot[1], strict, driving, jumped); if (why) { this.update(0, player, shown, world, camera, vehicle, true); this.cut = why; return; } }
    this.overHim(dt, player, shown, world, hand); const lies = this.lies(dt, player, shown, world, hand); this.sets(shown); if (lies || this.low_.on) camera.position.fromArray(this.position);
    if (this.lifts(dt, player, shown, world, hand[0] + this.glance, hand[1] - this.bows, driving)) camera.position.fromArray(this.position);
    const base_ = { at: [...this.position] as Vec3, yaw: hand[0] + this.glance, pitch: hand[1] - this.bows }, blow = this.blows(dt, player, shown, world, hand, base_); if (blow) camera.position.fromArray(this.position);
    this.about = world;
    const falling = !driving && !player.under && !player.swimming && !this.low_.on && !!(this.down?.falls || player.floored || down);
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
    // A second turn limit on the guided impact view can leave it facing
    // away from a passenger while the eye goes round a fast-moving truck.
    const carried = !!(blow && this.guide?.pull) && aboard(player, shown, ledge, this.drawTick ?? ledge?.now ?? 0);
    const sidling = !lies && (blow ? !this.guide?.pull || carried : !!(this.round || this.raise));
    // A rider needs the normal chase height even if a blow was already
    // expected before takeoff. Keep the catch orbit for somebody hanging.
    const riding = !grip && (falling || ahead || this.steady.holding) &&
      aboard(player, shown, ledge, this.drawTick ?? ledge?.now ?? 0);
    if (riding) this.steady.release();
    // Both a shoulder swap and a reversing vehicle can sweep the lens
    // through a neighbouring cab. Exclude only the vehicle we ride.
    const walking = !driving && !falling && !this.low_.on && !stunt && !riding && !player.swimming && !player.under;
    const cabs = (walking || driving) && this.others && !cabin
      ? seated ? this.others.vehicles.filter(v => v.id !== player.vehicle) : this.others.vehicles
      : null;
    let riseOver = cabs ? overCab(this.position, cabs) : 0;
    // Reversing can put the cab just in front of the eye. Leave room
    // below the line to the driver too, so a roof cannot fill the shot.
    if (driving && cabs?.length) {
      const forward = direction(hand[0], hand[1]);
      const [x,y,z] = this.position;
      for (const d of [0, 0.8, 1.6]) {
        const point: Vec3 = [x + d*forward[0], y + d*forward[1], z + d*forward[2]];
        riseOver = Math.max(riseOver, overCab(point, cabs, 0.35 + 0.32*d));
      }
    }
    this.cabLift = !cabs || jumped ? riseOver : Math.max(riseOver, ease(this.cabLift, riseOver, 10, dt));
    if (this.cabLift > 0.001) {
      const ceiling = solidRay(world, this.position, [0, 1, 0], this.cabLift + 0.25, true);
      this.cabLift = Math.max(0, Math.min(this.cabLift, ceiling - 0.24));
      this.position[1] += this.cabLift;
    }
    // DriveEye already eases the orbit. The lens has moved through this
    // angle around the cab, so its heading has to follow in the same frame.
    // Keep the collision-safe eye over the deck, but let the guided
    // view look above his shoulder. Direct input still owns the sight.
    const highShot = this.star && walking && !blow && !player.aiming && this.idle > 0.45;
    const lookUp = highShot ? Math.max(hand[1] - this.bows, this.pitch) : hand[1] - this.bows;
    let [heading, elevation] = this.steady.frame(dt,shown,this.down,falling && !riding,this.position,hand[0]+this.glance,lookUp,input[0] + turn,input[1] + tip,this.clearFall,jumped,ahead && !riding,grip,sidling || this.low_.on || !!this.focus,crowded && !riding,!!this.guide && !calm.matches,highShot);
    [heading, elevation] = this.keepsHim(dt, heading, elevation, shown, player, walking && !lies && !blow && !highShot && !this.apart && z < 0.3 && !jumped);
    // A rider with a wall behind the lens: it stands beside his head, half a metre away, and he leans out of the picture. It turns a little towards him.
    { let to = 0; if (driving && ride?.kind === 'horse' && !player.aiming && this.back < 2.2) { const off = wrap(Math.atan2(this.position[0] - shown[0], this.position[2] - shown[2]) - heading); if (Math.abs(off) < 1.6) to = Math.sign(off) * Math.max(0, Math.abs(off) - BESIDE) * clamp((2.2 - this.back) / 0.9); } this.turned_ = jumped ? to : ease(this.turned_, to, 6, dt); heading += this.turned_; }
    if (walking && !player.aiming && !this.apart && !blow && !this.guide && this.crush < 0.05 && Math.abs(this.round) > 0.3) {
      elevation = Math.max(hand[1] - PAST, Math.min(hand[1] + PAST, elevation));
    }
    // Crowds raise the lens and impacts swing it towards scenery while the
    // player keeps walking. Keep his chest inside the same shot. Nothing
    // here changes the input bearing or competes with an aimed shot.
    if (walking && !lies && !player.aiming && (blow || ahead || this.apart || this.steady.holding || this.crush >= 0.05)) {
      const x = shown[0] - this.position[0], y = shown[1] + (low ? 0.94 : 1.36) - this.position[1], dz = shown[2] - this.position[2];
      const width = Math.tan(Math.min(settings.fov, this.high) * Math.PI / 360);
      const marginY = blow || ahead || this.apart || this.steady.holding ? 0.68 : 0.87;
      const limit = Math.atan(width * (camera.aspect || 16 / 9) * 0.72);
      if (Math.hypot(x, dz) > 0.35) {
        const offset = wrap(Math.atan2(-x, -dz) - heading);
        heading += offset - Math.max(-limit, Math.min(limit, offset));
        const vertical = Math.atan2(y, -x * Math.sin(heading) - dz * Math.cos(heading)), margin = Math.atan(width * marginY);
        elevation = Math.max(vertical - margin, Math.min(vertical + margin, elevation));
      }
    }
    this.glance = wrap(heading-hand[0]); this.bows = hand[1]-elevation; this.tip = this.lifted+this.bows;
    camera.position.fromArray(this.position);
    camera.rotation.set(elevation - Math.atan2(this.cabLift, 7), heading + (road?.look ?? 0), cant * punch + (road?.roll ?? 0) + this.slant * (driving ? 0 : 1), 'YXZ');
    const scope = SCOPED[player.weapon] ?? 0.72;
    let fov = settings.fov * (1 + (scope - 1) * z) + 1.25 * this.pace + wide + this.close * (17 - 6 * z);
    // He aims, and whoever strikes at him stands beside him: the picture narrows only as far as that one stays in it, or opens a little.
    fov += this.besets(dt, player, shown, fov, camera.aspect || 16 / 9, walking);
    fov = mix(mix(fov, settings.fov, lies), Math.max(settings.fov, Math.min(fov, settings.fov + 8)) + this.blowLens.wider, blow);
    fov += (Math.min(fov,48)-fov)*this.steady.closeUp;
    // A downed player still needs to see the threat and the way out.
    // Trace from his drawn torso, since his feet may be across a doorway.
    const prone = down && this.down?.falls ? this.down : null;
    // Check the bounded arm against scenery, including during boarding.
    // The boat's own roof is decorative and absent from the wall query.
    if (cabin) {
      this.rail(dt, ride, jumped || !hadEye);
      const keel = ride.position[1];
      this.position[1] = Math.max(keel + 1.32, Math.min(keel + 2.06, this.position[1]));
      camera.position.fromArray(this.position);
    }
    let distance = ridden;
    // Aiming on the ground it has asked its own way already, over him and not through the rubble he lies in.
    if (world && this.cleans && !this.low_.on && ((!falling && !lies) || prone) && !player.under && !grip && !this.apart && !stunt) {
      const centre: Vec3 = prone
        ? [shown[0] + mix(prone.hips[0],prone.head[0],0.4), shown[1] + Math.max(0.3,mix(prone.hips[1],prone.head[1],0.4)), shown[2] + mix(prone.hips[2],prone.head[2],0.4)]
        : [shown[0], shown[1] + (driving ? seat[1] : (seatEye(ride) ?? eyeHeight(player)) - 0.09), shown[2]];
      // Swimming, the arm runs over the water the whole way: from his head at the surface, or a wall on the way would bring the lens in under it. Between two hulls nothing had kept it out of their walls.
      if (swimming) centre[1] += Math.max(0, depthAt(world, ...centre) + LENS_GAP);
      // The seat becomes a solid hull the moment he steps off. Start
      // the sweep above its lip while the camera follows him to the door.
      if (cabs && !prone && !player.aiming) {
        const rise = overCab(centre, cabs);
        if (rise > 0) centre[1] += Math.max(0, solidRay(world, centre, [0,1,0], rise + 0.2, true) - 0.2);
      }
      distance = this.protect(dt, world, player, centre, this.position, heading, elevation, fov, camera.aspect || 16 / 9, jumped, walking && !strict && !down && !blow);
      camera.position.fromArray(this.position);
    } else this.clearance = this.lastDepth = Infinity;
    // Fit the head from the final, collision-safe eye. Before the first
    // pose arrives use the same lean as the shoulder clearance check.
    let fit = 0;
    if (!driving && !down && !stunt && !lies && !blow && !this.apart && !this.down?.falls && z > 0.1) {
      const c = Math.cos(heading), n = Math.sin(heading);
      const head: Vec3 = this.down?.head ?? [0.1 * this.shoulder * c - 0.16 * n, low ? 1.25 : 1.62, -0.1 * this.shoulder * n - 0.16 * c];
      fit = shoulderField(this.position, shown, head, heading, elevation, camera.aspect || 16 / 9);
    }
    const extra = Math.max(0, Math.min(22, fit - fov));
    this.shoulderExtra = driving || down || stunt || jumped ? 0 :
      this.shoulderExtra + Math.max(-36 * dt, Math.min(120 * dt, extra - this.shoulderExtra));
    fov += Math.min(this.shoulderExtra, Math.max(0, WIDEST - fov));
    // The final sweep can shorten the arm even with a clear orbit (for
    // example, as the lens swings past a doorpost). Ease the size of the
    // subject using that same safe distance, never the unobstructed request.
    const depth = Math.max(0.12, distance);
    const size = 1 / (depth * Math.tan(fov * Math.PI / 360));
    if (strict || jumped || blow || lies) this.size = size;
    else {
      this.size = Math.max(this.size * (1 - GROWS * dt), Math.min(this.size * (1 + GROWS * dt), size));
      if (size > this.size) {
        const need = Math.atan(1 / (depth * this.size)) * 360 / Math.PI;
        fov = Math.max(fov, Math.min(WIDEST, need));
        this.size = 1 / (depth * Math.tan(fov * Math.PI / 360));
      }
    }
    let near = driving || down || lies || blow || this.apart > 0.05 || !world ? NEAR : Math.min(swims ? NEAR_WATER : Infinity, this.thin(dt, world, player, shown, hand[1] - this.bows, hand[0] + this.glance, fov));
    // Keep the near plane clear too, including while climbing out. At full tilt a corner reaches further than the centre.
    if (swimming && world) near = Math.min(near, Math.max(NEAR, 0.6 * Math.abs(depthAt(world, ...this.position))));
    if (world && this.cleans) {
      // What follows is only for the picture: where the lens would stand without it goes on by itself, or one would push the other.
      const eye: Vec3 = [this.position[0], this.position[1], this.position[2]]; this.widened = Math.max(this.widened - 25 * dt, 0); fov = Math.min(Math.max(fov, WIDEST), fov + this.widened); this.wider_ = 0; near = this.began = this.clean(dt, eye, world, near, shown, player, hand[1] - this.bows, hand[0] + this.glance, fov, driving, !driving && (player.aiming || z > 0.05)); near = this.began = this.spares(near, eye, shown, hand[1] - this.bows, hand[0] + this.glance, fov); this.nears(eye, shown, player, driving); if (this.sweeping) near = this.began = this.sweeps(near, eye, world, shown, player, hand[1] - this.bows, hand[0] + this.glance, fov); camera.position.fromArray(eye); this.steady.remember(eye);
      // The next input step must trace from the corrected lens too.
      for (let i = 0; i < 3; i++) this.position[i] = eye[i];
      // Nearer to him for that he is not larger at once: the picture grows wider and narrows again within a second.
      fov = Math.min(Math.max(fov, WIDEST), fov + this.wider_); }
    else this.steady.remember(this.position);
    if (this.focus && walking && !blow && !lies) {
      const [az, el] = anglesTo(this.position, this.focus);
      const dx = wrap(az - heading), dy = el - elevation;
      // A cut, or a wall now behind him, must not turn him around.
      if (Math.abs(dx) + Math.abs(dy) < 0.4) {
        // Use an absolute bearing. Feeding a smoothed previous heading
        // back into the orbit would multiply the error on each frame.
        this.yaw += wrap(az - this.yaw);
        this.pitch = Math.max(-1.35, Math.min(1.3, el + this.lifted));
        this.glance = wrap(az - this.yaw);
        this.tip = this.pitch - el;
        camera.rotation.set(el, az, cant * punch + this.slant, 'YXZ');
      } else this.focus = undefined;
    }
    if (this.previousLook) { this.previousLook[2] = this.yaw; this.previousLook[3] = this.pitch; }
    climbAim.delete(camera);
    if (world && stunt?.kind === 'climb') {
      const climbing = this.climbView(camera, world, player, shown, stunt.on, fov);
      if (climbing !== undefined) { fov = climbing; near = NEAR; }
    }
    this.high = fov;
    if (Math.abs(camera.fov - fov) > 0.01 || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  /** Degrees the picture stays wider while somebody stands at his elbow who strikes at him, and one of them is always seen. Nothing turns and nothing moves for them. */
  private besets(dt: number, player: PlayerState, shown: Vec3, fov: number, aspect: number, on: boolean): number {
    let need = 0; if (on && (player.aiming || this.onArm) && this.army) { need = 9; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), v = this.army; for (let i = 0; i < v.count; i++) { const x = v.x[i] - shown[0], q = v.z[i] - shown[2], ahead_ = -x * s - q * c; if (v.anim[i] === DEATH || v.engine?.[i] || ahead_ < 0 || Math.hypot(x, q) > BESET || Math.abs(v.y[i] - shown[1]) > 1.5) continue; const X = v.x[i] - this.position[0], Q = v.z[i] - this.position[2], deep = -X * s - Q * c; if (deep > 0.3) need = Math.min(need, Math.abs(X * c - Q * s) / deep); } if (need === 9) need = 0; }
    const to = need ? Math.max(0, Math.min(player.aiming ? settings.fov + OPENS : CORNER, (Math.atan((need * 1.08) / aspect) * 360) / Math.PI) - fov) : 0; this.beset = Math.abs(this.beset - to) < 0.02 ? to : ease(this.beset, to, to > this.beset ? 9 : 2.5, dt); return this.beset;
  }
  /** Metres the lens stands off its place because a shoulder, an arm or his bag is there, as he is drawn just now: from 13 cm on he would be gone from the picture, see near.ts. Up or aside, never along the view. */
  private readonly shy: Vec3 = [0, 0, 0];
  private keepsOff(dt: number, shown: Vec3, free: Free, fresh: boolean, z: number) {
    const o = this.down?.outer, to: Vec3 = [0, 0, 0], eye = this.arm.eye; if (o?.length && this.arm.back < 0.9 && z < 0.5) for (let n = 0; n < 4; n++) {
      let least = OFF, k = -1; for (let i = 0; i < o.length; i += 4) { const far = Math.hypot(shown[0] + o[i] - eye[0] - to[0], shown[1] + o[i + 1] - eye[1] - to[1], shown[2] + o[i + 2] - eye[2] - to[2]) - o[i + 3]; if (far < least) { least = far; k = i; } } if (k < 0) break;
      const away: Vec3 = [eye[0] + to[0] - shown[0] - o[k], Math.max(0.05, eye[1] + to[1] - shown[1] - o[k + 1]), eye[2] + to[2] - shown[2] - o[k + 2]], l = Math.hypot(...away) || 1; for (let i = 0; i < 3; i++) to[i] += (away[i] / l) * (OFF - least + 0.01);
    }
    const l = Math.hypot(...to); if (l > 1e-4) { const room = Math.min(1, SHY / l, Math.max(0, free(eye, [to[0] / l, to[1] / l, to[2] / l], l + 0.12) - 0.12) / l); for (let i = 0; i < 3; i++) to[i] *= room; }
    const by = Math.hypot(to[0] - this.shy[0], to[1] - this.shy[1], to[2] - this.shy[2]), k = fresh || by < 1e-5 ? 1 : Math.min(1, ((l > Math.hypot(...this.shy) ? 4 : 0.8) * dt) / by); for (let i = 0; i < 3; i++) this.shy[i] += (to[i] - this.shy[i]) * k;
  }
  /** Metres it goes aside with his head. */ private readonly follows_ = [0, 0];
  /** Metres the lens goes down with his head: he ducks among men, and a blow bends him by half a metre. Only as much as keeps the head, as it is drawn, in the picture: near him that is nearly all of it, two metres behind him nothing, so it does not nod in the open. */
  private ducks_ = 0;
  private stoops(dt: number, head: Readonly<Vec3> | undefined, shown: Vec3, upright: number, yaw: number, pitch: number, fresh: boolean) {
    const e = this.arm.eye, c = Math.cos(pitch), n = Math.sin(pitch); let to = 0; if (head) {
      const x = shown[0] + head[0] - e[0], y = shown[1] + head[1] + BROW - e[1], z = shown[2] + head[2] - e[2], flat = -x * Math.sin(yaw) - z * Math.cos(yaw), deep = Math.max(0.1, flat * c + y * n), high = y * c - flat * n, over = Math.sqrt(Math.max(0, SPARES_ ** 2 - x * x - z * z));
      // Where it rose to come past his head it does not go down into it.
      to = Math.max(0, Math.min(upright - shown[1] - LEAST, over > 0 ? this.ducks_ - y - over : 9, this.ducks_ + (-FRAMED * Math.max(0, deep - 0.3) - high) / (c + FRAMED * n)));
    }
    this.ducks_ = fresh ? to : this.ducks_ + Math.max(-RISES * dt, Math.min(DUCKS * dt, to - this.ducks_));
  }
  /** Degrees the picture opens so that his head and the root of his neck are in it, as he is drawn and from where the lens stands. One movement out, as fast as he comes near, and after a moment one back: a fight at a wall drew it in and out at every blow. */
  private wide_ = 0; private waits_ = 0; /** He is under water for the game, and his head is out of it. */ private airs_ = false; /** The lens was under water in the last picture. */ private sank_ = false; private aimed_ = false; private zoomed_ = 0;
  private opens_(dt: number, head: Readonly<Vec3> | undefined, shown: Vec3, yaw: number, pitch: number, aspect: number, fresh: boolean, /** Who has him by the hand. */ friend?: Vec3): number {
    let to = this.arm.field(aspect); if (friend) {
      // The view is the hand's: as long as that is not turned away from the two, the picture opens upwards until he who pulls is in it.
      const e = this.position, x = friend[0] - e[0], y = friend[1] - e[1], z = friend[2] - e[2], flat = -x * Math.sin(yaw) - z * Math.cos(yaw), c = Math.cos(pitch), n = Math.sin(pitch), deep = flat * c + y * n, off = Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw)) / aspect;
      if (deep > 0.5) { const high = (Math.abs(y * c - flat * n) / deep) / 0.95; to = Math.max(to, Math.min(FRIEND_, (Math.atan(high) * 360 / Math.PI)) * clamp((1.3 - off / deep / Math.tan(0.5)) / 0.3)); }
    } if (head) {
      const e = this.position, s = Math.sin(yaw), q = Math.cos(yaw), c = Math.cos(pitch), n = Math.sin(pitch), x = shown[0] + head[0] - e[0], z = shown[2] + head[2] - e[2], y = shown[1] + head[1] + BROW - e[1], flat = -x * s - z * q, high = (y: number) => (y * c - flat * n) / Math.max(0.05, flat * c + y * n);
      const need = Math.max(Math.abs(x * q - z * s) / aspect / Math.max(0.05, flat * c + y * n), Math.abs(high(y)), /* Aiming his head is enough, not also his shoulders. */ -high(y - 0.2 * (1 - 0.6 * this.zoom)) * INNER), degrees = (t: number) => (Math.atan(t) * 360) / Math.PI;
      to = Math.max(friend ? to : 0, Math.min(/* Aiming, never much wider than at rest, if his head is at the edge for that as he turns in a gap. */ WIDTHS[1] - (WIDTHS[1] - AIMS_) * this.zoom, degrees(need / INNER)), /* With his back at a wall, bent towards the lens, he would be just outside: so far, and no further, it opens beyond that. */ Math.min(LAST_ - (LAST_ - AIMS_) * this.zoom, degrees(need / 0.95)));
    }
    if (fresh || to >= this.wide_) { this.wide_ = fresh ? to : Math.min(to, Math.max(this.wide_, WIDTHS[0]) + OPENS_ * dt); this.waits_ = STAYS_; } /* He brings the gun up: nearer at once, that is what he asks for. */ else if (this.aimed_) this.wide_ = Math.max(to, this.wide_ - OPENS_ * dt); else if ((this.waits_ -= dt * (1 + 3 * this.zoom)) <= 0) this.wide_ = Math.max(to, this.wide_ - Math.min(SHUTS * (1 + 2 * this.zoom), (this.wide_ - to) * 3 + 2) * dt); return this.wide_;
  }
  private readonly arm = new Arm(); /** Where his head hangs as he is drawn, metres from where he stands, softly. */ private readonly inclines = [0, 0]; private onArm = false; /** Metres from the ground to where the lens takes his head to be, as it should be now. */ private tall = 1.6; /** The vehicle he sat in in the last picture, and the one the lens is still on its way from. */ private rode: number | null = null; private parts: number | null = null; /** Where the lens took his head to be, and how far that is from where it is, while an edge is in the way. */ private readonly free_ = [0, 0, 0]; private readonly held_ = [0, 0, 0]; private readonly holds_ = [{ v: 0 }, { v: 0 }, { v: 0 }];
  /** The lens stands beside him as arm.ts has it. */ get atHim() { return this.onArm; }
  /** The middle of whoever lies or kneels on the edge above him and holds his hand. */
  private friend_(p: PlayerState, world: World | null): Vec3 | undefined {
    const s = p.stunt, c = world?.course; if (!s || !c || (s.kind !== 'held' && s.kind !== 'lift') || !c.def.edges?.[s.on]) return; const e = c.edge(s.on), u = s.u ?? 0; return [e.a[0] + e.tx * u - 0.4 * e.ox, e.a[1] + e.ty * u + 1, e.a[2] + e.tz * u - 0.4 * e.oz];
  }
  /** Through a slide and in all that his hands hold the lens is the same one: the other turned the view to the edge, whatever the hand did. Only where water carries him off it stays: that looks down on him from over the waves. */
  private remains(s: NonNullable<PlayerState['stunt']>) { return s.kind === 'swept' ? this.about?.course?.def.lines?.[s.on]?.afloat === undefined && !!this.about?.course : s.kind !== 'borne'; }
  /** On his feet, and nothing else is the matter: then the lens is that of arm.ts. In the air between a slide and the edge he catches the other one goes on, or it would be two leaps. Shot down he can still look round, crawl and shoot: the same lens at the height of his head there. */
  private walks(p: PlayerState) { return p.vehicle === null && !(this.waits > 0) && p.stance !== 'dead' && (!p.stunt || this.remains(p.stunt)) && !p.floored && !this.down?.falls && !this.apart && !this.star && (p.stance !== 'air' || this.onArm); }
  private walk(dt: number, player: PlayerState, shown: Vec3, world: World | null, camera: THREE.PerspectiveCamera, punch: number, jolt: number, t: number) {
    this.aimed_ = this.zoom > this.zoomed_ + 1e-4; this.zoomed_ = this.zoom;
    const z = this.zoom, [shove, climb, cant] = this.blow, fresh = !this.onArm || !this.known_ || Math.hypot(shown[0] - this.stood[0], shown[1] - this.stood[1], shown[2] - this.stood[2]) > 2.5; this.onArm = true;
    const same = fresh && this.known_ && Math.hypot(shown[0] - this.stood[0], shown[2] - this.stood[2]) < 2.5, from: Vec3 = [this.position[0] - this.stood[0], this.position[1] - this.stood[1], this.position[2] - this.stood[2]];
    this.round = this.raise = this.glance = this.bows = this.tip = this.lifted = this.lift = this.over = this.crush = this.nod = 0; this.cramped = false; this.going = null; this.cut = '';
    // He got out. His head is where it is, and only the lens still has a way to go (`glides`). It took his head to be at the height from which one sees a bus, four metres too high, ducked after the one it saw, came down at the same time, and was under the road for a second.
    if (fresh && this.rode !== null) { this.height = this.tall; this.parts = this.rode; } this.rode = null;
    const yaw = this.yaw + this.swing[0] + this.kick[0] - cant * punch * 0.4 + jolt * (Math.sin(t) + Math.sin(t * 2.3 + 1)) * 0.5, pitch = this.pitch + this.swing[1] + this.kick[1] + climb * punch + jolt * (Math.sin(t * 1.3 + 2) + Math.sin(t * 2.9)) * 0.5;
    const open = this.open * this.open * (3 - 2 * this.open), far = mix(ROOM, 3.08, open), head: Vec3 = [shown[0], this.floor! + this.height - this.sunk - 0.06, shown[2]];
    // He looks up: the lens goes down behind him, and never lower than his knee. What is missing it comes nearer.
    const steep = pitch > 0.05 && !player.under ? Math.max(0.5, (head[1] - this.floor! - mix(KNEE[0], KNEE[1], this.low) - 0.02) / Math.sin(pitch)) : Infinity;
    const back = Math.min(steep, far + (mix(1.25, 1.75, this.open) - far) * z + (0.14 * this.pace + this.further * (0.3 + 0.7 * this.open)) * (1 - z)), wet = !!world?.under && depthAt(world, ...shown) > -0.3, level = wet ? head[1] + depthAt(world!, ...head) : 0;
    /* On which side of the water the lens stands his head says, as one sees it: he comes up, and for a third of a second the game still has him below. */ const over = wet && player.under && this.down?.head ? this.floor! + this.down.head[1] + BROW - level : -1; this.airs_ = !!player.under && over > (this.airs_ ? -0.08 : 0.04); const under = !!player.under && !this.airs_;
    // The surface is a floor to somebody whose head is above it, and a ceiling to somebody under it: the lens stays with him.
    const free = (o: Vec3, d: Vec3, l: number) => { const far = this.untilFrame(world, o, d, l); if (!wet || (under ? d[1] <= 0 : d[1] >= 0)) return far; return Math.min(far, Math.max(0, (level + (under ? -LENS_GAP : LENS_GAP) - o[1]) / d[1])); };
    if (fresh) this.ducks_ = 0; /* Aiming he lays his head down to the gun himself. Gone down with it, the lens had it on the cross. */ this.ducks_ *= 1 - z; head[1] -= this.ducks_;
    if (wet && !under) head[1] = Math.max(head[1], level + LENS_GAP + 0.02);
    const h = this.down?.head, l = fresh ? 1 : 1 - Math.exp(-14 * dt); for (const i of [0, 1]) this.inclines[i] += (Math.max(-TILTS, Math.min(TILTS, h ? h[i * 2] : -(i ? Math.cos(yaw) : Math.sin(yaw)) * LEANS)) - this.inclines[i]) * l;
    // Pushed aside he is drawn up to half a metre from where he stands for the game: the lens goes with his head, or he is pushed into it. What his head does at every step it leaves to him, and from further behind all of it: there it would only be carried behind the next pillar.
    const [ix, iz] = this.inclines, hang = Math.hypot(ix, iz), goes = hang > PUSHED ? clamp((WITHIN_[1] - this.arm.back) / (WITHIN_[1] - WITHIN_[0])) * Math.min(hang - PUSHED, Math.max(0, free(head, [ix / hang, 0, iz / hang], hang - PUSHED + 0.15) - 0.15)) / hang : 0, px = ix * goes - this.follows_[0], pz = iz * goes - this.follows_[1], pace = fresh ? 1 : Math.min(1, (FOLLOWS * dt) / Math.max(1e-6, Math.hypot(px, pz))); this.follows_[0] += px * pace; this.follows_[1] += pz * pace;
    const [fx, fz] = this.follows_, falls = player.stance === 'downed', grips = !!player.stunt && player.stunt.kind !== 'skid', lx = grips ? 0 : ix - fx, lz = grips ? 0 : iz - fz; head[0] += fx; head[2] += fz;
    // Hanging, climbing, coming over an edge he is bent, and up to a metre from where the game has his head: the lens stands beside the head one sees, softly. Is there no air, it stays where there was some.
    if (fresh) for (let i = 0; i < 3; i++) { this.held_[i] = 0; this.holds_[i].v = 0; } /* By his hands he hangs clear of the wall, and his head leans in under what he holds. */ const hangs = player.stunt?.kind === 'hang' || player.stunt?.kind === 'held' || player.stunt?.kind === 'leap', off = grips && h ? [hangs ? 0 : h[0] - fx, this.floor! + h[1] + BROW - head[1], hangs ? 0 : h[2] - fz] : [0, 0, 0]; /* Shot down he counts as lying at once, and his body takes half a second: the lens goes down with him, not before him. */ if (falls && h) off[1] = Math.max(0, this.floor! + h[1] + BROW - head[1]); /* Under water he counts as crouching, whatever he does, and stands upright in it as long as he does not swim on: beside that head, and below the surface. */ if (player.under && !grips && !falls && h) off[1] = Math.max(0, Math.min(this.floor! + h[1] + BROW, wet ? level - LENS_GAP - 0.02 : Infinity) - head[1]); for (let i = 0; i < 3; i++) { this.held_[i] = follow(this.held_[i], off[i], this.holds_[i], HOLDS_, dt); if (i === 1 && (falls || /* through the surface it goes in one picture, and with nothing left from the other side */ under !== this.sank_)) { this.held_[i] = off[i]; this.holds_[i].v = 0; } if (!grips && !falls && Math.abs(this.held_[i]) < 0.002) this.held_[i] = 0; }
    this.sank_ = under;
    const own = [...head] as Vec3; for (let i = 0; i < 3; i++) head[i] += this.held_[i]; if (grips && !fresh && free(head, [0, 1, 0], 0.05) < 0.01) { head[0] = this.free_[0]; head[2] = this.free_[2]; if (free(head, [0, 1, 0], 0.05) < 0.01) head[1] = this.free_[1]; /* But he is not left behind for it. */ const l = Math.hypot(head[0] - own[0], head[1] - own[1], head[2] - own[2]), k = Math.min(1, LEFT_ / Math.max(l, 1e-6)); for (let i = 0; i < 3; i++) { this.held_[i] = (head[i] - own[i]) * k; head[i] = own[i] + this.held_[i]; } } /* Under what he holds the lens needs air over it, or it has nowhere to go but into him. */ if (grips) { const air = Math.max(0, AIR_ - free(head, [0, 1, 0], AIR_)); head[1] -= air; this.held_[1] -= air; } for (let i = 0; i < 3; i++) this.free_[i] = head[i];
    // By himself round the end of a bus to its door, with the lens between him and it: it comes over his shoulder, or he would stand beside the picture.
    const closes = !!player.boards && this.hulls.length > 0 && this.arm.back < back * 0.8;
    this.arm.stand({ dt, free, leans: -(lx * Math.sin(yaw) + lz * Math.cos(yaw)), sways: lx * Math.cos(yaw) - lz * Math.sin(yaw), drops: h && !grips ? Math.max(0, head[1] - this.floor! - h[1] - BROW) : 0, firm: (o, d, l) => this.untilFrame(world, o, d, l), head, velocity: player.velocity, yaw, pitch, back, side: closes ? SIDE * 0.4 : SIDE + 0.18 * z, shoulder: this.shoulder, aims: z, holds: grips, fresh });
    /* From the floor the lens goes by: a step down is not ducking, and it takes that softly already. */ this.stoops(dt, h, [shown[0], this.floor!, shown[2]], head[1] + this.ducks_, yaw, pitch, fresh);
    for (let i = 0; i < 3; i++) this.stood[i] = shown[i]; this.keepsOff(dt, shown, free, fresh, z); for (let i = 0; i < 3; i++) this.position[i] = this.arm.eye[i] + this.shy[i];
    if (shove * punch > 0.001) { const d = direction(yaw, pitch), l = Math.min(shove * punch, Math.max(0, free(this.position, [-d[0], -d[1], -d[2]], shove * punch + 0.06) - 0.06)); for (let i = 0; i < 3; i++) this.position[i] -= d[i] * l; }
    if (world && !world.under) this.position[1] = Math.max(this.position[1], surface(null, this.position[0], this.position[2], this.position[1] + 0.6) + 0.12);
    // Where it stood when he got up or got out is not forgotten in one picture. Only through air from which it sees his head.
    if (fresh) for (let i = 0; i < 3; i++) this.glides[i] = same ? from[i] + shown[i] - this.position[i] : 0; else { const l = Math.hypot(...this.glides), k = l > 1e-6 ? Math.max(0, 1 - Math.min(LEAVES / l, GLIDE) * dt) : 0; for (let i = 0; i < 3; i++) this.glides[i] *= k; }
    // His head comes out of its side with the lens behind it, and only then is that side a wall for it: that step too is taken on the way, not in one picture.
    if (this.parts !== null && !fresh) { const d = [0, 1, 2].map((i) => this.armed[i] + shown[i] - this.position[i]); if (Math.hypot(d[0], d[1], d[2]) > 0.3) for (let i = 0; i < 3; i++) this.glides[i] += d[i]; } for (let i = 0; i < 3; i++) this.armed[i] = this.position[i] - shown[i];
    const glides = Math.hypot(...this.glides); this.glidesOver = this.parts; if (glides < 0.004 || glides > 18) this.glides.fill(0); else { const to = [0, 1, 2].map((i) => this.position[i] + this.glides[i] - head[i]) as Vec3, l = Math.hypot(...to), room = l < 0.05 ? 1 : Math.min(1, Math.max(0, free(head, to.map((v) => v / l) as Vec3, l + 0.12) - 0.12) / l); for (let i = 0; i < 3; i++) this.position[i] = room < 1 ? head[i] + to[i] * room : this.position[i] + this.glides[i]; }
    // And that way is over the roof of what he got out of or along its side, not through its seats.
    if (glides < 0.004 || glides > 18 || (this.parts !== null && dt > 0 && fresh && !same)) this.parts = null; else if (this.parts !== null) { const from = this.others?.vehicles.find((v) => v.id === this.parts), rise = from ? overCab(this.position, [from], 0.35) * clamp(glides / 0.8) : 0; if (rise > 0) this.position[1] += Math.max(0, Math.min(rise, free(this.position, [0, 1, 0], rise + 0.25) - 0.24)); }
    this.glidesOver = null;
    // On his own side of the water. At a bank the water behind him may stand higher than at his feet: then it rises, and not in one picture.
    if (world?.under) { const wade = !player.under && !player.swimming, dip = lensDip(world, head, this.position, wade && !wet ? undefined : under); this.dip = wade && !fresh ? Math.max(Math.min(dip, this.dip + Math.min(0.04, 2.4 * dt)), this.dip - 2.4 * dt) : dip; this.position[1] += this.dip; }
    for (let i = 0; i < 3; i++) this.hung_[i] = this.position[i] - shown[i]; this.hungAt = this.yaw;
    // Who will run into him, or has: whoever draws them asks, see near.ts. The lens stays where it is for them.
    this.comes(dt, player, shown); this.hits(dt, false, shown); this.steps = false; this.fallen.rests(); this.blowLens.reset(); this.pushed = [0, 0];
    const aspect = camera.aspect || 16 / 9; let fov = Math.max(settings.fov * (1 + ((SCOPED[player.weapon] ?? 0.72) - 1) * z) + 1.25 * this.pace + this.wider * (1 - z) + clamp((1.15 - this.arm.back) / 0.75) * (17 - 6 * z), this.opens_(dt, h, shown, yaw, pitch, aspect, fresh, this.friend_(player, world))); fov += this.besets(dt, player, shown, fov, aspect, true);
    // What the other ways of the lens go on from.
    this.back = this.arm.back; this.side = Math.sign(this.arm.side) || this.shoulder; this.high = fov; this.hangs = this.position[1]; this.aimed = player.aiming; this.about = world; this.steady.follows(this.position, shown, yaw, pitch);
    /* Here the cross is always in the middle. */ climbAim.delete(camera); camera.position.fromArray(this.position); let seen = [pitch, yaw];
    // He begins to aim, or takes the other shoulder, and the hand is still: the cross stays on the point it is on while the lens goes there.
    if (this.focus) { const [az, el] = anglesTo(this.position, this.focus); if (Math.abs(wrap(az - this.yaw)) + Math.abs(el - this.pitch) < 0.4 && Math.hypot(wrap(az - this.focusTurn[0]), el - this.focusTurn[1]) < this.focusTurn[2]) { this.yaw += wrap(az - this.yaw); this.pitch = el; seen = [el, az]; } else this.focus = undefined; }
    if (this.previousLook) { this.previousLook[2] = this.yaw; this.previousLook[3] = this.pitch; }
    camera.rotation.set(seen[0], seen[1], cant * punch, 'YXZ'); if (Math.abs(camera.fov - fov) > 0.01 || camera.near !== NEAR) { camera.fov = fov; camera.near = NEAR; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  }

  /** Metres the lens is moved across the boat to hang outside her rail, and at which side: -1 is his. */
  private aboard = 0; private hangsAt = -1; private boat: number | null = null;
  private rail(dt: number, v: VehicleState, cut: boolean) {
    const h = 2 * Math.atan2(v.rotation[1], v.rotation[3]), c = Math.cos(h), s = Math.sin(h), dx = this.position[0] - v.position[0], dz = this.position[2] - v.position[2], x = dx * c - dz * s, z = dx * s + dz * c;
    if (this.boat !== v.id) { this.boat = v.id; this.hangsAt = -1; cut = true; }
    if (x > 0.5) this.hangsAt = 1; else if (x < -0.1) this.hangsAt = -1;
    // Before her bow there is only water.
    const needs = RAIL * clamp((z + BOW + 1.4) / 1.2), to = this.hangsAt * Math.max(needs, this.hangsAt * x) - x, most = CROSSES * dt;
    this.aboard = cut ? to : this.aboard + Math.max(-most, Math.min(most, (to - this.aboard) * (1 - Math.exp(-6 * dt)))); this.position[0] += c * this.aboard; this.position[2] -= s * this.aboard;
  }
  /** Safe distance after the orbit, fall and shoulder adjustments. Kept separate
   * from the requested distance so a wall can never make the next probe shorter. */
  private clearance = Infinity;
  private lastDepth = Infinity;
  private lastDistance = 0;
  private slide = 0;

  /** Is all that stands between them no thicker than a tree, with air on both sides of it, and does the lens not stand in it? */
  private slender(world: World, from: Vec3, arm: Vec3, far: number): boolean {
    const flat = Math.hypot(arm[0], arm[2]); if (flat < 0.3) return false;
    const eye: Vec3 = [from[0] + arm[0] * far, from[1] + arm[1] * far, from[2] + arm[2] * far], back = this.hard(world, eye, [-arm[0], -arm[1], -arm[2]], far), there = this.hard(world, from, arm, far); if (back < 0.45 || far - back - there > TRUNK) return false;
    for (const side of [1, -1]) {
      const x = (arm[2] / flat) * TRUNK * side, z = (-arm[0] / flat) * TRUNK * side, a: Vec3 = [from[0] + x, from[1], from[2] + z]; if (this.hard(world, a, arm, far) < far - 0.01) return false;
      // Nor anything beside the lens itself, which would stand in the picture from edge to edge.
      if (this.hard(world, eye, [x / TRUNK, 0, z / TRUNK], 0.3) < 0.29) return false;
    }
    return true;
  }
  private protect(dt: number, world: World, player: PlayerState, anchor: Vec3, eye: Vec3,
    yaw: number, pitch: number, fov: number, aspect: number, cut: boolean, walking: boolean) {
    const dx = eye[0] - anchor[0], dy = eye[1] - anchor[1], dz = eye[2] - anchor[2];
    const length = Math.hypot(dx, dy, dz);
    if (length < 0.15) { this.clearance = this.lastDepth = Infinity; return length; }
    const arm: Vec3 = [dx / length, dy / length, dz / length];
    const point = (d: number): Vec3 => [anchor[0] + arm[0] * d, anchor[1] + arm[1] * d, anchor[2] + arm[2] * d];
    const forward = direction(yaw, pitch), right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const half = Math.tan(fov * Math.PI / 360);
    // The same local Rapier space as prediction. reaches measures from the
    // feet and omits the step at the bottom. Centre the short cylinder at the eye.
    const reach = world.walk?.(player).reaches;
    const radius = Math.min(0.2, Math.max(0.1, NEAR * half * Math.hypot(aspect, 1) + 0.025));
    const base = SHIN, offset = base + radius;
    const clear = (end: Vec3) => !reach || reach(anchor[0], anchor[1] - offset, anchor[2],
      end[0], end[1] - offset, end[2], radius, base + 2 * radius);
    // SpringArm3D's safe fraction, with an additional ray for scenery that
    // has no physical body (an open door, for example).
    const wall = this.hard(world, anchor, arm, length + radius);
    let safe = Math.max(0.12, Math.min(length, wall - radius));
    if (!clear(point(safe))) {
      let lo = 0, hi = safe;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        if (clear(point(mid))) lo = mid; else hi = mid;
      }
      // A pivot inside a mount or a low beam cannot be used for a sweep.
      if (lo > 0.08) safe = lo;
    }
    // Whoever drives passes masts, posts and trees all the time. The lens lets them go by between it and him, as in every driving game: it leapt four metres in before each one and out again.
    if (player.vehicle !== null && !player.aiming && safe < length - 0.3 && this.slender(world, anchor, arm, length)) safe = length;
    // If the preferred line would put the lens in his back, look for
    // an open direction on the same orbit. A post can be narrower than
    // the change in arm length caused by moving straight in front of it.
    const room = mix(1.07, NEAREST[1], this.open);
    const prior = this.slide;
    this.slide = 0;
    if (walking && !cut && length > 0.8 && (prior || safe < room || (this.open > 0.5 && safe < this.lastDistance - 0.25))) {
      const min = mix(1.01, 1.82, this.open);
      const target = Math.max(min, Math.min(length, this.lastDistance - IN * dt));
      const flat = Math.hypot(arm[0], arm[2]);
      const angle = wrap(Math.atan2(arm[0], arm[2]) - yaw);
      const toward = Math.sign(prior || -angle) || 1;
      const decay = Math.sign(prior) * Math.max(0, Math.abs(prior) - dt * 4);
      // Prefer giving up a little distance to crossing a post in one
      // frame. Slide back to the original orbit once that line opens.
      let best = Infinity, chosen = safe;
      // Not to the very edge: he stood there with half his face cut off for as long as the wall was behind him.
      const limit = Math.atan(half * aspect * 0.93);
      // Include the outermost visible direction on both sides. A narrow
      // opening can fall between the last sample and the frame edge.
      // Where the way back is shut it stays as it was: the search in steps of 0.05 from a way back of another length went round between three places for ever.
      for (let i = 0; i <= 2 * limit / 0.05 + 1 && (i * 0.05 * min) ** 2 < best; i++) for (const sign of i === 1 && prior ? [0, toward, -toward] : [toward, -toward]) {
        const offset = angle + (sign ? decay + sign * i * 0.05 : prior);
        if (Math.abs(offset) > limit + 0.05) continue;
        const turn = Math.max(-limit, Math.min(limit, offset)) - angle;
        const ray: Vec3 = [flat * Math.sin(yaw + angle + turn), arm[1], flat * Math.cos(yaw + angle + turn)];
        // Choose the smallest combined change in angle and distance.
        // A tiny turn at the short radius can mean a metre-long cut.
        for (const far of [target, Math.max(min, target - 0.18), min]) {
          const change = (far - target) ** 2 + (sign ? (far * i * 0.05) ** 2 : 0);
          if (change >= best) continue;
          if (far < safe && !decay) break;
          if (this.hard(world, anchor, ray, far + radius) < far + radius - 0.001) continue;
          const end: Vec3 = [anchor[0]+ray[0]*far, anchor[1]+ray[1]*far, anchor[2]+ray[2]*far];
          if (!clear(end)) continue;
          best = change; chosen = far;
          this.slide = turn;
          arm[0] = ray[0]; arm[2] = ray[2];
          break;
        }
      }
      if (this.slide) safe = chosen;
    }
    // The ordinary crowd lift needs time. A soldier can also appear at
    // the lens on the first tick. Measure the surface around the requested
    // eye, easing into the clearance shell before contact. A binary inside
    // test moved a quarter metre in one frame when a man walked past.
    if (player.vehicle === null && safe > 0.6) {
      const end = point(safe);
      let trim = 0, gapToBody = Infinity;
      for (const v of [this.army, crowd]) if (v) for (let i = 0; i < v.count; i++) {
        const x = v.x[i] - end[0], z = v.z[i] - end[2];
        if (x*x + z*z > 0.64 || v.anim[i] === DEATH || v.engine?.[i]) continue;
        const h = end[1] - v.y[i], up = Math.max(-h, h - (v.unit?.[i] === 10 ? 0.85 : 1.9), 0);
        const gap = Math.hypot(x, up, z);
        if (gap >= 0.75) continue;
        gapToBody = Math.min(gapToBody, gap);
        trim = Math.max(trim, (0.38 - x * arm[0] - z * arm[2]) * clamp((0.75 - gap) / 0.55));
      }
      // Count what the orbit already travelled towards the player in
      // the same frame. Only a body actually touching the eye overrides it.
      const approach = !cut && gapToBody > 0.3 ? this.lastDistance - IN * dt : 0;
      safe = Math.min(safe, Math.max(0.58, safe - trim, approach));
    }
    // At a run the player can cross a narrow door and turn before
    // the frame reaches the lens. Look along his path for two jambs
    // with air between them. Follow through the gap before the turn.
    const [vx, , vz] = player.velocity, speed = Math.hypot(vx, vz);
    // The indoor orbit is already short. Only a long outdoor approach
    // needs extra room to stop before the player rounds the corner.
    const follow = mix(SNUG, NEAREST[1], this.open);
    if (walking && !cut && safe > follow && speed > 2 && vx * forward[0] + vz * forward[2] > speed * 0.6) {
      const path: Vec3 = [vx / speed, 0, vz / speed];
      // Start behind him so the arm stays short until the
      // lens itself is through, even if he turns just past the frame.
      const through = 1.25, ahead = through + speed * 0.45;
      const gap = (side: number) => solidRay(world, [
        anchor[0] - path[0] * through + path[2] * side, anchor[1],
        anchor[2] - path[2] * through - path[0] * side,
      ], path, ahead, true);
      const left = gap(-0.75), right = gap(0.75);
      // Staggered corners can bracket the path without forming a door.
      if (Math.max(left, right) < ahead && Math.abs(left - right) < 0.45 && gap(0) >= ahead) {
        safe = Math.min(safe, Math.max(follow, this.lastDistance - speed * dt));
      }
    }
    // Check the *picture*, not just the near plane. Across a doorway a
    // clear line to his head can still leave half the view behind a jamb.
    const depth = -(arm[0] * forward[0] + arm[1] * forward[1] + arm[2] * forward[2]);
    // While walking, the orbit already anticipates distant walls. Only
    // foreground edges need a second correction. At a cut or at rest,
    // check the whole gap before settling on the shot.
    const foreground = !cut && player.vehicle === null && player.stance !== 'downed' && this.rests < 0.1 ? 0.9 : 3.5;
    const crowded = (distance: number) => {
      const origin = point(distance), ahead = Math.min(foreground, depth * distance - 0.03);
      if (ahead < 0.18) return false;
      let blocked = 0;
      for (const column of COLUMNS) {
        const x = column * half * aspect;
        let covered = true;
        for (const y of [-0.25 * half, 0.25 * half]) {
          const ray: Vec3 = [forward[0] + right[0] * x - right[2] * forward[1] * y,
            forward[1] + Math.cos(pitch) * y, forward[2] + right[2] * x + right[0] * forward[1] * y];
          const scale = Math.hypot(...ray);
          for (let i = 0; i < 3; i++) ray[i] /= scale;
          if (solidRay(world, origin, ray, ahead * scale, true) >= ahead * scale - 0.01) { covered = false; break; }
        }
        if (covered && ++blocked > 1) return true;
      }
      return false;
    };
    // An edge alone must not drive the camera into his back.
    const min = walking ? room : player.vehicle === null || player.aiming ? 0.78 : 2;
    if (safe > min && crowded(safe)) {
      let lo = min, hi = safe;
      for (let i = 0; i < 5; i++) {
        const mid = (lo + hi) / 2;
        if (crowded(mid)) hi = mid; else lo = mid;
      }
      // Begin closing as the player passes a jamb. The physical stop above
      // is immediate even if it takes longer to clear the frame edges.
      // Trim can project past the physical panel. Keep the entire lens
      // and one near-plane depth on the clear side of the sampled edge.
      safe = Math.min(safe, Math.max(min, lo - radius - NEAR, cut ? 0 : this.lastDistance - Math.min(IN, this.lastDistance) * dt));
    }
    // Off to one side, turning back behind him can increase his depth
    // even at a constant radius. Release along the view axis so that
    // neither the swing nor the extension can spend the distance twice.
    const projection = Math.max(0.1, depth);
    const release = this.lastDepth + Math.min(1.8, this.lastDepth) * dt;
    const outward = walking ? Math.max(min, release / projection) : /* Behind a bus it stands twelve metres off. */ this.clearance + (player.vehicle === null ? 1.8 : 11) * dt;
    const limit = cut ? safe : Math.min(safe, outward);
    this.lastDistance = limit;
    this.lastDepth = walking ? limit * projection : Infinity;
    this.clearance = limit < length - 0.005 ? limit : Infinity;
    if (this.slide || limit < length - 0.005) {
      const at = point(limit);
      for (let i = 0; i < 3; i++) eye[i] = at[i];
    }
    // Pulling a shoulder camera towards the centre of the body can
    // put his head back under the cross. Keep the aim ray parallel.
    // Measure the clearance perpendicular to the look, including pitch.
    if (player.aiming && player.vehicle === null && this.zoom > 0.65) {
      const head = (player.stance === 'crouch' ? 1.25 : 1.65) - eyeHeight(player) + 0.09;
      const up: Vec3 = [-right[2] * forward[1], Math.cos(pitch), right[0] * forward[1]];
      const x = eye[0] - anchor[0], y = eye[1] - anchor[1] - head, z = eye[2] - anchor[2];
      const across = x * right[0] + z * right[2] - this.shoulder * 0.10;
      const above = x * up[0] + y * up[1] + z * up[2] + 0.2 * forward[1];
      const depth = -(x * forward[0] + y * forward[1] + z * forward[2]);
      const space = 0.29 + 0.11 * Math.max(0.5, depth + 0.25);
      if (Math.hypot(across, Math.max(0, above)) < space) {
        const side = Math.sign(across || this.side) || 1;
        // Follow one continuous arc over the cap on a shoulder swap.
        // Its tangent is horizontal where the usual shoulder takes over.
        const u = across / space;
        const shift = across * (1.5 - 0.5 * u * u);
        const lift = Math.sqrt(Math.max(0, space * space - shift * shift)) - above;
        const options = [[shift - across, lift], [side * space - across, 0], [-side * space - across, 0]];
        // Walls on both sides: not as far as it should, but past his head. Straight behind it his cap lay over the cross.
        const past = [0.85, 0.68].filter((q) => Math.abs(across) < q * space).map((q) => [[side * q * space - across, 0], [-side * q * space - across, 0]]);
        choose: for (const [some, least] of [[options, 0.4], ...past.map((q) => [q, 0.08] as const)] as const) for (const step of [0,0.12,0.25,0.4]) for (const [h,v] of some) {
          if (step && depth-step < least) continue;
          const p: Vec3 = [eye[0]+h*right[0]+v*up[0]+step*forward[0],
            eye[1]+v*up[1]+step*forward[1], eye[2]+h*right[2]+v*up[2]+step*forward[2]];
          const d: Vec3 = [p[0]-anchor[0],p[1]-anchor[1],p[2]-anchor[2]], l = Math.hypot(...d);
          if (!clear(p) || solidRay(world,anchor,[d[0]/l,d[1]/l,d[2]/l],l+radius,true)<l+radius-0.001) continue;
          for (let k=0;k<3;k++) eye[k]=p[k];
          break choose;
        }
      }
    }
    return limit * projection;
  }

  private shoulderExtra = 0;
  private readonly plane = new ClimbPlane();
  private readonly axis = new Float32Array(3);

  /** A climber's torso follows the slope. The hand and gun keep their
   * original ray. Only the picture moves around the drawn body. */
  private climbView(camera: THREE.PerspectiveCamera, world: World, player: PlayerState, shown: Vec3, line: number, fov: number) {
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
    const x = Math.sin(yaw), z = Math.cos(yaw), along = x*v[0]+z*v[2];
    const lift = Math.min(1.38, Math.max(-pitch, Math.atan2(-along,v[1]) + 0.14));
    const ray: Vec3 = [x*Math.cos(lift), Math.sin(lift), z*Math.cos(lift)];
    const shift = 0.42*this.zoom*this.shoulder;
    chest[0] += z*shift;
    chest[2] -= x*shift;
    const distance = Math.max(0.1, solidRay(world, chest, ray, 3.98, true)-0.18);
    const eye: Vec3 = [chest[0]+distance*ray[0], chest[1]+distance*ray[1], chest[2]+distance*ray[2]];
    camera.position.fromArray(eye);

    // Fit his body and the sight line in one picture. Leave the reticle on
    // the target even when the camera must look between him and the target.
    const [face,tilt] = anglesTo(eye,target);
    const gap = tilt+lift, body = Math.atan2(0.85,distance);
    const half = Math.max(0,(Math.abs(gap)-body)*0.5);
    const turn = Math.sign(gap)*half;
    camera.rotation.set(turn-lift,face,0,'YXZ');
    climbAim.set(camera,target);
    const need = Math.min(1.25,half+body);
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
  /** Shot down he aims or shoots, see lying.ts: how much of the place is that one's, where it hangs, and where the lens was when he began, as seen from him. */
  private low_ = { on: false, much: 0, at: [0, 0, 0] as Vec3, from: [0, 0, 0] as Vec3, off: [0, 0, 0] as Vec3, way: { way: -1 } };
  private overHim(dt: number, player: PlayerState, shown: Vec3, world: World | null, hand: number[]): void {
    const l = this.low_, on = player.stance === 'downed' && player.vehicle === null && !player.swimming && player.draggedBy === undefined && !!this.down && (player.aiming || this.sinceShot < SHOOTS);
    const fresh = on && !l.on; if (fresh) { const was = this.steady.last ?? this.position; for (let i = 0; i < 3; i++) l.from[i] = was[i] - shown[i]; l.much = 0; this.steady.release(); }
    l.on = on; l.much = clamp(l.much + (on ? dt / 0.3 : -dt / 0.8)); if (!l.much || !this.down) return;
    if (fresh) l.way.way = -1; const to = overHim(shown, this.down, hand[0], hand[1], this.shoulder, (from, d, far) => solidRay(world, from, d, far, true), l.way);
    // It glides from one place to the next, with him and with his hand: seen from him, in the axes of the picture.
    const c = Math.cos(hand[0]), s = Math.sin(hand[0]), x = to[0] - shown[0], z = to[2] - shown[2], off: Vec3 = [x * c - z * s, to[1] - shown[1], x * s + z * c]; for (let i = 0; i < 3; i++) l.off[i] = fresh ? off[i] : ease(l.off[i], off[i], 9, dt);
    l.at = [shown[0] + l.off[0] * c + l.off[2] * s, shown[1] + l.off[1], shown[2] - l.off[0] * s + l.off[2] * c]; if (on) return;
    const k = l.much * l.much * (3 - 2 * l.much); for (let i = 0; i < 3; i++) this.position[i] = mix(this.position[i], l.at[i], k);
  }
  /** As long as he aims nobody else has a say in it: from where the lens was it goes there, in 0.3 s. */
  private sets(shown: Vec3): void { const l = this.low_, k = l.much * l.much * (3 - 2 * l.much); if (l.on) for (let i = 0; i < 3; i++) this.position[i] = mix(shown[i] + l.from[i], l.at[i], k); }
  /** He is thrown, lies or gets up: then the other lens takes the picture over, and gives it back when he runs or aims. Returns how much of it. */
  private lies(dt: number, player: PlayerState, shown: Vec3, world: World | null, hand: number[]): number {
    this.comes(dt, player, shown); this.about = world;
    const f = this.fallen, body = this.down, left = (player.floored ?? 0) / 30, out = player.stance === 'dead' || player.stance === 'downed';
    const lost = out || left > 0 || !!body?.falls, free = player.vehicle === null && !player.swimming && !player.stunt && !player.under && player.hooked === undefined;
    // The shoulder can take over before he gets up, unless a wall has pushed it against him
    // or the car is still passing over him. In either case keep the view from the side for now.
    const blocked = body?.falls && left <= GIVES && (Math.hypot(this.position[0] - shown[0], this.position[1] - shown[1] - 1, this.position[2] - shown[2]) < 2 ||
      this.others?.vehicles.some(v => v.kind !== 'glassBoat' && withinVehicle(v, shown[0], shown[2], 0.25)));
    const on = (out || left > GIVES || !!blocked || this.steps) && (!player.aiming || (!!body?.falls && this.sinceShot > 0.4)) && free && !this.low_.on;
    f.update(dt, body, on, shown, [hand[0], hand[1]], this.position, this.around, (!lost && this.shoved) || player.aiming || this.low_.on || (!left && Math.hypot(player.velocity[0], player.velocity[2]) > 2), this.hits(dt, lost, shown));
    const k = f.much, frame = body?.falls && free && !player.aiming && !this.low_.on && left <= GIVES;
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
    this.previousLook = this.focus = undefined;
    this.lastVehicle = this.transfer = undefined; this.waits = this.swings = this.homes = 0;
    this.clearance = this.lastDepth = Infinity;
    this.lastDistance = 0;
    this.steady = new Steady();
    this.sliding = 0;
    this.strike = this.shoving = this.culprit = this.down = this.turned = null;
    this.touch = 9; this.steps = this.threw = this.known = false;
    this.riders.clear();
    this.pushed = [0, 0];
    this.finds = new Strikes();
    this.blowLens = new BlowLens();
    this.fallen = new FallLens(); this.low_ = { on: false, much: 0, at: [0, 0, 0], from: [0, 0, 0], off: [0, 0, 0], way: { way: -1 } };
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
    room: (p) => !(this.about && stops(this.about, p[0], p[1] - 0.1, p[2], 0.2, 0.2)) && !this.inEngine(...p),
    ground: (p) => surface(this.about, p[0], p[2], p[1] + 0.6),
  };
  /** Is there an engine or a boat at all? Asked once in a picture: most games have none. */
  private rolls = false; /** The boats near him that he is not aboard of. */ private readonly hulls: Hull[] = []; /** Of what he has just got out of: on the way to him the lens goes over its roof, see `parts`. */ private glidesOver: number | null = null; /** Seconds since he sat in it. */ private outFor = 9; /** And which. */ private outOf: number | null = null; /** Where the lens was without that way, from him. */ private readonly armed: Vec3 = [0, 0, 0];
  /** The same, and the frame of a doorway as well: World.ray tests a wall only where it is entered, so a line that comes slantwise into the opening goes on through the frame. Back from its end it meets it. */
  private untilFrame(world: World | null, o: Vec3, d: Vec3, limit: number): number {
    const far = Math.min(limit, this.hard(world, o, d, limit, true)); if (!world || far < 0.02) return far; const back = (m: number) => { world.ray(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m, -d[0], -d[1], -d[2], m); return world.distance > m - 0.01; };
    const end = far - 0.005; if (back(end)) return far; let a = 0, b = end; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (back(m)) a = m; else b = m; } return a;
  }
  /** Walls, and the boards of an engine: where he walks along a siege tower the lens at his shoulder stood in it. */
  private hard(world: World | null, o: Vec3, d: Vec3, far: number, thin = true): number { const free = solidRay(world, o, d, far, thin); return this.rolls ? this.boards(o, d, free) : free; }
  /** Metres along a line to the side of an engine, at most `far`. A tower that has gone over stands up in walls: its floors. */
  private boards(o: Vec3, d: Vec3, far: number): number {
    for (const v of this.hulls) {
      if (v.id === this.glidesOver) continue;
      const X = o[0] - v.x, Y = o[1] - v.y, Z = o[2] - v.z, a = [X * v.c - Z * v.s, Y, X * v.s + Z * v.c], b = [d[0] * v.c - d[2] * v.s, d[1], d[0] * v.s + d[2] * v.c]; let near = 0, away = far;
      for (let k = 0; k < 3; k++) { const low = v.box[0][k] - HULL_GAP, high = v.box[1][k] + HULL_GAP; if (Math.abs(b[k]) < 1e-9) { if (a[k] < low || a[k] > high) away = -1; continue; } const p = (low - a[k]) / b[k], q = (high - a[k]) / b[k]; near = Math.max(near, Math.min(p, q)); away = Math.min(away, Math.max(p, q)); }
      if (away >= near && near > 0) far = Math.min(far, near);
    }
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
      // On the far shoulder a small loss of distance is preferable to
      // orbiting straight back into the corner, especially over a step.
      if (this.cornerHold > 0 && plain >= 1.15) {
        this.going = null; this.turning = this.steep = 0;
        return;
      }
      this.turning = enough === stays ? this.turning + dt : 0;
      if (enough) { this.steep = 0; if (stays && (this.turning > 0.25 || jumped)) this.going = null; }
      // Where it stands in the world it stays while he turns, as long as there is room and the picture need not turn too far for it.
      else if (stays || this.turning > 0.03 || jumped || this.back < least - 0.3) {
        const at = wrap(this.round), now: [number, number][] = [[at, this.raise]]; if (this.going) now.push([wrap(this.going[0] - this.yaw), this.going[1]]); for (const raise of RAISE) for (const round of ROUND) now.push([round, raise]);
        // Under a stair or a low beam it goes nearer and not up: raised there, the slope is all one sees.
        const back_: Vec3 = [Math.sin(this.yaw), 0, Math.cos(this.yaw)], over = Math.min(...[0, Math.max(0, Math.min(0.9, solidRay(world, pivot, back_, 1, true) - 0.1))].map((far) => solidRay(world, [pivot[0] + back_[0] * far, pivot[1], pivot[2] + back_[2] * far], [0, 1, 0], ROOF, true))), air = over < ROOF - 0.01 ? over - HEADROOM : Infinity;
        let best = -99, to: [number, number] = [0, 0]; for (const [i, [round, raise]] of now.entries()) {
          if (raise > 0.05 && least * (Math.sin(raise - this.pitch) + Math.sin(this.pitch)) > air) continue;
          // Reckoned first for the easier of his shoulder and the middle of his back, to leave out what cannot be the best, and then for where it really hangs.
          const costs = (off: number) => { const [turn, down] = turns(round, raise, off), bow = -down; return aims && turn + bow > 0.03 ? 999 : 1.1 * turn + bow + 8 * Math.max(0, turn - PAST) + 3 * Math.max(0, bow - PAST) + 0.1 * Math.abs(round) + 0.1 * raise + 0.25 * Math.abs(round - at) + 0.2 * Math.abs(raise - this.raise) - (i === 1 && this.going ? 0.25 : 0); };
          if (3 - costs(round * leans < 0 ? leans : 0) <= best) continue;
          this.chest = true; this.off = leans; const has = room(round, raise, least); if (aims && has < 1.15 && Math.abs(round) + raise > 0.01) continue; const worth = (this.chest ? 0 : -0.6) - 0.5 * clamp(1 - Math.abs(round + this.off) / 0.2) + 3 * Math.min(1, has / least) - (has < least - 0.06 ? 0.4 : 0) - 4 * Math.max(0, 1.15 - has) - costs(this.off); if (worth > best + 1e-6) { best = worth; to = [round, raise]; }
        }
        // Walls on three sides: the only place with room hangs so steeply over him that he is below the picture. Then to his shoulder, as when he aims.
        if (this.frames(Math.abs(to[0] + this.off), least * Math.cos(to[1] - this.pitch), 0.1 - least * Math.sin(to[1] - this.pitch), this.pitch)[1] < -PAST - 0.2) this.steep += dt; else this.steep = 0;
        if (this.steep > STEEP) { this.steep = 0; this.cramped = true; this.crampedAt = [shown[0], shown[2], this.yaw, 0, shown[1], this.pitch]; this.going = null; return; }
        if (this.steep) return;
        // What stopped it where it was does not count any more on another way.
        if (Math.abs(wrap(to[0] - this.round)) + Math.abs(to[1] - this.raise) > 0.05) this.stop = 9; this.going = [this.yaw + to[0], to[1]];
      }
    };
    // Aiming, it comes in beside his head instead, see `beyond`: turned round him, his head would lie over the crosshair.
    // Until he or the view has moved on, and then it looks round again.
    if (this.cramped) {
      const c = this.crampedAt;
      c[3] += dt;
      // A short arm alone is not a reason to leave the close orbit.
      // With nowhere to go it would choose that orbit again every 150 ms.
      const moved = Math.hypot(shown[0] - c[0], shown[1] - c[4], shown[2] - c[1]);
      const turned = Math.hypot(wrap(this.yaw - c[2]), this.pitch - c[5]);
      const tight = this.back < NECK;
      if (driving || !world || player.aiming || jumped ||
          (c[3] > (tight ? 0.15 : 0.8) && (moved > (tight ? 0.05 : 0.35) || turned > (tight ? 0.05 : 0.4)))) this.cramped = false;
    }
    if (driving || !world || aims || this.apart > 0.05 || player.under || !(player.stance === 'stand' || player.stance === 'crouch' || player.stance === 'air')) this.going = null;
    // Its place and the room it finds there may each change the other for ever. He and the view have been still for a while: it stays where it is.
    else if (jumped || Math.hypot(pivot[0] - this.held[0], pivot[2] - this.held[1]) > 0.01 || Math.abs(wrap(this.yaw - this.held[2])) > 0.004 || Math.abs(this.pitch - this.held[3]) > 0.004 || aims !== this.held[4] > 0) { this.held = [pivot[0], pivot[2], this.yaw, this.pitch, +aims, 0]; choose(); }
    else if ((this.held[5] += dt) < SETTLES) choose();
    const to = this.going ? [wrap(this.going[0] - this.yaw), this.going[1]] : [0, 0];
    // He would be right before it, or behind a wall: then a cut to the new place, for a lens inside him is worse than that.
    // Asked of the very place it would stand in, or it is thrown in again in the next picture, and cuts again, and so on.
    this.since += dt; let cuts = false, why = ''; if (world && !driving && !aims && !this.steep && !this.cramped && this.apart < 0.05 && !player.under && ((jumped && (this.going !== null || this.back < least - 0.05)) || (this.held[5] < SETTLES && (this.back < least * (this.going ? 0.66 : 0.5) || this.pinch < PINCHED)))) {
      const yaw = this.yaw + to[0], d = direction(yaw, this.pitch - to[1]), right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)], behind: Vec3 = [-d[0], -d[1], -d[2]]; let best = 0, take = 1;
      for (const part of PARTS) {
        const across = sign * this.beside(world, pivot, right, sign, usual * part, false), far = strict ? this.reach(world, [pivot[0] + right[0] * across, pivot[1] + up, pivot[2] + right[2] * across], right, behind, least, 0.22, 0.15, false) : this.stands(world, pivot, right, behind, across, up, least);
        if (far > best + 0.1) { best = far; take = part; } if (best > least - 0.02) break;
      }
      // In a low place there is no other place to go to that is worth it: over his shoulder, near and low, as when he aims. A cut to another side of him, and another one back, is worse than a close lens. Under the sky it goes round him.
      const low = !jumped && solidRay(world, pivot, [0, 1, 0], ROOF, true) < ROOF;
      if (jumped || (best > Math.min(this.back, this.pinch) + 0.3 && (low ? (this.back < 0.6 && (this.since > 0.7 || this.back < 0.25 || (this.since > 0.15 && this.back < NECK))) || (best > least - 0.15 && this.since > 0.7) : this.back < 0.6 || (best > least - 0.15 && this.since > 0.5)))) { if (low && this.shoulders(world, pivot, usual) > (this.since < 1.2 ? NECK : SHOULDER)) {
        this.since = 0; this.cramped = true; this.crampedAt = [shown[0], shown[2], this.yaw, 0, shown[1], this.pitch]; this.steep = 0; this.going = null; } else { this.since = 0; cuts = true; this.stop = 9; this.aside = false; this.wait = 0; this.back = best; this.part = this.chosen = take; why = `cut to ${to.map((q) => q.toFixed(2))} at ${best.toFixed(2)}`; } }
    }
    if (cuts) { this.round = to[0]; this.raise = to[1]; } return why;
  }
  /** Metres behind one of his shoulders that are free, the better one. */
  private shoulders(world: World, pivot: Vec3, usual: number): number {
    const d = direction(this.yaw, this.pitch), right: Vec3 = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)], behind: Vec3 = [-d[0], -d[1], -d[2]]; let best = 0;
    for (const sign of [this.shoulder, -this.shoulder]) { const across = sign * this.beside(world, pivot, right, sign, Math.min(usual, beyond(1) + 0.1), false); if (Math.abs(across) > 0.25) best = Math.max(best, this.reach(world, [pivot[0] + right[0] * across, pivot[1] - 0.06, pivot[2] + right[2] * across], right, behind, 1.2, 0.12, 0.08, false)); } return best;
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
    // Over the heads of a crowd it looks at what lies seven metres ahead. A metre behind him it looks away over his cap for that. So it looks further down until his chest is in the picture, and by no more than the rise has cost him. Only under the sky: between walls the lens goes round him instead.
    // Gone round him he stands to the side of the picture, less deep in it, and so much lower.
    { const flat = Math.max(0.1, Math.hypot(shown[0] - this.position[0], shown[2] - this.position[2]) * Math.max(0.35, Math.cos(wrap(Math.atan2(this.position[0] - shown[0], this.position[2] - shown[2]) - yaw - turn)))), under = this.position[1] - shown[1] - head + CHEST, half = Math.atan(LOWEST * Math.tan((Math.max(50, this.high) * Math.PI) / 360)), most = (1 - this.zoom) * NOD * clamp(this.open * 2 - 1), down = (y: number, tilt: number) => Math.max(0, Math.atan2(y, flat) + tilt - half);
      this.nod = Math.min(most, ease(this.nod, this.lift > 0.02 && player.vehicle === null && !player.aiming ? Math.max(0, down(under, pitch + bow) - down(under - this.lift, pitch + bow + this.lifted)) : 0, 8, dt)); if (this.nod < 0.002) this.nod = 0; }
    // Aiming, the picture is the hand's.
    this.frees = player.aiming ? 0 : ease(this.frees, 1, 6, dt); this.glance = turn * this.frees; this.bows = this.nod - bow * this.frees; this.tip = this.lifted + this.bows;
  }
  /** Radians the picture is turned by `keepsHim`, to the side and up. */ private readonly holds = [0, 0];
  /**
   * The last word on where the picture looks while he is on his feet and does not aim: whatever moved the lens or held the view back, his head and his shoulders stay in it.
   * It turns no further than up to the edge he would have gone over, and gives that back as soon as he is inside by himself.
   */
  private keepsHim(dt: number, yaw: number, pitch: number, shown: Vec3, player: PlayerState, on: boolean): [number, number] {
    let side = 0, up = 0; if (on) {
      const tan = Math.tan((Math.max(50, this.high) * Math.PI) / 360), x = shown[0] - this.position[0], z = shown[2] - this.position[2], y = shown[1] + (player.stance === 'crouch' ? 1.05 : 1.55) - this.position[1];
      for (let i = 0; i < 4; i++) {
        const a = yaw + side, b = pitch + up, ahead = -x * Math.sin(a) - z * Math.cos(a), across = x * Math.cos(a) - z * Math.sin(a), deep = ahead * Math.cos(b) + y * Math.sin(b), high = y * Math.cos(b) - ahead * Math.sin(b);
        if (deep < 0.05) { side += -Math.sign(across || 1) * 0.3; continue; }
        const X = Math.atan(across / deep), Y = Math.atan(high / deep), X0 = Math.atan(HOLDS[0] * tan * 1.78), Y0 = Math.atan(mix(HOLDS[1], 0.5, clamp(this.over / 0.5) * (1 - clamp((this.crush - 0.3) / 0.3))) * tan);
        side -= X - Math.max(-X0, Math.min(X0, X)); up += Y - Math.max(-Y0, Math.min(Y0, Y));
      }
      // Right over him every hand's breadth would swing the picture round.
      const much = HELD * clamp((Math.hypot(x, z) - 0.3) / 0.4); side = Math.max(-much, Math.min(much, side)); up = Math.max(-much, Math.min(much, up));
    }
    [side, up].forEach((to, i) => { const now = this.holds[i]; this.holds[i] = Math.abs(to) < 0.001 && Math.abs(now) < 0.001 ? 0 : now + Math.max(-5 * dt, Math.min(5 * dt, ease(now, to, Math.abs(to) > Math.abs(now) ? 22 : 7, dt) - now)); });
    return [wrap(yaw + this.holds[0]), Math.max(-1.35, Math.min(1.3, pitch + this.holds[1]))];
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
    if (free > NEAR) free = this.whole(free, look, rx, rz, Math.tan(half), player.id);
    // Out it goes in a quarter of a second, back at once.
    this.free = Math.max(NEAR, Math.min(free, this.free + dt * 4)); return Math.max(this.free, Math.min(this.near, Math.max(NEAR, most)));
  }
  /** What is left out before the lens in the open is air, rain and leaves, and nobody's arm: where somebody stands in the picture it begins before him. Else his sleeve is cut open, and one looks into it. */
  private whole(free: number, look: Vec3, rx: number, rz: number, tan: number, me: number) {
    const [X, Y, Z] = this.position, flat = Math.hypot(look[0], look[2]) || 1, fx = look[0] / flat, fz = look[2] / flat;
    const one = (x: number, y: number, z: number, wide: number, tall: number) => {
      const dx = x - X, dz = z - Z; if (dx * dx + dz * dz > 9) return; const deep = dx * fx + dz * fz, side = Math.abs(dx * rx + dz * rz);
      if (deep < -0.3 || deep - wide > free || side > deep * tan * 1.78 + wide + 0.2 || y > Y + 1.5 || y + tall < Y - 1.5) return; free = Math.max(NEAR, deep - wide);
    };
    for (const v of [this.army, crowd]) if (v) for (let i = 0; i < v.count; i++) if (v.anim[i] !== DEATH) { const horse = !!(v.flags[i] & 8); one(v.x[i], v.y[i], v.z[i], horse ? 1.6 : ARM, horse ? 2.7 : 1.9); }
    for (const q of folk) one(q[0], q[1], q[2], ARM, 1.9);
    for (const p of this.others?.players ?? []) if (p.id !== me && p.stance !== 'dead') one(p.position[0], p.position[1], p.position[2], ARM, 1.9);
    // Nor a car, a horse or the boat: it begins before the nearest corner of it, wherever in the picture that is. Out of the suburban one looked in through its side.
    const corner = Math.cos(Math.atan(tan * Math.hypot(1.78, 1)));
    for (const v of this.others?.vehicles ?? []) {
      if (Math.hypot(v.position[0] - X, v.position[2] - Z) > 9) continue;
      const s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, dx = X - v.position[0], dz = Z - v.position[2], [width, length] = v.kind === 'glassBoat' ? [1.5, 5] : [handling[v.kind].width, handling[v.kind].length], side = Math.max(0, Math.abs(dx * c - dz * s) - width - 0.08), along = Math.max(0, Math.abs(dx * s + dz * c) - length - 0.08), y = Y - v.position[1];
      for (const [low, high] of v.kind === 'glassBoat' ? [[-0.4, 0.85], [2.3, 2.55]] : [[0, vehicleHeight[v.kind] + 0.05]]) free = Math.min(free, Math.max(NEAR, Math.hypot(side, along, Math.max(0, low - y, y - high)) * corner));
    }
    return free;
  }
  /** For the measure: off, and it is as it was before there was `clean`. */ cleans = true; /** Pictures so far: clean as they were, after moving the plane, after moving the lens, and not at all. */ readonly cleaned = [0, 0, 0, 0];
  /**
   * The plane on which the picture begins may not go through anything, or one looks into a wall that is cut open. If it does, the picture begins a little
   * later, behind the whole wall, or sooner, before it: whatever is nearest and hides nothing of him that was to be seen. Returns where it begins.
   */
  private clean(dt: number, eye: Vec3, world: World, near: number, shown: Vec3, player: PlayerState, pitch: number, yaw: number, fov: number, driving: boolean, aims: boolean): number {
    const f = direction(yaw, pitch), rx = Math.cos(yaw), rz = -Math.sin(yaw), ux = -rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1], tan = Math.tan((fov * Math.PI) / 360), q: Vec3 = [0, 0, 0], cars = this.others?.vehicles ?? [], tall = player.stance === 'crouch' ? 0.65 : 1, part = FREES.find((up) => !inside(world, [shown[0], shown[1] + up * tall, shown[2]])), chest: Vec3 = [shown[0], shown[1] + (part ?? 1.2) * tall, shown[2]];
    const engines = this.rolls && !this.inEngine(...chest);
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
      // Nor to his head, unless it was as near before: a step aside for a wall is no reason to stand in him.
      if (!aims && !driving) { const h = Math.hypot(eye[0] - shown[0], eye[1] - shown[1] - 1.62 * tall, eye[2] - shown[2]), b = Math.hypot(from[0] - shown[0], from[1] - shown[1] - 1.62 * tall, from[2] - shown[2]), c = Math.hypot(from[0] - chest[0], from[1] - chest[1], from[2] - chest[2]); if (Math.min(h, m) < Math.min(CLEAR_OF, Math.min(b, c) - 0.01)) return 0; }
      // And in the picture he stays, unless he was out of it already.
      const out = (x: number, y: number, z: number) => { const d = x * f[0] + y * f[1] + z * f[2]; return d < 0.2 ? 9 : Math.max(Math.abs(x * rx + z * rz) / (d * tan * 1.78), Math.abs(x * ux + y * uy + z * uz) / (d * tan)); }; if (out(-e[0], -e[1], -e[2]) > Math.max(0.8, out(chest[0] - from[0], chest[1] - from[1], chest[2] - from[2]))) return 0;
      for (let i = 0; i < 3; i++) e[i] /= m;
      const wall = behind(), free = !wall; if (!free && (near <= NEAR || near > deep - 0.45 || near < wall - 0.02)) return 0;
      // Never where the game itself says wall, and no wall before his shoulders that had been left out.
      if (stops(world, eye[0], eye[1] - 0.02, eye[2], 0.02, 0.04)) return 0; const sooner = () => free && (near < NEAR + 0.02 || bare()) && good(NEAR, false);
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
  /** For a comparison. */
  sweeping = true;
  /**
   * A pillar as wide as an arm is long stands between the places `clean` asks at, and one saw it cut open, white slabs and hairlines for half a second. So the plane is asked from one side of the picture to the
   * other. If it goes through something the picture begins sooner, before the whole of it. The lens does not move for that, and it is done only as long as nothing stands before him: rather a pillar cut than he hidden.
   */
  private sweeps(near: number, eye: Vec3, world: World, shown: Vec3, player: PlayerState, pitch: number, yaw: number, fov: number): number {
    // Only beside such a piece: everywhere else the places `clean` asks at are enough.
    if (near < 0.3 || !atTrim(world, eye[0], eye[1] - 1.2, eye[2], 1.3, 2.4)) return near; const f = direction(yaw, pitch), rx = Math.cos(yaw), rz = -Math.sin(yaw), ux = -rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1], tan = Math.tan((fov * Math.PI) / 360), floor = (this.floor ?? shown[1]) + 0.02, a: Vec3 = [0, 0, 0], b: Vec3 = [0, 0, 0];
    const clear = (n: number) => { const X = tan * 1.78 * n; for (const up of [0, 1, -1]) { const Y = up * tan * n; for (let i = 0; i < 3; i++) { const o = eye[i] + f[i] * n + [ux, uy, uz][i] * Y, r = [rx, 0, rz][i] * X; a[i] = o - r; b[i] = o + r; } if (up && a[1] < floor) continue; if (solidRay(world, a, [rx, 0, rz], 2 * X, true) < 2 * X || solidRay(world, b, [-rx, 0, -rz], 2 * X, true) < 2 * X) return false; } return true; };
    if (clear(near)) return near; const tall = player.stance === 'crouch' ? 0.65 : 1;
    for (const up of [1.6, 1.2]) { const d: Vec3 = [shown[0] - eye[0], shown[1] + up * tall - eye[1], shown[2] - eye[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; if (solidRay(world, eye, d, l, true) < l - 0.05) return near; }
    // And in the open at the places `clean` asks at, or it stays as it was.
    const open = (n: number) => VIEWS.every(([x, y]) => { const X = x * tan * 1.78 * n, Y = y * tan * n; for (let i = 0; i < 3; i++) a[i] = eye[i] + f[i] * n + [rx, 0, rz][i] * X + [ux, uy, uz][i] * Y; return !inside(world, a); });
    for (let n = near - 0.06; n > NEAR; n -= 0.06) if (clear(n) && open(n)) return n; return open(NEAR) ? NEAR : near;
  }
  /** The last word on where the picture begins: before every part of him, wherever the lens was put after `thin` had asked. A wall that shows again is a wall, he cut open is a fault. */
  private spares(near: number, eye: Vec3, shown: Vec3, pitch: number, yaw: number, fov: number): number {
    if (near <= NEAR) return near; const his = this.fore(shown, direction(yaw, pitch), Math.cos(yaw), -Math.sin(yaw), Math.tan((fov * Math.PI) / 360), eye, true); return his === null ? near : Math.max(NEAR, Math.min(near, his - SKIN));
  }
  /** Metres from the lens as it was put last to his head or his chest, whichever is nearer. While he walks and does not aim, `sidles` cuts away from there before it is in him. */ private pinch = 9;
  private nears(eye: Vec3, shown: Vec3, player: PlayerState, driving: boolean) { const tall = player.stance === 'crouch' ? 0.65 : 1; this.pinch = driving ? 9 : Math.min(...[1.62, 1.3].map((up) => Math.hypot(eye[0] - shown[0], eye[1] - shown[1] - up * tall, eye[2] - shown[2]))); }
  /** Metres it has stepped aside for that. */ private nudge: Vec3 = [0, 0, 0];
  private widened = 0; private wider_ = 0;
  /** Where the picture began last time, metres from the lens. */ private began = NEAR;
  /** Metres from the lens to the plane that touches the nearest part of him in the picture, as he was drawn last. */
  private fore(shown: Vec3, look: Vec3, rx: number, rz: number, tan: number, eye: Vec3 = this.position, /** Also what the lens stands beside, half behind it. */ beside = false): number | null {
    const o = this.down?.outer; if (!o?.length) return null; let least = 9;
    // Up in the picture: across the way it looks and its right side.
    const ux = -rz * look[1], uy = rz * look[0] - rx * look[2], uz = rx * look[1];
    for (let i = 0; i < o.length; i += 4) {
      const x = shown[0] + o[i] - eye[0], y = shown[1] + o[i + 1] - eye[1], z = shown[2] + o[i + 2] - eye[2], r = o[i + 3], deep = x * look[0] + y * look[1] + z * look[2]; if (deep < (beside ? -r : r) || deep - r > least) continue;
      if (Math.abs(x * rx + z * rz) - r < (beside ? deep + r : deep) * tan * 1.78 && Math.abs(x * ux + y * uy + z * uz) - r < (beside ? deep + r : deep) * tan) least = deep - r;
    }
    return least < 9 ? least : null;
  }
  /** Why the lens was brought in at once, for the measure. */ cut = ''; /** Seconds since it last cut to another place, and how far over his eyes it hangs. */ private since = 9; private hung = -0.1;
  /** Metres it stays lower than he would have it, under a ceiling he climbs up to. */ private stoop = 0; private hangs = 0;
  /** No place round him from which he could be seen: the lens stands at his shoulder though he does not aim. Since where and how long. */ private cramped = false; private cramp = 0; private crampedAt = [0, 0, 0, 0]; private steep = 0;
  /** Metres it is still away from its new place on its way to his shoulder or back, whether it was there, and where it hung from him in the last picture. */
  private readonly glides: Vec3 = [0, 0, 0]; private wasClose = false; private readonly hung_: Vec3 = [NaN, NaN, NaN]; /** The view then. */ private hungAt = 0;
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
  private dodge(dt: number, world: World | null, player: PlayerState, shown: Vec3, from: Vec3, behind: Vec3, far: number, z: number, right: Vec3, across: number) {
    const hips: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 0.55 : 0.95), shown[2]], head: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 1.05 : 1.6), shown[2]], up = player.stance === 'stand' || player.stance === 'crouch' || player.stance === 'air';
    const sees = (to: Vec3, rise: number, walls: boolean) => this.between(world, player, to, [from[0] + behind[0] * far, from[1] + behind[1] * far + rise, from[2] + behind[2] * far], walls);
    this.walled = ease(this.walled, far, 4, dt); let rise = 0, near = 9, bar = 0, man = 9, skirt = 0, low = false;
    if (up && far > 0.9 && z < 0.5) {
      const free = far - 0.15, thing = sees(hips, 0, false); let body = sees(hips, 0, true);
      // A horse right before the lens fills the picture also from above. Then in front of it, if there is room between them.
      if (thing < free && thing > this.least() + 0.25 && far - thing < 1.9) near = thing - 0.25;
      else if (body < free) { for (rise = 0.3; rise < 1.15 && body < free; rise += 0.3) body = sees(hips, rise, true); rise = body < free ? 0 : rise - 0.3; }
      // Right behind his back stands a horse or a car: over that his hips are never seen, and in front of it there is no room. His head and shoulders are, from higher up. It went into his cap instead and stayed there.
      if (!rise && near === 9 && thing < free) for (let up_ = 0.3; up_ < 1.55 && !rise; up_ += 0.3) if (sees(head, up_, true) >= free) rise = up_;
      // A bar thinner than an arm keeps no lens away, but it lies across his back: on a catwalk the lens hangs outside the rail. It goes up until the bar passes under his hips.
      if (!rise && near === 9 && world) { const chest: Vec3 = [shown[0], shown[1] + 1.2, shown[2]]; const d: Vec3 = [from[0] + behind[0] * far - chest[0], from[1] + behind[1] * far - chest[1], from[2] + behind[2] * far - chest[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; if (solidRay(world, chest, d, l) < l - 0.02 && solidRay(world, chest, d, l, true) >= l - 0.02) bar = 0.24; /* With the tip of the view a third of a metre. */ }
      // His head is hidden too, and not by a wall: those keep the lens away anyway.
      if (!rise && near === 9) { const face = sees(head, 0, false); if (face < free) near = Math.max(this.least(), face - 0.3); }
      // A man behind him, before the lens or at it. He stays in the picture whole, so the lens goes in front of him, and over his head where he is too close for that.
      man = this.behindHim(player, head, [from[0] + behind[0] * far, from[1] + behind[1] * far, from[2] + behind[2] * far]);
      if (man < far + AT_LENS) {
        // With room between them it goes in front of him. Without, past him, to the side where that is less, and only then up. Where it is past him already it stays there as long as it sees the player: in front of him and past him by turns is a swing.
        const past = (a: number) => {
          const eye: Vec3 = [from[0] + right[0] * (a - across) + behind[0] * far, from[1] + behind[1] * far, from[2] + right[2] * (a - across) + behind[2] * far];
          // Only as far as the wall beside him lets it: it stood waiting for a step it could never take, with the man's back before it.
          const waist: Vec3 = [shown[0], from[1], shown[2]];
          return Math.abs(a) <= SKIRTS * far && this.beside(world, waist, right, Math.sign(a) || 1, Math.abs(a), false) > Math.abs(a) - 0.05 && this.behindHim(player, head, eye, 0.15) > far + AT_LENS && this.between(world, player, head, eye, true) >= Math.hypot(eye[0] - head[0], eye[1] - head[1], eye[2] - head[2]) - 0.02;
        };
        if (this.manned && this.passing && past(across + this.passing)) skirt = this.passing;
        else if (man - IN_FRONT >= this.least()) near = Math.min(near, man - IN_FRONT);
        else { const own = Math.sign(across) || this.shoulder; for (const a of [...PASSES.map((q) => q * own), ...PASSES.map((q) => -q * own)].sort((p, q) => Math.abs(p - across - this.skirt) - Math.abs(q - across - this.skirt))) if (past(a)) { skirt = a - across; break; } }
        // Neither before him nor past him is there room. With a wall behind them, or a roof over them: closer still, over the shoulder. Up there it showed his cap from above, and how far up was a matter of who stood where. Under the open sky it rises over them.
        if (near === 9 && !skirt && man < free) {
          this.backed = !!world && this.fought(shown) && (solidRay(world, head, [0, 1, 0], ROOFED, true) < ROOFED - 0.01 || [0, 0.8, -0.8].some((a) => solidRay(world, head, [behind[0] * Math.cos(a) + right[0] * Math.sin(a), 0, behind[2] * Math.cos(a) + right[2] * Math.sin(a)], BACKED + (this.backed ? 1 : 0), true) < BACKED + (this.backed ? 1 : 0) - 0.01));
          const most = OVER_MEN * far + 0.3; let over = this.backed ? most : 0.3; while (over < most && this.behindHim(player, head, [from[0] + behind[0] * far, from[1] + behind[1] * far + over, from[2] + behind[2] * far]) < free) over += 0.3;
          if (over < most) rise = Math.max(rise, over); else { near = Math.min(near, Math.max(this.backed ? 0.8 : 1.1, man - IN_FRONT)); low = true; }
        }
      }
    }
    if (!rise) rise = bar;
    // Up there it stands elsewhere and may not see the thing any more: it came down, saw it again and rose, for as long as he stood still. Until he moves it stays up.
    if (this.thing_ && this.wants && !rise && near === 9 && !skirt && man === 9 && this.rests > 0.5) rise = this.wants;
    this.hidden = rise || near < 9 || skirt ? Math.min(0.6, this.hidden + dt) : Math.max(0, this.hidden - dt * (this.manned ? 0.35 : 0.8));
    // Men mill about: it makes room sooner for one, and keeps it a second longer, or it would go in and out with each of them.
    if (man < 9 && (rise || near < 9 || skirt)) this.manned = true; const now = this.hidden > (this.manned ? 0.12 : 0.25); if (!this.hidden) this.manned = false; if (now && rise) { this.wants = rise; this.thing_ = man === 9; } else if (now && low && !rise) this.wants = 0; /* In front of a man and high over him at once shows his cap. */  if (now && near < 9) this.before = near < this.before || !this.manned ? near : ease(this.before, near, 1.2, dt); if (now && skirt) this.passing = skirt; if (now && man < 9 && !skirt) this.passing = 0; if (!now) { this.wants = this.passing = 0; this.before = 9; } if (z > 0.5) this.wants = 0; // He aims: the height is the hand's again at once, and not a second later.
    // A step to the side is as quick as a man who steps into the picture, and back again slowly. Aiming, it is over at once: the shoulder is the hand's.
    { const to = z > 0.3 ? 0 : this.passing, most = (to ? 2.4 : z > 0.3 ? 3 : 0.9) * dt; this.skirt += Math.max(-most, Math.min(most, (to - this.skirt) * (1 - Math.exp(-9 * dt)))); if (!to && Math.abs(this.skirt) < 0.004) this.skirt = 0; }
    // In a crowd: it came in for a man while it was still low, and has risen over him since. Up here it may stand back again, under the sky and where there is room. Held at a metre up there, it looks away over his cap.
    this.clears = now && near === 9 && rise && this.over > rise - 0.1 && this.crush > 0.3 && this.open > 0.5 && far > this.before + 0.6 ? this.clears + dt : 0; if (this.clears > FREED) this.before = 9;
    this.over = ease(this.over, this.wants, this.wants > this.over ? 5 : 2.5, dt);
    return this.before;
  }
  /** Metres the lens has stepped aside past a man who stands between them, and how far it wants to. */ private skirt = 0; private passing = 0;
  /** Metres the walls leave it behind him, whoever stands there. */ private walled = 3; /** There is a wall behind him: it does not rise over men. */ private backed = false; /** It has risen over a thing, not over a man. */ private thing_ = false;
  /** Radians the picture is turned towards a rider at a wall. */ private turned_ = 0;
  private wants = 0; /** Seconds for which it has stood high enough over a man it came in for. */ private clears = 0; /** It makes room for a man just now. */ private manned = false;
  /** Does a soldier stand within three metres of him? */
  private fought(p: Vec3) { const v = this.army; if (v) for (let i = 0; i < v.count; i++) if (v.anim[i] !== DEATH && !v.engine?.[i] && Math.hypot(v.x[i] - p[0], v.z[i] - p[2]) < 3 && Math.abs(v.y[i] - p[1]) < 1.5) return true; return false; }
  /** Metres from his head towards the lens and a little past it to the first who stands there: a soldier, somebody of the stage, a friend. 9 if nobody does. Who holds on to him does not count. */
  private behindHim(me: PlayerState, a: Vec3, b: Vec3, /** Metres of arm and coat beside his middle: what is seen of a man is broader than what he bumps with. */ broad = 0.1): number {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], flat = Math.hypot(x, z), l = Math.hypot(x, y, z); if (flat < 0.5) return 9; let first = (flat + AT_LENS) / flat;
    const ask = (px: number, py: number, pz: number, r: number, h: number) => { const dx = px - a[0], dz = pz - a[2], along = (dx * x + dz * z) / (flat * flat), t = along - r / flat; if (along * flat < 0.55 || t >= first || Math.abs(dx * z - dz * x) / flat > r + (along < 1 ? broad : 0)) return; const up = a[1] + y * Math.min(1, along) - py; if (up > 0 && up < h) first = Math.max(0.1, t); };
    for (const v of [this.army, crowd]) if (v) for (let i = 0; i < v.count; i++) if (Math.abs(v.x[i] - a[0]) < 5 && Math.abs(v.z[i] - a[2]) < 5 && v.anim[i] !== DEATH && !v.engine?.[i] && v.unit?.[i] !== 10) { const rides = (v.flags?.[i] ?? 0) & 8; ask(v.x[i], v.y[i], v.z[i], rides ? 0.6 : 0.3, rides ? 2.7 : 1.9); }
    for (const p of this.others?.players ?? []) if (p.id !== me.id && p.vehicle === null) ask(p.position[0], p.position[1], p.position[2], 0.3, p.stance === 'crouch' ? 1.25 : p.stance === 'downed' || p.stance === 'dead' ? 0.6 : 1.85);
    for (const q of folk) ask(q[0], q[1], q[2], 0.28, 1.8);
    return first * flat < flat + AT_LENS ? first * l : 9;
  }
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
    // Look over the bodies of stopped vehicles as well as horses. A fast passing car has its own impact view.
    for (const v of o.vehicles) {
      if (v.kind === 'glassBoat' || v.id === me.vehicle || v.id === me.deck ||
          (v.kind !== 'horse' && Math.hypot(v.velocity[0], v.velocity[2]) > 3)) continue;
      if (Math.hypot(v.position[0] - a[0], v.position[2] - a[2]) > free + 7) continue;
      const top = v.position[1] + (v.kind === 'horse' ? (v.occupants.length ? 2.6 : 1.75) : vehicleHeight[v.kind]);
      for (let t = 0.1; t < free; t += 0.12) if (a[1] + d[1] * t < top && a[1] + d[1] * t > v.position[1] && withinVehicle(v, a[0] + d[0] * t, a[2] + d[2] * t, 0.05)) { free = t; break; }
    }
    return free;
  }

  /** Metres to his side the lens has room for, up to `most`. */
  private beside(world: World | null, pivot: Vec3, right: Vec3, sign: number, most: number, driving: boolean) {
    let beside = Math.max(0, Math.min(most, this.hard(world, pivot, [right[0] * sign, 0, right[2] * sign], most + 0.2, true) - 0.2));
    // Next to a window the ray goes through the opening, and the point beside the shoulder stands inside the wall.
    while (!driving && beside > 0 && world && stops(world, pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside, 0.15, 0.2)) beside = Math.max(0, beside - 0.08);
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
    if (driving && free < want - 0.3 && this.slender(world!, base, behind, want)) return want;
    // Rays can slip past the edge of a doorway or a stair wall. Come forward until the lens itself stands in the open.
    if (!driving) for (let i = 0; i < 16 && free > 0.12 && this.crowded(world, base, behind, free, wide); i++) free -= free > 0.6 ? 0.2 : 0.08;
    return free;
  }
  private alongWall(world: World, pivot: Vec3, behind: Vec3, right: Vec3, side: number, height: number, far: number) {
    const cross: Vec3 = [right[0] * side, 0, right[2] * side];
    const near: Vec3 = [pivot[0], pivot[1] + height, pivot[2]];
    const d = solidRay(world, near, cross, 1.8, true);
    if (d >= 1.79) return false;
    const back = Math.min(2, far);
    const end: Vec3 = [near[0] + behind[0] * back, near[1] + behind[1] * back, near[2] + behind[2] * back];
    const other = solidRay(world, end, cross, 1.8, true);
    return other < 1.79 && Math.abs(d - other) < 0.35;
  }

  /** A wall through the outer fifth of either side hides the next turn.
   * Sample above and below eye level, so a low handrail or curb alone
   * cannot pull the camera forward. Look a short step beyond the shoulder at a turn. */
  private cornerAt(world: World, base: Vec3, behind: Vec3, right: Vec3, d: number, edge: number) {
    const eye: Vec3 = [base[0] + d * behind[0], base[1] + d * behind[1], base[2] + d * behind[2]];
    const depth = d + 0.7;
    for (const side of [-1, 1]) {
      const x = right[0] * edge * side - behind[0], z = right[2] * edge * side - behind[2];
      let full = true;
      for (const up of [-0.16, 0.16]) {
        const y = up - behind[1], len = Math.hypot(x, y, z), limit = depth * len;
        if (solidRay(world, eye, [x / len, y / len, z / len], limit, true) >= limit - 0.01) { full = false; break; }
      }
      if (full) return side;
    }
    return 0;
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
    return (!!world && stops(world, x, y - 0.1, z, wide, 0.2)) || atLeaf(x, y, z, wide) || (this.rolls && !this.inEngine(...base) && this.inEngine(x, y, z));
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
    if (!this.rolls) return far;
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
    for (const v of this.hulls) if (inHull(v, px, py, pz, HULL_GAP)) return true;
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

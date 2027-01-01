// One body that does something about what happens to it. Muscles are springs of the physics engine towards a goal pose, each with a strength of its own
// that drops on a hit and comes back. While he stands, his weight is carried by feet that step (steps.ts) and the legs follow them; when he falls the legs
// become bodies too, and arms and head look after themselves. Nothing here decides the game: the pose comes in, a pose goes out.
import type RAPIER from '@dimforge/rapier3d-compat';
import { clamp, qblend, qeuler, qinvmul, qmul, qturn, rotate, smooth } from '../players/maths.ts';
import { closest, newThing, type Ground, type Thing } from './ground.ts';
import { BONES, HANGS, J, LIMIT, LIMP, MASS, MUSCLE, newPose, P, PARENT, PARTS, PLACE, still, TURN, UPPER, type Bones, type Place, type Pose } from './parts.ts';
import { Steps, STEP_DOWN } from './steps.ts';

type Api = typeof RAPIER;
type V3 = { x: number; y: number; z: number };
type Q4 = V3 & { w: number };
interface RawJoints { jointSetLimits(h: number, axis: number, lo: number, hi: number): void; jointConfigureMotorModel(h: number, axis: number, model: number): void; jointConfigureMotorPosition(h: number, axis: number, at: number, stiff: number, damp: number): void; jointConfigureMotor(handle: number, axis: number, position: number, speed: number, stiffness: number, damping: number): void; jointSetMotorMaxForce(h: number, axis: number, most: number): void }
/** The engine names a ball joint "generic" and then hides its motors. They are there. */
const raw = (j: RAPIER.ImpulseJoint) => (j as unknown as { rawSet: RawJoints }).rawSet;

/** How hard the game's own fall leads him: for every metre he is off it, and for every metre a second. */ const LEADS = 400, LEADS_ = 38, LEGS_ = 0.8, /** How far over his trunk is when the ground comes, radians, and what a part has of turning about its own middle, square metres. */ LIES_AT = 1.45, SPINS = 0.02, /** Metres he may be behind the game's fall before what holds him lets go. */ BEHIND = 0.6, /** And metres above it, from which on he is left lying on something that the game's man fell past, and where that ends. */ ABOVE = 0.8, ABOVE_ = 0.3;
const G = 9.81, THINGS = 5, CELL = 0.12, CELLS = 20, /** Metres between two neighbours from which the floor drops sheer, and how many blocks it is built of at most. */ SHEER = 0.45, BLOCKS = 80, done = new Uint8Array((CELLS + 1) ** 2), rects = new Float32Array(BLOCKS * 5);
/** Metres he may be drawn away from where the game has him, while he can act. */
export const TRUTH = 0.25;
/** And while he aims: as far as his arms can still hold the gun where the game has it. */
const AIMED = 0.09;
/** Radians between two turns. */ export const apart = (q: Float32Array, o: number, was: Float32Array, a: number) => { let d = 0; for (let k = 0; k < 4; k++) d += q[o + k] * was[a + k]; return 2 * Math.acos(Math.min(1, Math.abs(d))); };
/** Where back, arms and legs begin among the joints, and the end. */ const LIMBS = [J.spine1, J.clavL, J.clavR, J.thighL, J.thighR, 28];
const four = (o: Float32Array, a: number, from: Float32Array, b: number) => { o[a] = from[b]; o[a + 1] = from[b + 1]; o[a + 2] = from[b + 2]; o[a + 3] = from[b + 3]; };
const v3 = (): V3 => ({ x: 0, y: 0, z: 0 }), T = v3(), I = v3(), C = v3(), LEVEL: Q4 = { x: 0, y: 0, z: 0, w: 1 }, Q: Q4 = { x: 0, y: 0, z: 0, w: 1 };
const f = (n: number) => new Float32Array(n), t3 = f(3), u3 = f(3), w3 = f(3), q0 = f(4), q1 = f(4), q2 = f(4);
const ONE = Float32Array.of(0, 0, 0, 1), KNEE = Float32Array.of(-1, 0, 0);
const wrap = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const ease = (a: number, b: number, rate: number, h: number) => a + (b - a) * (1 - Math.exp(-rate * h));

export type Job = 'free' | 'balance' | 'seek' | 'thigh' | 'wound' | 'cover' | 'brace' | 'hold' | 'catch' | 'tuck' | 'flail';
interface Hand { job: Job; x: number; y: number; z: number; on: number; /** Seconds in this job, and until he looks for another one. */ time: number; next: number; gx: number; gy: number; gz: number; thing: Thing; nx: number; nz: number; held: boolean; /** 1 as soon as this hand is on the ground in a fall. */ lands: number; /** 0 to 1: this arm sticks up while he lies, and nothing needs it. */ drops: number; /** How much the palm lies on something, and on what kind of thing. */ palm: number; turn: Float32Array; on_: 'floor' | 'wall' | 'rail' }
const newHand = (): Hand => ({ job: 'free', x: 0, y: 0, z: 0, on: 0, time: 0, next: 0, gx: 0, gy: 0, gz: 0, thing: newThing(), nx: 0, nz: 0, held: false, lands: 0, drops: 0, palm: 0, turn: Float32Array.of(0, 0, 0, 0), on_: 'wall' });

/** What the game says about him right now. */
export interface Truth {
  /** He can act: he is never drawn further away than TRUTH and his aim is not touched. */
  acts: boolean;
  /** He may lose his balance for good. Only the simulation says so. */
  falls: boolean;
  /** Nobody is in there any more. */
  dead: boolean;
  /** He has no strength left, but he lives: he stays as he falls and only breathes, until his friends or his player do something. */
  spent?: boolean;
  /** 0 to 1: both hands are busy aiming. */
  aims: number;
  /** The game's own fall has him (shared/bodies.ts): where it takes him he is, with his middle, to a hand's breadth. */
  led?: boolean; /** How fast that goes up or down. */ vy?: number; /** And how high his feet are in it. */ y?: number;
  /** Where the game has his feet, and how fast that moves. */
  x: number; z: number; vx: number; vz: number;
}

const TENSE = 2;
/** What is left of the strength of somebody whose health is gone but who can still be helped. */
const SPENT = 0.12;
/** Whoever has lost his last health and lies is not drawn after the game any more, up to so far away, m: it looked as if he rolled back towards the blast. */
const STAYS = 2;
/** A blast throws his arms up for so long, s, and only then do his hands look for the ground. */
const UPWARDS = 0.31; /** Seconds his legs have to come over a wall after his hips. */ const TRAILS = 0.35;
/** Newtons a kilogramme with which the trunk of somebody without health goes on over when his hips touch the ground. */
const TOPPLES = 14;
/** Metres a second from which a car leaves him rolling (45 km/h), for how many seconds on the ground, radians a second, and radians after which it is enough. */
/** How fast the hips and the knees of somebody give whose legs a car takes, radians a second. */ const GIVES = 7, KNEES = 13;
const FAST = 12, TUMBLES = 0.85, ROLL = 4.6, ROLLS = 5.2;
/** The dead: seconds his legs still hold him at most, and until the last muscle has let go. */
const HOLD = 0.2, LASTS = 0.36;
/** Faster than so many metres a second nobody catches himself: he is thrown. Seconds his feet are still on the ground then, and the strength that is left in his legs. */
/** So much further than a stretched leg the ball of the foot reaches with the heel up, metres. */ const DRAGS = 0.04; /** How fast the knees of somebody hit in the head give way, radians a second. */ const KNEELS = 4.5;
export const FLIES = 4; const TORN = 0.1, SLACK = 0.25;
/** Seconds after which somebody without strength who has come to rest counts as landed, whatever he is propped up on. */
const PROPPED = 0.6; /** Metres a second at which his weight comes off a wall he ran into, at most. */ const LEAVES = 0.9;
/** Radians a second somebody bowled over from before him is turned by the shoulder that was met. */
const WHEELS = 5;
/** The same for somebody thrown aside: as much as it takes that he does not turn his back to the ground on the way. */
const KEEPS = 4.5; /** And whoever is thrown on while he runs turns so fast into the way he is thrown, radians a second for a throw straight across, half of it at most in between; he used to lie along the way he had been running. */ const ALONG = 4;
/** Newtons a kilogram with which the upper shoulder of a dead man who lies on his side goes on over. */ const EDGE = 1.5;
/** Newtons a kilogram with which the arms of somebody without strength slide out from under his chest. */
const STRUTS = 2.5;
/** And with which his knees slide back from under his hips. */
const BELLY = 4;
/** Newtons with which somebody who lies draws an arm that sticks up to his belly. */ const TO_BELLY = 25;
/** Seconds after a car has struck him in which the game's own flight leads him. */ const RAMMED = 0.9; /** Metres from either end of a car over which it is no higher than its bonnet. */ const HOOD = 1.15; /** Of these, seconds until hips and knees are free again. */ const BOWS = 0.5; /** How much harder an arm is thrown out to break a fall than it holds: it has a quarter of a second. */ const SAVES = 4; /** Seconds he lies as he fell before the pain shows, and how far his chest goes with every breath, radians. */ const ACHES = 0.5, BREATHES = 0.075; /** Seconds after which nobody who has come down stays on his knees. */ const OVER_IN = 0.5; /** Metres from the road to the top of a bonnet. */ const BONNET = 0.9;
/** Metres above his hips from which a foot is too high, for a man of 1. */ const RAISED = 0.22;
/** Metres a second at which he draws a leg out from where a car is, and the first moment, in which he does not. */ const DRAWS = 2.2, ON_IT = 0.3; /** Radians a second at which he rolls clear of a car. */ const ROLLS_CLEAR = 3;
/** Whoever has come to lie lets his legs down: how much of that there is, and from which height over the ground a foot is heavy and altogether so. */ const RESTS = 1, FOOT_UP = 0.11, FOOT_HIGH = 0.24;
/** Seconds over which a push of hands or of a shoulder reaches him, and how fast he turns with it, radians a second, while a foot is off the ground and while both stand. */
/** Seconds in which what the body draws otherwise than the picture before goes away, and in which a throw takes hold of him: nobody is somewhere else, or at full speed, from one picture to the next. */ const EASES = 0.25, TAKES = 0.07; /** The same where a car has him: steel takes hold sooner than air or a shoulder, and later it would be inside of him. */ const STEEL = 0.055; /** The same for somebody who dives or slides: all of him has speed already, and it has to turn. */ const TURNS = 0.12;
/** Seconds after which the legs of somebody whom a blast has finished no longer fly, and in which they let go. */ const LETS_GO = 0.25, LETS = 0.2;
const above = (i: number) => i !== P.pelvis && i < P.thighL;
/** Radians a second a joint turns at the most in the first tenth of a second of a fall. */ const QUICK = 18; /** The same for what is drawn, his own stride included, in his first tenth of a second of falling, and in one picture however long it is: a leg that was swinging does not come through all at once. */ const SEEN = 12.9, ONCE = 0.425;
/** So many times more when a fast car has him: all of him turns, and his legs are thrown apart. */ const FLUNG = 1.8;
/** So much further a thigh is in front while he flies, and the other behind, radians. */ const SPLITS = 0.4;
/** The share of it that is left when he is thrown on his face: a knee far under him would hold his hips up and turn him. */ const PRONE = 0;
/** Radians by which his head goes on when his trunk is stopped, for every metre a second, and how long that takes. */ const JOLT = 0.12, JOLTS = 0.38;
const SPREAD = 0.12, WHIRL = 3.1, STANDS = 0.35;
/** Seconds his feet stay his own after the game has let him go: the last step comes down. */
const AFTER = 0.12;
/** How much of what his weight goes faster or slower than the game he loses while it catches him: he does not run past the place where it stops him. */
const HOLDS = 8;
/** What one arm holds against a wall, in newtons, and how long before it he puts his hands up. */
/** Newtons per metre with which an arm gives at a wall, from which distance of his chest on, and with which his neck keeps his face off it. */
const STIFF = 1100;
/** A wall and his arms: so far from it his chest is when the palms are there, so close they let it come, and how fast they send him off again, metres and metres a second. The most both give, newtons for a man of 80. How short an arm gets. How long before it he sees it coming. */
/** How much nearer his chest comes to a wall that he runs into, metres, and how far he turns a shoulder to it, radians. */ const LEANS_IN = 0.09, SHOULDERS = 0.55; /** From the joint of his shoulder to the outside of his coat. */ const ROUND = 0.08;
const REACHES = 0.56, STOPS = 0.34, SENDS = 0.7, PUSHES = 2300, SHORT = 0.31, SOON = 0.34;
const SOFT = 0.8;
/** Who lies and stays more than half a metre behind the game, on stairs above all, is drawn after it and lies lighter, m/s² for each kilogram. */
const LAGS = 20, LIGHTER = 5;
/** So far from his hips a foot may stand while he walks, metres. */
const FAR = 0.55;
/** How far his trunk goes with a push, radians for each metre a second, and at most; and how much of the leaning against it is left. */
/** Radians by which his trunk gives to every push, however light. */ const GIVES_WAY = 0.1, YIELD = 0.15, FOLDED = 0.55, COUNTER = 0.4;
/** How hard he is drawn back from a wall he hangs over, m/s². */ const BACK = 30; /** Half as thick as a railing is at most, metres: whatever is thicker is a wall, and has rules of its own. */ const THIN = 0.08; /** And half as thick as a wall is at most that fists or knees are through before he has come to it, metres. */ const THICK = 0.2; /** Half as wide as his hips are deep, metres: so far they stay from it. */ const HIPS = 0.13; /** So near his trunk may come to the line of a railing that he is not let over, metres. */ const RAIL = 0.06;
const FACE = 1200, NECK = 300, HARD = 1800;
/** Arms that balance: how wide, how high and how much they circle, how far below his shoulders the hands stay and how much the elbows hang, until he has really lost. */
const WIDE = 0.6, HIGH = 0.6, CIRCLE = 0.4, DROP = 0.2, ELBOW = 1.2;
/** How far a hard push and a blast fold his trunk, for every metre per second. */
const FOLDS = 0.24, STOOP = 0.28;
export const LEAD = 0.24;
const WITHIN = 0.18, SURE = 0.2;
/** Where the game has caught him he comes to rest so many seconds sooner than after a push that he had to get rid of on the spot. */
const SOONER = 0.7;
export class Body {
  readonly out: Pose = newPose();
  readonly steps = new Steps();
  /** off: nothing is done and nothing is paid. up: on his feet. down: a body among bodies. */
  state: 'off' | 'up' | 'down' = 'off';
  /** 0 to 1: how much of the picture is his and not the animation's. */
  weight = 0;
  /** Seconds since it began, since the last push, and since he fell. */
  time = 0; quiet = 0; down = 0;
  /** For measuring: what he did, with its time. */
  readonly log: { t: number; what: string }[] = []; logging = false;
  readonly hands = [newHand(), newHand()];
  /** Strength of every muscle, 0 to 1. */
  readonly power = f(PARTS).fill(1);
  /** What each muscle really gives in this picture, 0 to 1. */ readonly effort = f(PARTS);
  /** What is left of him as a whole. Goes down in somebody who dies. */
  life = 1; 
  private most = TRUTH;
  /** Metres from the game's place to the drawn one. */
  off = 0;
  readonly things: Thing[] = Array.from({ length: THINGS }, newThing); count = 0;

  readonly parts: RAPIER.RigidBody[] = [];
  private readonly colliders: RAPIER.Collider[][] = [];
  private readonly joints: (RAPIER.ImpulseJoint | null)[] = [null];
  private readonly frame: RAPIER.RigidBody; private readonly drive: RAPIER.ImpulseJoint;
  private readonly boxes: { body: RAPIER.RigidBody; collider: RAPIER.Collider }[] = [];
  private field: RAPIER.Collider | null = null; private fieldX = 1e9; private fieldZ = 1e9; private fieldY = 0; private readonly heights = f((CELLS + 1) ** 2); /** More blocks of the same floor, where it has a sheer edge. */ private readonly blocks: RAPIER.Collider[] = []; private sheer = false;
  private readonly p = f(PARTS * 3); private readonly q = f(PARTS * 4); private readonly v = f(PARTS * 3); private readonly w = f(PARTS * 3);
  private readonly mid = f(PARTS * 3); private readonly dirs = f(PARTS * 3); private readonly len = f(PARTS); private readonly bend = f(6);
  private readonly goal = f(PARTS * 4);
  private last: Pose = newPose(); private prev: Pose = newPose(); private first: Pose = newPose(); /** How long the picture before the newest lasted, and the newest: their lengths differ. */ private lastDt = 0; private newDt = 0; private had = 0;
  private readonly com = f(3); private readonly cv = f(3); private readonly tcom = f(3); private readonly tv = f(3); private readonly ta = f(3);
  private api: Api; private world: RAPIER.World; private bones: Bones; size: number; mass: number; private ankle = 0.08; private toe = f(3); private pelvisUp = 0.95;
  /** What he ran into, for how long it matters, and which hands go there: left, right, both. */ private readonly met = newThing(); private meets = 0; private metBy = 2; /** 0 he walks into a wall, 1 he runs into it: then his elbows fold and a shoulder comes to it. */ private rushes = 0;
  /** What the hand does there: 0 a palm on something hard, 1 the forearm before his chest against a man, 2 a hand on the arm of somebody he slips past. `shoulder`: how far that shoulder is turned in, radians, left is negative. */ private how: 0 | 1 | 2 = 0; private shoulder = 0;
  /** How much the ground falls away in front of somebody who is going down, 0 level to 1 stairs, and which way. */ private steep = 0; private readonly way = f(2);
  private woundAt = -1; private woundFor = 0; private readonly wound = f(3); private fold = 0; private folds = 0; private coverFor = 0; /** Seconds for which the game may still take him over a low wall, and how high that is. */ private crossing = 0; private edge = 0; /** How thick it is, metres. */ private thick = 0; /** The way over it, and where along that way it ends. */ private readonly across = f(3); /** Upward speed that pushes have given him and gravity has not taken yet, metres a second. */ private hop = 0; /** Turn of the trunk away from a blast, radians; and how much of it comes from the front, 1, or from behind, -1. */ private away = 0; private facing = 1; /** Metres per second he was given lately. */ private shock = 0; /** How far he will bend after a blast, when the first steps are done. */ private stoop = 0; private kneel = 0; private kneels = 0; private lean = f(2); private readonly bias = f(2);
  /** The struggle before he goes down: how fast he runs after his weight, seconds he has for it, seconds since he lost, 0 to 1 how far it is, which way it bends, and on which knee it ends. */
  private fight = 0.8; private lost = 0; private doom = 0; private bent = 0; private pace = 1; /** How far he turns on the way, how much of him goes over the knee, and how hard he braces this time. */ private twist = 0; private over = 1; private brace = 1; private down1 = 0;
  /** After it is over: a breath, a hand on the thigh, a look at where it came from. */
  private breath = 0; private shaken = 0; private readonly whence = f(2);
  private readonly carry = [f(2), f(2)]; private gait = false; private phase = 0; private dying = 0; /** Dead, and his body knows it. */ private gone = false; /** He was thrown, and has not come to rest. */ private flung = false; private pack: RAPIER.Collider | null = null; /** Pushes that are still arriving: where, how fast, how much of it is left. */ private readonly given = Array.from({ length: 4 }, () => ({ part: 0, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, hips: 0, chest: 0, left: 0 })); private sharp = false; /** Where he looked when he was pushed, and how far his hips are turned away from where the animation has them. */ private faced = 0; private swung = 0; /** Who he is. With the push it settles how he takes it, the same on every machine. */ who = 1; private seed = 1; private air = 0; private legs = false; private landed = 0; private settle = 0; private sprung = 0; private yaw = 0; private readonly push = f(2);

  constructor(api: Api, world: RAPIER.World, bones: Bones, size = 1, mass = 80, pack = false) {
    this.api = api; this.world = world; this.bones = bones; this.size = size; this.mass = mass;
    const r = bones.rest, k = mass / 80, s = size, D = api.RigidBodyDesc, C = api.ColliderDesc;
    const from = (a: number, b: number, out: Float32Array, o: number) => { let l = 0; for (let i = 0; i < 3; i++) { out[o + i] = (r[b * 3 + i] - r[a * 3 + i]) * s; l += out[o + i] ** 2; } l = Math.sqrt(l); for (let i = 0; i < 3; i++) out[o + i] /= l; return l; };
    const ends: [number, number, number][] = [[P.armL, J.armL, J.foreL], [P.foreL, J.foreL, J.handL], [P.armR, J.armR, J.foreR], [P.foreR, J.foreR, J.handR], [P.thighL, J.thighL, J.calfL], [P.calfL, J.calfL, J.footL], [P.thighR, J.thighR, J.calfR], [P.calfR, J.calfR, J.footR]];
    for (const [part, a, b] of ends) this.len[part] = from(a, b, this.dirs, part * 3);
    for (let side = 0; side < 2; side++) { const a = (side ? P.armR : P.armL) * 3, b = a + 3, d = this.dirs, x = d[a + 1] * d[b + 2] - d[a + 2] * d[b + 1], y = d[a + 2] * d[b] - d[a] * d[b + 2], z = d[a] * d[b + 1] - d[a + 1] * d[b], l = Math.hypot(x, y, z); this.bend[side * 3] = x / l; this.bend[side * 3 + 1] = y / l; this.bend[side * 3 + 2] = z / l; }
    this.ankle = r[J.footL * 3 + 1] * s; this.pelvisUp = r[J.pelvis * 3 + 1] * s; for (let i = 0; i < 3; i++) this.toe[i] = (r[J.toeL * 3 + i] - r[J.footL * 3 + i]) * s;
    const near = (d: RAPIER.ColliderDesc, m: number) => d.setMass(m * k).setFriction(0.75).setRestitution(0.02).setCollisionGroups(0x00010003);
    const rod = (part: number, radius: number, more = 0) => { const l = this.len[part] + more, d = this.dirs, o = part * 3; qturn(q0, 0, [0, 1, 0], [1, 0, 0], d[o], d[o + 1], d[o + 2], 1, 0, 0); return C.capsule(Math.max(0.01, l / 2 - radius * s * 0.6), radius * s).setTranslation(d[o] * l / 2, d[o + 1] * l / 2, d[o + 2] * l / 2).setRotation({ x: q0[0], y: q0[1], z: q0[2], w: q0[3] }); };
    const across = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, up = (r[J.neck * 3 + 1] - r[J.spine2 * 3 + 1]) * s;
    for (let i = 0; i < PARTS; i++) {
      const b = world.createRigidBody(D.dynamic().setLinearDamping(0.05).setAngularDamping(i >= UPPER ? 0.6 : 0.35).setCanSleep(false).setEnabled(false)), m = MASS[i], c: RAPIER.ColliderDesc[] = [];
      if (i === P.pelvis) c.push(near(C.capsule(0.065 * s, 0.118 * s).setRotation(across), m));
      else if (i === P.chest) { c.push(near(C.capsule(0.075 * s, 0.128 * s).setTranslation(0, up * 0.66, 0.015 * s).setRotation(across), m * 0.68), near(C.ball(0.125 * s).setTranslation(0, up * 0.2, 0), m * 0.32)); if (pack) c.push(near(C.roundCuboid(0.12 * s, 0.17 * s, 0.05 * s, 0.03).setTranslation(0, up * 0.55, 0.21 * s), 4)); }
      else if (i === P.head) c.push(near(C.ball(0.108 * s).setTranslation(0, 0.165 * s, -0.035 * s), m));
      else if (i === P.footL || i === P.footR) c.push(near(C.cuboid(0.043 * s, 0.03 * s, 0.125 * s).setTranslation(0, -this.ankle + 0.032 * s, -0.055 * s), m));
      else c.push(near(rod(i, i === P.thighL || i === P.thighR ? 0.074 : i === P.calfL || i === P.calfR ? 0.054 : i === P.foreL || i === P.foreR ? 0.041 : 0.047, i === P.foreL || i === P.foreR ? 0.12 * s : 0), m));
      this.parts.push(b); this.colliders.push(c.map((d) => world.createCollider(d, b))); if (pack && i === P.chest) this.pack = this.colliders[i][2];
    }
    for (let i = 1; i < PARTS; i++) this.joints.push(i === P.thighL || i === P.thighR ? null : this.tie(i));
    // The hips are led by a frame without weight: soft springs that turn them and carry his height. Sideways nothing holds him but his feet.
    this.frame = world.createRigidBody(D.fixed()); this.drive = world.createImpulseJoint(api.JointData.generic(v3(), v3(), { x: 1, y: 0, z: 0 }, 0 as RAPIER.JointAxesMask), this.frame, this.parts[0], true); this.drive.setContactsEnabled(false);
    for (let a = 1; a < 6; a++) if (a !== 2) raw(this.drive).jointConfigureMotorModel(this.drive.handle, a, 1);
    for (let i = 0; i < THINGS; i++) { const body = world.createRigidBody(D.kinematicPositionBased().setEnabled(false)); this.boxes.push({ body, collider: world.createCollider(C.cuboid(0.1, 0.1, 0.1).setFriction(0.5).setCollisionGroups(0x00020001), body) }); }
  }

  /** The joint that hangs part `i` on its parent. */
  private tie(i: number) {
    const { api, world, size: s } = this, r = this.bones.rest, a = HANGS[PARENT[i]] * 3, b = HANGS[i] * 3, at = { x: (r[b] - r[a]) * s, y: (r[b + 1] - r[a + 1]) * s, z: (r[b + 2] - r[a + 2]) * s }, elbow = i === P.foreL ? 0 : i === P.foreR ? 3 : -1, knee = i === P.calfL || i === P.calfR;
    const e = this.bend, j = world.createImpulseJoint(elbow >= 0 ? api.JointData.revolute(at, v3(), { x: e[elbow], y: e[elbow + 1], z: e[elbow + 2] }) : knee ? api.JointData.revolute(at, v3(), { x: 1, y: 0, z: 0 }) : api.JointData.spherical(at, v3()), this.parts[PARENT[i]], this.parts[i], true);
    j.setContactsEnabled(false); const R = raw(j);
    if (elbow >= 0 || knee) { R.jointSetLimits(j.handle, 3, elbow >= 0 ? -0.75 : -2.45, elbow >= 0 ? 1.8 : 0.03); R.jointConfigureMotorModel(j.handle, 3, 1); }
    else for (let a_ = 0; a_ < 3; a_++) { R.jointSetLimits(j.handle, 3 + a_, LIMIT[i][a_ * 2], LIMIT[i][a_ * 2 + 1]); R.jointConfigureMotorModel(j.handle, 3 + a_, 1); }
    return j;
  }
  /** Hips have their joints only while the legs are bodies: the engine wakes a joint together with either of its ends, and pulls him to wherever sleeping legs were left. */
  private hips(on: boolean) { for (const i of [P.thighL, P.thighR]) { const j = this.joints[i]; if (on && !j) this.joints[i] = this.tie(i); else if (!on && j) { this.world.removeImpulseJoint(j, false); this.joints[i] = null; } } }

  private carried() { const [a, b] = this.carry; return Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(b[0]), Math.abs(b[1])); }
  /** The same body for somebody taller or heavier. Only while it is off. */
  fit(size: number, mass: number) {
    const k = size / this.size; if (Math.abs(k - 1) > 1e-3) { for (let i = 0; i < PARTS; i++) this.len[i] *= k; this.ankle *= k; this.pelvisUp *= k; for (let i = 0; i < 3; i++) this.toe[i] *= k; this.size = size; const r = this.bones.rest; for (let i = 1; i < PARTS; i++) { const a = HANGS[PARENT[i]] * 3, b = HANGS[i] * 3; T.x = (r[b] - r[a]) * size; T.y = (r[b + 1] - r[a + 1]) * size; T.z = (r[b + 2] - r[a + 2]) * size; this.joints[i]?.setAnchor1(T); } }
    const m = mass / this.mass; if (Math.abs(m - 1) > 1e-3) for (const list of this.colliders) for (const c of list) c.setMass(c.mass() * m);
    this.mass = mass;
  }
  private say(what: string) { if (this.logging) this.log.push({ t: this.time, what }); }

  /** Remember what was drawn, every frame while nothing happens, before anything is done to him in that frame. Costs two copies and lets a body begin with the speed it has. */
  watch(pose: Pose, dt: number) { const a = this.last, b = this.prev, c = this.first; this.first = b; this.prev = a; this.last = c; c.p.set(pose.p); c.q.set(pose.q); this.lastDt = this.newDt; this.newDt = dt; this.had++; }

  /** From the picture into the body, with the speed every part has. */
  private begin(pose: Pose) {
    if (this.state !== 'off') return;
    // He begins in the last picture that was drawn, with the speed he had in it, and the engine's first step brings him into this one. In this one the game may already have moved or turned him for what is only now being told.
    const start = this.starts(pose), last = this.first, { bones, size } = this, inv = start !== pose ? 1 / this.lastDt : 0; this.out.p.set(start.p); this.out.q.set(start.q); // whoever looks before the first step sees him as he was drawn
    this.keep = pose; this.frame.setEnabled(true);
    this.state = 'up'; this.weight = 1; this.floorV.fill(0); this.went.fill(0); this.time = this.quiet = this.down = 0; this.life = 1; this.legs = false; this.dying = 0; this.fold = this.folds = 0; this.air = this.landed = this.settle = 0; this.log.length = 0; this.kneel = this.kneels = this.hop = this.crossing = this.rushes = 0; this.woundFor = this.coverFor = this.stoop = this.meets = this.steep = this.shoulder = 0; this.how = 0; this.fading = false; this.caught = 0; this.gone = this.flung = this.limps = this.burst = false; this.tumbling = 0; this.swung = 0; for (const g of this.given) g.left = 0; this.burden(true); this.lean.fill(0); this.bias.fill(0); this.aside.fill(0); this.brink = 0; this.lost = this.doom = this.breath = this.shaken = this.tipsy = 0; this.push.fill(0); this.trails = 0; this.over_.fill(0);
    this.power.fill(1); for (const h of this.hands) { h.job = 'free'; h.on = h.palm = 0; h.turn.fill(0); h.held = false; h.next = 0; h.time = 9; }
    for (let i = 0; i < UPPER; i++) this.place(i, start, last, inv); this.hinged(P.foreL, start); this.hinged(P.foreR, start);
    // Shoulders and neck hang where the pose has them now, not where they are at rest.
    for (const i of [P.head, P.armL, P.armR]) { const c = P.chest, b = HANGS[i] * 3, a = HANGS[c] * 3; qinvmul(q0, 0, start.q, TURN[c] * 4, ONE, 0); rotate(t3, 0, q0, 0, start.p[b] - start.p[a], start.p[b + 1] - start.p[a + 1], start.p[b + 2] - start.p[a + 2]); T.x = t3[0]; T.y = t3[1]; T.z = t3[2]; this.joints[i]!.setAnchor1(T); }
    void bones; void size; this.read(UPPER); this.centre(null, this.com, true); this.tv.set(this.cv); this.centre(pose, this.tcom, false); this.ta.fill(0); this.home(pose); this.steps.begin(this.size); this.carry[0].fill(0); this.carry[1].fill(0); this.gait = Math.hypot(this.tv[0], this.tv[2]) > 0.8;
    rotate(t3, 0, pose.q, 0, 0, 0, -1); this.yaw = Math.atan2(-t3[0], -t3[2]); this.loosen(1, UPPER); this.touch(false); this.taken = 0; this.leads = -1; this.joltAt = -9; this.drawn.p.set(start.p); this.drawn.q.set(start.q); this.strides(start, last, inv); this.inv0 = inv; this.mark(); this.falling = -1; for (let b = 1; b < 28; b++) qinvmul(this.own2, b * 4, start.q, bones.parent[b] * 4, start.q, b * 4);
  }
  /** The last picture he was drawn in; or `pose`, when there is none or the game has put him somewhere else. */
  private starts(pose: Pose) {
    const { prev, first } = this; if (this.had < 3 || this.lastDt < 1e-4) return pose; const r = clamp(this.newDt / this.lastDt, 0.2, 5); let far = 0; for (let k = 0; k < 3; k++) far += (prev.p[k] + (prev.p[k] - first.p[k]) * r - pose.p[k]) ** 2; return far > 0.36 ? pose : prev;
  }
  /** The clip has stopped, but a leg that swings goes on swinging and comes back. */
  private strides(start: Pose, last: Pose, inv: number) {
    const { swing, bones } = this; this.swings = inv; if (!inv) return;
    for (let b = J.thighL; b < 28; b++) { const o = b * 4, a = bones.parent[b] * 4; qinvmul(q0, 0, start.q, a, start.q, o); qinvmul(q1, 0, last.q, a, last.q, o); q1[0] *= -1; q1[1] *= -1; q1[2] *= -1; qmul(swing, o, q0, 0, q1, 0); if (swing[o + 3] < 0) for (let k = 0; k < 4; k++) swing[o + k] *= -1; }
  }
  /** One picture of each leg bone's own movement when it began, how many such pictures a second has, or 0, and seconds since. */ private readonly swing = f(BONES * 4); private swings = 0; private inv0 = 0;
  /** Elbows and knees of the engine are hinges and those of a picture nearly are: what is over is not left to the engine, which would throw the whole limb round, but fades out in the picture. */
  private hinged(i: number, pose: Pose) {
    const e = this.bend, o = i === P.foreL ? 0 : 3, leg = i >= UPPER, x = leg ? 1 : e[o], y = leg ? 0 : e[o + 1], z = leg ? 0 : e[o + 2], up = TURN[PARENT[i]] * 4, me = TURN[i] * 4; qinvmul(q0, 0, pose.q, up, pose.q, me); let d = q0[0] * x + q0[1] * y + q0[2] * z, w = q0[3]; const l = Math.hypot(d, w); if (l < 1e-3) return; d /= l; w /= l; q1[0] = x * d; q1[1] = y * d; q1[2] = z * d; q1[3] = w; qmul(q0, 0, pose.q, up, q1, 0); Q.x = q0[0]; Q.y = q0[1]; Q.z = q0[2]; Q.w = q0[3]; this.parts[i].setRotation(Q, true);
    if (leg) { const r = this.bones.rest, s = this.size, a = HANGS[i] * 3, b = HANGS[i + 1] * 3; rotate(t3, 0, q0, 0, (r[b] - r[a]) * s, (r[b + 1] - r[a + 1]) * s, (r[b + 2] - r[a + 2]) * s); T.x = pose.p[a] + t3[0]; T.y = pose.p[a + 1] + t3[1]; T.z = pose.p[a + 2] + t3[2]; this.parts[i + 1].setTranslation(T, true); }
  }
  /** He kneels, ducks or rolls, and a body stands on its feet or lies: the first picture is exactly the one he was in, and what is different goes away in EASES. */
  private readonly drawn = newPose(); private readonly rest0 = f(BONES * 4); private readonly rest1 = f(3); private readonly own_ = f(BONES * 4); private readonly own1 = f(BONES * 4); /** Each joint as it was last drawn. */ private readonly own2 = f(BONES * 4); private easing = 0;
  private mark() {
    const w = this.weight, { out, drawn, rest0, rest1, bones } = this; this.weight = 1; this.easing = 0; this.show(null); this.weight = w;
    for (let b = 0; b < 28; b++) { const o = b * 4; if (b) { const a = bones.parent[b] * 4; qinvmul(q0, 0, drawn.q, a, drawn.q, o); qinvmul(q1, 0, out.q, a, out.q, o); } else { four(q0, 0, drawn.q, 0); four(q1, 0, out.q, 0); } four(this.own1, o, q1, 0); q1[0] *= -1; q1[1] *= -1; q1[2] *= -1; qmul(rest0, o, q0, 0, q1, 0); if (rest0[o + 3] < 0) for (let k = 0; k < 4; k++) rest0[o + k] *= -1; }
    for (let k = 0; k < 3; k++) rest1[k] = drawn.p[k] - out.p[k]; out.p.set(drawn.p); out.q.set(drawn.q); this.easing = 1;
  }
  /** Every part goes on with the speed it had, and what it has just been given comes in TAKES. */
  private readonly had0 = f(PARTS * 6); private readonly gets = f(PARTS * 6); private taken = 0; private taking = TAKES; /** What is still to come for all of him above his hips: a car has his legs and his hips, and his trunk, his arms and his head come after them, never sooner than in TAKES. */ private nods = 0;
  private hold() { const v = this.had0; for (let i = 0; i < PARTS; i++) { const b = this.parts[i], o = i * 6; b.linvel(T); v[o] = T.x; v[o + 1] = T.y; v[o + 2] = T.z; b.angvel(T); v[o + 3] = T.x; v[o + 4] = T.y; v[o + 5] = T.z; } }
  private slowly() { const v = this.had0, g = this.gets; for (let i = 0; i < PARTS; i++) { const b = this.parts[i], o = i * 6, had = this.taken && (above(i) ? this.nods : this.taken); b.linvel(T); g[o] = T.x - v[o] + g[o] * had; g[o + 1] = T.y - v[o + 1] + g[o + 1] * had; g[o + 2] = T.z - v[o + 2] + g[o + 2] * had; T.x = v[o]; T.y = v[o + 1]; T.z = v[o + 2]; b.setLinvel(T, true); b.angvel(T); g[o + 3] = T.x - v[o + 3] + g[o + 3] * had; g[o + 4] = T.y - v[o + 4] + g[o + 4] * had; g[o + 5] = T.z - v[o + 5] + g[o + 5] * had; T.x = v[o + 3]; T.y = v[o + 4]; T.z = v[o + 5]; b.setAngvel(T, true); } this.taken = this.nods = 1; this.taking = 1 - 2 * (this.q[0] * this.q[0] + this.q[2] * this.q[2]) > 0.55 ? (this.rammed > 0 || this.ram.on || this.struck() >= 0 ? STEEL : TAKES) : TURNS; }
  /** Which share of what he was given, up to `k`, is still missing in T. Whatever a car has moved already gets nothing on top. */
  private missing(o: number, due: number, k: number) { const g = this.gets, v = this.had0, x = g[o], y = g[o + 1], z = g[o + 2], l = x * x + y * y + z * z; return l < 1e-6 ? 0 : clamp(due - ((T.x - v[o]) * x + (T.y - v[o + 1]) * y + (T.z - v[o + 2]) * z) / l, 0, k); }
  private takes(h: number) {
    if (!this.taken) return; const all = Math.min(this.taken, h / this.taking), last = Math.min(this.nods, h / Math.max(TAKES, this.taking)), g = this.gets; this.nods -= last; this.taken = Math.max(this.taken - all, this.nods, 0) < 1e-3 ? 0 : Math.max(1e-6, this.taken - all);
    for (let i = 0; i < PARTS; i++) { const b = this.parts[i], o = i * 6, k = above(i) ? last : all, due = 1 - (above(i) ? this.nods : this.taken); b.linvel(T); let m = this.missing(o, due, k); if (m) { T.x += g[o] * m; T.y += g[o + 1] * m; T.z += g[o + 2] * m; b.setLinvel(T, true); } b.angvel(T); m = this.missing(o + 3, due, k); if (m) { T.x += g[o + 3] * m; T.y += g[o + 4] * m; T.z += g[o + 5] * m; b.setAngvel(T, true); } }
  }
  private place(i: number, pose: Pose, last: Pose, inv: number) {
    const b = this.parts[i], j = HANGS[i] * 3, t = TURN[i] * 4, { p, q } = pose; b.setEnabled(true); T.x = p[j]; T.y = p[j + 1]; T.z = p[j + 2]; b.setTranslation(T, true); Q.x = q[t]; Q.y = q[t + 1]; Q.z = q[t + 2]; Q.w = q[t + 3]; b.setRotation(Q, true);
    let k = inv; if (Math.hypot(p[j] - last.p[j], p[j + 1] - last.p[j + 1], p[j + 2] - last.p[j + 2]) * inv > 14) k = 0;
    T.x = (p[j] - last.p[j]) * k; T.y = (p[j + 1] - last.p[j + 1]) * k; T.z = (p[j + 2] - last.p[j + 2]) * k; b.setLinvel(T, true);
    // Turning speed from the difference of two rotations.
    const a = last.q, x = -a[t], y = -a[t + 1], z = -a[t + 2], w = a[t + 3], X = q[t], Y = q[t + 1], Z = q[t + 2], W = q[t + 3], s = (W * w - X * x - Y * y - Z * z < 0 ? -2 : 2) * k, c = (n: number) => clamp(n, -18, 18);
    T.x = c((W * x + X * w + Y * z - Z * y) * s); T.y = c((W * y - X * z + Y * w + Z * x) * s); T.z = c((W * z + X * y - Y * x + Z * w) * s); b.setAngvel(T, true);
    b.setLinearDamping(0.05); b.setAngularDamping(i >= UPPER ? 0.6 : 0.35);
  }
  /** Out of the engine again. */
  end() { this.gate = null; this.braced = false; this.had = 0; if (this.state === 'off') return; this.state = 'off'; this.weight = 0; this.legs = this.frozen = false; this.had = 0; this.frame.setEnabled(false); this.hips(false); for (const b of this.parts) b.setEnabled(false); for (const b of this.boxes) b.body.setEnabled(false); if (this.field) this.field.setEnabled(false); this.fieldX = 1e9; }

  /** What he has on his back. Under a dead man it is soft, or he would sit up against it. */
  private burden(full: boolean) { if (!this.pack) return; const s = this.size, up = (this.bones.rest[J.neck * 3 + 1] - this.bones.rest[J.spine2 * 3 + 1]) * s; T.x = 0.12 * s; T.y = (full ? 0.17 : 0.1) * s; T.z = (full ? 0.05 : 0.01) * s; this.pack.setHalfExtents(T); T.x = 0; T.y = up * 0.55; T.z = (full ? 0.21 : 0.11) * s; this.pack.setTranslationWrtParent(T); }
  /** He is dead. Whatever he was doing ends: his legs give way under him, and nothing holds any joint a moment later. */
  private slack() { this.gone = true; this.flung = false; if (!this.dying) { this.dying = 0.55; this.lost = 0; this.fight = 1; } this.fight = Math.min(this.fight, this.lost + HOLD * (0.55 + 0.45 * this.dice())); this.burden(false); this.say('dies'); }
  /** Hit in the head: nothing holds him any more from one moment to the next. He drops where he stands and his knees go first. */
  drops() { if (this.state !== 'up') return; this.limps = true; this.dying = 0.35; this.lost = this.doom = 0; this.fight = 0.02; this.twist = this.over = 0; this.life = Math.min(this.life, 0.08); this.down1 = this.dice() < 0.5 ? 0 : 1; this.bent = (this.dice() - 0.5) * 0.8; this.fall(); }
  private limps = false; /** How much a dead man lies on the edge between back and belly, 0 to 1. */ private sided = 0;
  private crumples() {
    this.limps = false; rotate(t3, 0, this.q, 0, 1, 0, 0); const l = Math.hypot(t3[0], t3[2]) || 1, rx = t3[0] / l, rz = t3[2] / l, fx = rz, fz = -rx;
    for (let i = 0; i < PARTS; i++) { const b = this.parts[i]; b.linvel(T); const slow = i === P.head ? 0.6 : 0.35; T.x = clamp(T.x * slow, -0.7, 0.7); T.z = clamp(T.z * slow, -0.7, 0.7); T.y = Math.min(T.y, 0); if (i >= UPPER) { const side = i <= P.footL ? 0 : 1, w = side === this.down1 ? KNEELS : KNEELS * 0.72, calf = i === P.calfL || i === P.calfR, foot = i === P.footL || i === P.footR, on = foot ? 0 : w * 0.2; T.x += fx * on; T.z += fz * on; b.setLinvel(T, true); const turn = foot ? 0 : calf ? -w : w; T.x = rx * turn; T.y = 0; T.z = rz * turn; b.setAngvel(T, true); } else { T.y -= 0.3; b.setLinvel(T, true); } }
    this.say('drops');
  }
  private guide: Truth | null = null;
  /** The game's fall has him: whatever each part of him does in it, his middle goes as fast as that does. The longer he is in the air, the slower he turns. */
  private guided() {
    const t = this.guide; if (!t?.led || t.dead) return;
    const { com } = this, up = t.vy ?? 0, high = Math.max(0.1, com[1] - (this.earth?.floor(com[0], com[2], com[1]) ?? com[1] - 1) - 0.25), slow = clamp(0.5 / ((up + Math.sqrt(up * up + 2 * G * high)) / G), 0.45, 1.1);
    let x = 0, y = 0, z = 0, all = 0; for (let i = 0; i < PARTS; i++) { this.parts[i].linvel(T); x += T.x * MASS[i]; y += T.y * MASS[i]; z += T.z * MASS[i]; all += MASS[i]; } x /= all; y /= all; z /= all;
    // Slower head over heels, but he turns about the upright as before: that is what lays him on a hip.
    let turn = 0, wide = 0; for (let i = 0; i < PARTS; i++) { const b = this.parts[i], c = b.worldCom(), rx = c.x - com[0], rz = c.z - com[2]; b.linvel(T); turn += MASS[i] * (rz * (T.x - x) - rx * (T.z - z)); wide += MASS[i] * (rx * rx + rz * rz); } turn /= Math.max(wide, 0.05); turn = clamp(turn, -6, 6);
    for (let i = 0; i < PARTS; i++) { const b = this.parts[i], c = b.worldCom(), rx = c.x - com[0], rz = c.z - com[2], own = i >= UPPER ? Math.max(slow, LEGS_) : slow; /* his legs still go each its own way */ b.linvel(T); T.x = t.vx + (T.x - x - turn * rz) * own + turn * rz; T.y = up + (T.y - y) * slow; T.z = t.vz + (T.z - z + turn * rx) * own - turn * rx; b.setLinvel(T, true); b.angvel(T); T.x *= slow; T.y = (T.y - turn) * slow + turn; T.z *= slow; b.setAngvel(T, true); }
    this.say('goes with the game');
  }
  /** Thrown off his feet: all of him goes the way he was thrown, his head before his hips and his hips before his feet. `metres`: how far the game takes him. */
  private flies(metres: number) {
    const l = Math.hypot(this.sent[0], this.sent[1]), none = l < 0.3, side = this.yaw + this.bent * 0.6, /* without a push he goes over backwards */ x = none ? Math.sin(side) : this.sent[0] / l, z = none ? Math.cos(side) : this.sent[1] / l, go = clamp((metres + 0.45) / 0.55, 1.7, 3.6);
    if (this.burst) { this.bursts(x, z, go); return; }
    for (let i = 0; i < PARTS; i++) { const b = this.parts[i], k = go * (i === P.pelvis ? 1 : i < UPPER ? 1.32 : i === P.thighL || i === P.thighR ? 0.72 : i === P.calfL || i === P.calfR ? 0.3 : 0.08); b.linvel(T); T.x = x * k; T.z = z * k; T.y = clamp(T.y, -0.6, i < UPPER ? 0.1 : 0.4); b.setLinvel(T, true); const turn = i < 3 ? 2.6 : 1.4; T.x = z * turn; T.y = 0; T.z = -x * turn; b.setAngvel(T, true); }
    this.leads = this.down1; this.wheels(x, z, go); this.hop = 0; this.say('is thrown');
  }
  /** Whoever is bowled over does not sit down like on a chair. Thrown back, the shoulder that was met goes back first and turns him, and the foot on that side goes behind him; thrown aside, that hip stays in front. Either way he comes down on a hip and a hand. */
  private wheels(x: number, z: number, go: number) {
    rotate(t3, 0, this.q, 0, 0, 0, -1); const l = Math.hypot(t3[0], t3[2]) || 1, fx = t3[0] / l, fz = t3[2] / l, ahead = fx * x + fz * z, across = fx * z - fz * x; if (ahead > 0.5 && !this.ram.on) this.wends(-ALONG * ahead * across); if (ahead > 0.5 || this.ram.on) return; const back = ahead < -0.72 ? 1 : 0;
    // Only somebody who bowls him over in passing turns him; down steps or off a box he falls as he falls. On which side of him it goes by; in the middle he turns on over the shoulder that is already behind.
    let side = 0, near = 1.6, met = false; for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind !== 'man' && !t.horse) continue; met = true; const dx = t.x - this.com[0], dz = t.z - this.com[2], d = Math.hypot(dx, dz), off = dx * fz - dz * fx; if (d < near && Math.abs(off) > 0.08) { near = d; side = Math.sign(off); } } /* 1 is his left */ if (!met) return; if (!side) side = Math.sign(across) || 1;
    this.leads = side > 0 ? 1 : 0; const W = side * WHEELS * back - Math.sign(across) * KEEPS * (1 - back), { com } = this; for (let i = 0; i < PARTS; i++) {
      const b = this.parts[i], c = b.worldCom(), leg = i === (side > 0 ? P.thighL : P.thighR) ? 0.35 : i === (side > 0 ? P.calfL : P.calfR) ? 0.75 : i === (side > 0 ? P.footL : P.footR) ? 0.9 : 0, k = leg * go * back; b.linvel(T); T.x += W * (c.z - com[2]) + x * k; T.z += -W * (c.x - com[0]) + z * k; b.setLinvel(T, true); b.angvel(T); T.y += W; b.setAngvel(T, true);
    }
  }

  /** All of him turns about the upright through his middle, `w` radians a second. */
  private wends(w: number) { const { com } = this; for (const b of this.parts) { const c = b.worldCom(), x = c.x - com[0], z = c.z - com[2]; b.linvel(T); T.x += w * z; T.z -= w * x; b.setLinvel(T, true); b.angvel(T); T.y += w; b.setAngvel(T, true); } }

  /** A blast is no wind: it takes his middle first. His hips go ahead, trunk and legs come after and fold about them, his arms fly up, and one knee gives more than the other. */
  private burst = false;
  private bursts(x: number, z: number, go: number) {
    const lead = this.down1;
    for (let i = 0; i < PARTS; i++) {
      const b = this.parts[i], left = i === P.armL || i === P.foreL || i === P.thighL || i === P.calfL || i === P.footL ? 0 : 1, first = left === lead, arm = i === P.armL || i === P.armR, fore = i === P.foreL || i === P.foreR, thigh = i === P.thighL || i === P.thighR, calf = i === P.calfL || i === P.calfR, foot = i === P.footL || i === P.footR;
      const k = go * (i === P.pelvis ? 1.2 : i === P.chest ? 1.02 : i === P.head ? 0.86 : arm ? 0.9 : fore ? 0.6 : thigh ? (first ? 0.95 : 0.8) : calf ? (first ? 0.6 : 0.35) : first ? 0.42 : 0.12);
      b.linvel(T); const across = (T.x * z - T.z * x) * 0.3; T.x = x * k + z * across; T.z = z * k - x * across; T.y = (arm ? 1.4 : fore ? 3.2 : thigh && first ? 0.9 : calf && first ? 0.7 : 0) + clamp(T.y, -0.6, 0.1); b.setLinvel(T, true);
      const turn = i === P.pelvis ? 1.2 : i === P.chest ? -0.6 : i === P.head ? -1 : foot || calf ? 0.6 : 0; T.x = z * turn; T.y = i < 3 ? this.bent * 3 : 0; T.z = -x * turn; b.setAngvel(T, true);
    }
    this.hop = 0; this.say('is blown over');
  }
  /** A fast car leaves so much turning in him that he does not come to lie where he lands: he goes over shoulder and hip along the way it drove, and nothing holds his trunk meanwhile.
   * Seconds of that which are left, how far he has turned, and the way. */
  private tumbling = 0; private turnedOver = 0; private readonly along = f(2);
  private rollsTo = 0;
  private rolled(h: number) {
    if (!this.tumbling || (!this.landed && this.down < 0.3)) return;
    const { p, w, along } = this, M = this.mass / 80, c = P.head * 3, x = p[c] - p[0], y = p[c + 1] - p[1], z = p[c + 2] - p[2], l = Math.hypot(x, z) || 1, ux = x / l, uz = z / l, tilt = Math.atan2(y, l), across = ux * along[1] - uz * along[0];
    if (!this.rollsTo && this.landed) this.rollsTo = Math.abs(across) > 0.15 ? Math.sign(across) : this.bent >= 0 ? 1 : -1;
    // About his own long axis, the way he goes; and his trunk stays down on the road meanwhile, whatever his legs do.
    const high = (p[1] - this.bed(p[0], p[2])) / this.size; const now = ((w[0] + w[3]) * ux + (w[2] + w[5]) * uz) * 0.5 * this.rollsTo; if (this.landed) { this.tumbling = Math.max(0, this.tumbling - h); this.turnedOver += Math.max(0, now) * h; } if (this.turnedOver > ROLLS) this.tumbling = Math.min(this.tumbling, 0.1);
    const k = this.landed ? clamp((ROLL * smooth(0, 0.35, this.tumbling) - now) * 26, -10, 110) * this.rollsTo * M * (1 - smooth(0.22, 0.36, high)) : 0; /* over an arm or a knee he does not lever himself up */ if (this.landed && high > 0.26 && this.v[1] > -1) { T.x = T.z = 0; T.y = -this.mass * 9 * smooth(0.26, 0.4, high); this.force(P.pelvis, T, h); }
    for (const i of [P.pelvis, P.chest]) { const up = -w[i * 3] * uz + w[i * 3 + 2] * ux, m = this.landed ? clamp((clamp(-tilt * 7, -4, 4) - up) * 22, -120, 120) * M : 0; this.turn(i, (ux * k - uz * m) * h, (uz * k + ux * m) * h); }
  }

  /** Joints give way to the pose he is in when it begins and close to their own range from there. The engine would snap them. */
  private readonly lo = f(PARTS * 3); private readonly hi = f(PARTS * 3);
  /** On his feet only trunk and head meet walls: the hands are where he wants them. */
  private touch(arms: boolean) { for (let i = P.armL; i <= P.foreR; i++) for (const c of this.colliders[i]) c.setCollisionGroups(arms ? 0x00010003 : 0x00010000); for (const c of this.colliders[P.pelvis]) c.setCollisionGroups(arms ? 0x00010003 : 0x00010000); }
  private loosen(from: number, to: number) {
    for (let i = Math.max(1, from); i < to; i++) { const a = this.angles(i), L = LIMIT[i], hinge = this.hinge(i); if (hinge) { const e = i >= UPPER ? 0 : 3; this.lo[i * 3] = Math.min(e ? -0.75 : -2.45, a[0] - 0.02); this.hi[i * 3] = Math.max(e ? 1.8 : 0.03, a[0] + 0.02); } else for (let k = 0; k < 3; k++) { this.lo[i * 3 + k] = Math.min(L[k * 2], a[k] - 0.02); this.hi[i * 3 + k] = Math.max(L[k * 2 + 1], a[k] + 0.02); } this.bar(i); }
  }
  private hinge(i: number) { return i === P.foreL || i === P.foreR || i === P.calfL || i === P.calfR; }
  private bar(i: number) { const j = this.joints[i]!, R = raw(j), o = i * 3; if (this.hinge(i)) R.jointSetLimits(j.handle, 3, this.lo[o], this.hi[o]); else for (let k = 0; k < 3; k++) R.jointSetLimits(j.handle, 3 + k, this.lo[o + k], this.hi[o + k]); }
  private tighten(h: number) {
    const n = this.legs ? PARTS : UPPER, d = 2.5 * h; for (let i = 1; i < n; i++) { const L = LIMIT[i], hinge = this.hinge(i), e = i < UPPER; let moved = false; for (let k = 0; k < (hinge ? 1 : 3); k++) { const o = i * 3 + k, a = hinge ? (e ? -0.75 : -2.45) : L[k * 2], b = hinge ? (e ? 1.8 : 0.03) : L[k * 2 + 1]; if (this.lo[o] < a) { this.lo[o] = Math.min(a, this.lo[o] + d); moved = true; } if (this.hi[o] > b) { this.hi[o] = Math.max(b, this.hi[o] - d); moved = true; } } if (moved) this.bar(i); }
  }
  /** How a joint is turned now, in the engine's measure. */
  private angles(i: number) { qinvmul(q0, 0, this.q, PARENT[i] * 4, this.q, i * 4); const w = q0[3] < 0 ? -1 : 1; if (this.hinge(i)) { const e = this.bend, o = i === P.foreL ? 0 : 3; t3[0] = 2 * Math.atan2((i >= UPPER ? q0[0] : q0[0] * e[o] + q0[1] * e[o + 1] + q0[2] * e[o + 2]) * w, q0[3] * w); } else for (let k = 0; k < 3; k++) t3[k] = 2 * Math.asin(clamp(q0[k] * w, -1, 1)); return t3; }

  // ---------------------------------------------------------------- what happens to him

  /** The floor he stands on moved, `y` metres up or down where he is: he goes along at once, his springs would come after it. Sideways the game's man leads him. */
  goesWith(y: number, at: (x: number, y: number, z: number) => ArrayLike<number>) { if (this.state !== 'up') return; this.steps.goesWith(at); for (const b of this.parts) { b.translation(T); T.y += y; b.setTranslation(T, true); } }
  /** His floor moved while he was lying on it. Move all his parts together,
   * including the pose the get-up will take over, without adding a launch. */
  carryBy(x: number, y: number, z: number) {
    for (const b of this.parts) {
      b.translation(T); T.x += x; T.y += y; T.z += z; b.setTranslation(T, true);
    }
    const p = this.out.p;
    for (let j = 0; j < p.length; j += 3) { p[j] += x; p[j + 1] += y; p[j + 2] += z; }
  }
  /** A push that makes the whole man faster by vx vy vz metres per second. `at` is where it meets him; without it the middle of the part. */
  shove(pose: Pose, part: Place, vx: number, vy: number, vz: number, at?: ArrayLike<number>, share = 0.5, metres = 0) {
    // Nine pellets are one push, and nobody who keeps his feet was pushed faster than a man can push: what came in the last instant counts towards the same limit.
    { const lies = this.state === 'down' && this.dying > 0 && this.life < 0.9 && this.landed > 0.1, most = lies ? 0.45 : this.bound ? 4.6 : 9, had = this.state === 'off' ? 0 : this.shock, v = Math.hypot(vx, vy, vz), k = v > 0.01 ? Math.min(1, Math.max(0, most - had) / v) : 1; vx *= k; vy *= k; vz *= k; this.shock = had + v * k; this.hop += Math.max(0, vy); if (lies) vy = Math.min(vy, 0.2); }
    const again = this.state !== 'off' && this.quiet < 0.05; this.freeze(false); this.begin(pose); this.quiet = 0; this.seed = 1 + Math.abs(Math.round(vx * 997) * 31 + Math.round(vz * 991) * 1009 + this.who * 7919) % 2147483646; this.dice(); this.dice(); this.weight = Math.max(this.weight, 0.6); const M = this.moved(), i = PLACE[part];
    const b = this.parts[i].isEnabled() ? this.parts[i] : this.parts[0], slow = this.bound && !this.sharp && this.state === 'up' && !this.dying && Math.abs(vy) < 0.01 ? this.spare() : undefined; this.sharp = false; if (!again && this.state === 'up' && this.bound) this.faced = this.yaw; const thrown = !this.bound && this.state === 'up' && !slow; if (thrown) this.hold(); T.x = vx * M * share; T.y = vy * M * share; T.z = vz * M * share;
    if (at) { const c = b.worldCom(); const A = { x: c.x + clamp(at[0] - c.x, -0.16, 0.16), y: c.y + clamp(at[1] - c.y, -0.16, 0.16), z: c.z + clamp(at[2] - c.z, -0.16, 0.16) }; if (slow) { slow.ox = A.x - c.x; slow.oy = A.y - c.y; slow.oz = A.z - c.z; } else b.applyImpulseAtPoint(T, A, true); }
    // Nobody pushes exactly in the middle: one shoulder goes first.
    else if (part === 'torso' && Math.abs(vy) < 1) { const c = b.worldCom(), l = Math.hypot(vx, vz) || 1, o = (this.dice() < 0.5 ? -1 : 1) * (0.05 + 0.07 * this.dice()); C.x = c.x + vz / l * o; C.y = c.y + 0.05; C.z = c.z - vx / l * o; if (slow) { slow.ox = C.x - c.x; slow.oy = 0.05; slow.oz = C.z - c.z; } else b.applyImpulseAtPoint(T, C, true); } else if (slow) slow.ox = slow.oy = slow.oz = 0; else b.applyImpulse(T, true);
    if (slow) { slow.part = this.parts.indexOf(b); slow.x = T.x; slow.y = T.y; slow.z = T.z; slow.hips = slow.chest = 0; slow.left = 1; }
    // The game says how far he goes. What is more than his feet can answer within that turns him instead of carrying him off.
    const speed = Math.hypot(vx, vz), carry = speed > 0.01 ? Math.min(1, (this.bound ? (metres + 0.17) * 3.2 : (metres + 0.5) * 2) / speed) : 1, rest = carry - share;
    for (const o of [P.pelvis, P.chest]) { const m = rest * (rest < 0 ? (o ? 0 : 1) : o ? 0.4 : 0.6) * M; if (slow) { slow[o ? 'chest' : 'hips'] = m / (share * M); continue; } T.x = vx * m; T.y = vy * m; T.z = vz * m; this.parts[o].applyImpulse(T, true); }
    if (thrown) this.slowly(); if (slow) this.jolts(vx, vz, (speed - 1.8) * JOLT);
    if (!again || speed > Math.hypot(this.push[0], this.push[1])) { this.push[0] = vx; this.push[1] = vz; } if (speed > 0.3) { this.whence[0] = -vx / speed; this.whence[1] = -vz / speed; } this.shaken = Math.max(this.shaken, speed); this.breath = 0; this.moves = false; this.uneven = (this.dice() < 0.5 ? -1 : 1) * (0.45 + 0.5 * this.dice()); this.brace = 0.7 + 0.65 * this.dice(); this.steps.startle(speed, this.dice()); this.steps.count = 0; this.say(`push ${Math.hypot(vx, vz).toFixed(1)}`);
  }
  /** What stops his trunk or takes it along does not hold his head: it goes on for a moment, shoulders a little too, one before the other, and comes back. `x z`: the way of the push. */
  private jolts(x: number, z: number, much: number) { const l = Math.hypot(x, z), now = this.time - this.joltAt < JOLTS ? this.jolt[2] : 0; if (l < 0.01 || much <= now) return; this.jolt[0] = -x / l; this.jolt[1] = -z / l; this.jolt[2] = Math.min(0.42, much); this.joltAt = this.time; }
  private readonly jolt = f(3); private joltAt = -9;
  /** Hands and shoulders push for a while; a blow is only there at once when it is a bullet or a blast. */
  private arrives(h: number) {
    for (const g of this.given) { if (!g.left) continue; const k = Math.min(g.left, h / SPREAD); g.left = g.left - k < 1e-3 ? 0 : g.left - k; const b = this.parts[g.part], c = b.worldCom(); C.x = c.x + g.ox; C.y = c.y + g.oy; C.z = c.z + g.oz; I.x = g.x * k; I.y = 0; I.z = g.z * k; b.applyImpulseAtPoint(I, C, true); for (const o of [P.pelvis, P.chest]) { const m = (o ? g.chest : g.hips) * k; if (!m) continue; I.x = g.x * m; I.y = 0; I.z = g.z * m; this.parts[o].applyImpulse(I, true); } }
  }
  /** A bullet or a blade. The place gives way, a hand goes there. `hard` 0 to 1. */
  hurt(pose: Pose, part: Place, vx: number, vy: number, vz: number, hard: number, at?: ArrayLike<number>, metres = 0) {
    this.sharp = true; this.shove(pose, part, vx, vy, vz, at, part[0] === 'l' ? 0.34 : part === 'torso' ? 0.56 : 0.72, metres); const i = PLACE[part], pw = this.power, k = 1 - 0.85 * hard;
    if (part === 'legL' || part === 'legR') { const s = part === 'legL' ? 0 : 1; this.steps.feet[s].bad = Math.max(this.steps.feet[s].bad, 0.55 + 0.45 * hard); pw[i] = Math.min(pw[i], k); pw[i + 1] = Math.min(pw[i + 1], k); this.folds = Math.max(this.folds, 0.2 + 0.14 * this.dice()); this.sprung = 0.1 * hard; }
    else if (part === 'armL' || part === 'armR') { pw[i] = Math.min(pw[i], 0.08); pw[i + 1] = Math.min(pw[i + 1], 0.08); }
    else if (part === 'torso') { pw[P.chest] = Math.min(pw[P.chest], 0.72); this.folds = Math.max(this.folds, (0.5 + 0.22 * this.dice()) * hard); this.sprung = 0.05 * hard; }
    else { pw[P.head] = 0.05; pw[P.chest] = Math.min(pw[P.chest], 0.8); }
    // Kept in the frame of the part, so the hand follows it.
    const b = this.parts[i].isEnabled() ? i : 0, c = this.parts[b].worldCom(); w3[0] = (at ? at[0] : c.x) - this.p[b * 3]; w3[1] = (at ? at[1] : c.y) - this.p[b * 3 + 1]; w3[2] = (at ? at[2] : c.z) - this.p[b * 3 + 2]; qinvmul(q0, 0, this.q, b * 4, ONE, 0); rotate(this.wound, 0, q0, 0, w3[0], w3[1], w3[2]); const l = Math.hypot(this.wound[0], this.wound[1], this.wound[2]); if (l > 0.45) for (let n = 0; n < 3; n++) this.wound[n] *= 0.45 / l;
    this.woundAt = i; this.woundFor = 1.6 + 2.2 * hard; for (const h of this.hands) h.next = Math.min(h.next, 0.22); this.say(`hit ${part}`);
  }
  /** A blast: from below and behind his guard. He covers his head. */
  blast(pose: Pose, x: number, y: number, z: number, vx: number, vy: number, vz: number, metres = 0) { void x; void y; void z; this.sharp = true; this.shove(pose, 'torso', vx, vy, vz, undefined, 0.55, metres); this.coverFor = 1.25; { const to = wrap(Math.atan2(vx, vz) - this.yaw), l = Math.hypot(vx, vz); this.facing = l > 0.2 ? Math.cos(to) : 1; this.away = (Math.abs(Math.sin(to)) > 0.3 ? -Math.sign(to) : this.dice() < 0.5 ? -1 : 1) * 0.75 * clamp(0.45 + 0.75 * this.facing) * clamp(l / 3); } this.burst = true; this.stoop = clamp(Math.hypot(vx, vz) * STOOP, 0.12, 0.95) * (0.8 + 0.4 * this.dice()); for (const h of this.hands) h.next = Math.min(h.next, 0.25); this.say('blast'); }
  /** The game's own fall leads him. The same for every part of him, so it changes where he is and not how he falls. */
  /** For how long it has, and when it last did. */ private ledFor = 0; private ledAt = -9;
  /** Seconds the picture is ahead of this step of the engine: the game's place is the one at the picture's end. */ ahead = 0;
  /** The moving floor threw him as he was bracing for its stop. */
  braced = false;
  private gate: { nx: number; nz: number; x: number; z: number; y: number } | null = null;
  get railYaw() { return this.gate ? Math.atan2(this.gate.nx, this.gate.nz) : undefined; }

  /** Only the waist-high bar across his path. The push tells which side he
   * came from even after the simulation has brought him to rest. */
  private gateAt(t: Truth) {
    if (!this.braced || !t.led || t.dead || t.y === undefined) return null;
    for (let i = 0; i < this.count; i++) {
      const b = this.things[i];
      if (b.kind !== 'rail' || b.hx < 0.5 || b.hz > THIN || b.hy > 0.09 || b.y - t.y < 0.75 || b.y - t.y > 1.1) continue;
      const { nx, nz, x, z, d } = closest(b, t.x, b.y, t.z);
      const closing = -(nx * t.vx + nz * t.vz);
      if (d < 0.05 || d > Math.min(1.5, 0.55 + Math.max(0, closing) * 0.15) || nx * this.push[0] + nz * this.push[1] > -2) continue;
      return { nx, nz, x, z, y: b.y };
    }
    return null;
  }

  /** The belt stops short of the rail. Knees take the weight and the
   * shins trail behind. Damped forces in the frame of the contact, with
   * the lateral balance measured from the hips, leave him free to slide. */
  private foldAt(h: number, floor: number) {
    const { nx, nz, x, z } = this.gate!, { p, v } = this;
    const support = (i: number, height: number, back: number, strength: number, across = 0) => {
      const o = i * 3, m = MASS[i] * strength * this.mass / 80;
      const gap = (p[o] - x) * nx + (p[o + 2] - z) * nz, speed = v[o] * nx + v[o + 2] * nz;
      const normal = clamp((back - gap) * 380 - speed * 28, -90, 120);
      const offset = (p[0] - p[o]) * nz - (p[2] - p[o + 2]) * nx + across;
      const slip = (v[0] - v[o]) * nz - (v[2] - v[o + 2]) * nx;
      const side = clamp(offset * (across ? 190 : 440) + slip * (across ? 16 : 30), -80, 80);
      T.x = m * (nx * normal + nz * side);
      T.z = m * (nz * normal - nx * side);
      T.y = m * clamp((floor + height - p[o + 1]) * 350 - v[o + 1] * 23, -65, 45);
      this.force(i, T, h);
    };
    support(P.pelvis, 0.36, 0.42, 1.5);
    support(P.chest, 0.55, 0.36, 1);
    support(P.head, 0.86, 0.31, 1.5);
    for (const j of [P.calfL, P.calfR]) {
      const side = j === P.calfL ? -0.18 : 0.18;
      support(j, 0.04, 0.24, 2.5, side);
      support(j + 1, 0.09, 0.7, 4, side);
    }
  }

  private follows(h: number, truth: Truth) {
    this.ledFor = this.time - this.ledAt > 0.1 ? 0 : this.ledFor + h; this.ledAt = this.time; const { com, cv, p } = this, k = smooth(0, 0.25, this.ledFor) * 0.9, most = 150 * smooth(0, 0.1, this.ledFor), /* the throw itself takes hold of him first */ x = clamp((truth.x - truth.vx * this.ahead - com[0] - (p[0] - com[0]) * k) * LEADS + (truth.vx - cv[0]) * LEADS_, -most, most), z = clamp((truth.z - truth.vz * this.ahead - com[2] - (p[2] - com[2]) * k) * LEADS + (truth.vz - cv[2]) * LEADS_, -most, most);
    // Whatever knocked him down on the way up, he does not stay under the flight the game sees: it lifts him, and never presses him down. A fall that goes right is higher than this all the way.
    const up = truth.vy ?? 0, feet = truth.y ?? -1e9, over = up ? feet - (this.earth?.floor(truth.x, truth.z, feet) ?? feet) : 0, low = feet + clamp(0.1 + 0.4 * over, 0.1, 0.5) - com[1], y = this.high ? clamp((feet + 0.5 + ABOVE_ - com[1]) * LEADS + (up - cv[1]) * LEADS_, -most, 0) : over > 0.15 && low > 0 && this.rammed <= 0 /* what a car does with him is its own */ ? clamp(low * LEADS + (up - cv[1]) * LEADS_, 0, most) : 0;
    // Follow motion along the rail. Pressing into it keeps him pinned up by friction.
    const { nx, nz } = this.gate ?? { nx: 0, nz: 0 }, into = x * nx + z * nz;
    for (let i = 0; i < PARTS; i++) { const m = MASS[i] * this.mass / 80; T.x = (x - nx * into) * m; T.y = y * m; T.z = (z - nz * into) * m; this.force(i, T, h); }
  }
  /** Thrown, he turns over as fast as it takes to lie when the ground comes, and no faster: whoever is pushed from behind lands on hands, forearms and chest, not on the crown of his head. */
  private lays() {
    if (this.tumbling || this.crossing > 0 || this.rammed > 0 /* a car turns him over as it likes */) return; const { com, cv } = this; let x = 0, z = 0, all = 0;
    for (let i = 0; i < PARTS; i++) { const c = this.parts[i].worldCom(), m = MASS[i], a = c.x - com[0], b = c.y - com[1], e = c.z - com[2]; this.parts[i].linvel(T); const u = T.x - cv[0], v = T.y - cv[1], w = T.z - cv[2]; x += m * (b * w - e * v); z += m * (a * v - b * u); this.parts[i].angvel(T); x += m * SPINS * T.x; z += m * SPINS * T.z; }
    const l = Math.hypot(x, z); if (l < 1e-3) return; x /= l; z /= l;
    for (let i = 0; i < PARTS; i++) { const c = this.parts[i].worldCom(), a = c.x - com[0], b = c.y - com[1], e = c.z - com[2], on = a * x + e * z; all += MASS[i] * (a * a + b * b + e * e - on * on + SPINS); }
    rotate(t3, 0, this.q, 4, 0, 1, 0); /* how far his trunk is over already, that way */ const over = Math.atan2(t3[2] * x - t3[0] * z, t3[1]), high = Math.max(0, com[1] - (this.earth?.floor(com[0], com[2], com[1]) ?? com[1] - 1) - 0.3), time = (cv[1] + Math.sqrt(cv[1] * cv[1] + 2 * G * high)) / G, w = l / all, most = clamp((LIES_AT - over) / Math.max(time, 0.12), 0.5, 5), less = w - most; if (less <= 0) return;
    for (let i = 0; i < PARTS; i++) { const b = this.parts[i], c = b.worldCom(), r1 = c.y - com[1], r0 = c.x - com[0], r2 = c.z - com[2]; b.linvel(T); T.x += less * z * r1; T.y -= less * (z * r0 - x * r2); T.z -= less * x * r1; b.setLinvel(T, true); b.angvel(T); T.x -= less * x; T.z -= less * z; b.setAngvel(T, true); }
  }
  /** His hands come up before his face. */
  guards(seconds: number) { this.coverFor = Math.max(this.coverFor, seconds); this.facing = 1; this.away = 0; }
  /** He has run into something that does not give way, or that does a little. What he had in his bones goes on until his hands and his shoulder have taken it.
   * `nx`, `nz` point out of the thing, `into` is the speed he met it with, `turns` -1..1 which shoulder is in front. */
  meet(pose: Pose, t: Thing, nx: number, nz: number, into: number, turns: number) {
    const soft = t.kind === 'man' ? 0.36 : t.kind === 'wall' ? 0.12 : 0.3, v = Math.min(3.2, into * soft), arm: Place = turns > 0.25 ? 'armR' : turns < -0.25 ? 'armL' : 'torso', low = t.y + t.hy - (pose.p[1] - this.pelvisUp) < 1.1;
    this.shove(pose, low ? (turns > 0 ? 'legR' : 'legL') : arm, nx * v, 0, nz * v, undefined, low ? 0.35 : 0.6, 0.1); if (t.kind === 'wall' && !low) this.jolts(nx, nz, (into - 2) * JOLT * 0.65); Object.assign(this.met, t); this.meets = low ? 0 : 0.5; this.how = t.kind === 'man' ? 1 : 0; this.metBy = !this.how && Math.abs(turns) < 0.45 ? 2 : turns > 0 ? 1 : 0; for (const h of this.hands) h.next = 0; this.say(`runs into the ${t.kind}, ${into.toFixed(1)} m/s`);
  }
  /** He runs at a wall and will be there in an instant: his hands go up before the rest of him arrives. */
  expect(pose: Pose, t: Thing, turns: number) { if (this.state !== 'off' || this.had < 3) return; this.begin(pose); this.weight = 0.05; Object.assign(this.met, t); this.meets = 0.3 + LEAD - 0.15; this.metBy = Math.abs(turns) < 0.45 ? 2 : turns > 0 ? 1 : 0; this.say(`sees the ${t.kind}`); }
  /** The game moves him and he keeps his feet, for so many seconds. As long as that lasts his feet are his own: what the animation makes of the speed of a push are legs that whirl.
   * Whoever was running goes on running. */
  catches(seconds: number) { this.caught = Math.max(this.caught, seconds + AFTER); this.moves = true; const from = Math.hypot(this.tv[0], this.tv[2]); if (this.caught <= seconds + AFTER && this.quiet < 0.1) this.stood = from < 0.6; this.folds = Math.max(this.folds, clamp((Math.hypot(this.push[0], this.push[1]) - 1.8) * FOLDS, 0, 0.36)); this.ran = from > 2.4; }
  private caught = 0; /** A standing foot that the animation has somewhere else and that he takes along before his leg gets too short for it: seconds since. */ private readonly loose = f(2); private ran = false; private goes = 0; /** He stood still when it hit him. */ private stood = false; /** The last push was one that moved him in the game. */ private moves = false;
  /** Somebody is in his way, or he slips past him: the forearm comes up and that shoulder turns in, or a hand goes to the other one's arm. `turns` below 0 is his left. */
  sees(pose: Pose, t: Thing, turns: number, how: 1 | 2) {
    if (this.state === 'down' || this.dying || (this.state === 'off' ? this.had < 3 : this.meets > 0)) return false; if (this.state === 'off') { this.begin(pose); this.weight = how === 1 ? 0.6 : 0.05; } for (const h of this.hands) h.next = 0;
    Object.assign(this.met, t); this.how = how; this.meets = how === 1 ? 0.45 : 0.4; this.metBy = turns > 0 ? 1 : 0; this.quiet = 0; this.say(how === 1 ? 'forearm up' : 'hand on his arm'); return true;
  }
  /** The two have met, says the game. The arm stays between them until they are apart. */
  touches() { if (this.how === 1 && this.meets > 0) this.meets = Math.max(this.meets, 0.35); }
  /** No foot inside a wall: out on the side his weight is on. */
  private clear(g: { sx: number; sy: number; sz: number }) { for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind === 'man' || t.y + t.hy < g.sy + 0.12 || t.y - t.hy > g.sy + 0.3) continue; const w = closest(t, g.sx, Math.max(t.y - t.hy, Math.min(t.y + t.hy - 0.01, g.sy)), g.sz); if (w.d > 0.13) continue; const c = closest(t, this.com[0], Math.max(t.y - t.hy, Math.min(t.y + t.hy, this.com[1])), this.com[2]), out = 0.13 - (g.sx - c.x) * c.nx - (g.sz - c.z) * c.nz; if (c.d > 0 && out > 0) { g.sx += c.nx * out; g.sz += c.nz * out; } } }
  /** Nothing has happened yet, but a car is about to: he puts his hands on it. Asked every frame of those who are worth it. */
  sense(pose: Pose, ground: Ground) {
    if (this.state !== 'off' || this.had < 3) return; const n = ground.near(pose.p[0], pose.p[1], pose.p[2], 1.3, this.things); let car = false; for (let i = 0; i < n; i++) if (this.things[i].kind === 'car') { const t = this.things[i], w = closest(t, pose.p[0], pose.p[1], pose.p[2]), speed = t.vx * w.nx + t.vz * w.nz; if (speed > 0.4 && w.d < 0.3 + speed * 0.3) car = true; } if (car) { this.begin(pose); this.weight = 0.05; this.say('sees the car'); }
  }
  /** Down on one knee, or up again. */
  knee(on: boolean) { this.kneels = on ? 1 : 0; }
  /** The game says he falls now. What he does about it is his. */
  lose(seconds = 1.1, metres = 0.7, /** Whether so hard a push takes him off his feet at once. */ throws = true, /** The game's own fall has him already. */ led = false) { if (this.state !== 'up' || this.dying) return; this.dying = 0.35; this.lost = this.doom = 0; const a = this.dice(), b = this.dice(); this.fight = seconds * (0.86 + 0.28 * a); this.bent = (b - 0.5) * 1.5; this.pace = clamp((metres + 0.45) / (0.75 * this.fight), 0.9, 2); this.down1 = this.dice() < 0.5 ? 0 : 1; const t = this.dice() * 2 - 1; this.twist = t * Math.abs(t) * 1.5 + this.bent * 0.35; this.over = this.dice() < 0.3 ? 0.35 : 0.92;
    // What he had in his bones counts too: whoever runs and is thrown on needs less for it.
    const l = Math.hypot(this.push[0], this.push[1]), own = l > 2 ? Math.max(0, (this.tv[0] * this.push[0] + this.tv[2] * this.push[1]) / l) : 0; this.sent[0] = this.push[0] + (own ? this.tv[0] : 0); this.sent[1] = this.push[1] + (own ? this.tv[2] : 0);
    if (throws && (led || l + own > FLIES) && this.quiet < 0.2 && !this.gone) { this.flung = true; this.reach = metres + own * 0.3; this.fight = led ? 0.004 : TORN; this.twist = this.over = 0; this.bent *= 0.3; } }
  /** How far the legs of somebody whom a blast has finished have let go, on hands and knees: they no longer think that he flies. */ private kneeling = 0; private reach = 0; /** The way he goes when he is thrown. */ private readonly sent = f(2);
  /** Has touched the ground with more than a hand. */
  get landing() { return this.landed > 0; }
  /** Seconds he has been on it. */
  get grounded() { return this.landed; }
  /** How far he is from giving up, 0 to 1. */
  get lostBy() { return this.dying ? this.doom : 0; }
  /** He has lost and still stands. */
  get losing() { return this.state === 'up' && this.dying > 0; }
  /** The same body and the same history give the same number. */
  private dice() { this.seed = (this.seed * 16807 + 11) % 2147483647; return this.seed / 2147483647; }

  /** Everything that moves together. */
  private moved() { let m = 0; const n = this.legs ? PARTS : UPPER; for (let i = 0; i < n; i++) m += MASS[i]; return m * this.mass / 80; }

  // ---------------------------------------------------------------- every frame

  /** Lies still and nobody is in there: the engine is spared, the picture stays. */
  frozen = false; /** Seconds since the first push of those that came one after the other: a car at his hip pushes with every tick of the game. */ private pushed = 0; private rest = 0; private readonly floorV = f(3); /** His weight in the pose at the last picture and in this one, x and z, steps left in it and steps it has, and how far this step is behind it. */ private readonly went = new Float64Array(8); /** 0 to 1: how near he is to going over, for the arms. */ private tipsy = 0; /** 0 to 1: pushed towards an edge that is right in front of him, and he sees it. */ private brink = 0; private uneven = 0;
  private freeze(on: boolean) { if (this.frozen === on) return; this.frozen = on; this.rest = 0; for (const b of this.parts) b.setEnabled(!on); for (const b of this.boxes) b.body.setEnabled(false); if (this.field) this.field.setEnabled(!on); for (const c of this.blocks) c.setEnabled(!on); }
  /** Before the engine's step. `pose` is what the animation wants, the goal of all muscles. */
  before(h: number, pose: Pose, truth: Truth, ground: Ground) {
    this.earth = ground; this.guide = truth; if (this.state === 'off' || this.frozen) return; if (truth.dead && this.still) { this.rest += h; if (this.rest > 0.4) { this.freeze(true); return; } } else this.rest = 0;
    if (!truth.falls && this.state !== 'down') this.falling = -1; else this.falling = Math.max(0, this.falling) + (this.falling < 0 ? 0 : h); this.time += h; this.easing = Math.max(0, this.easing - h / EASES); this.takes(h); this.shock *= Math.exp(-h * 5); this.quiet += h; this.pushed = this.quiet > 0.3 ? 0 : this.pushed + h; this.phase += h; if (this.dying) { this.lost += h * (1 + 1.6 * this.steep); // one step too low, and it is lost sooner
      this.doom = clamp(this.lost / this.fight); } if (this.settle) this.settle = Math.max(0, this.settle - h);
    // Where the animation has its weight, and how that moves.
    const ox = this.tcom[0], oy = this.tcom[1], oz = this.tcom[2]; this.centre(pose, this.tcom, false); const { tcom, tv, ta, went } = this, inv = 1 / h;
    // A slow machine takes several of these steps in one picture, and the pose is that of its end. His way is spread over them: all of it in the first one was 13 m/s, and then none, so whoever stood still on a driving truck seemed to walk and his shoes hung in the air.
    { const first = this.time < h * 1.5, left = Math.round(this.ahead / h); if (first || left >= went[4]) { went[0] = first ? tcom[0] : went[2]; went[1] = first ? tcom[2] : went[3]; went[5] = left + 1; } went[4] = left; went[2] = tcom[0]; went[3] = tcom[2]; const k = left / went[5]; tcom[0] += went[6] = (went[0] - went[2]) * k; tcom[2] += went[7] = (went[1] - went[3]) * k; }
    if (this.time > h * 1.5) { const k = 1 - Math.exp(-h * 14); for (let n = 0; n < 3; n++) { const f = this.floorV[n], v = clamp((tcom[n] - (n === 0 ? ox : n === 1 ? oy : oz)) * inv, f - 9, f + 9), was = tv[n]; tv[n] += (v - tv[n]) * k; ta[n] += (clamp((tv[n] - was) * inv, -12, 12) - ta[n]) * k; } }
    this.read(this.legs ? PARTS : UPPER); this.centre(null, this.com, true); this.home(pose);
    // Strength comes back, slower in somebody who is dying.
    for (let i = 0; i < PARTS; i++) this.power[i] = Math.min(1, this.power[i] + h * (i === P.armL || i === P.armR || i === P.foreL || i === P.foreR ? 1.1 : i === P.head ? 2.2 : 1.6));
    for (const g of this.steps.feet) g.bad = Math.max(0, g.bad - h * (truth.dead ? 0 : 0.16)); this.woundFor = Math.max(0, this.woundFor - h); this.coverFor = Math.max(0, this.coverFor - h); this.meets = Math.max(0, this.meets - h);
    if (this.stoop && this.quiet > 0.34) { this.folds = Math.max(this.folds, truth.falls || truth.aims > 0.3 ? 0.1 : this.stoop); if (this.quiet > 0.95 || truth.falls || truth.aims > 0.3) this.stoop = 0; }
    this.folds = Math.max(0, this.folds - h * (this.woundFor > 0.8 ? 0.15 : 0.75)); this.fold = ease(this.fold, this.dying && this.state === 'up' ? Math.min(this.folds, 0.12) + 0.4 * smooth(0.55, 1, this.doom) : this.folds, this.folds > this.fold ? 9 : 3.5, h); this.kneel = ease(this.kneel, Math.max(this.kneels, this.state === 'up' ? this.over * smooth(0.6, 0.72, this.doom) : 0, this.state === 'up' && !truth.falls && truth.aims < 0.3 ? 0.36 * clamp(this.shaken / 4.5) * smooth(0.3, 0.5, this.coverFor) * (1 - smooth(0.85, 1.05, this.coverFor)) : 0), 7, h); this.sprung = Math.max(0, this.sprung - h * 0.16);
    if (truth.dead) { if (!this.gone) this.slack(); this.life = Math.max(0, this.life - h / LASTS); } else if (truth.spent) this.life = Math.max(SPENT, this.life - h / LASTS); this.arrives(h);
    this.slopes(h, truth, ground); this.tighten(h); this.count = ground.near(this.com[0], this.com[1], this.com[2], 1.5, this.things); if (this.state === 'down') this.noHorse(); this.surround(h);
    if (this.state === 'up') this.stand(h, pose, truth, ground); else this.lie(h, pose, truth, ground);
    this.arms(h, pose, truth, ground); this.muscles();
  }

  private slopes(h: number, truth: Truth, ground: Ground) {
    if (!truth.falls && !this.steep) return; const { com, cv, tv, way } = this, led = Math.hypot(tv[0], tv[2]) > 0.6, x = led ? tv[0] : cv[0], z = led ? tv[2] : cv[2], l = Math.hypot(x, z); if (l > 0.3) { way[0] = x / l; way[1] = z / l; }
    const y = ground.floor(com[0], com[2], com[1] + 0.2), fall = truth.falls && l > 0.3 ? (y - ground.floor(com[0] + way[0] * 1.2, com[2] + way[1] * 1.2, y + 0.2)) / 1.2 : 0, to = smooth(0.34, 0.52, fall) * (fall < 1.6 ? 1 : 0); this.steep = ease(this.steep, to, to > this.steep ? 9 : 2.6, h); if (this.steep < 0.01) this.steep = 0;
  }

  /** On his feet: the ground pushes from under the feet, and only from there. */
  private stand(h: number, pose: Pose, truth: Truth, ground: Ground) {
    const { com, cv, tcom, tv, ta, steps } = this, M = this.moved(), tall = 0.98 * this.size, W = Math.sqrt(G / tall), F = this.floorV;
    // A floor that moves takes his feet along, and only his feet: his weight comes after, or does not.
    // Asked where the game has his feet: from his hips it came out below the floor as soon as he bent his knees, and whoever cowered was left standing while the floor went. Over the lip of a hole there is none under his weight.
    const feet = truth.falls ? undefined : truth.y; F[0] = F[1] = F[2] = 0; if (ground.drift?.(com[0], feet ?? tcom[1] - this.pelvisUp, com[2], F) || (feet !== undefined && ground.drift?.(truth.x, feet, truth.z, F))) for (const g of steps.feet) { const x = F[0] * h, y = F[1] * h, z = F[2] * h; g.x += x; g.sx += x; g.fx += x; g.tx += x; g.y += y; g.sy += y; g.fy += y; g.ty += y; g.z += z; g.sz += z; g.fz += z; g.tz += z; }
    const slow = Math.hypot(tv[0] - F[0], tv[2] - F[2]); let floor = ground.floor(com[0], com[2], Math.max(com[1], truth.falls ? -1e9 : (truth.y ?? -1e9) + 0.5)); /* a floor that jerks up under him may be over his middle for a moment: it is still the one he stands on */
    // He can lean beyond the edge while the game still has him on the deck.
    // The street below his chest is not the floor under his feet.
    if (!truth.falls && truth.y !== undefined && floor < truth.y - STEP_DOWN) {
      floor = Math.max(floor, ground.floor(truth.x, truth.z, truth.y + 0.5));
      // At the lip itself the game holds him by the breadth of his feet and his middle has the hole under it: there is a floor where the game has him standing. He sank through it to his chest (mission 9).
      if (floor < truth.y - STEP_DOWN) floor = truth.y;
    }
    this.caught = Math.max(0, this.caught - h); this.goes = slow > 0.85 ? this.goes + h : 0; // An animation that goes back to its stance after a push is not walking yet.
    const gait = slow > (this.gait ? 0.55 : 0.85) && truth.acts && !(this.caught > 0 && !this.ran) && (this.gait || !this.moves || this.ran || this.quiet > 2 || this.goes > SURE); if (gait !== this.gait) { this.gait = gait; this.loose.fill(0); if (gait) for (let i = 0; i < 2; i++) { const g = steps.feet[i]; this.carry[i][0] = clamp(g.sx - g.hx, -1.1, 1.1); this.carry[i][1] = clamp(g.sz - g.hz, -1.1, 1.1); } else { const air = [steps.feet[0].up, steps.feet[1].up]; for (const g of steps.feet) { g.up = false; g.hy = ground.floor(g.hx, g.hz, floor + 0.5); } const keep = steps.count, al = steps.alarm; for (let i = 0; i < 2; i++) { const g = steps.feet[i]; g.x = g.sx; g.z = g.sz; g.y = ground.floor(g.sx, g.sz, floor + 0.5); g.yaw = g.syaw; g.at = 1; g.planted = true; } steps.count = keep; steps.alarm = al; if (this.caught > 0 && air[0] !== air[1]) steps.lands(air[0] ? 0 : 1, (cv[0] - F[0]) * 0.16, (cv[2] - F[2]) * 0.16, this.yaw, ground, floor); } }
    let fx: number, fz: number; const keen = clamp(this.life * 1.2);
    rotate(t3, 0, pose.q, 0, 0, 0, -1); const shown = Math.atan2(-t3[0], -t3[2]);
    // The game thinks that he walks where he is only pushed, and turns him that way. He goes on looking where he looked, and turns on a foot that is off the ground.
    { const keeps = !gait && !this.dying && this.moves && this.quiet < 1.6 && truth.aims < 0.5, off = wrap(shown - this.faced), to = keeps ? -off * (1 - smooth(1.1, 1.6, this.quiet)) : 0, most = h * (gait ? 6 : steps.moving ? WHIRL : STANDS), had = this.swung, now = wrap(shown + had - this.faced); void now; this.swung = clamp(to, had - most - Math.abs(this.turnedBy(shown)), had + most + Math.abs(this.turnedBy(shown))); this.shown = shown; }
    const spin = this.dying ? this.twist * smooth(0.05, 0.85, this.doom) : this.swung, yawT = shown + spin; this.yaw = yawT;
    if (gait) {
      // Walking or running: everything is measured against the body the animation has. A foot that comes down comes down where it is needed.
      const x = com[0] - tcom[0], z = com[2] - tcom[2], vx = cv[0] - tv[0], vz = cv[2] - tv[2], cx = x + vx / W, cz = z + vz / W; let ax = 0, az = 0, n = 0;
      for (let i = 0; i < 2; i++) { const g = steps.feet[i], c = this.carry[i], o = steps.feet[1 - i]; if (g.up) this.loose[i] = 0; else { const far = Math.hypot(g.hx + c[0] - this.p[0], g.hz + c[1] - this.p[2]), off = Math.hypot(c[0], c[1]); if (this.loose[i]) this.loose[i] = off > 0.13 ? this.loose[i] + h : 0; else if (off > 0.2 && far > FAR * this.size && !this.loose[1 - i] && (!o.up || far > (FAR + 0.2) * this.size)) this.loose[i] = h; } const loose = this.loose[i]; if (g.up || loose > 0) { const k = 1 - Math.exp(-h * 13 * smooth(0, 0.2, this.quiet) * (loose > 0 ? smooth(0, 0.12, loose) : 1)); let gx = cx * 1.25, gz = cz * 1.25; const l = Math.hypot(gx, gz); if (l > 0.42) { gx *= 0.42 / l; gz *= 0.42 / l; } c[0] += (gx - c[0]) * k; c[1] += (gz - c[1]) * k; } else { ax += c[0]; az += c[1]; n++; } g.sx = g.hx + c[0]; g.sz = g.hz + c[1]; g.sy = g.hy + (loose > 0 ? 0.14 * Math.min(1, Math.hypot(c[0], c[1]) * 4 - 0.5) * smooth(0, 0.05, loose) : 0); if (g.bad > 0.04) { const on = Math.min(1, g.bad * 1.6) * smooth(0, 0.3, this.quiet), k = 0.42 * on, under = ground.floor(g.sx, g.sz, floor + 0.5); g.sx += (com[0] - g.sx) * k; g.sz += (com[2] - g.sz) * k; g.sy = under + (g.sy - under) * (1 - 0.75 * on); } g.syaw = g.hyaw; g.x = g.sx; g.z = g.sz; g.heel = 0; }
      let px = cx * 1.6, pz = cz * 1.6; if (n) { ax /= n; az /= n; const dx = px - ax, dz = pz - az, l = Math.hypot(dx, dz), e = 0.1; if (l > e) { px = ax + dx * e / l; pz = az + dz * e / l; } } else { px = x; pz = z; }
      // Every stride swings his speed, and feet that only answer at the next one keep a push alive for ever. The whole stride takes it out of him, more as he recovers.
      const calm = 1.5 + 4.5 * smooth(0.3, 1.1, this.quiet);
      fx = M * (ta[0] + W * W * (x - px) - calm * (vx + 1.4 * x)); fz = M * (ta[2] + W * W * (z - pz) - calm * (vz + 1.4 * z)); steps.out = Math.max(0, Math.hypot(cx, cz) - 0.1); steps.alarm += (Math.min(1, steps.out * 2.4) - steps.alarm) * Math.min(1, h * 8);
    } else {
      // The pose he is in is one he can stand in, even with his weight a little beside the line between his feet: that much is taken off, and given back below.
      const [l, r] = steps.feet, wx = r.hx - l.hx, wz = r.hz - l.hz, u = clamp(((tcom[0] - l.hx) * wx + (tcom[2] - l.hz) * wz) / (wx * wx + wz * wz || 1e-6)); let bx = tcom[0] - l.hx - wx * u, bz = tcom[2] - l.hz - wz * u; const b = Math.hypot(bx, bz), k = slow < 0.25 && !l.up && !r.up ? Math.min(1, 0.12 / (b || 1)) : 0; bx = this.bias[0] = ease(this.bias[0], bx * k, 5, h); bz = this.bias[1] = ease(this.bias[1], bz * k, 5, h);
      const rests = this.quiet + (this.moves && this.caught < AFTER ? SOONER : 0); steps.patience = 0.06 * smooth(0.7, 1.5, rests); // Caught by the game he comes to rest after half of the way that his speed would take him in the time that is left (reel in shared/gait.ts), and there his feet have to be.
      const ends = this.caught > 0 ? clamp(Math.max(0, this.caught - AFTER) * W * 0.5) : 1, sx = (tv[0] - F[0]) * ends, sz = (tv[2] - F[2]) * ends; steps.within = this.moves && this.stood && this.quiet < 1.6 && !this.dying ? WITHIN : 9; steps.step(h, W, com[0] - bx, com[2] - bz, cv[0] - tv[0] + sx, cv[2] - tv[2] + sz, tcom[0] - bx, tcom[2] - bz, sx, sz, yawT, floor, keen, ground, this.dying ? 0.12 : 0, this.dying ? 0.42 + 0.4 * smooth(0, 0.6, this.doom) : 9, truth); steps.px += bx; steps.pz += bz;
      if (steps.tripped) this.say('trips');
      // Hips and arms take out what the feet leave over, the more the longer it lasts; without it small steps answer each other for ever.
      const calm = truth.acts ? Math.max(4 * smooth(0.6, 1.5, rests), this.caught > 0 ? HOLDS * smooth(0.08, 0.25, this.quiet) : 0) : 0;
      const over = truth.acts ? 17 * smooth(0.9, 1.8, rests) : 0; fx = M * (W * W * (com[0] - steps.px) - calm * (cv[0] - tv[0]) - over * (com[0] - tcom[0])); fz = M * (W * W * (com[2] - steps.pz) - calm * (cv[2] - tv[2]) - over * (com[2] - tcom[2]));
      // He has lost, but does not know it yet: he runs after his own weight, in a bend that is never the same, slower and slower, and every step comes a little too short.
      if (this.dying) { const l = Math.hypot(this.push[0], this.push[1]) || 1, a = this.bent * smooth(0, 0.45, this.doom), c = Math.cos(a), s = Math.sin(a), go = this.pace * (0.8 + 0.5 * smooth(0, 0.6, this.doom)) * (1 - 0.75 * smooth(0.62, 0.95, this.doom)), k = smooth(0, 0.12, this.lost), X = M * 7 * ((this.push[0] * c + this.push[1] * s) / l * go - cv[0] + F[0]), Z = M * 7 * ((this.push[1] * c - this.push[0] * s) / l * go - cv[2] + F[2]); fx = fx * 0.2 + (X - fx * 0.2) * k; fz = fz * 0.2 + (Z - fz * 0.2) * k; }
    }
    if (this.count) for (const g of steps.feet) this.clear(g);
    // A foot can only push as hard as the ground holds it. On ice it goes away under him instead.
    const mu = ground.grip(com[0], com[2]), most = M * G * mu * 1.05, l = Math.hypot(fx, fz); if (l > most) { const k = most / l; if (mu < 0.5) for (let i = 0; i < 2; i++) { const g = steps.feet[i]; if (!g.planted) continue; const s = clamp((l - most) / M, 0, 7) * h * 0.32; g.x -= fx / l * s; g.z -= fz / l * s; g.sx = g.x; g.sz = g.z; } fx *= k; fz *= k; }
    // Never far from where the game has him: soft from 12 cm on, a wall at TRUTH.
    let dx = com[0] - tcom[0], dz = com[2] - tcom[2]; const d = this.off = Math.hypot(dx, dz);
    const span = this.most = TRUTH + (AIMED - TRUTH) * clamp(truth.aims), soft = span * 0.48; if (truth.acts || !truth.falls) { if (d > soft) { dx /= d; dz /= d; const out = Math.max(0, (cv[0] - tv[0]) * dx + (cv[2] - tv[2]) * dz), k = M * (95 * (TRUTH / span) * (d - soft) + 11 * (TRUTH / span) * out * smooth(span * 0.4, span, d)); fx -= dx * k; fz -= dz * k; } } else if (truth.led) this.follows(h, truth); else if (!truth.dead && d > 0.7) { const k = M * 9 * (d - 0.7); fx -= dx / d * k; fz -= dz / d * k; }
    // He stands off a wall he ran into with his arms and one step. Where the game has him may go back faster than that, and he comes after.
    if (this.meets > 0 && !this.how && this.met.kind === 'wall') { const w = closest(this.met, com[0], com[1], com[2]), x = w.nx, z = w.nz, more = fx * x + fz * z - M * (LEAVES - cv[0] * x - cv[2] * z) / 0.05; if (more > 0) { fx -= x * more; fz -= z * more; } }
    // The hips push the trunk along, so half of it arrives there: otherwise it whips.
    const hip = this.dying ? 0.26 : 0.3; T.x = fx * hip; T.y = 0; T.z = fz * hip; this.force(P.pelvis, T, h); T.x = fx * (1 - hip); T.z = fz * (1 - hip); this.press(T, h);
    if ((this.dying || truth.falls) && !truth.dead && this.crossing <= 0) this.sinksBy(h, floor);

    // ---- height and turn of the hips
    const reach = (this.len[P.thighL] + this.len[P.calfL]) * 0.985; let high = pose.p[1], low = 0; const pel = this.p; high -= 0.03 * steps.alarm + 0.05 * this.fold + this.sprung;
    for (let i = 0; i < 2; i++) { const g = steps.feet[i], part = i ? P.thighR : P.thighL, b = this.bones.rest, o = (i ? J.thighR : J.thighL) * 3; rotate(t3, 0, this.q, 0, (b[o] - b[0]) * this.size, (b[o + 1] - b[1]) * this.size, (b[o + 2] - b[2]) * this.size); const gx = g.sx - pel[0] - t3[0], gz = g.sz - pel[2] - t3[2], flat = Math.hypot(gx, gz), o_ = steps.feet[1 - i], behind = o_.planted && Math.hypot(o_.sx - pel[0], o_.sz - pel[2]) < Math.hypot(g.sx - pel[0], g.sz - pel[2]), toe = g.at < 1 ? 0.3 : behind ? 0.075 : 0.075, r = reach + toe; void part; if (!gait && g.planted && behind) { const up = high - g.sy - this.ankle + t3[1], span = Math.sqrt(Math.max(0.04, r * r - up * up)); if (flat > span) { const k = Math.min(flat - span, (this.dying ? 5 : 2.4) * h) / flat; g.x = g.sx -= gx * k; g.z = g.sz -= gz * k; } }
      // Taken along faster than he can step, he drags the foot that stays behind: it never hangs in the air on a stretched leg.
      if (!this.dying && (gait ? !g.up : true)) { const X = g.sx - pel[0] - t3[0], Z = g.sz - pel[2] - t3[2], l = Math.hypot(X, Z), up = pel[1] + t3[1] - g.sy - this.ankle, R = reach + DRAGS, over = l - Math.sqrt(Math.max(0.04, R * R - up * up)); if (over > 0) { const dx = X / l * over, dz = Z / l * over; g.sx -= dx; g.sz -= dz; if (gait) { this.carry[i][0] -= dx; this.carry[i][1] -= dz; } if (g.planted) { g.x = g.sx; g.z = g.sz; } else { const u = g.at * g.at * (3 - 2 * g.at), k = 1 / Math.max(0.25, 1 - u); g.fx -= dx * k; g.fz -= dz * k; } } }
      if (!gait && g.planted) high = Math.min(high, g.sy + this.ankle - t3[1] + Math.sqrt(Math.max(0.09, r * r - flat * flat))); low += g.bad * (gait ? (g.up ? 0.01 : 0.12) : 0.07); }
    high -= low * (gait ? 0.6 : 1); high = high * (1 - this.kneel) + (floor + 0.50 * this.size) * this.kneel;
    let carries = (gait || steps.feet[0].planted || steps.feet[1].planted ? 1 : 0.8) * keen;
    // Legs that give in, a little at a time: he sinks, catches himself, sinks.
    if (this.dying) { const give = smooth(0.72, 1, this.doom), sag = 0.05 + 0.05 * Math.sin(this.lost * 9 + this.bent * 4); carries *= 1 - 0.6 * give; high -= sag * smooth(0.1, 0.5, this.doom) + 0.16 * give; }
    // The push arrives at his chest: the trunk goes with it at once and the hips come after. Then it works against the push, and only when he has lost does it go ahead of him again. Whoever aims keeps it quiet.
    const ps = Math.hypot(this.push[0], this.push[1]), early = (1 - smooth(0.2, 0.62, this.quiet)) * smooth(0.12, 0.35, Math.max(this.quiet, this.pushed)) * (1 - 0.8 * clamp(truth.aims)), ahead = ps > 0.2 ? -(this.push[0] * Math.sin(yawT) + this.push[1] * Math.cos(yawT)) / ps : 0, back = ps > 0.2 ? -Math.min(0.42, 0.13 * ps) * (0.68 + 0.32 * ahead) * this.brace * early * (this.dying ? 1 : COUNTER) / ps : 0, along = ps > 0.6 && !this.dying ? Math.min(FOLDED, (this.meets > 0 ? 0 : GIVES_WAY) + YIELD * ps) * smooth(0, 0.04, Math.max(this.quiet, this.pushed)) * (1 - 0.6 * smooth(0.5, 1, this.pushed)) * (1 - smooth(0.18, 0.5, this.quiet)) * (1 - 0.8 * clamp(truth.aims)) * (1 - this.brink) / ps : 0, go = (gait ? 0.25 : 0.05) * (1 - early) + 0.11 * smooth(0.45, 0.9, this.doom), roll = this.dying ? 0.16 * Math.sin(this.lost * 6.5 + this.bent * 5) * smooth(0.1, 0.4, this.doom) : 0;
    // At an edge he throws his arms up and his trunk back, away from it.
    { let to = 0; if (this.quiet < 1.3 && ps > 0.6 && !this.dying) { const ex = com[0] + this.push[0] / ps * 0.5, ez = com[2] + this.push[1] / ps * 0.5; if (floor - ground.floor(ex, ez, floor + 0.4) > 0.8) to = smooth(0.5, 1.6, ps) * (1 - smooth(0.7, 1.3, this.quiet)) * (1 - clamp(truth.aims * 1.5)); } this.brink = ease(this.brink, to, to > this.brink ? 11 : 3, h); }
    const lx = clamp((cv[0] - tv[0]) * go + this.push[0] * (back + along) + this.push[1] / (ps || 1) * roll - this.push[0] / (ps || 1) * 0.3 * this.brink, -0.55, 0.55), lz = clamp((cv[2] - tv[2]) * go + this.push[1] * (back + along) - this.push[0] / (ps || 1) * roll - this.push[1] / (ps || 1) * 0.3 * this.brink, -0.55, 0.55); this.lean[0] = ease(this.lean[0], lx, along > 0 ? 16 : 9, h); this.lean[1] = ease(this.lean[1], lz, along > 0 ? 16 : 9, h);
    // Lean along the way he goes, bend over a wound: about the axis to his right.
    this.tip(q1, this.lean[0], this.lean[1]); const rx = Math.cos(yawT), rz = -Math.sin(yawT), bow = -(gait ? 0.16 : 0.42) * this.fold, side = (steps.feet[0].bad - steps.feet[1].bad) * 0.22; const s = Math.sin(bow / 2); q2[0] = rx * s; q2[1] = 0; q2[2] = rz * s; q2[3] = Math.cos(bow / 2); qmul(q1, 0, q1, 0, q2, 0); if (Math.abs(side) > 0.01) { q2[0] = -Math.sin(yawT) * Math.sin(side / 2); q2[1] = 0; q2[2] = -Math.cos(yawT) * Math.sin(side / 2); q2[3] = Math.cos(side / 2); qmul(q1, 0, q2, 0, q1, 0); } if (spin) { qturnY(q2, spin); qmul(q1, 0, q1, 0, q2, 0); } qmul(this.goal, 0, q1, 0, pose.q, 0);
    // Wedged between people he would be squeezed upwards, off his feet. While he stands he goes no higher than his legs reach.
    { const over = pel[1] - high - 0.05; if (over > 0 && !this.dying) for (let i = 0; i < UPPER; i++) { const b = this.parts[i]; b.translation(T); T.y -= Math.min(0.05, over); b.setTranslation(T, true); b.linvel(T); if (T.y > 0) { T.y = 0; b.setLinvel(T, true); } } }
    if (this.dying) high = Math.max(high, floor + 0.47 * this.size); T.x = pel[0]; T.y = high; T.z = pel[2]; this.frame.setTranslation(T, true); Q.x = this.goal[0]; Q.y = this.goal[1]; Q.z = this.goal[2]; Q.w = this.goal[3]; LEVEL.y = Math.sin(yawT / 2); LEVEL.w = Math.cos(yawT / 2); this.frame.setRotation(LEVEL, true); // turned with him: an angle near half a circle has no springs
    this.carryTrunk(h); this.pull(carries, clamp(keen * (this.dying ? 1 - 0.5 * smooth(0.65, 1, this.doom) : 1)));
    // ---- is he gone?
    // A car takes the feet away from under him at once: nobody goes on standing where it drives.
    // The game never lets it into him, so he is told of it (`rams`) and does not wait until it touches him.
    if (truth.falls) { const n = this.struck(), t = n >= 0 ? this.things[n] : this.ram.on ? this.ram : null; this.ram.on = false; if (t) { this.say('hit by the car'); this.takenBy(t); return; } }
    if (truth.falls && this.quiet > 0.08 && this.trips(floor, cv[0], cv[2])) return;
    const height = pel[1] - floor; rotate(t3, 0, this.q, 4, 0, 1, 0);
    if (truth.falls) { const why = this.doom >= 1 ? 'spent' : height < 0.4 * this.pelvisUp ? 'hips low' : t3[1] < 0.1 ? 'trunk level' : Math.min(Math.hypot(com[0] - steps.feet[0].sx, com[2] - steps.feet[0].sz), Math.hypot(com[0] - steps.feet[1].sx, com[2] - steps.feet[1].sz)) > 0.72 * this.size ? 'too far out' : steps.tripped && steps.out > 0.3 && this.doom > 0.25 ? 'tripped' : ''; if (why) { this.say(why); this.fall(); return; } }
    // ---- done?
    // The longer it has been quiet the less it takes to give him back to the animation.
    const late = smooth(1.5, 2.6, this.quiet);
    const calm = !this.dying && truth.acts && !this.kneels && this.quiet > 0.7 && this.oncoming() < 0 && d < (gait ? 0.08 + 0.14 * late : 0.05 + 0.1 * late) && steps.alarm < (gait ? 0.12 + 0.4 * late : 0.06 + 0.18 * late) && Math.hypot(cv[0] - tv[0], cv[2] - tv[2]) < (gait ? 0.55 + 0.6 * late : 0.2) && (gait ? this.carried() < 0.08 + 0.04 * late + 0.25 * smooth(3, 3.6, this.quiet) : steps.home) && this.woundFor < 0.3 && this.fold < 0.1 && Math.max(steps.feet[0].bad, steps.feet[1].bad) < (gait ? 0.12 : 0.6);
    // Somebody who was really shaken does not snap back: he breathes, rests a hand on his thigh and looks where it came from. Aiming or walking off ends it at once.
    if (calm && !gait && this.shaken > 1.7 && truth.aims < 0.2) { this.breath += h; if (this.breath < (this.shaken > 2.2 ? 1.45 : 1.1)) { this.folds = Math.max(this.folds, 0.07 * smooth(0, 0.3, this.breath) * (1 - smooth(0.9, 1.3, this.breath))); this.weight = 1; return; } }
    if (calm) { this.weight -= h / (this.breath > 0 ? 0.5 : 0.35); if (this.weight <= 0) { this.say('calm'); this.end(); } } else this.weight = Math.min(1, this.weight + h / 0.2);
  }

  /** The frame's springs: height, and the three turns towards goal[0]. */
  private pull(carries: number, turns: number) {
    const R = raw(this.drive), n = this.drive.handle, M = this.moved(), k = this.mass / 80; q0[0] = q0[2] = 0; q0[1] = LEVEL.y; q0[3] = LEVEL.w; qinvmul(q2, 0, q0, 0, this.goal, 0); const w = q2[3] < 0 ? -1 : 1;
    // Weight is carried by a force and only corrected by the spring.
    // It goes with the floor: braked against the room he stood a hand too low on a truck that drives uphill.
    R.jointConfigureMotor(n, 1, 0, this.floorV[1], 5200 * k * carries, 620 * k * carries); R.jointSetMotorMaxForce(n, 1, M * G * 1.5 * carries); T.x = 0; T.y = M * G * carries * 0.96; T.z = 0; this.force(P.pelvis, T, this.h);
    for (let a = 0; a < 3; a++) { R.jointConfigureMotorPosition(n, 3 + a, 2 * Math.asin(clamp(q2[a] * w, -1, 1)), 900 * k * turns, 95 * k * turns); R.jointSetMotorMaxForce(n, 3 + a, 330 * k * turns); }
  }
  /** The back carries the trunk, the arms and the head as they hang now, and the neck the head: springs alone would let somebody who stoops sink ever deeper. As much as is left in him.
   *  1.9 and 1.4 are measured, not derived: with 1 he hung 15 to 20 degrees too low in every pose and at every weight, with 3 as much too high. */
  private carryTrunk(h: number) {
    const { p, mid } = this, k = this.mass / 80 * G; let x = 0, z = 0, hx = 0, hz = 0;
    for (let i = P.chest; i < UPPER; i++) { const m = MASS[i] * k; x += (mid[i * 3] - p[P.chest * 3]) * m; z += (mid[i * 3 + 2] - p[P.chest * 3 + 2]) * m; } { const m = MASS[P.head] * k; hx = (mid[P.head * 3] - p[P.head * 3]) * m; hz = (mid[P.head * 3 + 2] - p[P.head * 3 + 2]) * m; }
    const back = 1.9 * this.power[P.chest] * Math.min(1, this.life) * (1 - 0.6 * smooth(0.55, 1, this.dying ? this.doom : 0)) * h, neck = 1.4 * this.power[P.head] * this.life * h;
    // Weight times lever: about the axis across the way he hangs over.
    this.turn(P.chest, -z * back + hz * neck, x * back - hx * neck); this.turn(P.pelvis, z * back, -x * back); this.turn(P.head, -hz * neck, hx * neck);
  }
  private turn(i: number, x: number, z: number) { I.x = x; I.y = 0; I.z = z; this.parts[i].applyTorqueImpulse(I, true); }
  private h = 1 / 60;
  private force(i: number, F: V3, h: number) { this.h = h; I.x = F.x * h; I.y = F.y * h; I.z = F.z * h; this.parts[i].applyImpulse(I, true); }
  /** On the chest, at its weight. */
  private press(F: V3, h: number) { I.x = F.x * h; I.y = F.y * h; I.z = F.z * h; this.parts[P.chest].worldCom(C); this.parts[P.chest].applyImpulseAtPoint(I, C, true); }
  /** A small turn that leans the upright towards x and z. */
  private tip(o: Float32Array, x: number, z: number) { const l = Math.hypot(x, z); if (l < 1e-4) { o[0] = o[1] = o[2] = 0; o[3] = 1; return; } const s = Math.sin(l / 2) / l; o[0] = z * s; o[1] = 0; o[2] = -x * s; o[3] = Math.cos(l / 2); }

  private shown = 0; /** How far the animation has turned his hips since the last picture. */ private turnedBy(now: number) { return this.time > this.h * 1.5 ? wrap(now - this.shown) : 0; }
  private earth: Ground | null = null;
  /** Legs become bodies, with the speed they had in the picture. */
  fall(lies?: Pose) {
    if (this.state !== 'up') return; this.down = this.rammed = this.hung = this.folds_ = this.kneeling = 0; this.say(`falls after ${this.steps.count} steps`); this.show(null); this.drawn.p.set(this.out.p); this.drawn.q.set(this.out.q); if (this.easing < 0.99) this.swings = 0; if (lies) { this.out.p.set(lies.p); this.out.q.set(lies.q); } else { const o = this.out.p, x = this.p[0] - o[0], y = this.p[1] - o[1], z = this.p[2] - o[2]; for (let i = 0; i < BONES * 3; i += 3) { o[i] += x; o[i + 1] += y; o[i + 2] += z; } } /* his legs hang on his hips, wherever he is drawn */ this.state = 'down'; this.legs = true; // legs that lie or kneel are where they were drawn, not under him
    const v = this.parts[0].linvel(), before = this.first; if (this.flung && this.time < 0.02 && this.inv0 && !lies) for (let i = UPPER; i < PARTS; i++) this.place(i, this.prev, before, this.inv0); /* thrown out of a run: his legs go on as they were going, from the last picture that was drawn, like his hips. In `out` they have swung on by one already: they began beside the hips and twice as fast, and the shoe he stood on whipped away */ else { before.p.set(this.out.p); before.q.set(this.out.q); for (let i = UPPER; i < PARTS; i++) { this.place(i, this.out, before, 0); T.x = v.x * 0.75; T.y = Math.min(0, v.y); T.z = v.z * 0.75; this.parts[i].setLinvel(T, true); } }
    this.hinged(P.calfL, this.out); this.hinged(P.calfR, this.out);
    // Knees and toes that are a little inside of the ground come out of it now, all of him together: the engine would throw him up.
    this.read(PARTS); let deep = 0; for (const i of [P.calfL, P.calfR, P.footL, P.footR]) deep = Math.max(deep, (i === P.calfL || i === P.calfR ? 0.07 : 0.05) * this.size - (this.p[i * 3 + 1] - (this.earth?.floor(this.p[i * 3], this.p[i * 3 + 2], this.p[i * 3 + 1] + 0.3) ?? -1e9))); if (deep > 0) for (const b of this.parts) { b.translation(T); T.y += Math.min(deep, 0.12); b.setTranslation(T, true); }
    // The same for whatever stands beside him: a knee or a foot that he has under a bumper would be thrown out of it, and he with it. Sideways, never up.
    for (let turn = 0; turn < 3; turn++) { this.read(PARTS); let most = 0, mx = 0, mz = 0; for (let n = 0; n < this.count; n++) { const t = this.things[n]; for (let i = 0; i < PARTS; i++) for (let e = 0; e < 2; e++) { const o = i * 3; let x = this.p[o], y = this.p[o + 1], z = this.p[o + 2]; if (e) { if (i < P.armL) continue; const l = this.len[i], d = this.dirs; rotate(t3, 0, this.q, i * 4, d[o] * l, d[o + 1] * l, d[o + 2] * l); x += t3[0]; y += t3[1]; z += t3[2]; } if (Math.abs(y - t.y) > t.hy) continue; const far = this.beyond(t, x, y, z); /* a hand or a foot between the bars of a railing takes nobody through it, but a wall has none */ if (far > 0 && i >= 3 && t.kind !== 'wall') continue; const w = closest(t, x, y, z), deep = (i < 3 ? 0.13 : 0.075) * this.size + (far > 0 ? far : -w.d); if (deep > most) { most = deep; mx = far > 0 ? -this.side[0] : w.nx; mz = far > 0 ? -this.side[1] : w.nz; } } } if (most < 0.005) break; most = Math.min(most, 0.35); for (const b of this.parts) { b.translation(T); T.x += mx * most; T.z += mz * most; b.setTranslation(T, true); b.linvel(T); const into = T.x * mx + T.z * mz; if (into < 0) { T.x -= mx * into; T.z -= mz * into; b.setLinvel(T, true); } } }
    // Nobody stays sitting on his heels when he is done: the last of his way tips him over, and a little to one side.
    { const l = Math.hypot(this.push[0], this.push[1]) || 1, a = this.bent * 1.3, c = Math.cos(a), s = Math.sin(a), m = (MASS[P.chest] + MASS[P.head]) * this.mass / 80 * (this.limps ? 0.2 : 1.1); T.x = (this.push[0] * c + this.push[1] * s) / l * m; T.y = 0; T.z = (this.push[1] * c - this.push[0] * s) / l * m; this.parts[P.chest].applyImpulse(T, true); }
    this.mark(); if (this.limps) this.crumples(); else if (this.flung && !this.crossing) { this.hold(); this.flies(this.reach); this.guided(); this.taken = 0; this.slowly(); } this.burden(false);
    // The frame lets go of him by its springs, not only by being switched off: a body that is used again and falls in its first picture has the joint woken by his hips, and he would hang on a frame that is gone.
    this.hips(true); this.frame.setEnabled(false); this.pull(0, 0); this.read(PARTS); this.loosen(UPPER, PARTS); this.touch(true);
  }
  /** Metres a point is behind the near face of a railing that he is not let over, or of a wall, or 0: only of a thin one, out of a thick one he gets by its nearest side; the way over it goes into `side`.
   * Until 1 January 2027 a thin wall counted as a thick one: whoever was shot with his fists in a partition was freed of it to the far side, all of him, 1.5 m in a quarter of a second. */
  private beyond(t: Thing, x: number, y: number, z: number) {
    if (t.kind !== 'rail' && t.kind !== 'wall' || this.crossing > 0) return 0; const { tcom, side } = this, w = closest(t, tcom[0], y, tcom[2]); if (w.d <= 0) return 0;
    const c = Math.cos(t.yaw), s = Math.sin(t.yaw), half = Math.abs(w.nx * c - w.nz * s) * t.hx + Math.abs(w.nx * s + w.nz * c) * t.hz, past = t.kind === 'wall' && Math.abs((x - t.x) * w.nz - (z - t.z) * w.nx) > Math.abs(w.nx * c - w.nz * s) * t.hz + Math.abs(w.nx * s + w.nz * c) * t.hx /* round the end of it */, out = (x - w.x) * w.nx + (z - w.z) * w.nz; side[0] = -w.nx; side[1] = -w.nz;
    return past || half > (t.kind === 'wall' ? THICK : THIN) || out > 0 || out < -0.6 || Math.abs((x - w.x) * w.nz - (z - w.z) * w.nx) > 1.5 ? 0 : -out;
  }
  private readonly side = f(2);
  /** For whoever looks for the reason why he does not calm down. */
  why() { const s = this.steps; return `${this.state} quiet ${this.quiet.toFixed(2)} off ${this.off.toFixed(3)} alarm ${s.alarm.toFixed(2)} speed ${Math.hypot(this.cv[0] - this.tv[0], this.cv[2] - this.tv[2]).toFixed(2)} home ${s.home} feet ${s.feet.map((f) => `${(f.sx - f.hx).toFixed(2)},${(f.sz - f.hz).toFixed(2)}${f.at < 1 ? '^' : ''}`).join(' ')} wound ${this.woundFor.toFixed(1)} fold ${this.fold.toFixed(2)} breath ${this.breath.toFixed(2)} weight ${this.weight.toFixed(2)} gait ${this.gait}`; }
  /** Straight down without a word, for somebody who is lying when he comes into view. */
  collapse(pose: Pose) { this.begin(pose); this.fall(pose); }
  /** The car that is at his legs right now, faster than a man runs into something, or -1. */
  private struck() { for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind !== 'car') continue; const w = closest(t, this.p[0], Math.min(this.p[1], t.y + t.hy), this.p[2]); if (w.d < 0.24 && t.vx * w.nx + t.vz * w.nz > 2.5) return n; } return -1; }
  /** Over the edge of a low wall at height `top`: it stops his shins, his hips and what is above them go on, and he turns about it. `way` is over the wall. */
  /** His hips are beyond the wall: seconds in which his legs come after them, over its top. Then it lets go of whatever is still on it, or he would stand there on his head with his shins on the wall. */
  private trails = 0; private readonly over_ = f(3);
  private follow_(h: number) {
    const way = this.across, { p, v } = this; let left = 0; this.trails = Math.max(0, this.trails - h);
    for (const i of [P.thighL, P.thighR, P.calfL, P.calfR, P.footL, P.footR]) {
      const at = p[i * 3] * way[0] + p[i * 3 + 2] * way[1] - way[2]; if (at > 0.05 || p[i * 3 + 1] < this.edge - 0.35) continue;
      left++; const m = MASS[i] * this.mass / 80, go = clamp((2.6 - v[i * 3] * way[0] - v[i * 3 + 2] * way[1]) * 18, 0, 45), up = clamp((this.edge + 0.14 - p[i * 3 + 1]) * 150 - v[i * 3 + 1] * 14 + G, 0, 45);
      T.x = way[0] * go * m; T.y = up * m; T.z = way[1] * go * m; this.force(i, T, h);
    }
    if (!left) { this.trails = 0; return; }
    if (!this.trails) { this.over_[2] = 1; this.say('the wall lets him go'); }
  }
  /** A low wall in his way: he goes over it, hands and belly first. On his feet he runs into it; thrown, it counts only where the game takes him beyond it, at this speed. */
  private trips(floor: number, vx: number, vz: number) {
    const pel = this.p;
    for (let n = 0; n < this.count; n++) {
      const t = this.things[n], top = t.y + t.hy - floor; if (t.kind === 'man' || t.kind === 'car' || top < 0.3 || top > 1.15) continue;
      const w = closest(t, pel[0], floor + top * 0.8, pel[2]), c = Math.cos(t.yaw), s = Math.sin(t.yaw), half = Math.abs(w.nx * c - w.nz * s) * t.hx + Math.abs(w.nx * s + w.nz * c) * t.hz, v = -(vx * w.nx + vz * w.nz);
      if (half > 0.32 /* a bonnet or a table is no wall: he lands on it */ || w.d >= 0.2 || v <= 0.5) continue;
      this.say('goes over the ' + t.kind); this.across[0] = this.way[0] = -w.nx; this.across[1] = this.way[1] = -w.nz; this.across[2] = -w.nx * w.x - w.nz * w.z + half * 2; this.thick = half * 2; this.over_[0] = t.x; this.over_[1] = t.z; this.over_[2] = 0; this.trails = 0;
      this.fall(); this.tipped(Math.min(4, v), floor + top); this.steep = 1; return true;
    }
    return false;
  }
  private tipped(v: number, top: number) { const { way } = this; for (let i = 0; i < PARTS; i++) { const b = this.parts[i], c = b.worldCom(), k = clamp((c.y - top) / 0.55, -1.2, 1), on = k > 0 ? v * (0.7 + 0.5 * k) : v * 0.5 * k; b.linvel(T); const had = T.x * way[0] + T.z * way[1]; T.x += way[0] * (on - had); T.z += way[1] * (on - had); T.y = i === P.chest || i === P.head ? 0.2 : i === P.pelvis || i === P.thighL || i === P.thighR ? 1.5 : 0.9; b.setLinvel(T, true); } this.hop = Math.max(this.hop, 1.2); this.edge = top; this.crossing = 0.9; this.hung = 1.6; }
  /** The leg whose knee comes up while he flies: the one that was struck, or the one the foot of which was not caught behind him; -1: either. */ private leads = -1;
  private takenBy(t: { vx: number; vz: number }) { this.fall(); this.hold(); this.swept(t); this.guided(); this.taken = 0; this.slowly(); }
  /** Whoever flies flat, slides or rolls when he is thrown has nothing to stand on and nothing to fight for: he goes on from there as he lies. */
  topples() { if (this.state !== 'up') return; rotate(t3, 0, this.q, 0, 0, 1, 0); if (t3[1] > 0.55 && this.p[1] - (this.earth?.floor(this.p[0], this.p[2], this.p[1] + 0.3) ?? this.p[1] - 1) > 0.5 * this.pelvisUp) return; if (this.ram.on) { this.ram.on = false; this.takenBy(this.ram); } else this.fall(); }
  /** What it does to him: it takes his legs away from under him, and he turns about his own middle, his head towards the car, a little about his long axis too. One turn of all of him, so nothing is torn. */
  private swept(t: { vx: number; vz: number }) {
    this.rammed = RAMMED; const l = Math.hypot(t.vx, t.vz) || 1, x = t.vx / l, z = t.vz / l, up = clamp(l * 0.12, 0.7, 1.6), turn = clamp(l * 0.38, 1.8, 4.2) * (0.9 + 0.25 * this.dice()), go = Math.min(l, 9) * 0.6, fast = this.quick = l > FAST, d1 = this.dice() - 0.5, W0 = -z * turn, W2 = x * turn; this.read(PARTS); this.centre(null, this.com, true); const c = this.com;
    // Hit from the side he turns his front to the bonnet; from before or behind either way. `with_`: 1 the car comes from behind him, -1 from before him.
    rotate(t3, 0, this.q, 0, 0, 0, -1); const fl = Math.hypot(t3[0], t3[2]) || 1, with_ = (t3[0] * x + t3[2] * z) / fl, across = (t3[0] * z - t3[2] * x) / fl, W1 = (Math.abs(across) > 0.4 ? Math.sign(across) : Math.sign(d1 || 1)) * (fast ? 2.2 + 1.6 * Math.abs(d1) : 1.6 + 1.8 * Math.abs(d1));
    // The car takes the leg on its side first. Hips and knees give at once, the trunk lies down over the bonnet: each part turns by itself, from the joint that carries it, so nothing is torn.
    // From behind his hips cannot fold that way: only his knees give, and his back arches a little.
    // From before or behind it takes the leg that is already in front, so his legs do not change places like those of a runner.
    const near = across > 0 ? 1 : 0, L = P.calfL * 3, R = P.calfR * 3, step = ((this.p[L] - this.p[R]) * t3[0] + (this.p[L + 2] - this.p[R + 2]) * t3[2]) / fl; this.leads = Math.abs(across) > 0.3 ? near : Math.abs(step) > 0.04 ? (step > 0 ? 0 : 1) : this.down1; const fold = GIVES * (1 - Math.max(0, with_)) * (fast ? 0.6 : 1), { p, q } = this, W = this.spins, V = this.speeds_;
    for (let i = 0; i < PARTS; i++) {
      const o = i * 3, first = i >= UPPER && (i < P.thighR ? 0 : 1) !== this.leads ? 0.3 : 1, own = i === P.thighL || i === P.thighR ? fold * first : i === P.calfL || i === P.calfR ? (fold - KNEES) * first : i === P.footL || i === P.footR ? (fold - KNEES) * first : i ? -fold * 0.45 + Math.max(0, with_) * 1.2 : 0; rotate(t3, 0, q, 0, own, 0, 0); W[o] = W0 + t3[0]; W[o + 1] = W1 + t3[1]; W[o + 2] = W2 + t3[2];
      if (!i) { const rx = p[0] - c[0], ry = p[1] - c[1], rz = p[2] - c[2]; V[0] = x * go + W1 * rz - W2 * ry; V[1] = up + W2 * rx - W0 * rz; V[2] = z * go + W0 * ry - W1 * rx; }
      else { const u = PARENT[i] * 3, rx = p[o] - p[u], ry = p[o + 1] - p[u + 1], rz = p[o + 2] - p[u + 2]; V[o] = V[u] + W[u + 1] * rz - W[u + 2] * ry; V[o + 1] = V[u + 1] + W[u + 2] * rx - W[u] * rz; V[o + 2] = V[u + 2] + W[u] * ry - W[u + 1] * rx; }
      const b = this.parts[i], m = b.worldCom(), rx = m.x - p[o], ry = m.y - p[o + 1], rz = m.z - p[o + 2]; T.x = V[o] + W[o + 1] * rz - W[o + 2] * ry; T.y = V[o + 1] + W[o + 2] * rx - W[o] * rz; T.z = V[o + 2] + W[o] * ry - W[o + 1] * rx; b.setLinvel(T, true); T.x = W[o]; T.y = W[o + 1]; T.z = W[o + 2]; b.setAngvel(T, true);
    }
    // A fast car from before him takes that foot along under him: it stays behind, and the other leg is the one in front.
    if (fast && with_ < -0.7) this.leads = 1 - this.leads;
    this.folds_ = (1 - Math.max(0, with_)) * (fast ? 0.4 : 1); /* a fast one throws his legs up and rolls him on */ this.hop = Math.max(this.hop, up); if (fast) { this.tumbling = TUMBLES; this.turnedOver = this.rollsTo = 0; this.along[0] = x; this.along[1] = z; }
  }
  /** Seconds in which he still flies because a car has struck him. The game knows how far that takes him and on which side of the car he ends: he goes there with all of him, not with the car. */
  private readonly spins = f(PARTS * 3); private readonly speeds_ = f(PARTS * 3); /** 0 to 1: how far his hips fold while he is on the bonnet. */ private folds_ = 0;
  private rammed = 0; /** By a car so fast that it throws him over its roof. */ private quick = false; private readonly ram = { on: false, vx: 0, vz: 0 };
  /** The game says that a car has thrown him, metres per second. */
  rams(x: number, z: number) { if (this.state !== 'down') { this.ram.on = true; this.ram.vx = x; this.ram.vz = z; } }
  /** 0 to 1: how much of the pain shows. Whoever has lost his last health and waits for help first lies as he fell; then a knee comes up, a hand goes to his side, and one sees him breathe. */ private aches = 0;
  /** The leg he draws up, and the hand that goes to his side. */ private sore(i: number) { return i === (this.seed % 2 ? P.thighR : P.thighL) || i === (this.seed % 2 ? P.calfR : P.calfL) || i === (this.seed % 2 ? P.footR : P.footL); }
  /** 1 while he lies folded over the bonnet, gone half a second after the touch: he does not come down on his knees and stay there. */
  private bonnet() { return this.landed ? 0 : smooth(RAMMED - BOWS, RAMMED - BOWS + 0.25, this.rammed); }
  /** Half as high as the car is for him. Its box goes up to the roof, but what throws him is a bonnet: his trunk goes back over that. A bus is flat in front.
   * And it stays one as long as he lies on it: the box that grew to the roof under him left him lying in the air. */
  private nose(t: Thing) {
    if (t.kind !== 'car' || t.hy >= 0.95) return t.hy; const c = this.com, along = Math.abs((c[0] - t.x) * Math.sin(t.yaw) + (c[2] - t.z) * Math.cos(t.yaw));
    return this.rammed > 0 || this.state === 'down' && along > t.hz - HOOD ? Math.min(t.hy, BONNET / 2) : t.hy;
  }
  /** The game's fall has already gone past something that stands in his way here, a fence it flew over or a piece that was quicker: he does not hang on it and jump after it later. */
  private leaves(t: Thing) {
    const { com, tcom } = this, x = tcom[0] - com[0], z = tcom[2] - com[2], top = t.y + t.hy, c = Math.cos(t.yaw), s = Math.sin(t.yaw), u = (com[0] - t.x) * c - (com[2] - t.z) * s, w = (com[0] - t.x) * s + (com[2] - t.z) * c;
    if (com[1] > top + 0.35 || com[1] < t.y - t.hy - 0.9) return false; const inside = Math.abs(u) < t.hx && Math.abs(w) < t.hz; if (Math.hypot(x, z) < (inside ? 0.15 : BEHIND)) return false;
    // Does the straight way from him to where the game has him lead through it?
    const du = x * c - z * s, dw = x * s + z * c; let from = 0, to = 1; for (const [o, d, h] of [[u, du, t.hx], [w, dw, t.hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) return false; continue; } const a = (-h - o) / d, b = (h - o) / d; from = Math.max(from, Math.min(a, b)); to = Math.min(to, Math.max(a, b)); } return from < to;
  }
  /** This car would take him away from where the game has him, and the game has him beside it: it is past him already. */
  private past(t: Thing) { if (this.high && this.state === 'down') return true; if (this.over_[2] && this.state === 'down' && Math.abs(t.x - this.over_[0]) + Math.abs(t.z - this.over_[1]) < 0.05) return true; if (this.state === 'down' && this.guide?.led && !this.guide.dead && this.leaves(t)) return true; if (t.kind !== 'car' || this.state !== 'down') return false; const { com, tcom } = this, g = closest(t, tcom[0], Math.min(tcom[1], t.y + t.hy), tcom[2]).d; if (g < 0.12) return false; if (this.rammed > 0) return true; const w = closest(t, com[0], Math.min(com[1], t.y + t.hy), com[2]); return (tcom[0] - com[0]) * w.nx + (tcom[2] - com[2]) * w.nz < -0.3; }
  private flown(h: number) {
    this.rammed = Math.max(0, this.rammed - h); const { com, cv, tcom, tv } = this, k = smooth(0, 0.3, this.rammed), x = clamp((tv[0] + (tcom[0] - com[0]) * 7 - cv[0]) * 14, -70, 70) * k, z = clamp((tv[2] + (tcom[2] - com[2]) * 7 - cv[2]) * 14, -70, 70) * k;
    for (let i = 0; i < PARTS; i++) { const m = MASS[i] * this.mass / 80; T.x = x * m; T.y = 0; T.z = z * m; this.force(i, T, h); }
  }
  /** The boxes of the engine have no speed. Whatever of him a moving car reaches goes at least as fast as the car, and what is near its top edge goes over it. */
  private driven() { for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind !== 'car' || t.vx * t.vx + t.vz * t.vz < 1 || this.past(t)) continue; for (let i = 0; i < PARTS; i++) { const o = i * 3, x = this.p[o], y = this.p[o + 1], z = this.p[o + 2]; if (Math.abs(y - t.y) > t.hy + 0.05 || y > t.y - t.hy + this.nose(t) * 2) continue; const w = closest(t, x, y, z), v = t.vx * w.nx + t.vz * w.nz; if (v < 0.5 || w.d > 0.16) continue; const b = this.parts[i]; b.linvel(T); const less = v - T.x * w.nx - T.z * w.nz; if (less > 0) { T.x += w.nx * less; T.z += w.nz * less; } if (y > t.y + t.hy - 0.3) T.y = Math.max(T.y, 1.4); b.setLinvel(T, true); } } }

  /** The game has him beside this car, but a leg or an arm of his is still where the car is: he draws it to him, out by the side on which he lies. Not in the first moment, when he is on its bonnet. */
  private draws(h: number) {
    if (this.rammed > RAMMED - ON_IT) return;
    for (let n = 0; n < this.count; n++) {
      const t = this.things[n]; if (t.kind !== 'car') continue; const g = closest(t, this.tcom[0], t.y, this.tcom[2]), l = Math.hypot(g.nx, g.nz), v = Math.hypot(t.vx, t.vz); if (g.d < 0.05 || l < 0.5) continue;
      const x = g.nx / l, z = g.nz / l; if (v > 2 && Math.abs(t.vx * x + t.vz * z) > 0.5 * v) continue; // ahead of it nothing helps but the way the game throws him
      for (let i = 0; i < PARTS; i++) { const o = i * 3, y = this.p[o + 1]; if (y > t.y + t.hy) continue; const deep = -closest(t, this.p[o], y, this.p[o + 2]).d; if (deep < 0.02) continue; const b = this.parts[i]; b.linvel(T); const less = DRAWS - T.x * x - T.z * z; if (less <= 0) continue; const k = less * Math.min(1, h * 25); T.x += x * k; T.z += z * k; b.setLinvel(T, true); }
    }
  }
  /** Whoever lies does not lie against a horse: it steps over him or goes round him. */
  private noHorse() { for (let n = 0; n < this.count; n++) if (this.things[n].horse) { const last = --this.count, t = this.things[n]; this.things[n] = this.things[last]; this.things[last] = t; n--; } }
  /** He is rolling clear of a car. */ private clearing = false;
  /** A car stands here, or rolls slowly. */
  private byCar() { for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind === 'car' && t.vx * t.vx + t.vz * t.vz < 4) return true; } return false; }
  private beside() { for (let n = 0; n < this.count; n++) { const k = this.things[n].kind; if (k === 'wall' || k === 'rail') return true; } return false; }
  /** Falling, rolling, lying: he looks after his head and his hands, and then he moves less and less. */
  private lie(h: number, pose: Pose, truth: Truth, ground: Ground) {
    // Whoever falls while the body was only just taking over is all body from there on: what is left of the animation stands, and stood in the road up to its hips.
    if (this.weight < 1) this.weight = Math.min(1, this.weight + h / 0.15);
    this.down += h; const { p, com, cv } = this, floor = ground.floor(com[0], com[2], com[1] + 0.2); this.gate = this.gateAt(truth); this.floors(ground, floor);
    this.driven(); this.draws(h); if (this.rammed > 0) this.flown(h);
    if (!this.gate && truth.led && !truth.dead && this.crossing <= 0 && this.rammed <= 0) this.trips(floor, truth.vx, truth.vz);
    // What he falls against may stop him or turn him, but it throws nobody into the air: the engine does that to limbs which it finds inside of something. Where the game itself throws him upwards, he goes up as fast as that.
    { if (truth.led) this.hop = Math.max(this.hop, (truth.vy ?? 0) + 0.4 - 1.2); let car = 0; for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind === 'car') car = Math.max(car, Math.hypot(t.vx, t.vz) * 0.35); } /* one that drives takes him along, up on the bonnet */ const most = 1.2 + this.hop + car, over = cv[1] - most; this.hop = Math.max(0, this.hop - G * h); if (over > 0) { cv[1] = most; for (const b of this.parts) { b.linvel(T); T.y -= over; b.setLinvel(T, true); } } }

    for (let i = 0; i < PARTS; i++) { const y = this.bed(p[i * 3], p[i * 3 + 2]); if (p[i * 3 + 1] < y - 0.12) { const b = this.parts[i]; T.x = p[i * 3]; T.y = y + 0.06; T.z = p[i * 3 + 2]; b.setTranslation(T, true); b.linvel(T); T.x *= 0.5; T.y = 0; T.z *= 0.5; b.setLinvel(T, true); } }
    const limp = truth.dead || !!truth.spent; this.rolled(h);
    this.aches = truth.spent && !truth.dead && this.steep < 0.05 && !this.crossing ? smooth(ACHES, ACHES + 1.4, this.landed) : 0;
    if (this.aches > 0) { if (this.woundAt < 0 || this.woundFor <= 0) { const side = (this.seed + 1) % 2 ? 1 : -1; this.woundAt = P.pelvis; this.wound[0] = side * 0.03 * this.size; this.wound[1] = 0.14 * this.size; this.wound[2] = -0.155 * this.size; } this.woundFor = Math.max(this.woundFor, 1); }
    this.sided = truth.dead && !this.crossing && !this.hung && this.steep < 0.05 ? smooth(0.18, 0.3, Math.abs(p[P.armL * 3 + 1] - p[P.armR * 3 + 1]) / this.size) : 0;
    if (limp && this.landed > 0.15 && this.steep < 0.05) { const k = smooth(0.1, 0.55, this.landed); const late = smooth(0.6, 0.9, this.landed); for (let i = 0; i < PARTS; i++) { const b = this.parts[i], high = p[1] - floor > 0.24 * this.size || (truth.spent && p[P.head * 3 + 1] - p[1] > 0.17 * this.size) || this.sided > 0.2 ? 0.12 : 1, up = high < 1 ? high : this.aches > 0 && (this.sore(i) || i === P.chest || i >= P.armL && i <= P.foreR && this.hands[i >= P.armR ? 1 : 0].job === 'wound') ? 1 - 0.93 * this.aches : i >= P.armL && i <= P.foreR && p[i * 3 + 1] + this.v[i * 3 + 1] * 0.1 > floor + 0.16 ? 0.1 : 1; /* hips and arms that are still up have to come down */ b.setAngularDamping(0.6 + (14 * k + 40 * late) * up); b.setLinearDamping(0.05 + (2.5 * k + 8 * late) * (i === P.chest && high === 1 ? 1 : up)); } }
    let touch = 0; for (let i = 0; i < UPPER; i++) if (p[i * 3 + 1] - ground.floor(p[i * 3], p[i * 3 + 2], p[i * 3 + 1] + 0.1) < 0.24) touch++; this.air = touch ? 0 : this.air + h;
    // Propped up on his knees, his hands and his forehead no two parts of his trunk are low, and yet he has come to rest: nothing would lay him down, and one in fifty of the dead stayed like a bridge.
    const props = truth.dead && touch < 2 && !this.crossing && !this.hung && this.down > PROPPED && Math.hypot(cv[0], cv[1], cv[2]) < 0.5;
    if (touch > 1 || props) { if (!this.landed) this.say('lands'); this.landed += h; }
    // A help and not an engine: what pushes his trunk over holds him below, and it ends as soon as he moves, or after three seconds. Without that somebody on his knees once slid away over the ground, faster and faster.
    const help = (1 - smooth(0.5, 1.3, Math.hypot(cv[0], cv[2]))) * (1 - smooth(2.4, 3.2, this.landed));
    // The dead do not stay sitting on their heels: whoever has come to rest with his hips up goes over to the side he already leans to.
    if (limp && this.landed > 0.15 && p[1] - floor > 0.24 * this.size) { const o = P.thighL * 3, n = P.thighR * 3; let x = p[n] - p[o], z = p[n + 2] - p[o + 2]; const l = Math.hypot(x, z) || 1, s = (com[0] - p[0]) * x + (com[2] - p[2]) * z + (this.bent + 0.01) * 0.03 >= 0 ? 1 : -1; x *= s / l; z *= s / l; const k = this.mass * 3.4 * smooth(0.15, 0.45, this.landed) * help; T.x = x * k; T.y = 0; T.z = z * k; this.force(P.chest, T, h); T.x *= 0.6; T.z *= 0.6; this.force(P.pelvis, T, h); T.x *= -4 / 3; T.z *= -4 / 3; this.force(P.calfL, T, h); this.force(P.calfR, T, h); }
    // Nor do they stand on their arms: nothing holds an elbow any more, so the arms slide out from under the chest, and it comes down between them.
    if (truth.dead && !this.crossing && !this.hung && this.landed > 0.15 && p[P.chest * 3 + 1] - floor > 0.36 * this.size && p[P.head * 3 + 1] < p[P.chest * 3 + 1]) {
      const c = P.chest * 3, k = this.mass * STRUTS * smooth(0.15, 0.45, this.landed); let n = 0;
      for (const i of [P.foreL, P.foreR]) { const o = i * 3, x = p[o] - p[c], z = p[o + 2] - p[c + 2], l = Math.hypot(x, z) || 1; if (p[o + 1] > p[c + 1] || Math.hypot(this.v[o], this.v[o + 2]) > 1.2) continue; n++; T.x = x / l * k; T.y = 0; T.z = z / l * k; this.force(i, T, h); }
      T.x = T.z = 0; T.y = -k * n * 0.7; this.force(P.chest, T, h);
    }
    // Nor do they stay on their side, one shoulder straight above the other, as if somebody held them: the upper one goes on over, to where it already leans.
    if (this.sided > 0) { const up = p[P.armL * 3 + 1] > p[P.armR * 3 + 1] ? P.armL : P.armR, o = up * 3, n = (P.armL + P.armR - up) * 3, ax = p[P.head * 3] - p[0], az = p[P.head * 3 + 2] - p[2], a = Math.hypot(ax, az) || 1, side = (p[o] - p[n]) * az - (p[o + 2] - p[n + 2]) * ax >= 0 ? 1 : -1, k = side * this.mass * EDGE * this.sided * smooth(0.15, 0.45, this.landed) * help / a; T.x = az * k; T.y = 0; T.z = -ax * k; this.force(P.chest, T, h); T.x *= -0.6; T.z *= -0.6; this.force(P.pelvis, T, h); }
    // Nor do they kneel with their faces on the ground: the knees slide back from under the hips, and he lies on his belly.
    // Whom a blast has taken the last of his strength does not stay on hands and knees either, from his first moment on them: nothing of his trunk has touched the ground there, so he never counted as landed.
    const gives = (this.kneeling = truth.spent && this.burst && this.down > LETS_GO && !this.landed && p[1] - floor < 0.5 * this.size ? smooth(LETS_GO, LETS_GO + LETS, this.down) : 0);
    if ((truth.dead ? this.landed > 0.15 : gives) && !this.crossing && !this.hung && p[1] - floor > 0.24 * this.size && p[P.head * 3 + 1] < p[1] + (gives ? 0.15 * this.size : 0)) {
      const H = P.head * 3, x = p[H] - p[0], z = p[H + 2] - p[2], l = Math.hypot(x, z) || 1, k = this.mass * BELLY * Math.max(gives, smooth(0.15, 0.45, this.landed)) * (1 - smooth(0.6, 1.2, Math.hypot(this.v[0], this.v[2]))) / l;
      if (l > 0.2 * this.size) { T.x = x * k; T.y = -this.mass * 2; T.z = z * k; this.force(P.pelvis, T, h); T.x *= -0.5; T.y = 0; T.z *= -0.5; this.force(P.calfL, T, h); this.force(P.calfR, T, h); }
    }
    // Nor do they sit bent over their own legs: a trunk that is still up goes over to the side it leans to.
    const sits = Math.max(this.landed, this.down - 0.35); // only his hips touch the ground, and that alone does not count as landed
    // Whoever a blast has killed does not even sit for a moment: from the first touch of his hips his trunk goes on over, the way it hangs and the way he was thrown.
    const on = truth.spent && this.burst && !this.crossing && p[1] - floor < (0.42 + 0.08 * gives) * this.size /* on one knee they are a hand higher */ ? smooth(0.12, 0.3, (p[P.head * 3 + 1] - p[1]) / this.size) : 0;
    if (on > 0) { const l = Math.hypot(this.sent[0], this.sent[1]) || 1; let x = (p[6] - p[0]) * 3 + this.sent[0] / l, z = (p[8] - p[2]) * 3 + this.sent[1] / l; const n = Math.hypot(x, z) || 1, k = this.mass * TOPPLES * on / n; x *= k; z *= k; T.x = x; T.y = -this.mass * 3 * on; T.z = z; this.press(T, h); T.x = -x * 0.5; T.y = 0; T.z = -z * 0.5; this.force(P.pelvis, T, h); }
    if (!on && !this.crossing && sits > (limp ? 0.12 : 0.2)) { const c = P.head * 3, up = p[c + 1] - p[1]; const least = truth.spent ? 0.15 : 0.2; if (up > least * this.size) { const o = P.thighL * 3, n = P.thighR * 3, x = p[n] - p[o], z = p[n + 2] - p[o + 2], l = Math.hypot(x, z) || 1, s = (p[c] - p[0]) * x + (p[c + 2] - p[2]) * z + (this.bent + 0.01) * 0.03 >= 0 ? 1 : -1, k = s / l * this.mass * 2.6 * help * 1.5 * smooth(0.12, 0.4, sits) * smooth(least, 0.32, up / this.size); T.x = x * k; T.y = 0; T.z = z * k; this.press(T, h); const holds = truth.spent ? 0.35 : 1; T.x *= -holds; T.z *= -holds; this.force(P.pelvis, T, h); } }
    // On his knees with his face on the ground his own legs would hold his hips up: they go over to the side they already lean to.
    if (!limp && this.folds_ > 0 && !this.crossing && !this.hung && !this.steep && this.down > OVER_IN && !this.beside()) { const o = P.thighL * 3, n = P.thighR * 3, high = smooth(0.24, 0.34, (p[1] - floor) / this.size) * smooth(OVER_IN, OVER_IN + 0.2, this.down) * (p[P.head * 3 + 1] - p[1] < 0.2 * this.size ? 1 : 0); if (high > 0) { const x = p[n] - p[o], z = p[n + 2] - p[o + 2], l = Math.hypot(x, z) || 1, s = p[n + 1] < p[o + 1] ? 1 : -1, k = high * this.mass * 5 * s / l; T.x = x * k; T.y = -this.mass * 2.5 * high; T.z = z * k; this.force(P.pelvis, T, h); } }
    // The game knows where he comes to rest. He is drawn there by a hand as light as the rest of the fall allows.
    const dx = this.tcom[0] - com[0], dz = this.tcom[2] - com[2], d = this.off = Math.hypot(dx, dz);
    // Beside a car that stands he rolls clear of it before he gets up: over his long side the way the game takes him, and what is left he slides.
    const clears = !truth.dead && !truth.spent && !this.crossing && this.landed > 0.2 && d > 0.12 && this.byCar();
    this.clearing = clears; if (clears) { const H = P.head * 3, lx = p[H] - p[0], lz = p[H + 2] - p[2], l = Math.hypot(lx, lz) || 1, ax = lx / l, az = lz / l, on = ROLLS_CLEAR * clamp((dz * ax - dx * az) / 0.3, -1, 1); for (const i of [P.pelvis, P.chest]) { const has = this.w[i * 3] * ax + this.w[i * 3 + 2] * az, k = clamp((on - has) * 60, -90, 90) * this.mass / 80 * h; this.turn(i, ax * k, az * k); } }
    if (truth.led) { this.follows(h, truth); if (this.gate) this.foldAt(h, truth.y!); if (!this.landed && !truth.dead) this.lays(); }
    else if (!truth.dead && d > 0.15 && !(truth.spent && this.landed > 0.05 && d < STAYS) && !this.rammed && !(this.flung && !this.landed)) { const lag = clamp((d - 0.45) / 0.6) * (this.crossing > 0 ? 0 : 1), rests = 1 - smooth(0.2, 0.5, this.landed) * (1 - smooth(0.6, 1.1, d)) * (this.crossing > 0 || this.steep > 0.05 || this.beside() || clears ? 0 : 1) /* once he lies, the way back is part of getting up; but out of a wall he has to come */, k = this.moved() * (clamp((d - 0.15) * 9, 0, 6) + LAGS * lag) * rests; T.x = dx / d * k - cv[0] * 25; T.y = this.moved() * LIGHTER * lag; T.z = dz / d * k - cv[2] * 25; this.force(P.pelvis, T, h * 0.5); T.x *= 1; this.force(P.chest, T, h * 0.5); }
    // Cloth and hands on the ground stop him where the game does, all of him alike: nobody slides on for two metres and has to be fetched back.
    if (!truth.led && !truth.dead && !this.rammed && this.landed > 0 && !this.crossing && d > 0.25) { const away = -(cv[0] * dx + cv[2] * dz) / d, k = clamp(away * 9, 0, 14) * smooth(0.25, 0.7, d) * (1 - this.steep); if (k > 0) for (let i = 0; i < PARTS; i++) { const m = MASS[i] * this.mass / 80 * k; T.x = dx / d * m; T.y = 0; T.z = dz / d * m; this.force(i, T, h); } }
    // Down stairs he goes over and over, the way they fall: head first when he lies along them, like a log when he lies across.
    // The game takes him over a low wall: his hands and his belly on its top carry the hips across, and the legs come after.
    // Over a wall he goes one way or the other: nobody stays hanging across it with his head down. After half a second the side counts on which the game has him. Only while his hips are above the wall: beside it nothing holds him up.
    if (this.crossing > 0) { const way = this.across, led = this.tv[0] * way[0] + this.tv[2] * way[1], M = this.moved(), beyond = (this.tcom[0] - p[0]) * way[0] + (this.tcom[2] - p[2]) * way[1], over = p[0] * way[0] + p[2] * way[1] - way[2], lies = this.crossing < 0.5 && p[1] > this.edge - 0.12 && over > -this.thick - 0.05; this.crossing -= lies ? h * 0.2 : h; if (over > (lies ? 0.12 : 0)) { this.crossing = 0; if (truth.led) this.trails = TRAILS; }
      else if (lies && led < 0.6) { const to = beyond > 0 ? 1 : -1, go = clamp((1.6 - (this.v[0] * way[0] + this.v[2] * way[1]) * to) * 16, 0, 26) * to; T.x = way[0] * go * M * 0.7; T.y = clamp((this.edge + 0.1 - p[1]) * 120 - this.v[1] * 14 + G * 0.6, 0, 22) * M * 0.6; T.z = way[1] * go * M * 0.7; this.force(P.pelvis, T, h); if (to < 0) for (const i of [P.chest, P.head]) { const b = this.parts[i]; b.linvel(T); const k = i === P.head ? 0.08 : 0.4, back = clamp((1.8 + T.x * way[0] + T.z * way[1]) * 16, 0, BACK), up = clamp((this.edge + 0.45 - b.worldCom().y) * 90 - T.y * 10 + G, 0, BACK); T.x = way[0] * -back * M * k; T.y = up * M * k; T.z = way[1] * -back * M * k; this.force(i, T, h); } }
      else if (led > 0.6 || beyond > 0.25) { const go = clamp((2 - this.v[0] * way[0] - this.v[2] * way[1]) * 14, 0, 26), up = clamp((this.edge + 0.17 - p[1]) * 160 - this.v[1] * 16 + G * 0.8, 0, 34) ; T.x = way[0] * go * M * 0.6; T.y = up * M * 0.75; T.z = way[1] * go * M * 0.6; this.force(P.pelvis, T, h); for (const i of [P.calfL, P.calfR]) { T.x = way[0] * -2 * M * 0.1; T.y = M * 1.6; T.z = way[1] * -2 * M * 0.1; this.force(i, T, h); } } }
    if (this.trails > 0) this.follow_(h);
    if (this.steep > 0.05) { const ax = this.way[1], az = -this.way[0], w = this.w; for (const i of [P.pelvis, P.chest]) { const now = w[i * 3] * ax + w[i * 3 + 2] * az, k = clamp((5.6 - now) * 22, -20, 105) * this.steep * this.mass / 80; this.turn(i, ax * k * h, az * k * h); } }
    if (!this.gate && !truth.dead && this.crossing <= 0) this.railed(h, floor);
    // Over a low wall goes what is above his hips. They stay on the side on which the game has him, or he would have to come back through it.
    if (!truth.dead) for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind === 'man' || t.kind === 'car') continue; const w = closest(t, this.tcom[0], Math.min(this.tcom[1], t.y + t.hy) - 0.05, this.tcom[2]); if (w.d <= 0) continue; const s = (p[0] - w.x) * w.nx + (p[2] - w.z) * w.nz; if (s < -0.12 && s > -2 && Math.abs((p[0] - w.x) * w.nz - (p[2] - w.z) * w.nx) < 1.5) { const v = this.v[0] * w.nx + this.v[2] * w.nz, k = this.moved() * clamp((-0.12 - s) * 60 - v * 9, 0, 32); T.x = w.nx * k; T.y = 0; T.z = w.nz * k; this.force(P.pelvis, T, h); } }
    // Goals of trunk and legs, from the hips as they are now.
    const g = this.goal, q = this.q; rotate(t3, 0, q, 0, 0, 0, -1); /* on his belly on the flat he slides, stretched out: tucked up he would go head over heels */ const speed = Math.hypot(cv[0], cv[2]), alive = this.life, spin = Math.hypot(this.w[0], this.w[2]), rolls = Math.max(this.steep, this.landed > 0.05 && (spin > 3.2 || speed > 1.6) ? 1 - smooth(0.35, 0.7, -t3[1]) : 0), writhe = this.landed > 0.6 && !truth.dead && !this.tumbling ? smooth(0.6, 1.4, this.landed) * (1 - this.steep) * (truth.spent ? 0.3 : 1) : 0, a = this.phase * 1.9 + this.seed % 7;
    const prone = this.flung && !this.burst && !this.rammed && (t3[0] * this.sent[0] + t3[2] * this.sent[1]) > 0.5 * Math.hypot(this.sent[0], this.sent[1]) ? PRONE : 1;
    four(g, 0, q, 0); const back = t3[1] > 0.25 ? 1 : 0, flat = this.landed > 0.4 ? 1 : 0, belly = flat * (1 - rolls) * smooth(0.15, 0.6, -t3[1]); // On his belly he pulls no shin up into the air: he draws the knee out to the side a little, and the foot stays on the ground.
    // Trunk: round when he rolls or lands on his back, otherwise nearly straight.
    qeuler(q1, 0, 0.1 * Math.sin(a) * writhe, -(0.18 + 0.5 * rolls + 0.25 * back * (1 - flat) - 0.14 * back * flat * (1 - rolls) + this.bonnet() * (0.5 * this.folds_ - 0.15) + this.fold * 0.7 + 0.1 * writhe * Math.sin(a * 0.7) + BREATHES * this.aches * Math.sin(this.phase * 2.7)), 0.12 * writhe * Math.sin(a * 0.63)); qmul(g, 4, g, 0, q1, 0);
    // Chin in when he goes backwards, up when he goes forwards: never the skull first.
    qeuler(q1, 0, 0.2 * writhe * Math.sin(a * 0.8), back ? -0.6 : 0.45 * (1 - flat), 0); qmul(g, 8, g, 4, q1, 0);
    // Nobody stands on his shoulders: legs that go up over his hips weigh more than what throws them there, his hips open and his knees fold, and he comes up sitting or goes over one shoulder.
    this.low(h, floor, truth.dead || truth.spent || this.tumbling > 0 || this.crossing ? 0 : RESTS * smooth(0.12, 0.4, this.landed));
    // Arms and legs spread out on the ground: whoever slides along on his belly stays on it.
    if (this.landed > 0.03 && !truth.dead && !this.clearing) { const k = 90 * smooth(0.15, 0.65, -t3[1]) * (1 - this.steep) * (this.hung > 0 ? 0 : 1) * this.mass / 80 * h; if (k > 0) for (const i of [P.pelvis, P.chest]) this.turn(i, -clamp(this.w[i * 3], -4, 4) * k, -clamp(this.w[i * 3 + 2], -4, 4) * k); }
    for (let s = 0; s < 2; s++) {
      const t = s ? P.thighR : P.thighL, w = s === (this.leads < 0 ? this.seed % 2 : this.leads) ? 1 : 0, draw = writhe * (0.35 + 0.35 * Math.sin(a * 0.9 + s * 2.2)) * (w ? 1 : 0.4) + (w ? this.aches * (0.95 + 0.18 * Math.sin(this.phase * 1.3 + s)) : 0), kick = this.air > 0.25 ? 0.14 * Math.sin(this.phase * 5 + s * 1.3) : 0; /* he feels for the ground, he does not run through the air */
      /* thrown, and not down yet: both knees come up, one more than the other */ const flies = this.flung && !this.landed ? 1 - this.kneeling : 0, car = this.bonnet(), bow = car ? car * this.folds_ * (w ? 1.2 : 0.8) : flies && this.burst ? (this.facing > -0.3 ? (w ? 1.25 : 0.75) : w ? 0.35 : -0.35) : 0, apart = (flies || this.rammed > 0) && !this.landed ? (this.burst ? 0.4 : this.rammed > 0 && this.quick ? FLUNG * smooth(0.25, 0.55, this.rammed) /* and closed again before he lands, or he props himself up on them */ : prone) : 0, /* and never both legs alike */ hip = bow + apart * (w ? SPLITS : -0.7 * SPLITS) + 0.4 * flies * (w ? 1 : 0.6) + 0.3 + 0.95 * rolls + 0.35 * back * (1 - flat) + draw + kick - 0.25 * (1 - back) * (1 - rolls), up = this.raised[s], knee = -(0.45 + apart * (w ? 0.55 : -0.1) + flies * (w ? 0.32 : 0.08) + (car ? car * (w ? 1.2 : 0.8) : bow ? (w ? 0.5 : 0.15) : 0) + 1.1 * rolls + draw * 1.5 + 0.3 * w + Math.abs(kick) * 0.6) * (1 - 0.85 * belly) * (1 - up) - (back ? 1.7 : 0.2) * up; qeuler(q1, 0, 0, hip * (1 - 0.8 * belly) * (1 - up) + (back ? 0.35 : -0.05) * up, (s ? 1 : -1) * -(0.1 + 0.45 * draw * belly)); qmul(g, t * 4, g, 0, q1, 0); qeuler(q1, 0, 0, knee, 0); qmul(g, (t + 1) * 4, g, t * 4, q1, 0); qeuler(q1, 0, 0, -0.35, 0); qmul(g, (t + 2) * 4, g, (t + 1) * 4, q1, 0);
    }
    void pose; void alive;
    // Falling on his back he turns a little to the side he is already turning to.
    if (!this.landed && back && this.life > 0.3) { const s = this.w[4] >= 0 ? 1 : -1; T.x = 0; T.y = s * 28 * h; T.z = 0; this.parts[P.chest].applyTorqueImpulse(T, true); }
  }
  /** On his feet nothing but his trunk feels a wall. Whose legs give in beside a railing sinks down in front of it, and not with his hips through it. */
  private sinksBy(h: number, floor: number) {
    const { p, v, tcom } = this;
    for (let n = 0; n < this.count; n++) {
      const t = this.things[n]; if (t.kind !== 'rail') continue; const top = t.y + t.hy, { x, z, nx, nz, d } = closest(t, tcom[0], Math.min(tcom[1], top) - 0.05, tcom[2]); if (d <= 0 || top - floor < 0.3 || p[1] > top + 0.05 || Math.min(t.hx, t.hz) > THIN) continue;
      const out = (p[0] - x) * nx + (p[2] - z) * nz; if (out < HIPS && out > -0.6 && Math.abs((p[0] - x) * nz - (p[2] - z) * nx) < 1) { const k = this.moved() * clamp((HIPS - out) * 220 - (v[0] * nx + v[2] * nz) * 26, 0, 40); T.x = nx * k; T.y = 0; T.z = nz * k; this.force(P.pelvis, T, h); }
    }
  }
  /** Thrown across a railing which the game does not let him over: folded over it he would hang there head down, or come down on the wrong side and have to get up through it. His own arms push him back off it, trunk first. */
  private railed(h: number, floor: number) {
    const { p, v, tcom } = this, M = this.moved();
    for (let n = 0; n < this.count; n++) {
      const t = this.things[n]; if (t.kind !== 'rail') continue; const top = t.y + t.hy, w = closest(t, tcom[0], Math.min(tcom[1], top) - 0.05, tcom[2]), { nx, nz } = w; if (w.d <= 0 || top - floor < 0.3) continue;
      const c = Math.cos(t.yaw), s = Math.sin(t.yaw), half = Math.abs(nx * c - nz * s) * t.hx + Math.abs(nx * s + nz * c) * t.hz; if (half > THIN) continue;
      const out = (o: number) => (p[o] - w.x) * nx + (p[o + 2] - w.z) * nz, C = P.chest * 3; if (Math.min(out(0), out(C), out(P.calfL * 3), out(P.calfR * 3)) > RAIL || Math.abs((p[0] - w.x) * nz - (p[2] - w.z) * nx) > 1.5 || p[1] < top - 0.5) continue;
      for (const i of [P.pelvis, P.chest, P.head]) {
        const o = i * 3, far = RAIL + 0.1 - out(o); if (far <= 0) continue; const k = M * (i === P.pelvis ? 0.5 : i === P.head ? 0.08 : 0.42), go = clamp((Math.min(1.8, 0.6 + far * 4) - v[o] * nx - v[o + 2] * nz) * 16, 0, BACK), over = top + (i === P.pelvis ? 0.12 : 0.3), up = out(o) < 0 ? clamp((over - p[o + 1]) * 90 - v[o + 1] * 12 + G * 0.6, 0, BACK) : 0;
        T.x = nx * go * k; T.y = up * k; T.z = nz * go * k; this.force(i, T, h);
      }
      // And his legs come after: a knee that is still over it would hold him up by it.
      for (let i = 0; i < 2; i++) for (const j of i ? [P.calfR, P.footR] : [P.calfL, P.footL]) {
        const o = j * 3; if (out(o) > RAIL) continue; const k = MASS[j] * this.mass / 80, go = clamp((1.8 - v[o] * nx - v[o + 2] * nz) * 16, 0, BACK), up = clamp((top + 0.14 - p[o + 1]) * 90 - v[o + 1] * 12 + G, 0, 2 * BACK);
        T.x = nx * go * k; T.y = up * k; T.z = nz * go * k; this.force(j, T, h); T.y = 0; const m = this.moved() * 2.5; T.x = nx * m; T.z = nz * m; this.force(P.pelvis, T, h);
      }
    }
  }
  /** 0 to 1 for each leg: how much too high its foot is. */ private readonly raised = f(2); /** Seconds in which he may still lie across a low wall, his legs above him. */ private hung = 0;
  /** An ankle above his hips is heavy from RAISED on and goes no higher than 1.4 times that; once he lies it is the height over the ground that counts. On stairs and over walls it may. */
  private low(h: number, floor: number, lies: number) {
    this.hung = Math.max(0, this.hung - h);
    const { p, v } = this, s = this.size, free = Math.max(this.steep, smooth(0, 0.3, this.hung)), base = Math.max(p[1], floor + 0.1 * s);
    for (let i = 0; i < 2; i++) {
      const calf = i ? P.calfR : P.calfL, foot = i ? P.footR : P.footL, up = (p[foot * 3 + 1] - base) / s, k = (this.raised[i] = Math.max(smooth(0.4, 1.2, up / RAISED), lies * smooth(FOOT_UP, FOOT_HIGH, (p[foot * 3 + 1] - floor) / s)) * (1 - free)); if (k <= 0) continue;
      const M = this.mass / 80, rise = Math.max(0, v[foot * 3 + 1] - v[1]); T.x = T.z = 0; T.y = -(35 + 25 * rise) * k * MASS[calf] * M * 1.6; this.force(calf, T, h); T.y = -(35 + 25 * rise) * k * MASS[foot] * M * 1.6; this.force(foot, T, h);
      if (up > RAISED && rise > 0) for (const part of [calf, foot]) { const b = this.parts[part], less = rise * smooth(RAISED, RAISED * 1.4, up); b.linvel(T); T.y -= less; b.setLinvel(T, true); }
    }
  }
  /** At rest and nobody in there: the picture can be kept. */
  get still() { if (this.state !== 'down' || this.landed < 1) return false; let e = 0; for (let i = 0; i < PARTS * 3; i++) e += this.v[i] * this.v[i]; return e < 0.05 + 0.4 * Math.max(0, this.landed - 1.8); } // a limb that lies across a limit trembles for ever: the longer he lies the less it takes

  // ---------------------------------------------------------------- hands

  private arms(h: number, pose: Pose, truth: Truth, ground: Ground) {
    const g = this.goal, { p, q, com, cv, tv, steps } = this, down = this.state === 'down';
    // The arms of the animation hang from the chest as it is meant to be; that is the goal while nothing better is to be done.
    if (!down) { qinvmul(q0, 0, pose.q, 0, pose.q, TURN[P.chest] * 4); qeuler(q1, 0, 0, -(this.gait ? 0.16 : 0.62) * this.fold, 0); qmul(q0, 0, q0, 0, q1, 0); qmul(g, 4, g, 0, q0, 0); if (truth.aims > 0) qblend(g, 4, g, 4, pose.q, TURN[P.chest] * 4, truth.aims * 0.9); // eyes stay on what matters
      qinvmul(q0, 0, pose.q, TURN[P.chest] * 4, pose.q, TURN[P.head] * 4); qeuler(q1, 0, 0, 0.45 * this.fold, 0); qmul(q0, 0, q0, 0, q1, 0); qmul(g, 8, g, 4, q0, 0);
      if (this.coverFor > 0) { const k = smooth(0, 0.45, this.coverFor) * (1 - truth.aims); qturnY(q1, this.away * k); qmul(g, 4, q1, 0, g, 4); qmul(g, 8, q1, 0, g, 8); qeuler(q1, 0, 0, -0.42 * k, 0); qmul(g, 8, g, 8, q1, 0); } // chin down behind the arms
      if (this.breath > 0) { const look = smooth(0.25, 0.5, this.breath) * (1 - smooth(this.shaken > 2.2 ? 1.05 : 0.75, this.shaken > 2.2 ? 1.4 : 1.05, this.breath)); if (look > 0.01) { const to = clamp(wrap(Math.atan2(-this.whence[0], -this.whence[1]) - this.yaw), -1.15, 1.15) * look * (1 - truth.aims); qturnY(q1, to * 0.3); qmul(g, 4, q1, 0, g, 4); qturnY(q1, to); qmul(g, 8, q1, 0, g, 8); } } }
    if (!down && this.time - this.joltAt < JOLTS) { const j = this.jolt, k = j[2] * Math.sin(Math.PI * ((this.time - this.joltAt) / JOLTS) ** 0.6) * (1 - 0.7 * clamp(truth.aims)); this.tip(q1, j[0] * k * 0.4, j[1] * k * 0.4); qturnY(q0, k * 0.5 * Math.sign(this.uneven || 1)); qmul(q1, 0, q1, 0, q0, 0); qmul(g, 4, q1, 0, g, 4); this.tip(q1, j[0] * k, j[1] * k); qmul(g, 8, q1, 0, g, 8); }
    // The shoulder that will meet somebody goes first; his eyes stay where they were.
    if (!down) { let to = 0; if (this.meets > 0 && this.how === 1) { rotate(u3, 0, pose.q, TURN[P.chest] * 4, 0, 0, -1); to = clamp((this.metBy === 1 ? 0.48 : -0.48) - wrap(Math.atan2(-u3[0], -u3[2]) - this.yaw), -0.95, 0.95) * (1 - truth.aims); } else if (this.meets > 0 && !this.how && this.rushes > 0 && this.met.kind === 'wall') to = (this.metBy === 2 ? (this.bent > 0 ? 1 : -1) : this.metBy === 1 ? 1 : -1) * SHOULDERS * this.rushes * (1 - truth.aims); this.shoulder = ease(this.shoulder, to, to ? 17 : 5, h); if (Math.abs(this.shoulder) > 0.01) { qturnY(q1, this.shoulder); qmul(g, 4, q1, 0, g, 4); } }
    // How he goes over: the way the weight goes and leans.
    const vx = cv[0] - (down ? 0 : tv[0]), vz = cv[2] - (down ? 0 : tv[2]), speed = Math.hypot(vx, vz); let c = Math.cos(this.yaw), s_ = Math.sin(this.yaw);
    // Whoever falls has been turned: his left and right are where his shoulders are, not where the game has him looking.
    // At a wall and on stairs the other way holds him less often in the air (rates.test.ts).
    if (down && this.steep < 0.05 && !(this.crossing > 0 || this.beside())) { rotate(u3, 0, q, 4, 1, 0, 0); let l = Math.hypot(u3[0], u3[2]); if (l > 0.35) { c = u3[0] / l; s_ = -u3[2] / l; } else { rotate(u3, 0, q, 4, 0, 0, -1); l = Math.hypot(u3[0], u3[2]) || 1; c = -u3[2] / l; s_ = -u3[0] / l; } }
    rotate(u3, 0, q, 4, 0, 1, 0);
    let dx = vx + u3[0] * 1.5, dz = vz + u3[2] * 1.5; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    // How far his weight is from where his feet press; walking, from where it would be without the push. Up at once, down again within half a second.
    if (!down) { const far = this.gait ? this.off * 1.7 + Math.hypot(cv[0] - tv[0], cv[2] - tv[2]) * 0.35 : Math.max(Math.hypot(com[0] - steps.px, com[2] - steps.pz), steps.out), t = Math.max(smooth(0.05, 0.72, far), this.dying ? 0.5 + 0.5 * smooth(0, 0.3, this.doom) : 0, this.brink * 0.92); this.tipsy = ease(this.tipsy, t, t > this.tipsy ? 14 : 3.4, h); }
    // His face stays off a wall: the neck pulls it back before it is there, and his chest pays for it.
    if (!down) for (let n = 0; n < this.count; n++) { const t = this.things[n], H = P.head * 3; if (t.kind !== 'wall' || t.y + t.hy < p[H + 1] - 0.1) continue; for (let i = 0; i < 2; i++) { const S = (i ? P.armR : P.armL) * 3, w = closest(t, p[S], p[S + 1], p[S + 2]); if (w.d > ROUND + 0.03) continue; /* a shoulder lies against it, not in it */ const holds = clamp(FACE * 4 * (ROUND + 0.02 - w.d) - NECK * (this.v[S] * w.nx + this.v[S + 2] * w.nz), 0, HARD * 0.6) * this.life; T.x = w.nx * holds; T.y = 0; T.z = w.nz * holds; this.force(i ? P.armR : P.armL, T, h); } const w = closest(t, p[H], p[H + 1], p[H + 2]); if (w.d > 0.38) continue; const pull = clamp(FACE * (0.34 - w.d) - NECK * (this.v[H] * w.nx + this.v[H + 2] * w.nz), 0, HARD) * this.life; T.x = w.nx * pull; T.y = 0; T.z = w.nz * pull; this.force(P.head, T, h); T.x *= -0.5; T.z *= -0.5; this.force(P.chest, T, h); }
    // A wall that he is on his way into: both hands go there, or the one on that side. The palms are to be there before he is.
    if (!down && !this.dying && truth.aims < 0.5 && !this.how) { let soon = SOON, at = -1, X = 0, Z = 0, hard = 0; for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind !== 'wall' || t.y + t.hy < p[4] + 0.1) continue; const w = closest(t, p[3], p[4], p[5]), on = -((cv[0] - t.vx) * w.nx + (cv[2] - t.vz) * w.nz); if (w.d < 0.1 || on < 0.7) continue; const when = (w.d - REACHES) / on; if (when < soon) { soon = when; at = n; X = w.nx; Z = w.nz; hard = on; } }
      if (at >= 0) { const right = -(X * c - Z * s_), t = this.things[at]; if (this.meets <= 0 || this.met.x !== t.x || this.met.z !== t.z) { Object.assign(this.met, t); for (const o of this.hands) if (o.job !== 'brace') o.next = 0; this.rushes = 0; this.say('a wall comes'); } /* who comes slantwise has a shoulder there already */ this.rushes = Math.max(this.rushes, smooth(2.4, 4, hard) * (1 - clamp(Math.abs(right) / 0.6))); this.metBy = Math.abs(right) < 0.6 ? 2 : right > 0 ? 1 : 0; this.meets = Math.max(this.meets, 0.45); } }
    this.presses = 0;
    for (let i = 0; i < 2; i++) {
      const o = this.hands[i], arm = i ? P.armR : P.armL, side = i ? 1 : -1, sx = p[arm * 3], sy = p[arm * 3 + 1], sz = p[arm * 3 + 2]; o.time += h; o.next -= h;
      const was = o.job; let job: Job = was, full = 1; const long = (this.len[arm] + this.len[arm + 1]) * 0.97, floor = ground.floor(sx, sz, sy);
      const reachable = () => { let best = -1, near = long * 0.98; for (let n = 0; n < this.count; n++) { const t = this.things[n]; const w = closest(t, sx, t.kind === 'man' ? t.y + t.hy * 0.5 : Math.min(sy - 0.12, t.y + t.hy), sz); const ahead = (w.x - sx) * dx + (w.z - sz) * dz, out = ((w.x - sx) * c - (w.z - sz) * s_) * side; const far = Math.hypot(w.x - sx, w.y - sy, w.z - sz); if (w.y - floor > 0.55 && far < near && (ahead > -0.05 || far < 0.42) && out > -0.18 && (w.x - com[0]) ** 2 + (w.z - com[2]) ** 2 > 0.02) { near = far; best = n; } } return best; };
      if (down) {
        const near = was === 'catch' || this.flung || p[P.chest * 3 + 1] - ground.floor(p[3], p[5], p[4]) < 1.25; const thrownUp = this.burst && this.flung && !this.landed && this.down < UPWARDS; if (thrownUp) job = 'flail'; else if (o.time > 0.22 || this.burst && was === 'flail' || was !== 'tuck' && was !== 'catch' && was !== 'flail') job = this.aches > 0.15 && this.woundFor > 0 && i !== this.own(i) ? 'wound' : this.life < 0.18 ? (truth.spent && !this.landed && near && !this.burst ? 'catch' : 'free') : this.landed > 0.05 && Math.hypot(this.w[0], this.w[2]) > 3.4 ? 'tuck' : this.air > 0.35 && !near ? 'flail' : this.landed < 0.45 && near ? 'catch' : this.woundFor > 0 && i !== this.own(i) ? 'wound' : 'free'; if (o.held) { o.held = false; }
      } else if (o.next <= 0) {
        // In the order of what matters most to him.
        const n = truth.aims > 0.5 ? -1 : steps.alarm > 0.16 || this.kneels || this.dying ? reachable() : -1, car = this.oncoming();
        const looks = this.dying && i === (this.bent > 0 ? 1 : 0) && this.doom > 0.22 && this.doom < 0.85; const meets = this.meets > 0 && (this.metBy > 1 || this.metBy === i); job = (car >= 0 || meets) && truth.aims < 0.5 ? 'brace' : was === 'hold' && o.held && steps.alarm > 0.03 ? 'hold' : n >= 0 ? 'hold' : this.coverFor > 0 && truth.aims < 0.5 ? 'cover' : looks ? 'seek' : this.woundFor > 0 && this.own(i) !== i && truth.aims < 0.5 ? 'wound' : this.tipsy > (was === 'balance' ? 0.05 : 0.1) && truth.aims < 0.9 ? 'balance' : this.breath > 0 && i === this.down1 && truth.aims < 0.2 ? 'thigh' : 'free';
        if (job === 'hold' && was !== 'hold') { const t = this.things[n]; Object.assign(o.thing, t); const w = closest(t, sx + dx * 0.12, t.kind === 'rail' ? t.y + t.hy : Math.min(sy - 0.1, t.y + t.hy), sz + dz * 0.12); o.gx = w.x - t.x; o.gy = w.y - t.y; o.gz = w.z - t.z; o.nx = w.nx; o.nz = w.nz; } if (job === 'brace') { Object.assign(o.thing, car >= 0 ? this.things[car] : this.met); }
        o.next = 0.1;
      }
      if (job !== was) { if (job !== 'free' || was !== 'balance') this.say(`${i ? 'right' : 'left'} hand ${job}`); o.job = job; o.time = 0; o.held = false; if (o.on < 0.05) { rotate(t3, 0, q, (arm + 1) * 4, this.dirs[arm * 3 + 3] * this.len[arm + 1], this.dirs[arm * 3 + 4] * this.len[arm + 1], this.dirs[arm * 3 + 5] * this.len[arm + 1]); o.x = p[arm * 3 + 3] + t3[0]; o.y = p[arm * 3 + 4] + t3[1]; o.z = p[arm * 3 + 5] + t3[2]; } if (job === 'cover' || job === 'wound') o.next = 0.3; }
      // ---- where to
      let x = o.x, y = o.y, z = o.z, px = c * side * 0.5 + s_ * 0.3, py = -1, pz = -s_ * side * 0.5 + c * 0.3, fast = 5.5; const chest = (X: number, Y: number, Z: number) => { rotate(t3, 0, q, 4, X * this.size, Y * this.size, Z * this.size); x = p[3] + t3[0]; y = p[4] + t3[1]; z = p[5] + t3[2]; };
      if (job === 'balance') {
        // As much as his weight is away from his feet, and never both alike: a light push lifts the elbows a little, hands low and in front, the arm on the side he
        // comes from higher than the other. Only when he is really going over do they swing wide and circle.
        const a = this.tipsy, lead = (dx * c - dz * s_) * side, ahead = -(dx * s_ + dz * c), turn = this.phase * 11 + (i ? 1.9 : 0), lost = this.dying ? smooth(0, 0.3, this.doom) : 0, wide = Math.max(smooth(0.74, 1, a) * CIRCLE, lost), u = clamp(-lead * 0.8 + (i ? 1 : -1) * this.uneven * (1 - 0.6 * Math.abs(lead)), -1, 1);
        chest(side * (0.33 + a * (0.26 + 0.14 * u) * WIDE + wide * (0.16 + 0.06 * u)), -0.05 - DROP * (1 - lost) + a * (0.24 + 0.3 * u) * HIGH + wide * (0.15 + 0.1 * u + (0.13 + 0.12 * lost) * Math.sin(turn)), -0.25 - 0.2 * ahead * a + wide * (0.12 + (0.14 + 0.14 * lost) * Math.cos(turn)));
        full = Math.min(1, (0.42 + a * 1.5) * (0.8 + 0.28 * u) + wide * 0.4) * (1 - truth.aims * 0.8); px = c * side + s_ * 0.2; py = -0.55 + 0.15 * wide - ELBOW * (1 - lost); pz = -s_ * side + c * 0.2; fast = 3.4 + 1.8 * wide;
      } else if (job === 'wound') { const b = this.woundAt >= UPPER && !this.legs ? 0 : this.woundAt; rotate(t3, 0, q, b * 4, this.wound[0], this.wound[1], this.wound[2]); x = p[b * 3] + t3[0]; y = p[b * 3 + 1] + t3[1]; z = p[b * 3 + 2] + t3[2]; if (b === 0 && this.woundAt >= UPPER) { const side_ = this.woundAt === P.thighR ? 1 : -1; rotate(t3, 0, q, 0, side_ * 0.13, -0.24, -0.13); x = p[0] + t3[0]; y = p[1] + t3[1]; z = p[2] + t3[2]; } const wx = x - sx, wy = y - sy, wz = z - sz, l = Math.hypot(wx, wy, wz) || 1, cut = Math.max(0, l - 0.09) / l; x = sx + wx * cut; y = sy + wy * cut; z = sz + wz * cut; rotate(t3, 0, q, 4, 0, 0, -0.1); x += t3[0]; z += t3[2]; full = i === this.own(i) ? 0 : 0.95; fast = 3.4; py = -0.7; if (down && this.aches > 0) { /* lying, the elbow goes out from his own side and not into the ground */ rotate(t3, 0, q, 4, 0, 0, -1); const u = 0.1 * smooth(0.12, 0.4, Math.hypot(o.x - x, o.y - y, o.z - z)); x += t3[0] * u; y += t3[1] * u + 0.02; z += t3[2] * u; rotate(t3, 0, q, 4, side, -0.25, -0.35); px = t3[0]; py = t3[1]; pz = t3[2]; fast = 1.6; } }
      else if (job === 'seek') { // The hand on the side he is going to feels for something to hold on to: long, open, a little up and down.
        const a = this.phase * 5 + i; x = sx + dx * 0.44 + c * side * (0.2 + 0.1 * Math.sin(a * 0.8)); y = sy - 0.12 - 0.3 * smooth(0.5, 0.9, this.doom) + 0.09 * Math.sin(a); z = sz + dz * 0.44 - s_ * side * (0.2 + 0.1 * Math.sin(a * 0.8)); full = 0.95; fast = 5; px = c * side; pz = -s_ * side; py = -0.4; }
      else if (job === 'thigh') { const b = i ? P.thighR : P.thighL, t = (b === P.thighR ? 1 : -1); void b; rotate(t3, 0, LEVELS(this.yaw), 0, t * 0.13, -0.24, -0.17); x = p[0] + t3[0]; y = p[1] + t3[1]; z = p[2] + t3[2]; full = 0.92 * smooth(0, 0.3, this.breath); fast = 1.9; px = c * side * 0.8 + s_ * 0.5; pz = -s_ * side * 0.8 + c * 0.5; py = 0; }
      else if (job === 'cover') { // Forearms before the face, elbows forward and together, one higher than the other; from behind, over the back of his head.
        const front = this.facing > -0.35, first = (this.away > 0 ? 0 : 1) === i; if (front) rotate(t3, 0, q, 8, side * (first ? -0.07 : -0.01), first ? 0.17 : 0.06, first ? -0.17 : -0.23); else rotate(t3, 0, q, 8, side * 0.05, first ? 0.17 : 0.1, 0.1);
        x = p[6] + t3[0]; y = p[7] + t3[1]; z = p[8] + t3[2]; full = smooth(0, 0.25, this.coverFor); fast = 6; rotate(t3, 0, q, 4, side * 0.3, front ? -0.45 : 0.1, -1); px = t3[0]; py = t3[1]; pz = t3[2]; }
      else if (job === 'tuck') { rotate(t3, 0, q, 8, side * 0.09, 0.12, -0.15); x = p[6] + t3[0]; y = p[7] + t3[1]; z = p[8] + t3[2]; full = 0.9; }
      else if (job === 'flail') { const t = this.phase * 8.5 + i * 2.4; if (this.burst) { chest(side * (0.4 + 0.1 * i), 0.62 - 0.16 * i, -0.12); fast = 9; } else chest(side * (0.45 + 0.1 * Math.sin(t * 0.7)), 0.35 + 0.28 * Math.sin(t), -0.15 + 0.3 * Math.cos(t)); }
      else if (job === 'catch') {
        // Hands to where the shoulders will come down, a bit apart, never straight.
        const ground_ = ground.floor(sx + dx * 0.3, sz + dz * 0.3, sy), up = sy - ground_, wide = 0.12; x = sx + dx * (0.16 + 0.22 * clamp(up)) + (c * side) * wide; z = sz + dz * (0.16 + 0.22 * clamp(up)) - (s_ * side) * wide; y = ground_ + 0.09; if (-(dx * s_ + dz * c) < -0.35) { const wall = this.crossing > 0 || this.beside(), on = wall ? 0.06 : 0.1, out = wall ? 0.14 : 0.44; x = sx + dx * on + c * side * out; z = sz + dz * on - s_ * side * out; } /* backwards a shoulder does not turn far: beside him, not behind him; at a wall close to him, or his arms hold him up on it */ full = 1; fast = 7; px = c * side - dx * 0.4; pz = -s_ * side - dz * 0.4; py = 0.1;
      } else if (job === 'brace') { const t = o.thing; for (let n = 0; n < this.count; n++) if (t.kind === 'car' && this.things[n].kind === 'car' || t.horse && this.things[n].horse && Math.abs(this.things[n].x - t.x) + Math.abs(this.things[n].z - t.z) < 0.7 || t.kind === 'man' && this.things[n].kind === 'man' && Math.abs(this.things[n].x - t.x) + Math.abs(this.things[n].z - t.z) < 0.7) { Object.assign(t, this.things[n]); break; } const w = closest(t, sx, Math.min(sy - (t.kind === 'car' ? 0.25 : 0.12), t.y + t.hy), sz); x = w.x + w.nx * 0.05 + c * side * 0.06; y = w.y + 0.02; z = w.z + w.nz * 0.05 - s_ * side * 0.06; o.nx = w.nx; o.nz = w.nz; full = 1; fast = 7.5; if (t.kind === 'wall') { const front = w.nx * s_ + w.nz * c; fast = front > 0.4 ? 6.4 : front < -0.4 ? 3.2 : 5; this.flat(w, sx, sy, sz, side, c, s_); x = FLAT[0]; y = FLAT[1]; z = FLAT[2]; }
        if (this.how && t.kind === 'man') {
          // Never a straight arm: the forearm stands before his chest until the other one is there. The hand on an arm only lies there.
          if (this.how === 1) { x -= c * side * 0.11; z += s_ * side * 0.11; y = Math.min(t.y + 0.45 * this.size, sy + 0.08); } else { y = Math.min(sy - 0.14, t.y + 0.38); full = 0.85; fast = 3.6; }
          const ax = x - sx, ay = y - sy, az = z - sz, al = Math.hypot(ax, ay, az) || 1, most = long * (this.how === 1 ? 0.6 : 0.82); if (al > most) { x = sx + ax / al * most; y = sy + ay / al * most; z = sz + az / al * most; } px = c * side - s_ * 0.35; py = this.how === 1 ? -0.25 : -0.8; pz = -s_ * side - c * 0.35;
        }
        // Straight arms keep his chest off it, and so it pushes him along instead of folding him over.
        const out = (p[3] - w.x) * w.nx + (p[5] - w.z) * w.nz, gone = (this.v[3] - t.vx) * w.nx + (this.v[5] - t.vz) * w.nz, wall = t.kind === 'wall', press = this.how === 2 ? 0 : wall ? this.spring(out, gone, Math.hypot(o.x - w.x, o.z - w.z) < 0.3 && closest(t, o.x, o.y, o.z).d < 0.1, truth) : clamp(1100 * ((t.kind === 'car' ? 0.44 : 0.34) - out) - 150 * gone, 0, t.kind === 'man' ? 260 : 420) * 0.5 * this.life; T.x = w.nx * press; T.y = 0; T.z = w.nz * press; if (wall) { T.x *= 0.62; T.z *= 0.62; this.press(T, h); T.x *= 0.38 / 0.62; T.z *= 0.38 / 0.62; const fast = Math.max(0, this.v[0] * w.nx + this.v[2] * w.nz - SENDS) * this.moved() * 5; T.x -= w.nx * fast; T.z -= w.nz * fast; this.force(P.pelvis, T, h); } else this.press(T, h); }
      else if (job === 'hold') {
        const t = o.thing; for (let n = 0; n < this.count; n++) { const k = this.things[n]; if (k.kind === t.kind && Math.abs(k.x - t.x) + Math.abs(k.z - t.z) < 0.4) { t.x = k.x; t.y = k.y; t.z = k.z; break; } } x = t.x + o.gx + o.nx * 0.045; y = t.y + o.gy + 0.01; z = t.z + o.gz + o.nz * 0.045; full = 1; fast = 6.5;
        rotate(t3, 0, q, (arm + 1) * 4, this.dirs[arm * 3 + 3] * this.len[arm + 1], this.dirs[arm * 3 + 4] * this.len[arm + 1], this.dirs[arm * 3 + 5] * this.len[arm + 1]); const hx = p[arm * 3 + 3] + t3[0], hy = p[arm * 3 + 4] + t3[1], hz = p[arm * 3 + 5] + t3[2], far = Math.hypot(x - hx, y - hy, z - hz);
        if (!o.held && far < 0.11) { o.held = true; this.say(`${i ? 'right' : 'left'} hand holds the ${t.kind}`); }
        if (o.held) { const stretch = Math.hypot(x - sx, y - sy, z - sz); if (stretch > long * 1.12 || o.time > 2.6) { o.held = false; o.job = 'free'; o.next = 0.5; } else {
          // The wall gives back what he puts on it; a rail also pulls. The shoulder takes it over the elbow.
          const grab = t.kind === 'rail' || t.kind === 'car' ? 1 : 0.35, out = (com[0] - tv[0] * 0 - x) * o.nx + (com[2] - z) * o.nz, need = -(cv[0] - tv[0]) * o.nx - (cv[2] - tv[2]) * o.nz, press = t.kind === 'wall' ? this.spring((p[3] - x) * o.nx + (p[5] - z) * o.nz + 0.05, this.v[3] * o.nx + this.v[5] * o.nz, true, truth) : clamp(320 * Math.max(0, 0.62 * long - Math.abs(out)) + 130 * need, -260 * grab, 420); T.x = o.nx * press - (cv[0] - tv[0]) * 55 * grab; T.y = 0; T.z = o.nz * press - (cv[2] - tv[2]) * 55 * grab; this.force(P.chest, T, h); } }
      }
      if (down && this.gate) {
        const rail = this.gate, { nx, nz } = rail, along = (sx - rail.x) * nz - (sz - rail.z) * nx;
        x = rail.x + nx * 0.06 + nz * along; z = rail.z + nz * 0.06 - nx * along;
        y = rail.y + 0.035; fast = 8; full = 1;
      }
      if ((!down || job === 'catch' && this.steep < 0.05) && !o.held) { o.x += cv[0] * h; o.z += cv[2] * h; } // at a run his hands come along, and only then go where they want to
      const tx = x - o.x, ty = y - o.y, tz = z - o.z, tl = Math.hypot(tx, ty, tz), go = Math.min(tl, Math.max(tl * (1 - Math.exp(-h * 13)), 0) , fast * h); if (tl > 1e-4) { o.x += tx / tl * go; o.y += ty / tl * go; o.z += tz / tl * go; }
      // A palm stops at the wall, however fast he comes.
      if ((job === 'brace' || job === 'hold') && o.thing.kind === 'wall') { const w = closest(o.thing, o.x, o.y, o.z), in_ = 0.05 - w.d; if (in_ > 0) { o.x += w.nx * in_; o.z += w.nz * in_; } }
      const lies = job === 'catch' ? 0.9 : job === 'brace' || job === 'hold' ? (o.held || job === 'brace' ? 0.9 : 0.5) : 0; if (lies) o.on_ = job === 'catch' ? 'floor' : o.thing.kind === 'rail' || o.thing.kind === 'car' ? 'rail' : 'wall'; o.palm = ease(o.palm, lies, 9, h);
      if (down) { rotate(t3, 0, q, (arm + 1) * 4, this.dirs[arm * 3 + 3] * this.len[arm + 1], this.dirs[arm * 3 + 4] * this.len[arm + 1], this.dirs[arm * 3 + 5] * this.len[arm + 1]); o.lands = job === 'catch' && (o.lands || p[arm * 3 + 4] + t3[1] - floor < 0.17) ? 1 : 0; }
      if (job === 'free') full = 0;
      // Lying, an arm that nobody needs any more is not held up where it was: it has its own weight and comes down. A hand that rests on his belly is a little higher than his shoulder too, and stays. The dead and the helpless do nothing here.
      o.drops = down && job === 'free' && !truth.dead && !truth.spent && this.landed > 0.05 ? smooth(0.14, 0.26, p[arm * 3 + 4] + t3[1] - sy) : 0;
      // Straight up it would stand in balance: he draws it to his belly.
      if (o.drops > 0) { rotate(u3, 0, q, 4, 0, -0.6, -1); const l = Math.hypot(u3[0], u3[2]) || 1, pull = TO_BELLY * o.drops * this.mass / 80; T.x = u3[0] / l * pull; T.y = -pull * 0.5; T.z = u3[2] / l * pull; this.force(arm + 1, T, h); }
      o.on = ease(o.on, full * (truth.aims > 0.5 && !down ? 0.25 : 1), full > o.on ? (job === 'brace' && this.how === 1 ? 24 : job === 'brace' && o.thing.kind === 'wall' ? 20 : 12) : 5 + 20 * o.drops, h);
      // The animation's arm, relative to the chest.
      const A = arm * 4; if (down) { qeuler(q1, 0, 0, 0.35, side * -0.35); qmul(g, A, q, 4, q1, 0); four(g, A + 4, g, A); } else { qinvmul(q0, 0, pose.q, TURN[P.chest] * 4, pose.q, TURN[arm] * 4); qmul(g, A, g, 4, q0, 0); qinvmul(q0, 0, pose.q, TURN[arm] * 4, pose.q, TURN[arm + 1] * 4); qmul(g, A + 4, g, A, q0, 0); }
      if (o.on > 0.01) { this.limb(arm, sx, sy, sz, o.x, o.y, o.z, px, py, pz, i); qblend(g, A, g, A, LIMB, 0, o.on); qblend(g, A + 4, g, A + 4, LIMB, 4, o.on); }
    }
  }
  private presses = 0;
  /** What the arms give against a wall: they slow him all the way from the first touch until his chest is as near as it may come, and then send him off, more slowly than he came. Newtons for each hand that is there. */
  private spring(out: number, gone: number, there: boolean, truth: Truth) {
    const m = this.moved(), k = this.mass / 80, stops = STOPS - LEANS_IN * this.rushes, sends = SENDS * (1 - 0.5 * this.rushes); if (!there && out > stops + 0.04) return 0; let F = 0; if (out < REACHES + 0.05) F = gone < 0 ? m * gone * gone / (2 * Math.max(0.035, out - stops)) : out < stops + 0.2 ? m * 9 * (sends - gone) : 0;
    if (out < stops) F += STIFF * 2 * (stops - out); F = clamp(F, 0, PUSHES * k) * Math.max(0.2, this.life) * (1 - 0.6 * truth.aims) - this.presses; if (F <= 0) return 0; this.presses += F; return F; }
  /** A place for a push that is spread. */ private spare() { for (const g of this.given) if (!g.left) return g; return undefined; }
  /** Where a palm lies on a wall: before his shoulder, and further up and out the nearer the shoulder is, so that the elbow always has room. */
  private flat(w: { x: number; y: number; z: number; nx: number; nz: number }, sx: number, sy: number, sz: number, side: number, c: number, s: number) {
    const { nx, nz } = w, X = w.x + nx * 0.05, Z = w.z + nz * 0.05, deep = Math.max(0.02, (sx - X) * nx + (sz - Z) * nz), room = Math.sqrt(Math.max(0, (SHORT * this.size) ** 2 - deep * deep)); let ax = -nz, az = nx; const along = (ax * c - az * s) * side, behind = nx * -s + nz * -c > 0.4; if (along < 0) { ax = -ax; az = -az; } if (Math.abs(along) < 0.3) { ax = s * -1; az = c * -1; const l = ax * nx + az * nz; ax -= l * nx; az -= l * nz; }
    const wide = 0.06 + room * 0.8, high = behind ? -0.34 : -0.1 + room * 0.45; FLAT[0] = X + ax * wide; FLAT[1] = sy + high; FLAT[2] = Z + az * wide; }
  /** The hand of a hurt arm does not go to its own wound. */
  private own(i: number) { return this.woundAt === P.armL ? 0 : this.woundAt === P.armR ? 1 : this.woundAt === P.thighL ? 1 : this.woundAt === P.thighR ? 0 : this.woundFor > 2.6 ? -1 : (this.seed + 1) % 2 === i ? i : -1; }
  /** Something heavy that comes at him. */
  private oncoming() { for (let n = 0; n < this.count; n++) { const t = this.things[n]; if (t.kind !== 'car') continue; const w = closest(t, this.com[0], this.com[1], this.com[2]), speed = t.vx * w.nx + t.vz * w.nz; if (w.d < 0.35 + Math.max(0, speed) * 0.35 && w.d < 1.3 && speed > 0.4) return n; } return -1; }

  /** Two bones to a point. Fills LIMB with the turns of both. */
  private limb(part: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, px: number, py: number, pz: number, arm: number) {
    const a = this.len[part], b = this.len[part + 1], d = this.dirs; let dx = x - sx, dy = y - sy, dz = z - sz; const l = Math.hypot(dx, dy, dz) || 1e-6, job = arm >= 0 ? this.hands[arm].job : 'hold', bent = job !== 'hold' && job !== 'catch' && this.state !== 'down' && !(job === 'brace' && this.hands[arm].thing.kind === 'wall'), soft = (a + b) * (bent ? SOFT : 0.955), room = (a + b) * (bent ? SOFT + 0.08 + 0.03 * arm : 0.998) - soft, L = Math.max(job === 'brace' || job === 'hold' ? SHORT * this.size * 0.97 : arm >= 0 ? 0.45 * (a + b) : Math.abs(a - b) + 0.03, l > soft ? soft + room * (1 - Math.exp(-(l - soft) / room)) : l); dx /= l; dy /= l; dz /= l;
    const k = (a * a + L * L - b * b) / (2 * L), h = Math.sqrt(Math.max(0, a * a - k * k)), s = px * dx + py * dy + pz * dz; px -= dx * s; py -= dy * s; pz -= dz * s; const n = 1 / (Math.hypot(px, py, pz) || 1); px *= n; py *= n; pz *= n;
    const ux = dx * k + px * h, uy = dy * k + py * h, uz = dz * k + pz * h, fx = dx * L - ux, fy = dy * L - uy, fz = dz * L - uz; let hx = uy * fz - uz * fy, hy = uz * fx - ux * fz, hz = ux * fy - uy * fx; if (hx * hx + hy * hy + hz * hz < 1e-9) { hx = dy * pz - dz * py; hy = dz * px - dx * pz; hz = dx * py - dy * px; }
    const o = part * 3, N = arm >= 0 ? BEND : KNEE; if (arm >= 0) for (let i = 0; i < 3; i++) BEND[i] = this.bend[arm * 3 + i]; UP3[0] = d[o]; UP3[1] = d[o + 1]; UP3[2] = d[o + 2]; qturn(LIMB, 0, UP3, N, ux, uy, uz, hx, hy, hz); UP3[0] = d[o + 3]; UP3[1] = d[o + 4]; UP3[2] = d[o + 5]; qturn(LIMB, 4, UP3, N, fx, fy, fz, hx, hy, hz);
  }

  // ---------------------------------------------------------------- muscles

  /** Whoever sees it coming tenses that arm: it is there in a fifth of a second. */
  private muscles() {
    const g = this.goal, n = this.legs ? PARTS : UPPER, k = this.mass / 80, down = this.state === 'down', tone = down ? LIMP + (0.55 - LIMP) * smooth(0.02, 0.5, this.life) * (this.landed > 0.8 ? 0.4 : 1) : Math.max(0.12, this.life);
    for (let i = 1; i < n; i++) {
      const j = this.joints[i]!, R = raw(j), hand = i === P.armL || i === P.foreL ? this.hands[0] : i === P.armR || i === P.foreR ? this.hands[1] : null; let s = tone * (0.04 + 0.96 * this.power[i] * this.power[i]); if (down && hand && (hand.job === 'catch' || hand.job === 'tuck')) s = Math.max(s, 0.8 * this.life); if (hand?.job === 'cover' || down && this.burst && hand?.job === 'flail') s = Math.max(s, 0.9 * this.life); if (this.aches > 0 && (this.sore(i) || i === P.chest || hand?.job === 'wound')) s = Math.max(s, (i >= UPPER ? 0.6 : hand ? 0.7 : 0.5) * this.aches); if (hand?.job === 'brace' && (this.how === 1 || hand.thing.kind === 'wall') && !down) s *= TENSE; if (down && hand?.job === 'catch') s *= 1 + (SAVES - 1) * (1 - smooth(0.02, 0.15, this.landed)) * (this.crossing > 0 || this.beside() ? 0 : 1) * (1 - hand.lands); /* once it is there it gives: elbow and shoulder bend under his weight */ if (down && this.flung && i >= UPPER && this.landed < 0.35) s = this.burst && !this.landed ? Math.max(s, 0.9) : Math.min(s, SLACK); if (down && this.tumbling && i < UPPER && !hand) s *= 0.12; if (hand) s *= 1 - 0.9 * hand.drops; this.effort[i] = s;
      const m = MUSCLE[i], stiff = m[0] * k * s, damp = m[1] * k * (0.12 + 0.88 * Math.sqrt(s)), most = m[2] * k * Math.max(s, 0.05); qinvmul(q0, 0, g, PARENT[i] * 4, g, i * 4); const w = q0[3] < 0 ? -1 : 1;
      if (i === P.foreL || i === P.foreR || i === P.calfL || i === P.calfR) { const o = i === P.foreL ? 0 : 3, e = this.bend, knee = i >= UPPER, a = 2 * Math.atan2((knee ? q0[0] : q0[0] * e[o] + q0[1] * e[o + 1] + q0[2] * e[o + 2]) * w, q0[3] * w); R.jointConfigureMotorPosition(j.handle, 3, a, stiff, damp); R.jointSetMotorMaxForce(j.handle, 3, most); }
      else for (let a = 0; a < 3; a++) { const L = LIMIT[i], lim = clamp(2 * Math.asin(clamp(q0[a] * w, -1, 1)), Math.min(this.lo[i * 3 + a], L[a * 2]) * 0.97, Math.max(this.hi[i * 3 + a], L[a * 2 + 1]) * 0.97); R.jointConfigureMotorPosition(j.handle, 3 + a, lim, stiff, damp); R.jointSetMotorMaxForce(j.handle, 3 + a, most); }
    }
  }

  // ---------------------------------------------------------------- the world around him

  /** The nearest walls, rails, cars and men as boxes the engine knows. */
  /** People are solid only for somebody on his feet. Whoever lies has them standing over him and stepping on him, and the engine would throw him out from under them. */
  private surround(h: number) {
    void h; for (let n = 0; n < THINGS; n++) { const b = this.boxes[n], on = n < this.count && (this.state !== 'down' || this.things[n].kind !== 'man') && !this.past(this.things[n]); if (!on) { if (b.body.isEnabled()) b.body.setEnabled(false); continue; } const t = this.things[n], fresh = !b.body.isEnabled(); if (fresh) b.body.setEnabled(true); T.x = t.hx; T.y = this.nose(t); T.z = t.hz; b.collider.setHalfExtents(T); T.x = t.x; T.y = t.y - t.hy + this.nose(t); T.z = t.z; const o = b.body.translation(); void o; b.body.setTranslation(T, true); // Without a speed: the push of a car is told by the game, here it only is where it is.
      Q.x = Q.z = 0; Q.y = Math.sin(t.yaw / 2); Q.w = Math.cos(t.yaw / 2); b.body.setRotation(Q, true); }
  }
  /** A piece of floor under somebody who lies. Made again when he has left the middle of it. */
  /** Height of the floor as the engine has it. The game's own may have grown since by somebody who fell on him, and nobody is lifted through that. */
  private bed(x: number, z: number) { const n = CELLS, w = n * CELL, i = Math.round((x - this.fieldX + w / 2) / CELL), j = Math.round((z - this.fieldZ + w / 2) / CELL); return i < 1 || j < 1 || i >= n || j >= n ? -1e9 : this.fieldY + Math.min(this.heights[j + i * (n + 1)], this.heights[j + 1 + i * (n + 1)], this.heights[j + (i + 1) * (n + 1)], this.heights[j - 1 + i * (n + 1)], this.heights[j + (i - 1) * (n + 1)]); }
  private lift() { if (this.field) this.world.removeCollider(this.field, false); this.field = null; for (const c of this.blocks) this.world.removeCollider(c, false); this.blocks.length = 0; }
  /** A field of heights is a sheet without an inside: at the open side of a stair a shin went through it, was held from both sides, and the whole man hung from it. Where the floor drops sheer it is built of blocks, one for each piece of the same height. False if there are too many. */
  private built(X: number, floor: number, Z: number, low: number, rub: number) {
    const n = CELLS + 1, h = this.heights, w = CELLS * CELL; let count = 0; done.fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const y = h[j + i * n]; if (done[j + i * n]) continue; if (count === BLOCKS) return false; let k = j + 1, m = i + 1; while (k < n && !done[k + i * n] && Math.abs(h[k + i * n] - y) < 0.02) k++;
      next: for (; m < n; m++) for (let q = j; q < k; q++) if (done[q + m * n] || Math.abs(h[q + m * n] - y) >= 0.02) break next;
      for (let a = i; a < m; a++) for (let q = j; q < k; q++) done[q + a * n] = 1; const o = count++ * 5; rects[o] = i; rects[o + 1] = m; rects[o + 2] = j; rects[o + 3] = k; rects[o + 4] = y;
    }
    for (let q = 0; q < count; q++) { const o = q * 5, tall = (rects[o + 4] - low + 0.6) / 2, c = this.world.createCollider(this.api.ColliderDesc.cuboid((rects[o + 1] - rects[o]) * CELL / 2, tall, (rects[o + 3] - rects[o + 2]) * CELL / 2).setTranslation(X - w / 2 + ((rects[o] + rects[o + 1] - 1) / 2) * CELL, floor + rects[o + 4] - tall, Z - w / 2 + ((rects[o + 2] + rects[o + 3] - 1) / 2) * CELL).setFriction(rub).setCollisionGroups(0x00020001)); if (q) this.blocks.push(c); else this.field = c; }
    return true;
  }
  private late = false; private from_ = 0; /** He lies on something that the game's man has fallen past. */ private high = false;
  private floors(ground: Ground, floor: number) {
    const x = this.com[0], z = this.com[2], far = this.guide?.led && !this.guide.dead ? Math.hypot(this.tcom[0] - x, this.tcom[2] - z) : 0, late = far > (this.late ? 0.15 : BEHIND);
    // What the game's man has fallen past is no floor for him either: then only what lies under that man's feet counts.
    const feet = this.guide?.led && !this.guide.dead ? this.guide.y : undefined, was = this.high; this.high = feet !== undefined && this.state === 'down' && this.rammed <= 0 && (was || (this.guide!.vy ?? 0) < -1) /* a car throws him up higher than the game has him, and that is right */ && this.com[1] - feet - 0.5 > (was ? ABOVE_ : ABOVE); const top = this.high ? feet! + 0.4 : this.com[1] + 0.35; if (this.high) floor = Math.min(floor, ground.floor(x, z, top));
    // The top of a fence is ground for the game too. Whoever is behind the game's fall does not stay before it or on it: no higher than the ground he came from and the ground under the game's place.
    // The bars already have colliders. Sampling their tops here builds a solid step under them.
    let cap = this.gate && feet !== undefined ? Math.max(0, feet + 0.05 - floor) : Infinity; if (late) { const there = ground.floor(this.tcom[0], this.tcom[2], this.com[1] + 0.2), here = this.late ? this.from_ : Math.min(floor, this.fieldX < 1e8 ? this.fieldY : floor); this.from_ = here; floor = Math.min(here, there); cap = Math.max(here, there) - floor + 0.05; }
    if (late === this.late && was === this.high && Math.abs(x - this.fieldX) < 0.45 && Math.abs(z - this.fieldZ) < 0.45 && Math.abs(floor - this.fieldY) < 1.2) return; this.late = late; const X = this.fieldX = x + clamp(this.cv[0] * 0.15, -0.35, 0.35), Z = this.fieldZ = z + clamp(this.cv[2] * 0.15, -0.35, 0.35); /* no further ahead, or a leg that trails behind him has no floor under it */ this.fieldY = floor; const n = CELLS, w = n * CELL;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) this.heights[j + i * (n + 1)] = Math.max(-3, Math.min(cap, ground.floor(X - w / 2 + i * CELL, Z - w / 2 + j * CELL, top) - floor));
    this.lift(); this.sheer = false; for (let i = 0; i < n && !this.sheer; i++) for (let j = 0; j < n; j++) { const o = j + i * (n + 1), y = this.heights[o]; if (Math.abs(y - this.heights[o + 1]) > SHEER || Math.abs(y - this.heights[o + n + 1]) > SHEER) { this.sheer = true; break; } }
    // Most floors are flat, and a box costs a third less than a field of heights.
    let low = 9, high = -9; for (let i = 0; i < this.heights.length; i++) { low = Math.min(low, this.heights[i]); high = Math.max(high, this.heights[i]); }
    const rub = 0.55 * clamp(ground.grip(x, z), 0.1, 1); if (high - low < 0.012) { this.field = this.world.createCollider(this.api.ColliderDesc.cuboid(w / 2, 0.5, w / 2).setTranslation(X, floor + (low + high) / 2 - 0.5, Z).setFriction(rub).setCollisionGroups(0x00020001)); return; }
    if (this.sheer && this.built(X, floor, Z, low, rub)) return;
    this.field = this.world.createCollider(this.api.ColliderDesc.heightfield(n, n, this.heights, { x: w, y: 1, z: w }).setTranslation(X, floor, Z).setFriction(rub).setCollisionGroups(0x00020001));
  }

  // ---------------------------------------------------------------- reading and showing

  private read(n: number) {
    const { p, q, v, w, mid } = this; for (let i = 0; i < n; i++) { const b = this.parts[i], o = i * 3, k = i * 4; b.translation(T); p[o] = T.x; p[o + 1] = T.y; p[o + 2] = T.z; b.rotation(Q); q[k] = Q.x; q[k + 1] = Q.y; q[k + 2] = Q.z; q[k + 3] = Q.w; b.linvel(T); v[o] = T.x; v[o + 1] = T.y; v[o + 2] = T.z; b.angvel(T); w[o] = T.x; w[o + 1] = T.y; w[o + 2] = T.z; this.half(i, q, k, p, o, mid, o); }
  }
  /** Middle of a part from its joint. */
  private half(i: number, q: Float32Array, k: number, p: Float32Array, o: number, out: Float32Array, n: number) {
    let x = 0, y = 0, z = 0; if (i === P.chest) y = 0.2 * this.size; else if (i === P.head) { y = 0.16 * this.size; z = -0.03 * this.size; } else if (this.len[i]) { const l = this.len[i] * 0.45, d = this.dirs; x = d[i * 3] * l; y = d[i * 3 + 1] * l; z = d[i * 3 + 2] * l; }
    rotate(t3, 0, q, k, x, y, z); out[n] = p[o] + t3[0]; out[n + 1] = p[o + 1] + t3[1]; out[n + 2] = p[o + 2] + t3[2];
  }
  /** Weight of the upper body: of a pose, or of the body itself with its speed. */
  private centre(pose: Pose | null, out: Float32Array, speed: boolean) {
    out.fill(0); if (speed) this.cv.fill(0); let m = 0; for (let i = 0; i < UPPER; i++) { const k = MASS[i]; m += k; if (pose) this.half(i, pose.q, TURN[i] * 4, pose.p, HANGS[i] * 3, w3, 0); else for (let n = 0; n < 3; n++) w3[n] = this.mid[i * 3 + n]; for (let n = 0; n < 3; n++) out[n] += w3[n] * k; if (speed) { const o = i * 3, rx = this.mid[o] - this.p[o], ry = this.mid[o + 1] - this.p[o + 1], rz = this.mid[o + 2] - this.p[o + 2], w = this.w; this.cv[0] += (this.v[o] + w[o + 1] * rz - w[o + 2] * ry) * k; this.cv[1] += (this.v[o + 1] + w[o + 2] * rx - w[o] * rz) * k; this.cv[2] += (this.v[o + 2] + w[o] * ry - w[o + 1] * rx) * k; } }
    for (let n = 0; n < 3; n++) { out[n] /= m; if (speed) this.cv[n] /= m; }
  }
  /** Feet as the animation has them. The sole lies under the ankle. */
  private home(pose: Pose) {
    for (let i = 0; i < 2; i++) { const g = this.steps.feet[i], a = (i ? J.footR : J.footL) * 3, q = a / 3 * 4; rotate(t3, 0, pose.q, q, 0, 0, -1); g.hx = pose.p[a] + this.went[6]; g.hz = pose.p[a + 2] + this.went[7]; const l = Math.hypot(t3[0], t3[2]); if (l > 0.2) g.hyaw = Math.atan2(-t3[0], -t3[2]); g.hy = pose.p[a + 1] - this.ankle; }
    const [L, R] = this.steps.feet, low = Math.min(L.hy, R.hy); L.up = L.hy > low + 0.045; R.up = R.hy > low + 0.045;
  }

  /** After the engine's step: the whole body in the world, bones no muscle belongs to riding along. `pose` null keeps the last one. */
  show(pose: Pose | null) {
    if (pose) this.keep = pose; const from = this.keep; if (this.state === 'off' || this.frozen || !from) return; const n = this.legs ? PARTS : UPPER; this.read(n); this.truth();
    const { out, q, p, bones, size } = this, r = bones.rest, O = out.q, F = from.q;
    const place = (b: number) => { const a = bones.parent[b]; rotate(t3, 0, O, a * 4, (r[b * 3] - r[a * 3]) * size, (r[b * 3 + 1] - r[a * 3 + 1]) * size, (r[b * 3 + 2] - r[a * 3 + 2]) * size); for (let k = 0; k < 3; k++) out.p[b * 3 + k] = out.p[a * 3 + k] + t3[k]; };
    const ride = (b: number) => { const a = bones.parent[b]; qinvmul(q0, 0, F, a * 4, F, b * 4); qmul(O, b * 4, O, a * 4, q0, 0); place(b); };
    four(O, 0, q, 0); out.p[0] = p[0]; out.p[1] = p[1]; out.p[2] = p[2]; for (let b = 1; b < 4; b++) { qblend(O, b * 4, q, 0, q, 4, b / 3); place(b); }
    qblend(O, J.neck * 4, q, 4, q, 8, 0.5); place(J.neck); four(O, J.head * 4, q, 8); place(J.head);
    for (let i = 0; i < 2; i++) {
      const cl = i ? J.clavR : J.clavL, arm = i ? P.armR : P.armL, h = this.hands[i]; ride(cl); four(O, (cl + 1) * 4, q, arm * 4); place(cl + 1); four(O, (cl + 2) * 4, q, arm * 4 + 4); place(cl + 2); ride(cl + 3);
      // Plant the palms on the steel as the elbows yield to the stop.
      if (this.gate && this.state === 'down') {
        const { nx, nz, x, y, z } = this.gate, e = (cl + 1) * 3, side = i ? 1 : -1;
        const gap = (out.p[0] - x) * nx + (out.p[2] - z) * nz, w = 1 - smooth(0.58, 1.4, gap);
        this.limb(arm, out.p[e], out.p[e + 1], out.p[e + 2],
          x + side * nz * 0.25 + nx * 0.04, y + 0.055, z - side * nx * 0.25 + nz * 0.04,
          nx * 0.5 + side * nz * 0.65, -1, nz * 0.5 - side * nx * 0.65, i);
        for (let k = 0; k < 2; k++) { const b = cl + 1 + k; qblend(O, b * 4, O, b * 4, LIMB, k * 4, w); place(b + 1); }
        h.nx = nx; h.nz = nz; h.on_ = 'rail'; h.palm = w;
      }
      // A palm lies flat on what it touches; an unused hand hangs loose from the forearm.
      if (h.palm > 0.02) { const d = this.dirs, o = (arm + 1) * 3; if (h.on_ === 'floor') { rotate(u3, 0, O, (cl + 2) * 4, d[o], d[o + 1], d[o + 2]); this.palm(i, u3[0], -0.05, u3[2], 0, -1, 0); } else if (h.on_ === 'rail') this.palm(i, -h.nx, 0.1, -h.nz, -h.nx, -1, -h.nz); else this.palm(i, -h.nx * 0.15, 0.9, -h.nz * 0.15, -h.nx, 0, -h.nz); qblend(O, (cl + 3) * 4, O, (cl + 3) * 4, q2, 0, h.palm); }
      { const H = (cl + 3) * 4, r = h.turn; qinvmul(q0, 0, O, (cl + 2) * 4, O, H); if (r[3] || r[0] || r[1] || r[2]) { const dot = Math.min(1, Math.abs(r[0] * q0[0] + r[1] * q0[1] + r[2] * q0[2] + r[3] * q0[3])), a = 2 * Math.acos(dot), most = 11 * this.dt; if (a > most) { qblend(q0, 0, r, 0, q0, 0, most / a); qmul(O, H, O, (cl + 2) * 4, q0, 0); } } r.set(q0); }
      for (let b = cl + 4; b <= cl + 6; b++) ride(b);
      if (this.legs) this.lies(cl + 3, 3);
    }
    for (let i = 0; i < 2; i++) {
      const t = i ? J.thighR : J.thighL, part = i ? P.thighR : P.thighL; four(O, t * 4, O, 0); place(t);
      if (this.legs) { for (let k = 0; k < 3; k++) { O.set(q.subarray((part + k) * 4, (part + k) * 4 + 4), (t + k) * 4); if (k) place(t + k); } qblend(O, (t + 3) * 4, O, (t + 2) * 4, O, (t + 2) * 4, 0); place(t + 3); this.lies(t + 2); continue; }
      const g = this.steps.feet[i], cy = Math.cos(g.syaw), sy = Math.sin(g.syaw); let heel = g.heel, ax = g.sx, ay = g.sy + this.ankle, az = g.sz; const o = t * 3;
      if (this.gait) { O.set(F.subarray((t + 2) * 4, (t + 2) * 4 + 4), (t + 2) * 4); }
      // A leg that is too short lifts the heel and stands on the ball of the foot.
      const long = (this.len[part] + this.len[part + 1]) * 0.99, far = Math.hypot(ax - out.p[o], ay - out.p[o + 1], az - out.p[o + 2]); if (!this.gait && far > long) heel = Math.max(heel, clamp((far - long) * 11, 0, 1.05));
      if (this.kneel > 0.05 && i === (this.steps.feet[0].bad >= this.steps.feet[1].bad ? 0 : 1)) { heel = Math.max(heel, 1.2 * this.kneel); ax += Math.sin(g.syaw) * 0.42 * this.kneel; az += Math.cos(g.syaw) * 0.42 * this.kneel; }
      if (!this.gait) { qeuler(q1, 0, g.syaw, -heel, 0); O.set(q1, (t + 2) * 4); if (heel > 0.01) { const l = Math.hypot(this.toe[1], this.toe[2]), a0 = Math.atan2(-this.toe[1], -this.toe[2]), b = a0 + heel, back = l * Math.cos(b), up = l * Math.sin(b); ax = ax - sy * -this.toe[2] + sy * back; az = az - cy * -this.toe[2] + cy * back; ay = ay + this.toe[1] + up; } }
      rotate(t3, 0, O, 0, 0, 0, -1); let kx = -sy * 0.6 + t3[0] * 0.6 + cy * (i ? 0.12 : -0.12), kz = -cy * 0.6 + t3[2] * 0.6 - sy * (i ? 0.12 : -0.12), kn = 0.15; if (this.gait) { rotate(t3, 0, F, t * 4, 0, 0, -1); rotate(u3, 0, F, (t + 1) * 4, 0, 0, -1); kn = t3[1] + u3[1]; kx = t3[0] + u3[0]; kz = t3[2] + u3[2]; }
      this.leg(t, part, ax, ay, az, kx, kn, kz);
      // No knee in a wall: it goes out to the side as far as it has to, and comes back slowly.
      { const e = o + 3, l = Math.hypot(kx, kz) || 1; let to = 0; for (let n = 0; n < this.count; n++) { const w = this.things[n]; if (w.kind === 'man' || Math.abs(out.p[e + 1] - w.y) > w.hy || closest(w, out.p[e], out.p[e + 1], out.p[e + 2]).d > 0.5) continue; for (; ; to += 0.2) { const c = Math.cos(to), z_ = Math.sin(to) * (i ? 1 : -1); if (to) this.leg(t, part, ax, ay, az, kx / l * c - kz / l * z_, kn, kz / l * c + kx / l * z_); if (to > 1.35 || closest(w, out.p[e], out.p[e + 1], out.p[e + 2]).d > 0.06) break; } } const a = this.aside; if (to > a[i]) a[i] = Math.min(to, a[i] + this.dt * 14); else a[i] = Math.max(to, a[i] - this.dt * 1.6); if (to || a[i] > 0) { const c = Math.cos(a[i]), z_ = Math.sin(a[i]) * (i ? 1 : -1); this.leg(t, part, ax, ay, az, kx / l * c - kz / l * z_, kn, kz / l * c + kx / l * z_); } }
      place(t + 2); if (this.gait) ride(t + 3); else { qeuler(q1, 0, g.syaw, heel > 0.05 && g.at >= 1 ? 0 : -heel * 0.5, 0); O.set(q1, (t + 3) * 4); place(t + 3); }
    }
    if (this.easing > 0) { const k = smooth(0, 1, this.easing), L = this.own_, E = this.rest0, goes = this.swings * (1 - this.easing) * EASES * this.easing * this.easing; for (let b = 1; b < 28; b++) qinvmul(L, b * 4, O, bones.parent[b] * 4, O, b * 4); four(L, 0, O, 0); if (this.easing > 0.6) this.absorbs(L, E); for (let b = 0; b < 28; b++) { still(L, b * 4, E, k); if (goes > 0 && b >= J.thighL) this.spun(L, b * 4, goes);  if (b) qmul(O, b * 4, O, bones.parent[b] * 4, L, b * 4); else four(O, 0, L, 0); if (!b) for (let i = 0; i < 3; i++) out.p[i] += this.rest1[i] * k; else place(b); } }
    if (this.weight < 1) { const w = smooth(0, 1, this.weight); this.fade(O, F, w); for (let k = 0; k < 3; k++) out.p[k] = from.p[k] + (out.p[k] - from.p[k]) * w; for (let b = 1; b < BONES; b++) if (b < 28) place(b); } else this.fading = false;
    if (pose) {
      const slow = this.bounds(), L = this.own_, was = this.own2; for (let b = 1; b < 28; b++) qinvmul(L, b * 4, O, bones.parent[b] * 4, O, b * 4);
      // His back and neck only when pictures are far apart: else his head would nod. All joints of a limb come the same part of their way, so that its end goes where it was going.
      if (slow) for (let i = 0; i < 5; i++) { const to = LIMBS[i + 1], far = i ? slow : Math.max(slow, ONCE); let most = 1; for (let b = LIMBS[i]; b < to; b++) { const t = apart(L, b * 4, was, b * 4); if (t * most > far) most = far / t; } for (let b = LIMBS[i]; b < to; b++) { if (most < 1) qblend(L, b * 4, was, b * 4, L, b * 4, most); qmul(O, b * 4, O, bones.parent[b] * 4, L, b * 4); place(b); } }
      was.set(L);
    }
  }
  /** A joint that the engine or a foot looking for its place turns faster than a man can, in the first pictures, does so in the difference that fades and not in the picture. */
  private absorbs(L: Float32Array, E: Float32Array) {
    const was = this.own1, most = QUICK * this.dt; for (let b = 1; b < 28; b++) { const o = b * 4; four(q1, 0, was, o); q1[0] *= -1; q1[1] *= -1; q1[2] *= -1; qmul(q0, 0, L, o, q1, 0); if (q0[3] < 0) for (let k = 0; k < 4; k++) q0[k] *= -1; const a = 2 * Math.acos(Math.min(1, q0[3])); if (a > most) { const h = -(a - most) / 2, k = Math.sin(h) / Math.sin(a / 2); q0[0] *= k; q0[1] *= k; q0[2] *= k; q0[3] = Math.cos(h); qmul(E, o, E, o, q0, 0); } four(was, o, L, o); }
  }
  /** How far a joint of his may turn in this picture, in radians, or 0 for any distance. */
  bounds() { return this.falling >= 0 && this.falling < 0.3 ? Math.min(SEEN * this.dt, ONCE) * (1 + (Math.max(0, this.falling - 0.1) / 0.03) ** 2) : 0; }
  /** Seconds since the game has thrown him or he has lost his balance. */ private falling = 9;
  /** Turns one bone on by so many pictures of its own movement. */
  private spun(L: Float32Array, o: number, n: number) { const D = this.swing, w = clamp(D[o + 3], -1, 1), a = Math.acos(w), s = Math.sin(a); if (s < 1e-4) return; const b = clamp(a * n, -0.6, 0.6), k = Math.sin(b) / s; q1[0] = D[o] * k; q1[1] = D[o + 1] * k; q1[2] = D[o + 2] * k; q1[3] = Math.cos(b); qmul(L, o, q1, 0, L, o); }
  /** The toes of somebody who lies there are on the ground and not in it: the foot gives at the ankle. The same for a hand that comes down fast, with the first joints of `n` fingers. */
  private lies(foot: number, n = 1) {
    const { out } = this, a = foot * 3, e = a + 3, y = (this.earth?.floor(out.p[e], out.p[e + 2], out.p[a + 1] + 0.3) ?? -99) + 0.02; if (out.p[e + 1] >= y || y > out.p[a + 1] + 1.3) return;
    const x = out.p[e] - out.p[a], v = out.p[e + 1] - out.p[a + 1], z = out.p[e + 2] - out.p[a + 2], flat = Math.hypot(x, z), l = Math.hypot(flat, v) || 1; if (flat < 0.01) return;
    const up = Math.asin(clamp((y - out.p[a + 1]) / l, -1, 1)) - Math.asin(clamp(v / l, -1, 1)), s = Math.sin(up / 2); q0[0] = -z / flat * s; q0[1] = 0; q0[2] = x / flat * s; q0[3] = Math.cos(up / 2);
    qmul(out.q, foot * 4, q0, 0, out.q, foot * 4); for (let k = 1; k <= n; k++) { const o = (foot + k) * 3; qmul(out.q, (foot + k) * 4, q0, 0, out.q, (foot + k) * 4); rotate(t3, 0, q0, 0, out.p[o] - out.p[a], out.p[o + 1] - out.p[a + 1], out.p[o + 2] - out.p[a + 2]); for (let r = 0; r < 3; r++) out.p[o + r] = out.p[a + r] + t3[r]; }
  }
  /** Between the animation and the body. An arm that is half a turn away goes on the way round on which it began: the short one would jump from one side of him to the other. */
  private fading = false; private readonly ways = f(BONES * 4);
  private fade(O: Float32Array, F: Float32Array, k: number) {
    const D = this.ways; for (let o = 0; o < BONES * 4; o += 4) {
      const ax = O[o], ay = O[o + 1], az = O[o + 2], aw = O[o + 3], bx = -F[o], by = -F[o + 1], bz = -F[o + 2], bw = F[o + 3]; const x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz;
      const s = w > 0.35 || (w > -0.35 && (this.fading ? x * D[o] + y * D[o + 1] + z * D[o + 2] + w * D[o + 3] : w) >= 0) ? 1 : -1; D[o] = x * s; D[o + 1] = y * s; D[o + 2] = z * s; D[o + 3] = w * s; O[o] = F[o]; O[o + 1] = F[o + 1]; O[o + 2] = F[o + 2]; O[o + 3] = F[o + 3]; still(O, o, D, k);
    }
    this.fading = true;
  }
  /** Hip, knee and ankle of one leg into the picture: the foot at a, the knee towards k. */
  private leg(t: number, part: number, ax: number, ay: number, az: number, kx: number, ky: number, kz: number) { const { out, bones, size } = this, r = bones.rest, O = out.q, o = t * 3, e = o + 3; this.limb(part, out.p[o], out.p[o + 1], out.p[o + 2], ax, ay, az, kx, ky, kz, -1); four(O, t * 4, LIMB, 0); four(O, t * 4 + 4, LIMB, 4); rotate(t3, 0, O, t * 4, (r[e] - r[o]) * size, (r[e + 1] - r[o + 1]) * size, (r[e + 2] - r[o + 2]) * size); for (let k = 0; k < 3; k++) out.p[e + k] = out.p[o + k] + t3[k]; }
  /** How far each knee is turned out because of a wall. */ private readonly aside = f(2);
  private keep: Pose | null = null; /** Seconds between two pictures. */ dt = 1 / 60;
  /** Fingers along u, palm facing n. Rest: the palm looks to the body, fingers along the forearm. */
  private palm(i: number, ux: number, uy: number, uz: number, nx: number, ny: number, nz: number) {
    const r = this.bones.rest, h = (i ? J.handR : J.handL) * 3, k = (i ? J.fingR : J.fingL) * 3, side = i ? 1 : -1; UP3[0] = r[k] - r[h]; UP3[1] = r[k + 1] - r[h + 1]; UP3[2] = r[k + 2] - r[h + 2]; // the palm of a hand held out in an A looks down and in
    N3[0] = -side * 0.66; N3[1] = -0.72; N3[2] = 0; const d = N3[0] * UP3[0] + N3[1] * UP3[1], l = UP3[0] ** 2 + UP3[1] ** 2 + UP3[2] ** 2; for (let a = 0; a < 3; a++) N3[a] -= UP3[a] * d / l; qturn(q2, 0, UP3, N3, ux, uy, uz, nx, ny, nz);
  }
  /** The last word on where he is: while he can act, all of him is moved back inside of TRUTH. */
  private truth() {
    if (this.state !== 'up' || !this.bound) return; this.centre(null, this.com, true); const x = this.com[0] - this.tcom[0], z = this.com[2] - this.tcom[2], d = Math.hypot(x, z); this.off = d; const most = this.most; if (d <= most) return; const k = (d - most) / d, mx = -x * k, mz = -z * k, nx = x / d, nz = z / d; this.off = most;
    for (let i = 0; i < UPPER; i++) { const b = this.parts[i]; b.translation(T); T.x += mx; T.z += mz; b.setTranslation(T, true); b.linvel(T); const out = (T.x - this.tv[0]) * nx + (T.z - this.tv[2]) * nz; if (out > 0) { T.x -= nx * out * 0.6; T.z -= nz * out * 0.6; b.setLinvel(T, true); } this.p[i * 3] += mx; this.p[i * 3 + 2] += mz; }
  }
  /** Set every frame from what the game says: he acts. */
  bound = true;
  free() { this.end(); for (const b of this.parts) this.world.removeRigidBody(b); this.world.removeRigidBody(this.frame); for (const b of this.boxes) this.world.removeRigidBody(b.body); this.lift(); }
}
const qturnY = (o: Float32Array, a: number) => { o[0] = o[2] = 0; o[1] = Math.sin(a / 2); o[3] = Math.cos(a / 2); };
const TURNED = f(4); /** Upright, facing `yaw`. */
const LEVELS = (yaw: number) => { TURNED[0] = TURNED[2] = 0; TURNED[1] = Math.sin(yaw / 2); TURNED[3] = Math.cos(yaw / 2); return TURNED; };
const FLAT = f(3), LIMB = f(8), BEND = f(3), UP3 = f(3), N3 = f(3);


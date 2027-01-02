// Getting up by what touches the ground. Palms, knees and feet get a place in the world and keep it for as long as they carry; hips and trunk go their way over
// them, and arms and legs are worked out to fit. So no hand slides and nobody floats, on stairs either. He starts from the supports he has:
//   over his hands  (on his belly): palms beside the chest, push, hands and knees, the left foot in front, stand.
//   over one hip    (on his back or a side): that hand behind him, the other foot flat, the lower leg folds under him on to its knee, stand.
//   on his knees at a rail: release one hand, plant a foot and push up.
// Times are for somebody whose player asks nothing of him. Whoever wants to move goes faster and is let go as soon as the front foot carries.
import { clamp, qblend, qeuler, qinvmul, qmul, qturn, rotate, smooth, wrap } from '../players/maths.ts';
import { closest, newThing, type Ground } from './ground.ts';
import { apart, BONES, J, newPose, still, type Bones, type Pose } from './parts.ts';

const f = (n: number) => new Float32Array(n), t3 = f(3), u3 = f(3), d0 = f(3), n0 = f(3), q0 = f(4), q1 = f(4), q2 = f(4), DEG = Math.PI / 180;
/** Beside a car he comes away from it while he gets up, metres a second, and this far from it he puts his hands and feet. */ const FROM_CAR = 0.4, BESIDE = 0.1;
/** Seconds from the first movement until he stands; when the front foot carries him; the same for both ways. */
export const TAKES = 1.85, CARRIES = 1.15;
/** The boot comes down under him first and takes the weight; only then does the last palm leave the ground, however much of a hurry he is in. */
const LOADED = 1.3;
/** So much faster when his player wants to move or aim. */
export const HURRY = 1.75;
/** A player pushes off from the knee after 0.92 s. The feet can take over before the back straightens. */
const PUSH = CARRIES / 0.92, FIRST_STEP = 0.24;
/** From the knee until he stands bent takes a man this long, seconds, however much of a hurry he is in: by then the game lets go of him, and he straightens while he already walks. */
const PUSHES = 0.27, BENT = 1.47;
/** Radians a second at which his trunk turns at most as long as his player asks nothing of him. */ const EASY = 1.72;
/** And when he strikes already: the blow is what has to be seen. */ const URGENT = 3.4;
/** By then he stands, seconds by the clock, however he lay. */ const UP_BY = 2.3;
/** Where in that time he stays on one knee for a while, when he has to get his senses back. */ const KNEELS = 1.2;
/** Metres his body may stay behind the game while hands and knees carry him, and how fast it may go there, m/s. */
const BEHIND = 0.45, CRAWLS = 1.1;
/** Radians a second at which an arm swings about its shoulder, at most. */ const SWINGS = 13;
/** Metres a second at which his hips come to rest on a knee, or leave it. */ const LIFTS = 1.5;
/** Radians a second at which a hand turns on its wrist at most. */ const WRIST = 14;
/** Radians a second at which an elbow or a knee goes round the line between its ends, at most. */ const TURNS = 9;
/** So far a knee may point away from where his hips look, radians. */ const KNEES = 1.3;
/** Metres by which hips or shoulders may lie higher because of what he has on his back. */ const PACK = 0.05;
/** Height of a wrist over a flat palm, over a fist with a gun in it, of an ankle over a flat sole and over tucked toes, and of a knee on the ground. */
const PALM = 0.055, FIST = 0.085, SOLE = 0.072, TOES = 0.135, KNEE = 0.06, ELBOW = 0.055;
/** Further over the height he was asked for (m) it is no floor any more. */ const WALL = 1;

/** Seconds; hips: right, up, back in metres from where he will stand; nod of hips, trunk and head and roll of hips and trunk in degrees. */
type Key = readonly [t: number, x: number, y: number, z: number, hips: number, trunk: number, head: number, roll: number, leans: number];
const RAIL: readonly Key[] = [
  [0, 0, 0.4, 0.02, -20, -17, -8, 0, 0], [0.58, 0, 0.42, 0.19, -20, -17, -9, 0, 0],
  [0.94, 0.03, 0.475, 0.14, -24, -19, -10, 0, 3], [1.21, 0.01, 0.52, 0.1, -24, -21, -14, -3, -4],
  [1.4, 0, 0.66, 0.05, -24, -22, -10, 0, -2], [TAKES, 0, 0.93, 0, -6, -8, -4, 0, 0],
];
const HANDS: readonly Key[] = [
  [0, 0, 0.118, 0.42, -88, -88, -66, 0, 0], [0.3, 0, 0.12, 0.42, -87, -80, -48, 0, 0], [0.54, 0.01, 0.2, 0.45, -74, -57, -30, 2, 3], [0.76, 0.01, 0.36, 0.46, -82, -88, -48, 1, 1], [0.93, 0.01, 0.475, 0.47, -80, -102, -58, 0, 0],
  [1.14, 0.02, 0.485, 0.42, -66, -100, -50, -3, -4], [1.24, 0.015, 0.54, 0.34, -58, -80, -41, -2, -3], [1.4, 0.01, 0.66, 0.19, -44, -47, -22, 0, -2], [TAKES, 0, 0.93, 0, -6, -8, -4, 0, 0],
];
/** Whoever is hurt has one hand at his side and comes up as he can: he does not bend so low over the other. */
const HURT: readonly Key[] = [
  [0, 0, 0.118, 0.42, -88, -88, -66, 0, 0], [0.3, 0, 0.12, 0.42, -87, -80, -48, 0, 0], [0.54, 0.01, 0.2, 0.45, -74, -57, -30, 2, 3], [0.76, 0.01, 0.36, 0.46, -82, -72, -40, 1, 1], [0.93, 0.01, 0.475, 0.47, -80, -78, -46, 0, 0],
  [1.14, 0.02, 0.485, 0.42, -62, -72, -36, -3, -4], [1.4, 0.01, 0.66, 0.19, -44, -47, -22, 0, -2], [TAKES, 0, 0.93, 0, -6, -8, -4, 0, 0],
];
/** As he goes over his left hip; the other side is its mirror. */
const HIP: readonly Key[] = [
  [0, 0, 0.12, 0.22, 88, 86, 62, 0, 0], [0.3, -0.02, 0.125, 0.22, 66, 46, 20, 24, 28], [0.62, -0.04, 0.16, 0.24, 30, 18, -4, 26, 36], [0.82, -0.04, 0.27, 0.27, 4, 4, -10, 24, 36],
  [1.08, 0, 0.48, 0.29, -14, -24, -16, 6, 5], [1.4, 0, 0.67, 0.14, -30, -38, -20, 0, 0], [TAKES, 0, 0.93, 0, -6, -8, -4, 0, 0],
];
/** What a limb does from one time to another: it goes there and then stays. `game`: where the animator has it. `knee`: on that hand's own front knee. `side`: on his own ribs, where it hurts. */
interface Move { from: number; to: number; at?: readonly [number, number, number]; how: 'palm' | 'foot' | 'kneel' | 'folded' | 'game' | 'knee' | 'side'; high: number; /** So far out to its side it goes round, metres. */ round?: number }
interface Limb { /** Now, and where it began to move from. */ x: number; y: number; z: number; fx: number; fy: number; fz: number; q: Float32Array; fq: Float32Array; pole: Float32Array; fpole: Float32Array; plan: Move[]; n: number; /** Under way 0 to 1; 1 is there. */ u: number; how: Move['how'] | 'lies'; took: number; clock: number; again: boolean; /** Where elbow or knee was, seen from the line between its ends. */ joint: Float32Array; known: boolean; tx: number; ty: number; tz: number; yaw: number; /** How the hand was turned in the last picture. */ held: Float32Array; /** From shoulder to hand, as drawn last. */ dir: Float32Array; }
const newLimb = (): Limb => ({ x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, q: f(4), fq: f(4), pole: f(3), fpole: f(3), plan: [], n: -1, u: 1, how: 'lies', took: 0.2, clock: 0, again: false, joint: f(3), known: false, tx: 0, ty: 0, tz: 0, yaw: 0, held: f(4), dir: f(3) });

export class GetUp {
  readonly out: Pose = newPose(); private readonly bones: Bones; private size = 1;
  /** For soldiers. How fast he does it at leisure; seconds he still stays on one knee and shakes his head, as long as the game has nothing for him to do; whether he strikes already. */
  leisure = 1; dazed = 0; urgent = false; private shakes = 0;
  /** He has nothing left and helps himself up: slowly, a rest on one knee, his left hand at his side, no shaking of the head. */ sore = false;
  /** Seconds since it began, in the time of the keys; below 0: nothing is under way. */
  time = -1; /** Seconds since then by the clock, without those in which he gets his senses back. */ private clock = 0;
  /** 0 to 1 for each hand: how flat the palm lies on the ground. And how much his left hand belongs to him and not to the gun. */
  readonly palms = [0, 0]; busy = 0;
  /** Which way he takes, for measuring: over his hands, or over his left or right hip. */ way: 'hands' | 'left' | 'right' = 'hands';
  /** 0 to 1: how much of the picture is the animator's again. */ gone = 0; private dt = 0; /** At leisure his trunk turns no faster than EASY: so much slower he goes for it now, and where his chest was from his hips. */ private eased = 1; private readonly up_ = f(3); /** How much faster than at leisure he does it. */ private pace = 1; /** Metres his hips are lower because a foot that carries would not reach. */ private dip = 0; /** Metres they are higher or lower than the keys because a knee carries them. */ private lift = 0;
  private readonly arms = [newLimb(), newLimb()]; private readonly legs = [newLimb(), newLimb()]; private keys = HANDS; private side = -1; private front = 0; private armed = false;
  private readonly gap = f(BONES * 4); private readonly hips = f(4); private readonly trunk = f(4); private readonly skull = f(4); private readonly off = f(3); private readonly dq = [f(4), f(4), f(4)];
  private ox = 0; private oz = 0; private yaw = 0; private turn = 0;  private base = 0; private carriedAt = -1; private readonly L = [0, 0, 0, 0];
  private ground: Ground | null = null;
  private readonly player: boolean;
  private going = false;
  private gathering = false;
  /** Seconds the game still keeps him down. */
  private left = 0;
  /** Metres hip or shoulder have shoved him up from the ground. */
  private shoved = 0;
  private rescuePace = 0;
  private helping = false;
  private readyPace = 0;
  private rushing = false; private springs = 0;
  /** Helped up, on his way from the knee to his feet, and not running off. */ get unfolds() { return this.time >= 0 && this.rescuePace > 0 && this.rushing && !this.going; }
  /** How much of the roll to the knee fits before control returns. A late
   * landing leaves less time to answer a held trigger or sprint. */
  prepare(ticks: number, pressing: boolean, helping: boolean) {
    this.helping = helping;
    if (this.rescuePace && !helping) {
      // Health is back. Push off the planted knee without another rest.
      // The animator has him standing from this picture on: a hand that was
      // already at the gun of the man lying there reaches for it anew.
      if (!this.rushing) for (const l of this.arms) if (l.how === 'game') { l.u = l.clock = 0; l.took = 0.4; this.leaves(l); }
      this.rushing = true;
      this.readyPace = 1.6;
    }
    this.gathering = ticks > 0;
    this.left = ticks / 30;
    if (ticks) this.readyPace = this.time < CARRIES ? clamp((CARRIES - this.time) / Math.max(0.05, this.left - PUSHES), 1, 2.3) : clamp((BENT - this.time) / Math.max(0.05, this.left), 0.8, 1.4);
    if (pressing && this.readyPace) this.rushing = true;
  }
  private readonly knee = f(3);
  private bearing = false;
  private readonly pushLegs = f((BONES - J.thighL) * 4);
  private pushHeight = 0;
  private vx = 0; private vz = 0;
  /** He can shoulder the gun before his legs are straight. */
  get sights() { return Math.max(this.gone, this.gathering ? smooth(1.15, 1.45, this.time) : smooth(0.67, 1.04, this.time)); }
  private recoil = 0;
  hit() { this.recoil = 0.26; }
  constructor(bones: Bones, size = 1, player = false) { this.player = player; this.bones = bones; this.fit(size); }
  fit(size: number) { this.size = size; const { bones } = this, r = bones.rest, l = (a: number, b: number) => Math.hypot(r[b * 3] - r[a * 3], r[b * 3 + 1] - r[a * 3 + 1], r[b * 3 + 2] - r[a * 3 + 2]) * size; this.L[0] = l(J.armL, J.foreL); this.L[1] = l(J.foreL, J.handL); this.L[2] = l(J.thighL, J.calfL); this.L[3] = l(J.calfL, J.footL); }
  /** Which way he faces as he gets up, and how far that is from where the game has him look. */ get faces() { return this.yaw; } get turns() { return this.turn; }
  /** The front foot is down and carries him. */
  get carried() { return this.time >= CARRIES; }
  /** What he gets up on moves: his hands, knees and feet stay on the same boards. */
  ride(x: number, y: number, z: number) {
    this.off[0] += x; this.off[2] += z; this.base += y; this.were[0] += x; this.were[1] += y; this.were[2] += z;
    for (const l of [...this.arms, ...this.legs]) { l.x += x; l.y += y; l.z += z; l.fx += x; l.fy += y; l.fz += z; l.tx += x; l.ty += y; l.tz += z; }
  }
  /** Beside a cliff the world has no floor under that height and answers with the top of the rock: that is a wall and no place for a foot. */
  private rock(x: number, z: number, y: number) { return !!this.ground && this.ground.floor(x, z, y) > y + WALL; }
  private floor(x: number, z: number, y: number) { const f = this.ground ? this.ground.floor(x, z, y) : 0; return f > y + WALL ? this.base : f; }

  /** `from`: how he lies, in the world. `x y z yaw`: where the game has him. */
  begin(from: Pose, want: Pose, x: number, y: number, z: number, yaw: number, armed: boolean, ground: Ground | null, sore = false, help = 0, rail?: number) {
    // The fall spends part of the two-second hold. Use the balance for
    // the roll and tuck, stopping on the knee until the game confirms it.
    this.helping = help > 0;
    this.rescuePace = help > 0 ? Math.min(1.7, (CARRIES - 0.02) / Math.max(0.5, 2 - help)) : 0;
    const { p, q } = from, s = this.size; this.ground = ground; this.readyPace = 0; this.gathering = this.rushing = false; this.going = this.bearing = false; this.pushHeight = 0; this.recoil = 0; this.around = 0; this.armed = armed; this.time = this.gone = this.shakes = 0; this.sore = sore; this.leisure = sore ? 0.72 : 1; this.dazed = sore ? 0.7 : 0; this.urgent = false; this.eased = 0.6; this.clock = 0; this.up_[0] = 9; this.carriedAt = -1; this.dip = this.lift = 0;
    // Head, seen from his hips, and what his chest looks at.
    const hx = p[J.head * 3] - p[0], hz = p[J.head * 3 + 2] - p[2]; rotate(t3, 0, q, J.chest * 4, 0, 0, -1); const down = -t3[1], lies = Math.hypot(hx, hz) > 0.15; rotate(u3, 0, q, J.chest * 4, 1, 0, 0); const right = u3[1]; // his right side is up
    const head = lies ? Math.atan2(-hx, -hz) : Math.atan2(-t3[0], -t3[2]), feet = lies ? head + Math.PI : head, near = (a: number) => Math.abs(wrap(yaw - a)), belly = rail !== undefined || down > 0.42 || (down > -0.3 && near(head) < near(feet) - 0.5);
    this.side = Math.abs(right) > 0.4 ? (right > 0 ? -1 : 1) : armed ? -1 : near(feet) > 0.6 ? Math.sign(wrap(yaw - feet)) * -1 : -1; this.way = belly ? 'hands' : this.side < 0 ? 'left' : 'right'; this.keys = rail !== undefined ? RAIL : belly ? (sore ? HURT : HANDS) : HIP; if (belly) this.side = -1; this.front = belly || this.side > 0 ? 0 : 1;
    this.base = p[1] - 0.1 * s; this.base = this.floor(p[0], p[2], p[1] + 0.25);
    this.yaw = rail ?? (belly ? head : feet); this.turn = wrap(yaw - this.yaw);
    // Roll onto the open side. Choosing it here keeps the supporting palm on
    // that side throughout the rise, even as the player turns the camera.
    if (this.player && !belly) {
      this.obstacles(p);
      const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
      for (let j = 0; j < this.around; j++) {
        const box = this.close[j], w = closest(box, p[0], box.y, p[2]);
        const across = w.nx * c - w.nz * n;
        if (w.d >= 0.48 * s || Math.abs(across) < 0.5) continue;
        this.side = Math.sign(across); this.way = this.side < 0 ? 'left' : 'right';
        this.front = this.side > 0 ? 0 : 1;
        break;
      }
    }
    // The place where he will stand up, so that his hips lie where they lie.
    this.at(0); const c = Math.cos(this.yaw), n = Math.sin(this.yaw), kx = K[1] * s, kz = K[3] * s; this.ox = p[0] - kx * c - kz * n - x; this.oz = p[2] + kx * n - kz * c - z;
    this.off[0] = p[0]; this.off[2] = p[2]; this.off[1] = p[1] - this.base - K[2] * s; this.goals(); four(q0, 0, q, J.pelvis * 4); one(this.dq[0], q0, this.hips); qinvmul(q1, 0, this.hips, 0, this.trunk, 0); qinvmul(q0, 0, q, J.pelvis * 4, q, J.chest * 4); one(this.dq[1], q0, q1);
    qinvmul(q1, 0, this.trunk, 0, this.skull, 0); qinvmul(q0, 0, q, J.chest * 4, q, J.head * 4); one(this.dq[2], q0, q1);
    for (let i = 0; i < 2; i++) { this.lies(this.arms[i], from, i ? J.armR : J.armL); this.lies(this.legs[i], from, i ? J.thighR : J.thighL); this.arms[i].plan = this.hand(i, belly); this.legs[i].plan = this.foot(i, belly); }
    this.out.p.set(p); for (let k = 0; k < 3; k++) this.were[k] = p[k]; this.stays(1); this.solve(want, 0); for (let b = 0; b < BONES; b++) { qinvmul(this.gap, b * 4, this.out.q, b * 4, q, b * 4); if (this.gap[b * 4 + 3] < 0) for (let k = 0; k < 4; k++) this.gap[b * 4 + k] *= -1; } this.show(want, 1, 0); this.palms[0] = this.palms[1] = 0; this.busy = 1;
  }
  private lies(l: Limb, from: Pose, a: number) { const { p, q } = from, h = (a + 2) * 3, e = (a + 1) * 3, o = a * 3; l.x = p[h]; l.y = p[h + 1]; l.z = p[h + 2]; l.how = 'lies'; l.n = -1; l.u = 1; l.again = l.known = false; l.yaw = this.yaw; four(l.q, 0, q, (a + 2) * 4); l.held.set(l.q); for (let k = 0; k < 3; k++) l.pole[k] = p[e + k] - (p[o + k] + p[h + k]) / 2; if (Math.hypot(l.pole[0], l.pole[1], l.pole[2]) < 0.02) l.pole[1] += 0.03; }
  /** Metres right, up and back of where he stands up; heights over the ground come with what the limb does there. */
  private hand(i: number, belly: boolean): Move[] {
    if (this.keys === RAIL) return [
      { from: i ? 0.16 : 0.45, to: i ? 0.58 : 0.89, how: 'side', high: 0 },
      { from: i ? 1.2 : 1.4, to: 1.75, how: 'game', high: 0 },
    ];
    const s = i ? 1 : -1;
    if (this.helping && !i) return [
      { from: 0.01, to: 0.23, how: 'side', high: 0 },
      { from: 0.31, to: 0.55, at: belly ? [-0.27, 0, -0.01] : [-0.36, 0, 0.32], how: 'palm', high: 0.05 },
      { from: 1.12, to: 1.46, how: 'side', high: 0 },
      { from: 1.55, to: 1.8, how: 'game', high: 0 },
    ];
    if (this.sore && !i) return [...(belly || s === this.side ? [{ from: 0.02, to: belly ? 0.27 : 0.3, at: belly ? [s * 0.27, 0, -0.01] : [s * 0.4, 0, 0.4], how: 'palm', high: 0.05 } as Move, { from: belly ? 0.98 : 0.84, to: belly ? 1.24 : 1.18, how: 'side', high: 0 } as Move] : [{ from: 0.25, to: 0.7, how: 'side', high: 0 } as Move]), { from: 1.62, to: 1.84, how: 'game', high: 0 }];
    if (belly) return [{ from: 0.02, to: 0.27, at: [s * 0.27, 0, i ? -0.03 : -0.01], how: 'palm', high: 0.05 }, ...(i ? [] : [{ from: 0.98, to: 1.24, how: 'knee', high: 0 } as Move]), { from: i ? LOADED : 1.46, to: i ? 1.66 : 1.78, how: 'game', high: 0 }];
    if (s === this.side) return [{ from: 0.02, to: 0.3, at: [s * 0.4, 0, 0.4], how: 'palm', high: 0.05 }, { from: 0.82, to: i ? 1.4 : 1.5, how: 'game', high: 0 }];
    return [{ from: 0.25, to: 0.6, how: 'knee', high: 0 }, { from: 1.42, to: 1.76, how: 'game', high: 0 }];
  }
  private foot(i: number, belly: boolean): Move[] {
    const s = i ? 1 : -1, x = s * 0.115;
    if (this.keys === RAIL) return i ? [
      { from: 0.08, to: 0.5, at: [x, 0, 0.12], how: 'kneel', high: 0.02 },
      { from: 1.3, to: 1.56, how: 'game', high: 0.09 },
    ] : [
      { from: 0.45, to: 1.05, at: [x, 0, 0.22], how: 'foot', high: 0.08 },
      { from: 1.57, to: 1.79, how: 'game', high: 0.05 },
    ];
    if (belly) { const first: Move = { from: i ? 0.5 : this.sore ? 0.55 : 0.49, to: i ? 0.8 : this.sore ? 0.84 : 0.78, at: [x, 0, 0.45], how: 'kneel', high: 0.02 }; return i ? [first, { from: 1.3, to: 1.56, how: 'game', high: 0.09 }] : [first, { from: this.sore ? 0.85 : 0.78, to: this.sore ? CARRIES + 0.02 : 1.1, at: [-0.13, 0, -0.06], how: 'foot', high: 0.1 }, { from: 1.57, to: 1.79, how: 'game', high: 0.05 }]; }
    if (i === this.front) return [{ from: 0.06, to: 0.42, at: [s * 0.16, 0, -0.12], how: 'foot', high: 0.05 }, { from: 1.57, to: 1.79, how: 'game', high: 0.05 }];
    return [{ from: 0.14, to: 0.5, at: [s * 0.02, 0, 0.0], how: 'folded', high: 0.02 }, { from: 0.62, to: 1.02, at: [x, 0, 0.27], how: 'kneel', high: 0, round: -0.06 }, { from: 1.3, to: 1.56, how: 'game', high: 0.09 }];
  }

  /** The keys at a time, as a smooth way through all of them. */
  private at(t: number) {
    const k = this.keys; let i = 0; while (i < k.length - 2 && k[i + 1][0] <= t) i++; const a = k[i], b = k[i + 1], w = k[Math.max(0, i - 1)], z = k[Math.min(k.length - 1, i + 2)], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3_ = u2 * u, h00 = 2 * u3_ - 3 * u2 + 1, h10 = u3_ - 2 * u2 + u, h01 = 1 - h00, h11 = u3_ - u2;
    for (let n = 1; n < 9; n++) { const slope = (b[n] - a[n]) / h, before = i ? (a[n] - w[n]) / (a[0] - w[0]) : 0, after = i < k.length - 2 ? (z[n] - b[n]) / (z[0] - b[0]) : 0, m = (p: number, r: number) => (p * r <= 0 ? 0 : (2 * p * r) / (p + r)); K[n] = h00 * a[n] + h10 * h * (i ? m(before, slope) : 0) + h01 * b[n] + h11 * h * (i < k.length - 2 ? m(slope, after) : 0); }
    if (this.keys === HIP && this.side > 0) { K[1] = -K[1]; K[7] = -K[7]; K[8] = -K[8]; }
  }
  /** How hips, trunk and head are meant to be turned now. */
  private goals() { const y = this.yaw; qeuler(this.hips, 0, y, K[4] * DEG, K[7] * DEG); qeuler(this.trunk, 0, y, K[5] * DEG, K[8] * DEG); qeuler(this.skull, 0, y, K[6] * DEG, K[8] * DEG * 0.4); }

  /** So much of how he lay is still in him. His trunk goes with his hips and his
   * head with his trunk: each for itself they could turn opposite ways round,
   * and back or neck snapped over. */
  private stays(k: number) {
    qinvmul(q1, 0, this.trunk, 0, this.skull, 0); qinvmul(q0, 0, this.hips, 0, this.trunk, 0); still(this.hips, 0, this.dq[0], k);
    still(q0, 0, this.dq[1], k); qmul(this.trunk, 0, this.hips, 0, q0, 0); still(q1, 0, this.dq[2], k); qmul(this.skull, 0, this.trunk, 0, q1, 0);
  }
  /** `want`: the animator's pose in the world. True while there is something to draw. */
  step(dt: number, want: Pose, x: number, y: number, z: number, yaw: number, vx: number, vz: number, aims: number) {
    if (this.time < 0) return false; const speed = Math.hypot(vx, vz), was = this.time;
    if (this.helping) {
      vx = vz = 0;
      dt = Math.min(dt, (CARRIES - 0.02 - was) / this.rescuePace);
    } else if (this.gathering) { vx = vz = 0; dt = Math.min(dt, Math.max(0, ((this.left > PUSHES ? CARRIES - 0.02 : BENT) - was) / Math.max(0.5, this.readyPace))); }
    else if (this.player && speed > 0.7) this.going = true;
    if (dt <= 0) return true;
    const asks = this.helping || this.going || this.rushing || (!this.gathering && speed > 0.7) || aims > 0.3 || this.urgent;
    this.dt = dt;
    this.pace = this.helping ? this.rescuePace : this.gathering ? this.readyPace : this.urgent ? URGENT : !asks ? this.player && !this.sore ? 1 : this.leisure * this.eased : this.player ? Math.max(PUSH, this.readyPace) : HURRY * (0.5 + 0.5 * this.leisure);
    // Off the knee he starts as a body does, not at full speed in one picture.
    if (this.rescuePace && this.rushing) this.pace = this.springs = Math.min(this.pace, this.springs + dt * 5); else this.springs = this.rescuePace;
    if (this.dazed > 0 && !asks && was + dt * this.pace >= KNEELS && was <= KNEELS) { this.dazed -= dt; if (!this.sore) this.shakes += dt; this.time = KNEELS; this.pace = 0; } else { this.clock += dt; /* a trunk that turns far takes its time, but he is up when he always was */ if (!asks) this.pace = Math.max(this.pace, Math.min(this.leisure, (TAKES - this.time) / Math.max(0.2, UP_BY - this.clock))); this.time += dt * this.pace; this.shakes = Math.max(0, this.shakes - 3 * dt); } const t = this.time, s = this.size;
    this.vx = vx; this.vz = vz;
    if (this.player) {
      this.obstacles(this.out.p);
      if (this.around) this.bearing = false;
    }
    // Once the knee leaves the floor, swing from its last solved pose.
    // Re-solving to a foot already in mid-stride can flip a folded shin.
    if (this.bearing && this.carried && was < CARRIES) {
      this.pushHeight = this.out.p[1] - this.base;
      this.pushLegs.set(this.out.q.subarray(J.thighL * 4));
    }
    // On hands and knees he comes after the game, but not as fast as somebody runs.
    if (t < CARRIES) { const had = Math.hypot(this.ox, this.oz), go = this.player && !this.going ? (this.around ? FROM_CAR * dt : 0) : asks ? (this.going && t > 0.68 ? 1.8 : CRAWLS) * dt : this.cars() ? FROM_CAR * dt : 0; this.ox -= vx * dt; this.oz -= vz * dt; const d = Math.hypot(this.ox, this.oz); if (d > 1e-4) { const limit = this.going ? BEHIND * (1 - smooth(0.52, 1.01, t)) : BEHIND; const k = Math.min(Math.max(limit, had - go), Math.max(0, d - go)) / d; this.ox *= k; this.oz *= k; } }
    else { if (this.carriedAt < 0) this.carriedAt = Math.hypot(this.ox, this.oz); const left = asks && (!this.player || this.going) ? Math.exp(-dt * 9) : was < TAKES ? clamp((ends(t) + 1e-4) / (ends(was) + 1e-4)) : 0; this.ox *= left; this.oz *= left; }
    // Turned as far as the game has him, slowly while he is down.
    if (this.player && this.around) yaw = this.turnClear(yaw, t);
    { const all = wrap(yaw - this.yaw), rest = Math.max(0.06, (TAKES - 0.12 - t) / Math.max(0.5, this.pace)), rate = clamp(Math.abs(all) / rest * 1.25, 0, t < 0.2 ? 0.5 : t < CARRIES ? 1.6 + 1.2 * clamp(Math.abs(this.turn) - 1.6) : 4.4); this.yaw = wrap(this.yaw + clamp(all, -rate * dt, rate * dt)); }
    const h = dt * this.pace; this.at(Math.min(t, TAKES)); this.goals(); if (this.shakes > 0) { const k = smooth(0, 0.25, this.shakes), a = this.shakes * 11; qeuler(q0, 0, 0.34 * k * Math.sin(a), -0.22 * k, 0.07 * k * Math.sin(a + 0.6)); qmul(this.skull, 0, this.skull, 0, q0, 0); } const c = Math.cos(this.yaw), n = Math.sin(this.yaw), k = 1 - smooth(0, 0.55, t), O = this.out.p;
    let gx = x + this.ox, gz = z + this.oz;
    O[0] = gx + (K[1] * c + K[3] * n) * s; O[2] = gz + (K[3] * c - K[1] * n) * s;
    // Pivot around the hip on the ground. Once the palm is down, bring the
    // hips and the free limb targets forward together. Keep the running
    // offset separate so it cannot accumulate an extra catch-up step.
    // A self-revive starts from a crawl. His hip must follow the tucked
    // leg as it folds, or he misses his rest on the knee.
    if (this.player && !this.sore && this.keys !== RAIL && t < 0.85) {
      const hold = 1 - smooth(this.going ? 0.37 : 0.55, 0.85, t);
      const dx = (this.off[0] - O[0]) * hold, dz = (this.off[2] - O[2]) * hold;
      O[0] += dx; O[2] += dz; gx += dx; gz += dz;
    }
    const under = this.floor(O[0], O[2], Math.max(O[1], this.base) + 0.3), to = under + (y - under) * smooth(0.9, 1.5, t); this.base += clamp(to - this.base, -1.2 * h, 1.2 * h); O[1] = this.base + K[2] * s + this.off[1] * k;
    if (this.player && this.around) {
      const px = O[0], pz = O[2];
      this.room(O); gx += O[0] - px; gz += O[2] - pz;
    }
    this.stays(k);
    if (this.player && (aims > 0 || this.recoil > 0)) {
      const line = this.sights * aims;
      qblend(this.trunk, 0, this.trunk, 0, want.q, J.chest * 4, line);
      qblend(this.skull, 0, this.skull, 0, want.q, J.head * 4, line);
      if (this.recoil > 0) {
        this.recoil = Math.max(0, this.recoil - dt);
        const kick = Math.sin(Math.PI * this.recoil / 0.26) * (1 - 0.55 * line);
        qeuler(q0, 0, 0, -0.14 * kick, this.side * 0.08 * kick);
        qmul(this.trunk, 0, this.trunk, 0, q0, 0);
        qmul(this.skull, 0, this.skull, 0, q0, 0);
      }
    }
    // Whoever runs off takes his feet up, the one that was behind him first.
    if (asks && this.carried && (!this.player || this.going)) for (let i = 0; i < 2; i++) { const l = this.legs[i], next = l.plan[l.n + 1]; if (next?.how === 'game' && t < next.from && (this.going || l.u >= 1 && (i !== this.front || this.gone > 0.12))) { l.n++; l.how = 'game'; l.u = 0; l.took = this.going ? (i === this.front ? 0.25 : 0.2) : 0.3; l.clock = 0; l.again = false; this.leaves(l); } }
    for (let k = 0; k < 3; k++) { this.went[k] = O[k] - this.were[k]; this.were[k] = O[k]; }
    for (let i = 0; i < 2; i++) { this.move(this.legs[i], h, want, i, gx, gz, true); }
    if (asks && !this.gathering && (t >= LOADED || this.player && aims > 0.3 && t > 0.63)) for (const l of this.arms) if (l.how !== 'game') { l.n = l.plan.length - 1; l.how = 'game'; l.u = 0; l.took = this.player && aims > 0.3 ? 0.31 : 0.36; l.clock = 0; l.again = false; this.leaves(l); }
    this.heights();
    if (this.pushHeight > 0) O[1] = this.base + this.pushHeight;
    if (this.going && !this.carried) {
      // With the palm planted, push the hip clear before travelling.
      const high = smooth(0.25, 0.38, t) * (1 - smooth(0.54, 0.82, t));
      O[1] = Math.max(O[1], this.base + (0.11 + 0.12 * high) * s);
      if (t > 0.82) this.plantKnee();
    }
    for (let i = 0; i < 2; i++) this.move(this.arms[i], h, want, i, gx, gz, false);
    // As soon as a foot carries him, whoever runs is the animator's.
    // A held rescue also transfers weight to both feet when standing still.
    const out = this.player && !this.going && !this.rescuePace ? smooth(1.6, TAKES, t)
      : asks ? (this.carried ? Math.min(1, this.gone + dt / (this.urgent ? 0.18 : this.player ? (this.rescuePace && !this.going ? 0.45 : FIRST_STEP) : 0.38)) : 0)
      : smooth(1.6, TAKES, t); this.gone = Math.max(this.gone, out); this.solve(want, t); this.show(want, 1 - smooth(0, 0.34, t), this.gone * this.gone * (3 - 2 * this.gone));
    for (let i = 0; i < 2; i++) { const a = this.arms[i]; this.palms[i] = a.how === 'palm' ? smooth(0.5, 1, a.u) : a.how === 'knee' || a.how === 'side' ? 0.5 * a.u : this.palms[i] * (1 - Math.min(1, h * 9)); } { const a = this.arms[0]; this.busy = a.how === 'game' ? 1 - smooth(0.1, 1, a.u) : 1; }
    // How fast his trunk really turned, whatever turned it: the keys, how he lay, or the way back to the animator.
    { const o = J.chest * 3, D = this.up_, x = O[o] - O[0], y_ = O[o + 1] - O[1], z = O[o + 2] - O[2], l = Math.hypot(x, y_, z) || 1, turned = D[0] > 2 ? 0 : Math.acos(clamp((x * D[0] + y_ * D[1] + z * D[2]) / l, -1, 1)) / dt; D[0] = x / l; D[1] = y_ / l; D[2] = z / l; if (this.pace > 0.05) this.eased += (clamp(EASY * this.pace / Math.max(turned, 1e-3), 0.4, 1) - this.eased) * (1 - Math.exp(-dt * 22)); }
    // Helped up he goes faster than the clock was made for: he is the animator's when he is wholly there, not half way.
    if (this.gone >= 1 || t > TAKES + 0.05 && !(this.rescuePace && asks && this.gone > 0)) { this.time = -1; this.palms[0] = this.palms[1] = this.busy = 0; }
    return true;
  }
  /** Where hips have to be for knees that carry, and never higher than a foot that carries can reach. */
  private heights() {
    const O = this.out.p, r = this.bones.rest, s = this.size; let y = 0, w = 0, most = 9;
    for (let i = 0; i < 2; i++) { const l = this.legs[i], b = (i ? J.thighR : J.thighL) * 3; rotate(t3, 0, this.hips, 0, (r[b] - r[0]) * s, (r[b + 1] - r[1]) * s, (r[b + 2] - r[2]) * s); const on = l.how === 'kneel' ? smooth(0.65, 1, l.u) : 0;
      if (on) { const kx = l.x - Math.sin(l.yaw) * this.L[3] * 0.985, kz = l.z - Math.cos(l.yaw) * this.L[3] * 0.985, d = Math.hypot(O[0] + t3[0] - kx, O[2] + t3[2] - kz), up = Math.sqrt(Math.max(0.02, this.L[2] ** 2 - d * d)); y += on * (this.floor(kx, kz, O[1]) + KNEE * s + up - t3[1]); w += on; }
      if (l.u >= 1 && l.how !== 'lies') { const d = Math.hypot(O[0] + t3[0] - l.x, O[2] + t3[2] - l.z), full = (this.L[2] + this.L[3]) * 0.985; most = Math.min(most, l.y + Math.sqrt(Math.max(0.01, full * full - d * d)) - t3[1]); } }
    // On his side he lies on a shoulder and a hip, not in the ground with them.
    { let up = -9; for (let i = 0; i < 2; i++) { const S = this.shoulder(i), b = (i ? J.thighR : J.thighL) * 3; up = Math.max(up, this.floor(S[0], S[2], S[1] + 0.4) + 0.085 * s - S[1]); rotate(t3, 0, this.hips, 0, (r[b] - r[0]) * s, (r[b + 1] - r[1]) * s, (r[b + 2] - r[2]) * s); up = Math.max(up, this.floor(O[0] + t3[0], O[2] + t3[2], O[1] + 0.4) + 0.085 * s - O[1] - t3[1]); }
      // And as long as no knee and no foot carries him, hip or shoulder lie on the ground (or on the backpack, which is so thick).
      if (up < 0) up = this.keys === RAIL ? 0 : Math.min(0, up + PACK * s) * smooth(0, 0.12, this.time) * (1 - smooth(0.3, 0.5, this.time)); { /* A bar beside him is no ground he lies on: he is not lifted on to it. */ up = Math.min(up, 0.15); if (this.time > 0.1) up = clamp(up, this.shoved - 1.5 * this.dt, this.shoved + 1.5 * this.dt); this.shoved = up; } O[1] += up; }
    { /* A knee that leaves the ground lets him down or up as fast as a man moves, not within one picture. */ const to = w ? (y / w - O[1]) * Math.min(1, w) : 0, most = LIFTS * Math.max(1, this.pace) * this.dt; this.lift += clamp(to - this.lift, -most, most); O[1] += this.lift; } const dip = clamp(O[1] - most, 0, 0.25); this.dip += clamp(dip - this.dip, -1.6 * this.dt, 1.6 * this.dt); O[1] -= this.dip;
  }
  /** Land the trailing shin once. At a run the player's centre can cross the
   * entire length of the shin in one swing. Solve up from the point of support
   * instead of pulling the ankle along every time the hip overtakes it. */
  private plantKnee() {
    const i = 1 - this.front, leg = this.legs[i];
    if (leg.how !== 'kneel' || this.around) return;
    const p = this.out.p, r = this.bones.rest, b = (i ? J.thighR : J.thighL) * 3;
    const s = this.size, k = this.knee, weight = smooth(0.82, 1.06, this.time);
    rotate(t3, 0, this.hips, 0, (r[b] - r[0]) * s, (r[b + 1] - r[1]) * s, (r[b + 2] - r[2]) * s);
    const x = p[0] + t3[0], z = p[2] + t3[2];
    if (!this.bearing) {
      const lead = Math.min(0.036, 0.19 * s / Math.max(0.1, Math.hypot(this.vx, this.vz)));
      k[0] = x + this.vx * lead; k[2] = z + this.vz * lead;
      k[1] = this.floor(k[0], k[2], p[1]) + KNEE * s;
      leg.yaw = this.yaw;
      this.bearing = weight >= 1;
    }
    const dx = k[0] - x, dz = k[2] - z;
    const up = Math.sqrt(Math.max(0.04 * s * s, this.L[2] ** 2 - dx * dx - dz * dz));
    const c = Math.cos(leg.yaw), n = Math.sin(leg.yaw);
    const ankle = this.floor(k[0] + n * this.L[3], k[2] + c * this.L[3], p[1]) + TOES * s;
    const back = Math.sqrt(Math.max(0, this.L[3] ** 2 - (ankle - k[1]) ** 2));
    leg.x += (k[0] + n * back - leg.x) * weight;
    leg.y += (ankle - leg.y) * weight;
    leg.z += (k[2] + c * back - leg.z) * weight;
    p[1] += (k[1] + up - t3[1] - p[1]) * weight;
    if (this.bearing) leg.u = 1;
    else leg.u = weight;
  }
  /** One limb along its plan. */
  private move(l: Limb, h: number, want: Pose, i: number, gx: number, gz: number, leg: boolean) {
    if (leg && i !== this.front && this.bearing && !this.carried) return;
    // As long as the game keeps him down the animator still lies there. He comes up over his own feet: the one behind him gets its sole on the ground, and the hand on his knee pushes until he stands.
    if (this.gathering && leg && l.how === 'kneel' && l.plan[l.n + 1]?.how === 'game') l.plan.splice(l.n + 1, 1, { from: CARRIES + 0.01, to: 1.44, at: [(i ? 1 : -1) * 0.115, 0, 0.06], how: 'foot', high: 0.04 }, { from: BENT, to: BENT + 0.14, how: 'game', high: 0.015 });
    const t = this.time, after = l.plan[l.n + 1], next = this.gathering && after?.how === 'game' && (leg || l.how === 'knee') ? undefined : after, s = this.size; let far = false; if (!leg && l.how === 'palm' && l.u >= 1) { const o = (i ? J.armR : J.armL) * 3, S = this.shoulder(i); void o; far = Math.hypot(l.x - S[0], l.y - S[1], l.z - S[2]) > (this.L[0] + this.L[1]) * 0.985; }
    if (next && (t >= next.from || (far && t > 0.6)) && !(l.again && l.u < 1)) { l.n++; l.how = next.how; l.u = 0; l.took = next.to - next.from; l.clock = 0; l.again = false; this.leaves(l); }
    else if (l.n >= 0 && l.u >= 1 && (l.how === 'palm' || l.how === 'kneel' || l.how === 'foot')) { // it carries him, unless he has been taken too far away from it
      const m = l.plan[l.n]; this.place(m, gx, gz, l.yaw, i, leg); if (Math.hypot(P[0] - l.x, P[2] - l.z) > (leg ? 0.34 : 0.3) * s || far) { l.u = 0; l.took = this.going && leg ? 0.11 : 0.15; l.clock = 0; l.again = true; this.leaves(l); } }
    if (l.n < 0) { const y = this.floor(l.x, l.z, l.y + 0.25) + (leg ? 0.075 : 0.05) * s; if (l.y < y) l.y = y; return; } // still lies as he fell
    // The ankle tucked under a rolling hip is free. If it stays behind
    // while the hip goes past it, the shin can cross the thigh backwards.
    if (this.going && leg && (l.how === 'folded' || (l.how === 'kneel' && l.plan[l.n - 1]?.how === 'folded' && !l.again))) {
      l.fx += this.went[0]; l.fz += this.went[2];
      if (l.how === 'folded' && l.u >= 1) { l.x += this.went[0]; l.z += this.went[2]; }
    }
    const m = l.plan[l.n]; if (l.u >= 1 && m.how !== 'game' && m.how !== 'knee' && m.how !== 'side') return; l.clock += h; gone[0] = l.x + this.went[0]; gone[1] = l.y + this.went[1]; gone[2] = l.z + this.went[2]; l.u = clamp(l.clock / l.took); const u = l.u * l.u * (3 - 2 * l.u), bow = Math.sin(Math.PI * l.u) * (l.again ? 0.05 : m.high) * s;
    if (m.how === 'game') {
      const b = leg ? (i ? J.footR : J.footL) : i ? J.handR : J.handL, W = want.p; if (leg) {
        // Swing from the hip once the leg is unloaded.
        if (this.going && i !== this.front) { l.fx += this.went[0]; l.fz += this.went[2]; }
        l.x = l.fx + (W[b * 3] - l.fx) * u; l.y = l.fy + (W[b * 3 + 1] - l.fy) * u + bow; l.z = l.fz + (W[b * 3 + 2] - l.fz) * u; }
      else { // as the animator holds it, but from the chest he has now
        qmul(q0, 0, this.trunk, 0, conj(want.q, J.chest * 4), 0); rotate(t3, 0, q0, 0, W[b * 3] - W[J.chest * 3], W[b * 3 + 1] - W[J.chest * 3 + 1], W[b * 3 + 2] - W[J.chest * 3 + 2]); const C = this.out.p, o = J.chest * 3; l.x = l.fx + (C[o] + t3[0] - l.fx) * u; l.y = l.fy + (C[o + 1] + t3[1] - l.fy) * u; l.z = l.fz + (C[o + 2] + t3[2] - l.fz) * u; this.follow(l, gone[0], gone[1], gone[2]); }
      if (leg) qblend(l.q, 0, l.fq, 0, want.q, b * 4, u); else { qmul(q1, 0, q0, 0, want.q, b * 4); qblend(l.q, 0, l.fq, 0, q1, 0, u); }
      if (!leg) this.wrist(l);
      const a = b - 2, e = b - 1; for (let k = 0; k < 3; k++) d0[k] = W[e * 3 + k] - (W[a * 3 + k] + W[b * 3 + k]) / 2; if (!leg) { rotate(d0, 0, q0, 0, d0[0], d0[1], d0[2]); } this.pole(l, d0[0], d0[1], d0[2], u); return;
    }
    const yaw = m.how === 'palm' || m.how === 'side' || leg ? this.yaw : l.yaw; const rides = m.how === 'knee' || m.how === 'side'; if (l.u < 1 || rides) { if (l.u < 0.85 || rides) l.yaw = yaw; this.place(m, gx, gz, l.yaw, i, leg); l.tx = P[0]; l.ty = P[1]; l.tz = P[2]; }
    l.x = l.fx + (l.tx - l.fx) * u; l.y = l.fy + (l.ty - l.fy) * u + bow; l.z = l.fz + (l.tz - l.fz) * u; if (m.round && !l.again) { const o = m.round * Math.sin(Math.PI * l.u) * (i ? 1 : -1) * s; l.x += Math.cos(l.yaw) * o; l.z -= Math.sin(l.yaw) * o; } { const low = this.floor(l.x, l.z, l.y + 0.3) + (leg ? 0.07 : 0.045) * s; if (l.y < low) l.y = low; }
    // A hand on its way through the air is no faster than an arm.
    if (!leg && rides) this.follow(l, gone[0], gone[1], gone[2]);
    // How the hand lies, how the foot stands, and where elbow and knee point.
    const c = Math.cos(l.yaw), n = Math.sin(l.yaw), side = i ? 1 : -1, w = (X: number, Y: number, Z: number) => this.pole(l, X * c + Z * n, Y, Z * c - X * n, u);
    if (leg) { qeuler(q1, 0, l.yaw - (m.how === 'foot' ? side * 0.12 : 0), (m.how === 'foot' ? 0 : m.how === 'kneel' ? -72 : -58) * DEG, m.how === 'folded' ? side * 0.9 : 0); qblend(l.q, 0, l.fq, 0, q1, 0, u); if (m.how === 'foot') w(side * 0.22, 0.75, -0.65); else if (m.how === 'folded') w(side, 0.02, -0.35); else w(side * 0.1, -0.35, -0.94); }
    else if (m.how === 'palm') { const out = this.keys === HIP ? side * 0.75 : side * -0.12, X = out * c - (this.keys === HIP ? -0.66 : 1) * n, Z = -(this.keys === HIP ? -0.66 : 1) * c - out * n; this.flat(q1, i, X, -0.04, Z, 0, -1, 0); qblend(l.q, 0, l.fq, 0, q1, 0, u); if (this.keys === HIP) w(side * 0.5, 0.25, 0.85); else w(side * 0.8, 0.35, 0.62); }
    else if (m.how === 'side') { const X = -side * 0.72, Z = -0.55; this.flat(q1, i, X * c + Z * n, -0.35, Z * c - X * n, -side * 0.75 * c + 0.6 * n, 0, side * 0.75 * n + 0.6 * c); qblend(l.q, 0, l.fq, 0, q1, 0, u); w(side * 0.9, 0.05, 0.6); }
    else { this.flat(q1, i, -n - side * 0.45 * c, -0.55, -c + side * 0.45 * n, 0, -1, 0); qblend(l.q, 0, l.fq, 0, q1, 0, u); w(side * 0.9, 0.05, 0.4); }
    if (!leg) this.wrist(l);
  }
  /** Where that arm begins, with the trunk as it is meant to be now. */
  private shoulder(i: number) { const O = this.out.p, r = this.bones.rest, s = this.size, c = J.spine2 * 3, a = (i ? J.armR : J.armL) * 3; rotate(t3, 0, this.hips, 0, (r[c] - r[0]) * s, (r[c + 1] - r[1]) * s, (r[c + 2] - r[2]) * s); rotate(u3, 0, this.trunk, 0, (r[a] - r[c]) * s, (r[a + 1] - r[c + 1]) * s, (r[a + 2] - r[c + 2]) * s); for (let k = 0; k < 3; k++) u3[k] += O[k] + t3[k]; return u3; }
  private follow(l: Limb, x: number, y: number, z: number) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz), most = 7 * this.dt; if (d <= most) return; const k = most / d; l.x = x + dx * k; l.y = y + dy * k; l.z = z + dz * k; }
  /** How far his hips have gone since the last picture: hands go with them. */ private readonly went = f(3); private readonly were = f(3);
  /** A hand turns no faster than a wrist does. */
  private wrist(l: Limb) { const h = l.held, q = l.q; if (h[3] || h[0] || h[1] || h[2]) { const a = 2 * Math.acos(Math.min(1, Math.abs(h[0] * q[0] + h[1] * q[1] + h[2] * q[2] + h[3] * q[3]))), most = WRIST * this.dt; if (a > most) qblend(q, 0, h, 0, q, 0, most / a); } h.set(q); }
  private leaves(l: Limb) { l.fx = l.x; l.fy = l.y; l.fz = l.z; l.fq.set(l.q); l.fpole.set(l.pole); }
  private pole(l: Limb, x: number, y: number, z: number, u: number) { const n = Math.hypot(x, y, z) || 1, m = Math.hypot(l.fpole[0], l.fpole[1], l.fpole[2]) || 1; l.pole[0] = l.fpole[0] / m * (1 - u) + x / n * u; l.pole[1] = l.fpole[1] / m * (1 - u) + y / n * u; l.pole[2] = l.fpole[2] / m * (1 - u) + z / n * u; }
  private readonly close = [newThing(), newThing(), newThing(), newThing()]; private around = 0;
  private obstacles(p: Float32Array) {
    this.around = 0;
    if (!this.ground) return;
    const n = this.ground.near(p[0], p[1], p[2], 1.2, this.close);
    for (let i = 0; i < n; i++) {
      const b = this.close[i];
      if (b.kind === 'man' || b.horse || b.y + b.hy <= this.base + 0.16) continue;
      this.close[i] = this.close[this.around]; this.close[this.around++] = b;
    }
  }
  /** Turn along a nearby face before unfolding, keeping room for the pack
   * behind the shoulders and the head in front. */
  private turnClear(yaw: number, t: number) {
    const p = this.out.p;
    let best = Infinity, face = yaw;
    for (let i = 0; i < this.around; i++) {
      const b = this.close[i], w = closest(b, p[0], b.y, p[2]);
      if (w.d > 0.58 * this.size || w.d >= best) continue;
      const along = Math.atan2(-w.nz, w.nx);
      face = Math.abs(wrap(along - this.yaw)) < Math.PI / 2 ? along : along + Math.PI;
      best = w.d;
    }
    const clear = (1 - smooth(0.26, 0.58, best / this.size)) * (1 - smooth(0.96, 1.54, t));
    return yaw + wrap(face - yaw) * clear;
  }
  private room(p: Float32Array) {
    // Allow the shoulders to roll away first, before the hips leave the floor.
    const r = this.size * (this.keys === RAIL ? 0.15 + 0.33 * smooth(0.2, 0.71, this.time) : 0.15 + 0.18 * smooth(0.15, 0.82, this.time));
    for (let i = 0; i < this.around; i++) {
      const b = this.close[i], w = closest(b, p[0], b.y, p[2]);
      if (w.d >= r) continue;
      const dx = (r - w.d) * w.nx, dz = (r - w.d) * w.nz;
      p[0] += dx; p[2] += dz;
      this.ox += dx; this.oz += dz;
    }
  }
  /** Asked once a picture: does a car stand within his reach? Then he gets up away from it, and puts no hand and no foot into it. */
  private cars() { const O = this.out.p; this.around = this.ground ? this.ground.near(O[0], O[1], O[2], 1.2, this.close) : 0; for (let n = 0; n < this.around; n++) if (this.close[n].kind === 'car') return true; this.around = 0; return false; }
  private outside() { for (let n = 0; n < this.around; n++) { const t = this.close[n]; if (!this.player && t.kind !== 'car') continue;
    if (this.player) {
      // Keep targets on this side of even a thin door. A point beyond its
      // far face has a positive distance too, so use the hip's normal.
      const o = this.out.p, h = closest(t, o[0], t.y, o[2]);
      const d = h.d + h.nx * (P[0] - o[0]) + h.nz * (P[2] - o[2]);
      if (d < BESIDE) { P[0] += h.nx * (BESIDE - d); P[2] += h.nz * (BESIDE - d); }
      continue;
    }
    const w = closest(t, P[0], t.y, P[2]), l = Math.hypot(w.nx, w.nz), d = BESIDE - w.d; if (l < 0.5 || d <= 0) continue; P[0] += w.nx / l * d; P[2] += w.nz / l * d; } }
  /** Where a move ends, in the world. */
  private place(m: Move, gx: number, gz: number, yaw: number, i: number, leg: boolean) {
    const s = this.size; if (m.how === 'side') { const O = this.out.p, o = J.spine2 * 3, k = i ? 1 : -1; rotate(t3, 0, this.trunk, 0, k * 0.15 * s, 0.02 * s, -0.13 * s); for (let a = 0; a < 3; a++) P[a] = O[o + a] + t3[a]; return; }
    if (m.how === 'knee') { const a = this.front ? J.calfR : J.calfL, o = a * 3, O = this.out.p; P[0] = O[o]; P[1] = O[o + 1] + 0.1 * s; P[2] = O[o + 2]; const c = Math.cos(this.yaw), n = Math.sin(this.yaw); P[0] += 0.05 * s * n; P[2] += 0.05 * s * c; return; }
    const [X, , Z] = m.at!, c = Math.cos(yaw), n = Math.sin(yaw), z = m.how === 'kneel' ? Z + this.L[3] * 0.985 / s : Z; P[0] = gx + (X * c + z * n) * s; P[2] = gz + (z * c - X * n) * s; if (this.going && leg && (m.how === 'foot' || m.how === 'kneel')) {
      // Meet the support just ahead of the advancing hips. The foot can stay
      // there until the hips have passed it, instead of falling out of reach.
      const lead = Math.min(0.045, 0.22 * s / Math.max(0.1, Math.hypot(this.vx, this.vz)));
      P[0] += this.vx * lead; P[2] += this.vz * lead;
    }
    if (this.around) this.outside(); const top = Math.max(this.base, this.out.p[1]) + 0.4; for (let k = 0; k < 4 && this.rock(P[0], P[2], top); k++) { P[0] += (this.out.p[0] - P[0]) * 0.35; P[2] += (this.out.p[2] - P[2]) * 0.35; }
    P[1] = this.floor(P[0], P[2], top) + (leg ? (m.how === 'foot' ? SOLE : m.how === 'kneel' ? TOES : 0.1) : i && this.armed ? FIST : PALM) * s;
  }
  private flat(o: Float32Array, i: number, ux: number, uy: number, uz: number, nx: number, ny: number, nz: number) {
    const r = this.bones.rest, h = (i ? J.handR : J.handL) * 3, k = (i ? J.fingR : J.fingL) * 3, side = i ? 1 : -1; d0[0] = r[k] - r[h]; d0[1] = r[k + 1] - r[h + 1]; d0[2] = r[k + 2] - r[h + 2]; n0[0] = -side * 0.66; n0[1] = -0.72; n0[2] = 0; const d = n0[0] * d0[0] + n0[1] * d0[1], l = d0[0] ** 2 + d0[1] ** 2 + d0[2] ** 2; for (let a = 0; a < 3; a++) n0[a] -= d0[a] * d / l; qturn(o, 0, d0, n0, ux, uy, uz, nx, ny, nz);
  }

  /** Every bone from hips, trunk, head and the ends of the limbs. */
  private solve(want: Pose, t: number) {
    void t; const { p: O, q: Q } = this.out, r = this.bones.rest, par = this.bones.parent, s = this.size, put = (b: number) => { const a = par[b]; rotate(t3, 0, Q, a * 4, (r[b * 3] - r[a * 3]) * s, (r[b * 3 + 1] - r[a * 3 + 1]) * s, (r[b * 3 + 2] - r[a * 3 + 2]) * s); for (let k = 0; k < 3; k++) O[b * 3 + k] = O[a * 3 + k] + t3[k]; }, ride = (b: number) => { const a = par[b]; qinvmul(q0, 0, want.q, a * 4, want.q, b * 4); qmul(Q, b * 4, Q, a * 4, q0, 0); put(b); };
    four(Q, 0, this.hips, 0); for (let b = 1; b < 4; b++) { qblend(Q, b * 4, this.hips, 0, this.trunk, 0, b / 3); put(b); } qblend(Q, J.neck * 4, this.trunk, 0, this.skull, 0, 0.5); put(J.neck); four(Q, J.head * 4, this.skull, 0); put(J.head);
    for (let i = 0; i < 2; i++) { const cl = i ? J.clavR : J.clavL, a = cl + 1; ride(cl); put(a); if (this.reaches(i, cl)) put(a); this.bend(this.arms[i], a, 0, ELBOW, i); four(Q, (a + 2) * 4, this.arms[i].q, 0); put(a + 2); for (let b = a + 3; b < a + 6; b++) ride(b); }
    for (let i = 0; i < 2; i++) { const a = i ? J.thighR : J.thighL; put(a); this.bend(this.legs[i], a, 2, KNEE, i); four(Q, (a + 2) * 4, this.legs[i].q, 0); put(a + 2); qeuler(q0, 0, 0, this.legs[i].how === 'kneel' ? 0.9 * this.legs[i].u : 0, 0); qmul(Q, (a + 3) * 4, Q, (a + 2) * 4, q0, 0); put(a + 3); }
  }
  /** A palm that carries him stays where it is: before the arm gets too short, that shoulder comes down to it. */
  private reaches(i: number, cl: number) {
    const l = this.arms[i]; if (l.how !== 'palm' || l.u < 1) return false; const { p: O, q: Q } = this.out, c = cl * 3, a = c + 3, x = l.x - O[a], y = l.y - O[a + 1], z = l.z - O[a + 2], d = Math.hypot(x, y, z), over = Math.min(0.08, d - (this.L[0] + this.L[1]) * 0.985); if (over <= 0) return false;
    const ux = O[a] - O[c], uy = O[a + 1] - O[c + 1], uz = O[a + 2] - O[c + 2], n = Math.hypot(ux, uy, uz) || 1, k = Math.min(over * 1.5, n * 0.7) / d; const vx = ux + x * k, vy = uy + y * k, vz = uz + z * k, m = Math.hypot(vx, vy, vz) || 1;
    q0[0] = (uy * vz - uz * vy) / (n * m); q0[1] = (uz * vx - ux * vz) / (n * m); q0[2] = (ux * vy - uy * vx) / (n * m); q0[3] = 1 + (ux * vx + uy * vy + uz * vz) / (n * m); const w = Math.hypot(q0[0], q0[1], q0[2], q0[3]); for (let b = 0; b < 4; b++) q0[b] /= w; qmul(Q, cl * 4, q0, 0, Q, cl * 4); return true;
  }
  /** Two bones from `a` to where the limb ends. The joint between them stays out of the ground. */
  private bend(l: Limb, a: number, n: number, off: number, side: number) {
    const { p: O, q: Q } = this.out, r = this.bones.rest, A = this.L[n], B = this.L[n + 1], o = a * 3; let dx = l.x - O[o], dy = l.y - O[o + 1], dz = l.z - O[o + 2]; const d = Math.hypot(dx, dy, dz) || 1e-6, L = clamp(d, Math.abs(A - B) + 0.12 * (A + B), (A + B) * 0.995); dx /= d; dy /= d; dz /= d;
    // A hand that passes close by its shoulder would whip the whole arm round in two pictures.
    if (!n) { const D = l.dir; if (l.known) { const c = clamp(D[0] * dx + D[1] * dy + D[2] * dz, -1, 1), a = Math.acos(c), most = SWINGS * (1 + 2.5 * smooth(0.45, 0.95, l.u)) * Math.max(1, this.pace) * this.dt; if (a > most) { const S = Math.max(1e-3, Math.sin(a)), A_ = Math.sin(a - most) / S, B_ = Math.sin(most) / S; dx = D[0] * A_ + dx * B_; dy = D[1] * A_ + dy * B_; dz = D[2] * A_ + dz * B_; const m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m; } } D[0] = dx; D[1] = dy; D[2] = dz; }
    const k = (A * A + L * L - B * B) / (2 * L), h = Math.sqrt(Math.max(0, A * A - k * k)); let px = l.pole[0], py = l.pole[1], pz = l.pole[2]; { const s = px * dx + py * dy + pz * dz; px -= dx * s; py -= dy * s; pz -= dz * s; let m = Math.hypot(px, py, pz) || 1; px /= m; py /= m; pz /= m; const X = (side ? 1 : -1) * Math.cos(this.yaw), Z = (side ? -1 : 1) * Math.sin(this.yaw), e = X * dx + Z * dz, more = Math.max(0, 0.18 - px * X - pz * Z) * (l.how === 'lies' ? 0 : l.n ? 1 : l.u); px += (X - dx * e) * more; py -= dy * e * more; pz += (Z - dz * e) * more; m = Math.hypot(px, py, pz) || 1; px /= m; py /= m; pz /= m; }
    // Round the line from end to end: how far that joint is from the top of its circle. It never goes round below, where the ground is, nor faster than a limb goes.
    const cx = O[o] + dx * k, cy = O[o + 1] + dy * k, cz = O[o + 2] + dz * k, low = this.floor(cx + px * h, cz + pz * h, Math.max(cy, l.y) + 0.2) + (off + (n && this.going && !this.carried ? 0.06 * smooth(0.36, 0.64, this.time) * (side === this.front ? 1 : 1 - smooth(0.94, 1.06, this.time)) : 0)) * this.size, flat = Math.sqrt(Math.max(1e-6, 1 - dy * dy)), ex = -dx * dy / flat, ey = flat, ez = -dz * dy / flat, gx = dy * ez - dz * ey, gy = dz * ex - dx * ez, gz = dx * ey - dy * ex, J_ = l.joint;
    const top = h > 0.01 ? (low - cy) / (h * flat) : -1, room = top <= -1 ? Math.PI : Math.acos(Math.min(1, top)); let a0 = Math.atan2(px * gx + py * gy + pz * gz, px * ex + py * ey + pz * ez); a0 = clamp(a0, -room, room);
    // A knee bends one way only: it points where his hips look, as long as his leg does not stand out sideways.
    if (n) { rotate(t3, 0, this.hips, 0, 1, 0, 0); const wx = t3[1] * dz - t3[2] * dy, wy = t3[2] * dx - t3[0] * dz, wz = t3[0] * dy - t3[1] * dx; if (Math.hypot(wx, wy, wz) > 0.3) { const at = Math.atan2(wx * gx + wy * gy + wz * gz, wx * ex + wy * ey + wz * ez), off_ = wrap(a0 - at); if (Math.abs(off_) > KNEES) a0 = clamp(wrap(at + Math.sign(off_) * KNEES), -room, room); } }
    if (l.known) { const s = J_[0] * dx + J_[1] * dy + J_[2] * dz, bx = J_[0] - dx * s, by = J_[1] - dy * s, bz = J_[2] - dz * s; if (Math.hypot(bx, by, bz) > 0.05) { let was = Math.atan2(bx * gx + by * gy + bz * gz, bx * ex + by * ey + bz * ez), go = a0 - was; if (flat < 0.45 || room > 3.1) go = wrap(go); else if (n && Math.abs(go) > Math.PI && l.how !== 'folded') go = Math.sign(was) * room - was; /* below is the ground: he does not lift that knee over his back to get to the other side. While the shin folds under him, over a hip, it does go that way, before him: kept back there too it stayed on the wrong side for a third of a second. */ const most = this.dt * TURNS * Math.max(1, this.going && n ? HURRY : this.pace) * (Math.abs(was) > room ? 1.6 : 1); go = clamp(go, -most, most); a0 = wrap(was + go); } }
    if (n && side !== this.front && this.going && !this.around && !this.carried && l.how === 'kneel' && this.time > 0.82) {
      // The knee, hip and ankle form a triangle with both bone lengths fixed.
      const x = this.knee[0] - cx, y = this.knee[1] - cy, z = this.knee[2] - cz;
      const to = Math.atan2(x * gx + y * gy + z * gz, x * ex + y * ey + z * ez);
      a0 += wrap(to - a0) * smooth(0.84, 1.06, this.time);
    }
    { const C = Math.cos(a0), S = Math.sin(a0); px = ex * C + gx * S; py = ey * C + gy * S; pz = ez * C + gz * S; } J_[0] = px; J_[1] = py; J_[2] = pz; l.known = true;
    const ux = dx * k + px * h, uy = dy * k + py * h, uz = dz * k + pz * h, vx = dx * L - ux, vy = dy * L - uy, vz = dz * L - uz; let hx = uy * vz - uz * vy, hy = uz * vx - ux * vz, hz = ux * vy - uy * vx; if (hx * hx + hy * hy + hz * hz < 1e-9) { hx = dy * pz - dz * py; hy = dz * px - dx * pz; hz = dx * py - dy * px; }
    const e = (a + 1) * 3, w = (a + 2) * 3; if (n) { n0[0] = -1; n0[1] = n0[2] = 0; } else { const X = r[e] - r[o], Y = r[e + 1] - r[o + 1], Z = r[e + 2] - r[o + 2], U = r[w] - r[e], V = r[w + 1] - r[e + 1], W = r[w + 2] - r[e + 2]; n0[0] = Y * W - Z * V; n0[1] = Z * U - X * W; n0[2] = X * V - Y * U; }
    for (let i = 0; i < 3; i++) d0[i] = r[e + i] - r[o + i]; qturn(Q, a * 4, d0, n0, ux, uy, uz, hx, hy, hz); for (let i = 0; i < 3; i++) d0[i] = r[w + i] - r[e + i]; qturn(Q, (a + 1) * 4, d0, n0, vx, vy, vz, hx, hy, hz); O[e] = O[o] + ux; O[e + 1] = O[o + 1] + uy; O[e + 2] = O[o + 2] + uz;
  }
  /** What is left of how he lay goes at the beginning, and the animator comes at the end. */
  private show(want: Pose, lay: number, out: number) {
    const { p: O, q: Q } = this.out; for (let i = 0; i < BONES; i++) { if (lay > 0) { qblend(q0, 0, ONE, 0, this.gap, i * 4, lay); qmul(Q, i * 4, Q, i * 4, q0, 0); } if (this.pushHeight > 0 && i >= J.thighL) four(Q, i * 4, this.pushLegs, (i - J.thighL) * 4);
      const k = i >= J.clavL && i < J.thighL && !this.going ? smooth(0.5, 1, out) : out; if (k > 0) qblend(Q, i * 4, Q, i * 4, want.q, i * 4, k); } if (out > 0) for (let k = 0; k < 3; k++) O[k] += (want.p[k] - O[k]) * out;
    if (lay > 0 || out > 0) { const r = this.bones.rest, par = this.bones.parent, s = this.size; for (let b = 1; b < BONES; b++) { const a = par[b]; rotate(t3, 0, Q, a * 4, (r[b * 3] - r[a * 3]) * s, (r[b * 3 + 1] - r[a * 3 + 1]) * s, (r[b * 3 + 2] - r[a * 3 + 2]) * s); for (let k = 0; k < 3; k++) O[b * 3 + k] = O[a * 3 + k] + t3[k]; } }
  }
}
const ONE = Float32Array.of(0, 0, 0, 1), K = f(9), P = f(3), gone = f(3), ends = (t: number) => 1 - smooth(CARRIES, TAKES - 0.1, t);
const four = (o: Float32Array, a: number, from: Float32Array, b: number) => { o[a] = from[b]; o[a + 1] = from[b + 1]; o[a + 2] = from[b + 2]; o[a + 3] = from[b + 3]; };
/** What turns `was` into `from`, the short way round. */
const one = (o: Float32Array, from: Float32Array, was: Float32Array) => apart(o, from.subarray(0, 4), was);
const conj = (q: Float32Array, o: number) => { q2[0] = -q[o]; q2[1] = -q[o + 1]; q2[2] = -q[o + 2]; q2[3] = q[o + 3]; return q2; };

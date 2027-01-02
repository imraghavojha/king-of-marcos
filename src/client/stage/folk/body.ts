import { Reaction, type Surroundings } from '../../characters/motion/reaction.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type * as T from 'three/webgpu';
import { clamp, ease, qblend, qeuler, qinvmul, qmul, qturn, rotate, smooth, wrap, type Flat } from '../../characters/players/maths.ts';
import { BONES, FACE, FACES, FRAME, STORED, type Clip, type GripName, type Motion, type Who } from './data.ts';

const SPINE2 = 2, CHEST = 3, NECK = 4, HEAD = 5, EYES = [28, 29], SKIRTS = [32, 33, 34, 35], HOOD = 49;
/** Arms from the collar bones to the thumbs, as the clips store them. */
const ARMS = [6, 19];
/** Finger bones that follow the two the clips have: knuckle, middle, tip. */
/** Back, arms and legs: what a held pose decides. Head and fingers stay his own. */
const TAKEN = [0, 1, 2, 3, 6, 7, 8, 9, 13, 14, 15, 16, 20, 21, 22, 23, 24, 25, 26, 27];
const FINGERS = [
  { a: 10, b: 11, thumb: 12, index: [40, 41, 52], rest: [[54, 55, 56], [57, 58, 59], [60, 61, 62]], thumbs: [42, 53] },
  { a: 17, b: 18, thumb: 19, index: [43, 44, 64], rest: [[66, 67, 68], [69, 70, 71], [72, 73, 74]], thumbs: [45, 65] },
];
/** Finger bones in the order of a grip: four fingers with three joints, then the thumb. Left, right. */
const GRIPPED = [
  [40, 41, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 12, 42, 53],
  [43, 44, 64, 66, 67, 68, 69, 70, 71, 72, 73, 74, 19, 45, 65],
];
const TWISTS = [{ hand: 9, twist: 46, upper: 7, root: 63, fore: 8 }, { hand: 16, twist: 47, upper: 14, root: 75, fore: 15 }];
/** Clips where left and right mean something: a prop in the right hand, or somebody at one side. */
const SIDED = new Set(['phoneFilm', 'phoneCall', 'bag', 'child', 'hugA', 'hugB', 'armRound', 'point', 'bread', 'asleep', 'duck', 'trip', 'fallen', 'haul', 'hauled']);
/** Two steps with each foot instead of one before they begin again. */
const TWICE = new Set(['panic', 'hasten', 'urge', 'lookBack']);
const PAIRS = [[6, 13], [7, 14], [8, 15], [9, 16], [10, 17], [11, 18], [12, 19], [20, 24], [21, 25], [22, 26], [23, 27]];
/** How far chest and hips turn against each other: freely, and what is left after that. Radians, 30 and 12 degrees. */
const FREE = 0.52, REST = 0.21;
const HANDS = new Set([9, 10, 11, 12, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 16, 17, 18, 19, 43, 44, 45, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74]);

const t0 = new Float32Array(4), t1 = new Float32Array(4), t2 = new Float32Array(4), v0 = new Float32Array(3), ONE = Float32Array.of(0, 0, 0, 1), held = new Float32Array(4);

/** What somebody should be doing right now. mind.ts decides it, a body carries it out. */
export interface Wish {
  duckPhase?: number;
  clip: string;
  /** Arms from another clip, for example a phone held up while walking. */
  arms: string | null;
  /** World point to look at, or null for wherever the clip looks. */
  look: ArrayLike<number> | null;
  /** 0 to 1 per expression, see FACE. */
  mood: number[];
  talk: boolean;
  /** Seconds a change of pose takes. */
  fade: number;
  /** Where a hand has to be, in metres from between the feet: to the right, up, backwards. */
  reach?: { L?: readonly [number, number, number]; R?: readonly [number, number, number]; /** Radians round the forearm, left and right. */ turn?: readonly [number, number] } | null;
  /** Bows the whole trunk forwards, in radians. */
  lean?: number;
  /** Trembles, 0 to 1. It comes in waves and never quite stops. */
  shake?: number;
  /** Metres from the soles up to what he sits on, if that is known. See seat.ts. */
  seat?: number | null;
  /** How much higher than his own floor it is there, at a place seen from him. A foot on a step stands on the step. */
  under?: ((x: number, z: number) => number) | null;
  /** Stays as it was put: lying, hanging or held by something. */
  still: boolean;
}
/** From the soles to the underside of the thighs in the clips that sit, for somebody of the shared size. */
const SEATS: Record<string, number> = { chair: 0.4, desk: 0.4, kerb: 0.22, kerbHead: 0.22, kerbWrap: 0.22, floor: 0.055, floorHug: 0.055, asleep: 0.055 };
const LEGS = [[20, 21, 22], [24, 25, 26]] as const;

/** One person's pose. No three.js objects: sixty of these are worked out every frame. */
export class Body {
  readonly local: Flat = new Float32Array(BONES * 4);
  readonly q: Flat = new Float32Array(BONES * 4);
  readonly p: Flat = new Float32Array(BONES * 3);
  readonly root: Flat = new Float32Array(3);
  /** Three rows of four per bone, in the body's own frame and at its own height. */
  readonly matrix: Flat = new Float32Array(BONES * 12);
  readonly face = new Float32Array(FACES);
  readonly motion: Motion;
  private readonly offset: Flat = new Float32Array(BONES * 3);
  private readonly scale: Flat = new Float32Array(BONES).fill(1);
  readonly tall: number;
  /** What is in the right hand at the moment. */
  holds: 'phone' | 'bag' | 'case' | 'script' | 'bread' | null = null;
  private readonly gripped: { name: GripName; k: number }[] = [
    { name: 'hand', k: 0 },
    { name: 'hand', k: 0 },
  ];
  private readonly reached = [0, 0];
  private leaned = 0;
  private shaken = 0;
  private time = 0;
  private clip: Clip | null = null;
  /** His first picture. */
  private first = true;
  private arms: Clip | null = null;
  private armed = 0;
  private phase = 0;
  private armPhase = 0;
  private readonly from: Flat = new Float32Array(BONES * 4);
  private readonly fromRoot: Flat = new Float32Array(3);
  private fading = 0;
  private fade = 0.5;
  private look = { yaw: 0, pitch: 0, on: 0, eye: 0, up: 0 };
  private blink = 0;
  private sway = { x: 0, z: 0, vx: 0, vz: 0 };
  private readonly reaction = new Reaction();
  react(field: Surroundings | undefined, at: Vec3, yaw: number, dt: number) {
    this.reaction.step(field, at, yaw, this.seed, dt, 0, true);
  }
  get bracing() { return this.reaction.lower > 0.15; }
  private flinch = 9;
  private hit = 0;
  private readonly seed: number;
  private readonly habit: Record<'stoop' | 'lean' | 'turn' | 'chin' | 'tilt' | 'left' | 'right' | 'out', number>;
  private mirrored = false;
  private changes = 0;
  constructor(motion: Motion, who: Who, seed: number) {
    this.motion = motion;
    this.seed = seed;
    const { parent, rest } = motion,
      [height, head, shoulders, hands, feet] = who.size;
    this.tall = height / 1.76;
    for (let i = 0; i < BONES; i++) {
      this.local[i * 4 + 3] = this.q[i * 4 + 3] = 1;
      this.scale[i] = i === HEAD || EYES.includes(i) ? head : HANDS.has(i) ? hands : i === 22 || i === 23 || i === 26 || i === 27 ? feet : 1;
      const p = parent[i];
      for (let k = 0; k < 3; k++) this.offset[i * 3 + k] = (rest[i * 3 + k] - (p < 0 ? 0 : rest[p * 3 + k])) * (p < 0 ? 1 : this.scale[p]);
    }
    // Shoulders come in at the collar bone, so arms and sleeves move with them.
    for (const i of [7, 14, 63, 75]) this.offset[i * 3] *= shoulders;
    // A small foot would float.
    this.sole = (1 - feet) * rest[22 * 3 + 1];
    // Nobody holds themselves like anybody else: how bent, how crooked, how far the arms hang from the body. Age bows the back.
    const own = (n: number) => (((seed * (n * 2 + 7919)) % 211) / 211 - 0.5) * 2;
    this.habit = { stoop: -(0.02 + Math.max(0, who.age - 50) * 0.0055 + 0.05 * own(1)), lean: 0.035 * own(2), turn: 0.09 * own(3), chin: 0.07 * own(4) + Math.max(0, who.age - 50) * 0.003, tilt: 0.06 * own(5), left: 0.07 * own(6), right: 0.07 * own(7), out: 0.06 + 0.06 * own(8) };
    this.phase = this.armPhase = (seed % 97) / 97;
    this.blink = (seed % 31) / 10;
  }
  private readonly sole: number;

  private sample(clip: Clip, phase: number, out: Flat, from: number, to: number, root: Flat | null) {
    const { frames } = this.motion,
      at = clip.loop ? (phase - Math.floor(phase)) * clip.count : clamp(phase) * (clip.count - 1),
      i = Math.min(at | 0, clip.count - 1),
      t = at - i,
      a = (clip.start + i) * FRAME,
      b = (clip.start + (i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i)) * FRAME;
    for (let j = from; j <= to; j++) {
      for (let c = 0; c < 4; c++) {
        t0[c] = frames[a + j * 4 + c];
        t1[c] = frames[b + j * 4 + c];
      }
      qblend(out, j * 4, t0, 0, t1, 0, t);
    }
    if (root) for (let c = 0; c < 3; c++) root[c] = (frames[a + 112 + c] * (1 - t) + frames[b + 112 + c] * t) / 8192;
  }

  /** How large a bone is against the shared body. */
  size(bone: number) {
    return this.scale[bone];
  }

  /** Somebody or something near made a noise, 0 to 1. */
  startle(amount: number) {
    if (this.flinch > 0.35) this.flinch = 0;
    this.hit = Math.max(this.hit * 0.5, amount);
  }

  /** `speed` in metres a second over the ground, `head` where the head was, all in the world. yaw is where the body faces. */
  update(dt: number, wish: Wish, speed: number, at: ArrayLike<number>, yaw: number) {
    const { clips } = this.motion,
      clip = clips[wish.clip] ?? clips.restR,
      arms = wish.arms ? (clips[wish.arms] ?? null) : null;
    this.first = !this.clip;
    if (clip !== this.clip) {
      const both = this.clip?.at === 'move' && clip.at === 'move';
      if (this.clip) {
        // From what the clips alone made of them. The finished pose has the look over the shoulder, the posture and the lean in it already, and
        // they come on top again below: whoever changed clips three times in a second was wound up like a spring, by a hundred degrees.
        this.from.set(this.bare);
        this.fromRoot.set(this.bareRoot);
        this.fading = this.fade = both ? 0.25 : wish.fade;
      }
      // From one run into another the same foot stays in front. What happens once begins at the beginning.
      if (both) this.phase *= (TWICE.has(this.clip!.name) ? 2 : 1) / (TWICE.has(clip.name) ? 2 : 1);
      else this.phase = clip.at === 'move' || !clip.loop ? 0 : ((this.seed * 7919) % 101) / 101;
      this.clip = clip;
      this.mirrored = clip.at !== 'move' && !SIDED.has(clip.name) && ((this.seed >> (this.changes++ % 13)) & 1) === 1;
    }
    // A step covers as much ground as the body does, so shoes hold the floor at any speed and height.
    this.phase += clip.stride ? (speed * dt) / (Math.abs(clip.stride) * this.tall) : (dt * (clip.loop ? 0.86 + (this.seed % 29) / 100 : 1)) / clip.seconds;
    this.sample(clip, wish.duckPhase ?? this.phase, this.local, 0, STORED - 1, this.root);
    if (this.mirrored) this.mirror();
    if (arms) {
      this.arms = arms;
      this.armPhase += (dt * 0.93) / arms.seconds;
    }
    this.armed = ease(this.armed, arms ? 1 : 0, 6, dt);
    const now = arms ?? clip;
    this.close(now, wish, dt);
    this.holds = this.fading > this.fade * 0.5 ? this.holds : (now.prop ?? (now.carries === 'bag' ? 'bag' : null));
    if (this.arms && this.armed > 0.01) {
      this.sample(this.arms, this.armPhase, this.kept, ARMS[0], ARMS[1], null);
      for (let j = ARMS[0]; j <= ARMS[1]; j++) qblend(this.local, j * 4, this.local, j * 4, this.kept, j * 4, this.armed);
    }
    if (this.fading > 0) {
      this.fading = Math.max(0, this.fading - dt);
      const k = smooth(0, 1, 1 - this.fading / this.fade);
      for (let j = 0; j < STORED; j++) qblend(this.local, j * 4, this.from, j * 4, this.local, j * 4, k);
      for (let c = 0; c < 3; c++) this.root[c] = this.fromRoot[c] + (this.root[c] - this.fromRoot[c]) * k;
    }
    this.bare.set(this.local);
    this.bareRoot.set(this.root);
    const under = SEATS[clip.name], sits = wish.seat != null && under !== undefined;
    this.raised = ease(this.raised, sits ? clamp(wish.seat! / this.tall - under, -0.3, 0.5) : 0, this.rose ? 7 : 1e9, dt);
    this.rose = true;
    this.root[1] += this.raised;
    if (!wish.still) this.posture(clip);
    // A bang goes through the whole body: knees, back, shoulders, then the head turns. It dies away within a second.
    this.flinch += dt;
    const jolt = wish.still ? 0 : this.hit * smooth(0, 0.09, this.flinch) * smooth(1.15, 0.25, this.flinch);
    if (jolt > 0.01) {
      const low = clip.at === 'low' ? 0.35 : 1;
      this.root[1] -= 0.075 * jolt * low;
      this.bend(20, 0.24 * jolt * low);
      this.bend(24, 0.24 * jolt * low);
      this.bend(21, -0.46 * jolt * low);
      this.bend(25, -0.46 * jolt * low);
      this.bend(22, 0.22 * jolt * low);
      this.bend(26, 0.22 * jolt * low);
      for (const i of [1, 2, 3]) this.bend(i, -0.13 * jolt);
      this.lift(6, -0.2 * jolt);
      this.lift(13, 0.2 * jolt);
    }
    const r = this.reaction;
    // Seated people can fold over their laps without sinking through the seat.
    if (r.tip || r.turn || r.roll) {
      if (clip.at === 'move' || clip.at === 'stand') {
        const d = Math.max(0, r.drop - 0.075 * jolt);
        this.root[1] -= d;
        const angle = Math.acos(1 - d / 0.9);
        for (const i of [20, 24]) {
          this.bend(i, angle); this.bend(i + 1, -2 * angle); this.bend(i + 2, angle);
        }
      }
      qeuler(t0, 0, r.turn / 3, -Math.max(0, r.tip - jolt * 0.34) / 3, r.roll / 3);
      for (const i of [1, 2, 3]) qmul(this.local, i * 4, t0, 0, this.local, i * 4);
    }
    this.leaned = ease(this.leaned, wish.lean ?? 0, 5, dt);
    if (Math.abs(this.leaned) > 0.004) for (const i of [1, 2, 3]) this.bend(i, -this.leaned / 3);
    this.shaken = ease(this.shaken, wish.shake ?? 0, 3, dt);
    if (this.shaken > 0.01) this.tremble(dt);
    this.hang(dt, speed);
    this.fingers(clip);
    this.solve(wish, dt, at, yaw);
    this.expression(dt, wish, jolt);
    this.write();
  }
  /** Eight or nine small jerks a second in jaw, shoulders and arms, and every few seconds one that takes the whole back. */
  private tremble(dt: number) {
    this.time += dt;
    const t = this.time + this.seed % 7, wave = 0.45 + 0.55 * Math.max(0, Math.sin(t * 1.15)) ** 2, a = this.shaken * wave, one = Math.sin(t * 54), two = Math.sin(t * 47 + 1.3), big = Math.max(0, Math.sin(t * 0.83)) ** 12 * this.shaken;
    this.tip(3, 0.007 * a * one - 0.05 * big, 0, 0.006 * a * two);
    this.tip(5, 0.012 * a * two + 0.05 * big, 0.008 * a * one, 0);
    this.lift(6, -0.05 * a - 0.014 * a * one);
    this.lift(13, 0.05 * a + 0.014 * a * two);
    this.bend(8, 0.022 * a * two);
    this.bend(15, 0.022 * a * one);
  }
  private readonly kept: Flat = new Float32Array(BONES * 4);
  /** The pose of the clips, before anything of this person's own comes on top. */
  private readonly bare: Flat = new Float32Array(BONES * 4);
  private readonly bareRoot: Flat = new Float32Array(3);
  /** A back turns so far against the hips and no further, however many reasons there are to turn. Gently from FREE on, never beyond FREE + REST. */
  private unwind() {
    const { local } = this;
    qmul(t0, 0, local, 4, local, SPINE2 * 4);
    t2.set(local.subarray(CHEST * 4, CHEST * 4 + 4));
    qmul(t1, 0, t0, 0, t2, 0);
    const a = wrap(2 * Math.atan2(t1[1], t1[3])), most = Math.abs(a);
    if (most <= FREE) return;
    const back = -Math.sign(a) * (most - FREE - REST * (1 - Math.exp((FREE - most) / REST))) / 2;
    for (const i of [SPINE2, CHEST]) this.tip(i, 0, back, 0);
  }

  /** The same clip seen in a mirror. */
  private mirror() {
    const q = this.local;
    for (const [a, b] of PAIRS)
      for (let c = 0; c < 4; c++) {
        const s = c === 1 || c === 2 ? -1 : 1,
          v = q[a * 4 + c];
        q[a * 4 + c] = q[b * 4 + c] * s;
        q[b * 4 + c] = v * s;
      }
    for (let i = 0; i <= 5; i++) {
      q[i * 4 + 1] *= -1;
      q[i * 4 + 2] *= -1;
    }
    this.root[0] *= -1;
  }
  private posture(clip: Clip) {
    const h = this.habit,
      k = clip.at === 'low' ? 0.5 : 1;
    this.tip(2, h.stoop * 0.5 * k, h.turn * 0.5, h.lean * k);
    this.tip(3, h.stoop * 0.5 * k, h.turn * 0.5, -h.lean * 0.5 * k);
    this.tip(5, h.chin - h.stoop * 0.6 * k, 0, h.tilt);
    this.tip(6, 0, 0, h.left);
    this.tip(13, 0, 0, h.right);
    // Arms that hang, hang wider on a broad person. Arms that do something stay where they are.
    if (clip.name === 'restR' || clip.name === 'restL' || clip.at === 'move') {
      this.tip(7, 0, 0, -h.out);
      this.tip(14, 0, 0, h.out);
    }
  }
  private tip(i: number, x: number, y: number, z: number) {
    qeuler(t0, 0, y, x, z);
    t2.set(this.local.subarray(i * 4, i * 4 + 4));
    qmul(this.local, i * 4, t0, 0, t2, 0);
  }

  /** Turns a bone about its own left-to-right axis. Negative bows forwards, for a thigh positive lifts it. */
  private bend(i: number, a: number) {
    this.tip(i, a, 0, 0);
  }
  private lift(i: number, a: number) {
    this.tip(i, 0, 0, a);
  }

  /** Skirts, gowns and hoods lag behind the body. */
  private hang(dt: number, speed: number) {
    const s = this.sway,
      step = Math.min(dt, 0.04),
      beat = Math.sin(this.phase * Math.PI * 4) * Math.min(1, speed / 2) * 0.09;
    s.vx += (-(s.x - Math.min(0.5, speed * 0.075) - beat) * 60 - s.vx * 9) * step;
    s.vz += (-(s.z - beat * 0.5) * 60 - s.vz * 9) * step;
    s.x += s.vx * step;
    s.z += s.vz * step;
    for (const i of SKIRTS) qeuler(this.local, i * 4, 0, -s.x * (i === 33 ? 1.3 : 0.7), s.z);
    qeuler(this.local, HOOD * 4, 0, s.x * 0.3, 0);
  }

  private fingers(clip: Clip) {
    const { local } = this;
    FINGERS.forEach((f, side) => {
      const point = side === 1 && clip.name === 'point';
      for (const [n, row] of [f.index, ...f.rest].entries())
        for (let j = 0; j < 3; j++) {
          // The little finger closes further than the first, as hands do.
          const more = point && n === 0 ? 0.06 : (j === 2 ? 0.7 : 1) * (0.82 + n * 0.1);
          qblend(local, row[j] * 4, ONE, 0, local, (j ? f.b : f.a) * 4, more);
        }
      for (const t of f.thumbs) qblend(local, t * 4, ONE, 0, local, f.thumb * 4, 0.35);
    });
    // Around a thing they close as it is shaped. The left hand is the mirror image of the right one.
    const { grips } = this.motion;
    if (grips)
      this.gripped.forEach(({ name, k }, side) => {
        if (k < 0.01) return;
        grips[name].q.forEach((g, n) => {
          const m = side ? 1 : -1;
          t2[0] = g[0];
          t2[1] = g[1] * m;
          t2[2] = g[2] * m;
          t2[3] = g[3];
          qblend(local, GRIPPED[side][n] * 4, local, GRIPPED[side][n] * 4, t2, 0, k);
        });
      });
    for (const t of TWISTS) this.wring(t);
  }
  /** What the hands close on, and how far they have closed. */
  private close(now: Clip, wish: Wish, dt: number) {
    this.gripped.forEach((g, side) => {
      const S = side ? 'R' : 'L',
        want = wish.reach?.[S] ? 'hand' : now.grip?.[S];
      if (want && (g.name === want || g.k < 0.05)) g.name = want;
      g.k = this.first && want ? 1 : ease(g.k, want && g.name === want && this.fading < this.fade * 0.6 ? 1 : 0, 9, dt);
    });
  }
  /** The turn of the wrist spreads along the forearm, and the top of the sleeve swings without wringing. */
  private wring(t: (typeof TWISTS)[number]) {
    const { local } = this;
    {
      this.part(t.hand, t.fore, t.hand, t1);
      qblend(local, t.twist * 4, ONE, 0, t1, 0, 0.55);
      this.part(t.upper, t.upper, t.fore, t1);
      t1[0] = -t1[0];
      t1[1] = -t1[1];
      t1[2] = -t1[2];
      t2.set(local.subarray(t.upper * 4, t.upper * 4 + 4));
      qmul(local, t.root * 4, t2, 0, t1, 0);
    }
  }
  /** The part of a bone's turn that goes round the line from a to b. */
  private part(bone: number, a: number, b: number, out: Flat) {
    const r = this.motion.rest;
    let x = r[b * 3] - r[a * 3], y = r[b * 3 + 1] - r[a * 3 + 1], z = r[b * 3 + 2] - r[a * 3 + 2];
    const l = Math.hypot(x, y, z);
    x /= l; y /= l; z /= l;
    const o = bone * 4, q = this.local, d = q[o] * x + q[o + 1] * y + q[o + 2] * z, n = Math.hypot(d, q[o + 3]) || 1;
    out[0] = (x * d) / n; out[1] = (y * d) / n; out[2] = (z * d) / n; out[3] = q[o + 3] / n;
  }

  private joint(i: number) {
    const p = this.motion.parent[i], { local, q, p: at, offset } = this;
    if (p < 0) {
      q.set(local.subarray(0, 4), 0);
      for (let k = 0; k < 3; k++) at[k] = this.motion.rest[k] + this.root[k];
      at[1] -= this.sole;
      return;
    }
    qmul(q, i * 4, q, p * 4, local, i * 4);
    rotate(v0, 0, q, p * 4, offset[i * 3], offset[i * 3 + 1], offset[i * 3 + 2]);
    for (let k = 0; k < 3; k++) at[i * 3 + k] = at[p * 3 + k] + v0[k];
  }

  /** Joints from the hips outwards. On the way the head turns to what matters, the eyes first, then the neck, the shoulders last. */
  private solve(wish: Wish, dt: number, at: ArrayLike<number>, yaw: number) {
    const { look: l, q, p, local } = this;
    let want = 0, up = 0;
    const seen = wish.look && !wish.still;
    if (seen) {
      const dx = wish.look![0] - at[0], dz = wish.look![2] - at[2], far = Math.hypot(dx, dz),
        side = wrap(Math.atan2(-dx, -dz) - yaw);
      // Behind the shoulder one looks as far as the neck goes. Right behind the back there is nothing to look at.
      want = clamp(side, -1.35, 1.35);
      up = clamp(Math.atan2(wish.look![1] - at[1] - p[HEAD * 3 + 1] * this.tall - 0.05, Math.max(0.4, far)), -0.75, 0.6);
      if (Math.abs(side) > 2.7) want = l.yaw;
    }
    const pace = 3.2 + (this.seed % 17) / 8;
    l.on = ease(l.on, seen ? 1 : 0, 3.5, dt);
    l.yaw = ease(l.yaw, want, pace, dt);
    l.pitch = ease(l.pitch, up, pace, dt);
    l.eye = ease(l.eye, clamp(want - l.yaw, -0.5, 0.5), 22, dt);
    l.up = ease(l.up, clamp(up - l.pitch, -0.3, 0.3), 22, dt);
    if (l.on > 0.01) {
      const turn = l.yaw * l.on * 0.13;
      for (const i of [SPINE2, CHEST]) {
        qeuler(t0, 0, turn, 0, 0);
        t2.set(local.subarray(i * 4, i * 4 + 4));
        qmul(local, i * 4, t0, 0, t2, 0);
      }
    }
    if (!wish.still) this.unwind();
    for (let i = 0; i <= CHEST; i++) this.joint(i);
    for (const [i, share, tilt] of [[NECK, 0.55, 0.4], [HEAD, 1, 1]] as const) {
      this.joint(i);
      if (l.on < 0.01) continue;
      // Seven degrees of the head's own life are left in, or it looks like a gun turret.
      qeuler(t0, 0, l.yaw * share, l.pitch * tilt, 0);
      qblend(q, i * 4, q, i * 4, t0, 0, l.on * (i === HEAD ? 0.88 : 0.6));
      qinvmul(local, i * 4, q, this.motion.parent[i] * 4, q, i * 4);
    }
    const r = this.reaction;
    if (r.away || r.nod) {
      for (const i of [NECK, HEAD]) {
        qeuler(t0, 0, r.away * 0.48, -r.nod * 0.5, 0);
        qmul(local, i * 4, t0, 0, local, i * 4);
        this.joint(i);
      }
    }
    for (const e of EYES) qeuler(local, e * 4, l.eye * l.on, l.up * l.on, 0);
    for (let i = HEAD + 1; i < BONES; i++) this.joint(i);
    LEGS.forEach(([, , foot], i) => {
      if (!wish.under) { this.stepped[i] = this.step[i] = 0; return; }
      // Under the ankle and under the ball of the foot: with the toes over an edge the whole shoe stands on it.
      const r = this.motion.rest, a = foot * 3, b = a + 3, below = (j: number) => wish.under!(p[j] * this.tall, p[j + 2] * this.tall), up = Math.max(0, below(a), below(b)) / this.tall;
      this.step[i] = this.first ? up : ease(this.step[i], up, 16, dt);
      // And nothing of it goes through: not the ankle, not the ball, not the tip, whatever two clips make of it on the way from one into the other.
      const tip = p[b + 1] + 0.4 * (p[b + 1] - p[a + 1]), flat = r[b + 1] + 0.4 * (r[b + 1] - r[a + 1]);
      const deep = this.step[i] + Math.max(r[a + 1] - p[a + 1], r[b + 1] - p[b + 1], flat - tip) + this.raised;
      this.stepped[i] = Math.max(0, deep - 0.008);
    });
    if (Math.abs(this.raised) > 0.004 || this.stepped[0] > 0.004 || this.stepped[1] > 0.004) this.stand();
    let moved = false;
    TWISTS.forEach((t, side) => {
      const goal = wish.reach?.[side ? 'R' : 'L'];
      // Whoever comes into the picture with something in his hands has had it there before.
      this.reached[side] = this.first && goal ? 1 : ease(this.reached[side], goal ? 1 : 0, 6, dt);
      if (goal && this.reached[side] > 0.01) {
        this.stretch(t, side, goal, this.reached[side], wish.reach!.turn?.[side]);
        moved = true;
      } else if (!goal && !this.holds && (r.guard > 0.001 || r.spread > 0.001 || r.rail > 0.001)) {
        const sign = side ? 1 : -1, h = HEAD * 3, k = this.tall;
        if (!side && r.rail > 0.01) this.stretch(t, side, r.hand, r.rail);
        else if (r.spread > r.guard) this.stretch(t, side, [sign * 0.58 * k, 1.04 * k, -0.24 * k], r.spread);
        else this.stretch(t, side, [(p[h] + sign * 0.115) * k, (p[h + 1] + 0.10) * k, (p[h + 2] - 0.19) * k], r.guard);
        moved = true;
      }
    });
    if (this.holds === 'phone' && this.gripped[1].k > 0.02) {
      this.face_phone(this.gripped[1].k);
      moved = true;
    }
    if (moved) {
      for (const t of TWISTS) this.wring(t);
      for (let i = HEAD + 1; i < BONES; i++) this.joint(i);
    }
  }
  /** The seat is higher or lower than the one of the clip: the hips are there already, and now knees and ankles bring the shoes back to where they stood. */
  private stand() {
    const { p, q } = this, r = this.motion.rest;
    for (const [i, [hip, knee, foot]] of LEGS.entries()) {
      const h = hip * 3, n = knee * 3, f = foot * 3, long = (a: number, b: number) => Math.hypot(r[b] - r[a], r[b + 1] - r[a + 1], r[b + 2] - r[a + 2]), l1 = long(h, n), l2 = long(n, f);
      let x = p[f] - p[h], y = p[f + 1] - this.raised + this.stepped[i] - p[h + 1], z = p[f + 2] - p[h + 2];
      const d = Math.hypot(x, y, z) || 1e-6, L = clamp(d, Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.995);
      x /= d; y /= d; z /= d;
      // The knee stays on the side it is on.
      const kx = p[n] - p[h], ky = p[n + 1] - p[h + 1], kz = p[n + 2] - p[h + 2], s = kx * x + ky * y + kz * z;
      let px = kx - x * s, py = ky - y * s, pz = kz - z * s;
      const m = Math.hypot(px, py, pz) || 1, along = (l1 * l1 + L * L - l2 * l2) / (2 * L), off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) / m;
      px = x * along + px * off; py = y * along + py * off; pz = z * along + pz * off;
      t2.set(q.subarray(foot * 4, foot * 4 + 4)); held.set(t2);
      this.swing(hip, kx, ky, kz, px, py, pz);
      this.joint(knee); this.joint(foot);
      this.swing(knee, p[f] - p[n], p[f + 1] - p[n + 1], p[f + 2] - p[n + 2], x * L - px, y * L - py, z * L - pz);
      this.joint(foot);
      this.set(foot, held, 1);
      this.joint(foot + 1);
    }
    for (let i = HEAD + 1; i < BONES; i++) this.joint(i);
  }
  /** Turns a bone by the shortest way that brings direction a to direction b. */
  private swing(i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const a = Math.hypot(ax, ay, az) || 1, b = Math.hypot(bx, by, bz) || 1, w = 1 + (ax * bx + ay * by + az * bz) / (a * b), k = 1 / (a * b);
    t1[0] = (ay * bz - az * by) * k; t1[1] = (az * bx - ax * bz) * k; t1[2] = (ax * by - ay * bx) * k; t1[3] = w;
    const n = Math.hypot(t1[0], t1[1], t1[2], t1[3]) || 1; for (let c = 0; c < 4; c++) t1[c] /= n;
    qmul(t1, 0, t1, 0, this.q, i * 4);
    this.set(i, t1, 1);
  }
  /** How much higher than in the clip he sits, at the shared size. */
  private raised = 0;
  /** How much higher each foot stands than the floor of the body, at the shared size. */
  private readonly stepped = [0, 0];
  private readonly step = [0, 0];
  private rose = false;
  /** Turns a bone to `Q` in the body's frame, blended by k. Its parent has to be up to date. */
  private set(i: number, Q: Flat, k: number) {
    qblend(this.q, i * 4, this.q, i * 4, Q, 0, k);
    qinvmul(this.local, i * 4, this.q, this.motion.parent[i] * 4, this.q, i * 4);
    this.joint(i);
  }
  /** Shoulder and elbow bring the hand to a place, the elbow low and outside. Too far away is as far as the arm goes. */
  private stretch(t: (typeof TWISTS)[number], side: number, goal: readonly number[], k: number, turn = 0) {
    const { p, q, tall } = this,
      r = this.motion.rest,
      a = t.upper * 3,
      e = t.fore * 3,
      h = t.hand * 3,
      l1 = Math.hypot(r[e] - r[a], r[e + 1] - r[a + 1], r[e + 2] - r[a + 2]),
      l2 = Math.hypot(r[h] - r[e], r[h + 1] - r[e + 1], r[h + 2] - r[e + 2]) + 0.055;
    let x = goal[0] / tall - p[a],
      y = goal[1] / tall - p[a + 1],
      z = goal[2] / tall - p[a + 2];
    const d = Math.hypot(x, y, z) || 1e-6,
      L = clamp(d, Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.985);
    x /= d;
    y /= d;
    z /= d;
    let px = side ? 0.45 : -0.45,
      py = -1,
      pz = 0.35;
    const s = px * x + py * y + pz * z;
    px -= x * s;
    py -= y * s;
    pz -= z * s;
    const n = Math.hypot(px, py, pz) || 1,
      along = (l1 * l1 + L * L - l2 * l2) / (2 * L),
      off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) / n,
      ux = x * along + px * off,
      uy = y * along + py * off,
      uz = z * along + pz * off,
      fx = x * L - ux,
      fy = y * L - uy,
      fz = z * L - uz;
    const cross = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx],
      up = [r[e] - r[a], r[e + 1] - r[a + 1], r[e + 2] - r[a + 2]],
      fore = [r[h] - r[e], r[h + 1] - r[e + 1], r[h + 2] - r[e + 2]],
      rest = cross(up[0], up[1], up[2], fore[0], fore[1], fore[2]),
      bend = cross(ux, uy, uz, fx, fy, fz);
    qturn(t1, 0, up, rest, ux, uy, uz, bend[0], bend[1], bend[2]);
    this.set(t.upper, t1, k);
    this.joint(t.fore);
    qturn(t1, 0, fore, rest, fx, fy, fz, bend[0], bend[1], bend[2]);
    this.set(t.fore, t1, k);
    // The hand goes on where the forearm points.
    t1.set(q.subarray(t.fore * 4, t.fore * 4 + 4));
    if (turn) {
      const s = Math.sin(turn / 2) / (Math.hypot(fx, fy, fz) || 1);
      t2[0] = fx * s; t2[1] = fy * s; t2[2] = fz * s; t2[3] = Math.cos(turn / 2);
      qmul(t1, 0, t2, 0, t1, 0);
    }
    this.joint(t.hand);
    this.set(t.hand, t1, k * 0.8);
  }
  /** The wrist turns until whoever holds the phone sees its picture. */
  private face_phone(k: number) {
    const { p } = this,
      { s, out } = this.motion.grips.axes,
      h = 16 * 3,
      e = HEAD * 3,
      x = p[e] - p[h],
      y = p[e + 1] + 0.06 - p[h + 1],
      z = p[e + 2] - 0.05 - p[h + 2];
    qturn(t1, 0, out, s, x, y, z, 0, 1, 0);
    this.set(16, t1, k * 0.92);
  }
  /** Works the joints out again after somebody set an arm by hand. */
  /** Another pose over his own, by k: see stage/hand.ts. `then` may still move an arm. */
  take(pose: { local: Flat; root: Flat }, k: number, then: () => void) {
    for (const i of TAKEN) qblend(this.local, i * 4, this.local, i * 4, pose.local, i * 4, k);
    for (let c = 0; c < 3; c++) this.root[c] += (pose.root[c] + (c === 1 ? this.sole : 0) - this.root[c]) * k;
    for (let i = 0; i < BONES; i++) this.joint(i);
    then();
    for (const t of TWISTS) this.wring(t);
    this.again();
  }
  again() {
    for (let i = 0; i < BONES; i++) this.joint(i);
    this.write();
  }

  private expression(dt: number, wish: Wish, jolt: number) {
    const { face } = this;
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = 1.6 + ((this.seed * 13 + (this.phase * 1000) | 0) % 37) / 10;
    const lid = this.blink < 0 ? Math.sin((-this.blink / 0.16) * Math.PI) : 0;
    for (let i = 1; i < FACES; i++) face[i] = ease(face[i], wish.mood[i] ?? 0, 5, dt);
    face[FACE.blink] = Math.max(lid, jolt * 0.9, wish.mood[FACE.blink]);
    if (wish.talk) {
      this.talking += dt;
      const t = this.talking * 1000;
      face[FACE.jaw] = Math.max(face[FACE.jaw], 0.32 + 0.3 * Math.sin(t * 0.021) + 0.2 * Math.sin(t * 0.0337 + 1));
    }
  }
  private talking = 0;

  private write() {
    const { q, p, matrix: m, scale: s, tall } = this, r = this.motion.rest;
    for (let i = 0; i < BONES; i++) {
      const o = i * 12, a = i * 3, x = q[i * 4], y = q[i * 4 + 1], z = q[i * 4 + 2], w = q[i * 4 + 3], k = s[i] * tall;
      const m0 = (1 - 2 * (y * y + z * z)) * k, m1 = 2 * (x * y - z * w) * k, m2 = 2 * (x * z + y * w) * k, m4 = 2 * (x * y + z * w) * k, m5 = (1 - 2 * (x * x + z * z)) * k, m6 = 2 * (y * z - x * w) * k, m8 = 2 * (x * z - y * w) * k, m9 = 2 * (y * z + x * w) * k, m10 = (1 - 2 * (x * x + y * y)) * k;
      m[o] = m0; m[o + 1] = m1; m[o + 2] = m2; m[o + 3] = p[a] * tall - m0 * r[a] - m1 * r[a + 1] - m2 * r[a + 2];
      m[o + 4] = m4; m[o + 5] = m5; m[o + 6] = m6; m[o + 7] = p[a + 1] * tall - m4 * r[a] - m5 * r[a + 1] - m6 * r[a + 2];
      m[o + 8] = m8; m[o + 9] = m9; m[o + 10] = m10; m[o + 11] = p[a + 2] * tall - m8 * r[a] - m9 * r[a + 1] - m10 * r[a + 2];
    }
  }

  /** Bone rows in the world, relative to `origin`. */
  put(out: Flat, o: number, world: T.Matrix4, origin: ArrayLike<number>) {
    const e = world.elements, m = this.matrix;
    for (let i = 0; i < BONES * 12; i += 12)
      for (let row = 0; row < 3; row++) {
        const a = e[row], b = e[4 + row], c = e[8 + row], k = o + i + row * 4;
        for (let col = 0; col < 4; col++) out[k + col] = a * m[i + col] + b * m[i + 4 + col] + c * m[i + 8 + col];
        out[k + 3] += e[12 + row] - origin[row];
      }
  }
}

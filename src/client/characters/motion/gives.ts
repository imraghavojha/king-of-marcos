// Under a blow he ducks, slips aside, covers his head or turns a shoulder to it. Four men in one, all of them recorded (struck.ts); never the same answer twice running. He does it where he stands: where he
// is for the game, there the blow finds him. Until 1 January 2027 the picture of him took a step of half a metre away before the blow fell, and 85 cm after three: one saw him get out of its way, and it hurt him all
// the same (16 quad, 12.7 s). The step back is the game's own now, when he has been hit, and his shoes follow that. No clock, no chance, no three.js.
import { clamp, mix, qblend, smooth } from '../players/maths.ts';
import { STRUCK } from './struck.ts';

export type Answer = 'duck' | 'slip' | 'cover' | 'fend';
const ANSWERS: readonly Answer[] = ['duck', 'slip', 'cover', 'fend'], WIDE = STRUCK.wide;
/** Metres he shifts his weight for one blow and for one too many; how far he may be from his place then. Less than half a shoulder, or he is not where he is hit. */
export const GOES = [0.1, 0.14] as const, ROOM = [0.12, 0.16] as const;
/** So many blows within so many seconds, and he takes a whole step back. */
export const MANY = [3, 2] as const;
/** Seconds: he is lowest, he begins to come up, he stands again. From here on another blow gets an answer of its own. */
export const TIMES = [0.24, 0.38, 0.95] as const, NEXT = 0.42;
/** The same moments in each take. */
const KEYS: Record<Answer, readonly [number, number, number]> = { duck: [0.36, 0.42, 1.13], slip: [0.47, 0.75, 1.45], cover: [0.45, 0.85, 1.66], fend: [0.45, 0.55, 1.12] };
/** What each answer is made of: nobody covers his head without going down a little and away from it. */
const MADE: Record<Answer, Partial<Record<Answer, number>>> = { duck: { duck: 0.82, slip: 0.4 }, slip: { slip: 0.62, duck: 0.45 }, cover: { cover: 1, duck: 0.5, slip: 0.35 }, fend: { fend: 0.55, duck: 0.5, slip: 0.3 } };
/** The step itself is that of the man who covers his head and goes back, so much quicker than he did it; and when its two shoes leave the ground, seconds. */
const HURRY = 1.7; export const SHOES = [0.06, 0.24] as const, STEP = 0.19;
/** Behind his gun the lens looks over his shoulder at what he aims at, and a man who leaves the picture there has lost his sights: share of the way, metres at most, and share of the depth. */
const AIMS = [0.45, 0.2, 0.4] as const;
/** With something solid close by there is nowhere to give ground to: metres from his place at which it takes all of the step, and none. What then is left of the bend of his back. */
const NARROW = [0.5, 1.6] as const, BENDS = 0.45;
/** Radians his chest leans away from it on top of the take. */
const AWAY: Record<Answer, number> = { duck: 0.14, slip: 0.1, cover: 0.05, fend: 0.2 };
/** Seconds after the last blow until he goes back to his place. */
const STAYS = 0.5;

let all: Float32Array | null = null; const starts = new Map<string, [number, number]>();
function row(name: Answer, t: number, out: Float32Array) {
  if (!all) { const s = atob(STRUCK.bin), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); all = Float32Array.from(new Int16Array(b.buffer), (v) => v / 8192); let n = 0; for (const [k, long] of STRUCK.takes) { starts.set(k, [n, long]); n += long; } }
  const [from, long] = starts.get(name)!, x = clamp(t * STRUCK.fps, 0, long - 1.001), i = Math.floor(x), f = x - i, a = (from + i) * WIDE, b = a + WIDE; for (let k = 0; k < WIDE; k++) out[k] = all[a + k] * (1 - f) + all[b + k] * f;
}
const r = new Float32Array(WIDE), SUM = 10;
/** Share of the way he has gone at a moment of the step: hips of the take, across and back. */
const way = (t: number) => { row('cover', Math.min(t * HURRY, 0.85), r); const x = Math.hypot(r[0], r[2]); row('cover', 0.85, r); return x / Math.hypot(r[0], r[2]); };

export class Gives {
  /** Metres the picture of him is away from his place, x and z in the world, and how much of that is new in this step. */ x = 0; z = 0; dx = 0; dz = 0;
  /** Metres he still goes: his shoes land where he will be. */ leftX = 0; leftZ = 0;
  /** The step he is on: a number for each, the shoe that goes first (0 left, 1 right), and seconds since it began. */ step_ = 0; leads: 0 | 1 = 0; since = 9;
  /** 0 to 1: how much of him is busy with it. */ much = 0; answer: Answer | null = null;
  /** Turns of pelvis, chest and head, axis times angle in his own frame, and metres his hips go down. */ readonly turns = new Float32Array(9); drop = 0;
  /** The free hand against its shoulder, in the frame of his chest, and how it is turned; 0 to 1 how much of the hand it has. */ readonly hand = new Float32Array(3); readonly palm = Float32Array.of(0, 0, 0, 1); arm = 0;
  /** Men near him, x and z against his place: he does not step into one of them. */ readonly men: number[] = [];
  /** 0 to 1: how much room there is round him, from the nearest solid thing. */ private room = 1; /** That nearest thing, metres from his place. */ set near(d: number) { this.room = smooth(NARROW[0], NARROW[1], d); } private bends = 1;
  private aims = 0; private t = 9; private fromX = 0; private fromZ = 0; private toX = 0; private toZ = 0; private back = false; private side = 1; private lean = 0; private size = 1; private rests = 0; private clock = 0; private readonly had: number[] = [];
  private readonly old = new Float32Array(SUM); private readonly now = new Float32Array(SUM); private readonly oldHand = new Float32Array(8); private turn = 0;
  /** He stands in a step or is not where the game has him. */ get on() { return this.t < TIMES[2] || Math.abs(this.x) + Math.abs(this.z) > 0.004; }
  /** He has answered a moment ago. */ get fresh() { return this.t < NEXT; }
  forget() { this.x = this.z = this.dx = this.dz = this.leftX = this.leftZ = this.much = this.drop = this.arm = 0; this.t = this.since = 9; this.turns.fill(0); this.old.fill(0); this.answer = null; this.had.length = 0; this.men.length = 0; this.back = false; this.room = this.bends = 1; }
  /** A blow. `at`: where it comes from, radians against where his hips face, left positive. `above`: from over his head. `yaw`: where his hips face. `free`: may he stand there, x and z against his place. */
  blow(at: number, above: boolean, yaw: number, free: (x: number, z: number) => boolean = () => true, size = 1) {
    if (this.fresh) return false;
    while (this.had.length && this.clock - this.had[0] > MANY[1]) this.had.shift(); this.had.push(this.clock); const many = this.had.length >= MANY[0]; if (many) this.had.length = 0;
    // Away from it, or a little to one side of that: wherever there is most room and he really gets away.
    const from = yaw + at, goes = Math.max(0.02, GOES[many ? 1 : 0] * size * (1 - (1 - AIMS[0]) * this.aims) * this.room), room = mix(ROOM[many ? 1 : 0], AIMS[1], this.aims) * this.room; let best = -Infinity, X = this.x, Z = this.z;
    for (const by of [0.35, -0.35, 0.8, -0.8, 1.3, -1.3]) {
      const a = from + by * (this.side || 1), ux = Math.sin(a), uz = Math.cos(a); let x = this.x + ux * goes, z = this.z + uz * goes; const l = Math.hypot(x, z); if (l > room) { x *= room / l; z *= room / l; }
      for (let k = 1; k > 0.3 && !(free(x, z) && free((x + this.x) / 2, (z + this.z) / 2)); k -= 0.25) { x = this.x + (x - this.x) * 0.7; z = this.z + (z - this.z) * 0.7; }
      if (!free(x, z)) { x = this.x; z = this.z; }
      let near = 9; for (let i = 0; i < this.men.length; i += 2) near = Math.min(near, Math.hypot(x - this.men[i], z - this.men[i + 1]));
      const score = Math.min(1, ((x - this.x) * Math.sin(from) + (z - this.z) * Math.cos(from)) / goes * 0.5 + Math.hypot(x - this.x, z - this.z) / goes) - Math.abs(by) * 0.18 - 1.6 * Math.max(0, 0.85 - near); if (score > best) { best = score; X = x; Z = z; }
    }
    this.goto(X, Z, yaw, false); this.side = -this.side;
    // Which of his answers: a thrust he slips, a blow from above he goes under or covers; his left arm is the free one, so it fends off what comes from that side. The one he gave last is out.
    const can: Answer[] = above ? ['duck', 'cover', ...(at > -0.7 && at < 2 ? ['fend' as const] : []), 'slip'] : ['slip', ...(at > -0.7 && at < 2 ? ['fend' as const] : []), 'cover', 'duck'], next = can.filter((k) => k !== this.answer).reduce((a, b) => (this.used[b] < this.used[a] - 1.5 ? b : a)); this.used[next] = this.count++; this.answer = next;
    // What he was doing until now dies away under the new one.
    this.old.set(this.now); this.oldHand.set(this.hand); this.oldHand.set(this.palm, 3); this.oldHand[7] = this.arm; this.t = 0; this.size = size; this.rests = 0;
    { const dx = X - this.x, dz = Z - this.z, d = Math.hypot(dx, dz), ux = d > 0.08 ? dx / d : Math.sin(from), uz = d > 0.08 ? dz / d : Math.cos(from); this.lean = Math.atan2(ux * Math.cos(yaw) - uz * Math.sin(yaw), ux * Math.sin(yaw) + uz * Math.cos(yaw)); /* 0 is straight back, right positive. */ }
    this.turn = this.lean >= 0 ? 1 : -1; return true;
  }
  /** Which blow he last gave each answer to. */ private readonly used: Record<Answer, number> = { duck: -9, slip: -9, cover: -9, fend: -9 }; private count = 0;
  private goto(x: number, z: number, yaw: number, back: boolean) {
    this.fromX = this.x; this.fromZ = this.z; this.toX = x; this.toZ = z; this.back = back; this.since = 0; this.step_++;
    // The shoe on the side he goes to opens; straight back it is the other one than last time.
    const right = (x - this.x) * Math.cos(yaw) - (z - this.z) * Math.sin(yaw); this.leads = Math.abs(right) > 0.06 ? (right > 0 ? 1 : 0) : this.leads ? 0 : 1;
  }
  /** `walks`: he is on his way and his strides take him back to his place. `aims`, 0 to 1: the gun stays where it is, and legs and hips do it. */
  step(dt: number, yaw: number, walks: boolean, aims: number) {
    this.aims = aims; this.bends += (mix(BENDS, 1, this.room) - this.bends) * (1 - Math.exp(-10 * dt)); const wasX = this.x, wasZ = this.z; this.clock += dt; this.t += dt; this.since += dt;
    if (walks) { const e = Math.exp(-3.2 * dt); this.x *= e; this.z *= e; this.toX = this.x; this.toZ = this.z; this.since = 9; this.leftX = this.leftZ = 0; }
    else {
      // He takes the gun up while he is half a metre off: one step brings him to where the lens looks over his shoulder.
      { const l = Math.hypot(this.toX, this.toZ); if (aims > 0.5 && l > AIMS[1] + 0.03 && this.since > 0.3) this.goto(this.toX * AIMS[1] / l, this.toZ * AIMS[1] / l, yaw, true); }
      // The same when he has come to a wall with it.
      { const l = Math.hypot(this.toX, this.toZ), most = ROOM[1] * this.room; if (l > most + 0.05 && this.since > 0.3) this.goto(this.toX * most / l, this.toZ * most / l, yaw, true); }
      const k = way(this.since * (this.back ? 0.75 : 1)); this.x = this.fromX + (this.toX - this.fromX) * k; this.z = this.fromZ + (this.toZ - this.fromZ) * k; this.leftX = this.toX - this.x; this.leftZ = this.toZ - this.z;
      if (this.since > 0.8 && this.t > TIMES[2]) { this.rests += dt; const l = Math.hypot(this.x, this.z); if (l > 0.004 && this.rests > STAYS) { this.rests = 0; this.goto(0, 0, yaw, true); } } else this.rests = 0;
    }
    this.dx = this.x - wasX; this.dz = this.z - wasZ;
    const o = this.now, [low, up, over] = TIMES, t = this.t; o.fill(0); this.arm = 0; this.much = this.answer ? smooth(0, 0.08, t) * (1 - smooth(up, over, t)) : 0;
    if (this.answer && t < over) {
      const made = MADE[this.answer], end = 1 - smooth(over - 0.25, over, t);
      for (const name of ANSWERS) {
        const w = (made[name] ?? 0) * this.size; if (!w) continue; const [a, b, c] = KEYS[name]; row(name, t < low ? t / low * a : t < up ? a + (t - low) / (up - low) * (b - a) : b + (t - up) / (over - up) * (c - b), r);
        // A slip goes whichever way he goes; a duck to the other side is its mirror image. The turned shoulder and the covered head stay with the free arm.
        const flip = (name === 'duck' || name === 'slip') && this.turn * (name === 'duck' ? 1 : -1) < 0, m = flip ? -1 : 1; let by = 0; if (name === 'slip') by = this.lean + m * Math.PI / 2; const co = Math.cos(by), si = Math.sin(by);
        o[0] += Math.min(0, r[1]) * w * end;
        for (let g = 0; g < 3; g++) { const X = r[3 + g * 3], Y = r[4 + g * 3] * m, Z = r[5 + g * 3] * m; o[1 + g * 3] += (X * co + Z * si) * w * end; o[2 + g * 3] += Y * w * end; o[3 + g * 3] += (Z * co - X * si) * w * end; }
        if (name === this.answer) { const h = flip ? 19 : 12; this.hand[0] = r[h] * m; this.hand[1] = r[h + 1]; this.hand[2] = r[h + 2]; this.palm[0] = r[h + 3]; this.palm[1] = r[h + 4] * m; this.palm[2] = r[h + 5] * m; this.palm[3] = r[h + 6]; this.arm = smooth(0, 0.16, t) * (1 - smooth(up + 0.06, over - 0.08, t)); }
      }
    }
    // And away from the blow with the trunk, where the man of the take only went down: he had nobody before him. Ducking he bows forwards, and with the blow behind him that is away already.
    if (this.answer && t < over) { const k = AWAY[this.answer] * (this.answer === 'duck' ? Math.max(0, Math.cos(this.lean)) : 1) * this.size * this.room * smooth(0, 0.18, t) * (1 - smooth(up, over, t)), x = Math.cos(this.lean) * k, z = -Math.sin(this.lean) * k; o[1] += x * 0.4; o[3] += z * 0.4; o[4] += x; o[6] += z; o[7] += x * 0.5; o[9] += z * 0.5; }
    { const left = 1 - smooth(0, 0.2, t); if (left > 0) { for (let i = 0; i < SUM; i++) o[i] += this.old[i] * left; const h = this.oldHand; if (h[7] > 0.01) { const k = 1 - left; for (let i = 0; i < 3; i++) this.hand[i] = h[i] + (this.hand[i] - h[i]) * k; qblend(this.palm, 0, h, 3, this.palm, 0, k); this.arm = Math.max(this.arm, h[7] * left); } } }
    this.drop = -o[0] * (1 - (1 - AIMS[2]) * aims); const free = (1 - 0.6 * aims) * this.bends; for (let i = 0; i < 9; i++) this.turns[i] = o[1 + i] * (i < 3 ? (1 - 0.4 * aims) * this.bends : free); this.arm *= 1 - aims;
  }
}
/** Tells one blow from the next, for those who only see men with an arm drawn back: once for every blow, when it is so far that nobody would wait any longer. */
export class Blows {
  private readonly seen = new Map<number, number>();
  /** `phase`: 0 to 1, how far the blow has come. True once. */
  comes(id: number, phase: number) { const was = this.seen.get(id) ?? 1; this.seen.set(id, phase); if (this.seen.size > 64) this.seen.clear(); return phase >= SEEN && phase < 0.97 && (was < SEEN || was > phase + 0.2); }
}
/** How far an arm is drawn back when he goes: the blow lands 0.25 to 0.4 s later. */
const SEEN = 0.55;

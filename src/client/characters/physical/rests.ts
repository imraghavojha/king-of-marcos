// The last word on somebody who lies, crawls or gets up: no part of him is inside of what he lies on. The animator and the way to a crawl know one height, that of
// his feet; on a plinth, over a kerb or on stairs his hips and legs were gone in the stone. Here the floor is asked under his trunk, his head, both arms and both legs. An
// arm or a leg that is too deep turns up at its own joint, or aside when it lies in the side of something; what that cannot do for his trunk and his legs lifts all of him. Within a tenth of a second, and never by a jump.
import { clamp, qmul, rotate } from '../players/maths.ts';
import { closest, newThing, type Ground, type Thing } from './ground.ts';
import { BONES, J, type Bones, type Pose } from './parts.ts';

/** Turning joint, the bone that is lifted with it, how thick he is there (metres from the joint to the floor), and the most it turns, radians. Children after their parents. */
const TURNS: readonly (readonly [at: number, end: number, thick: number, most: number])[] = [
  [J.spine1, J.chest, 0.09, 0.6], [J.neck, J.head, 0.08, 0.6],
  [J.armL, J.foreL, 0.045, 1.5], [J.foreL, J.handL, 0.025, 1.6], [J.handL, J.fingL, 0.015, 0.9], [J.armR, J.foreR, 0.045, 1.5], [J.foreR, J.handR, 0.025, 1.6], [J.handR, J.fingR, 0.015, 0.9],
  [J.thighL, J.calfL, 0.05, 0.9], [J.calfL, J.footL, 0.055, 1.1], [J.footL, J.toeL, 0.012, 0.8], [J.thighR, J.calfR, 0.05, 0.9], [J.calfR, J.footR, 0.055, 1.1], [J.footR, J.toeR, 0.012, 0.8],
];
const N = TURNS.length, HIPS = 0.09;
/** Whole arms and legs: which turn is their first, and its joints. One that is deeper than SIDE lies in the side of something and not under its top: it goes aside, radians, the nearest first. An arm alone lifts him by so many metres at most: he would hang in the air by an elbow. */
const ASIDE = [0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25, 1.6, -1.6], SIDE = 0.2, BY_ARM = 0.05;
const LIMBS: readonly (readonly [first: number, ...joints: number[]])[] = [[2, J.armL, J.foreL, J.handL], [5, J.armR, J.foreR, J.handR], [8, J.thighL, J.calfL, J.footL, J.toeL], [11, J.thighR, J.calfR, J.footR, J.toeR]];
/** How far above a part of him the floor may be that he is lifted on to, metres. What is higher is a wall and not a floor. */
const REACH = 0.5;
/** What is so much higher than the game has his feet, metres, and as much higher than the floor right beside it, is a wall: nobody is lifted on to that because his head leans over it. Stairs are none. He goes away from it, so far at most, and keeps so much air. */
const WALL = 0.36, AWAY = 0.5, AIR = 0.09, TRUNK = [J.pelvis, J.spine1, J.chest, J.head];
/** A wall whose top is out of his reach is no floor, so it is asked for by itself. Half as thick is what of his trunk does not go in, metres, and so far at most he is moved for it. The head is a ball before its joint. */
const THICK = [0.1, 0.1, 0.1, 0.12], MOVED = 0.7, NEAR = Array.from({ length: 6 }, newThing);
/** Times a second: up within two pictures (34, a tenth of a second, left the shoe of somebody whom a car throws on the road 6 cm in it while he struck it), to another place where the floor has changed under him, and down again without hurry. */
const UP = 90, /** All of him together: somebody who crouches is not raised by a hand in one picture. */ LIFTS = 34, OVER = 18, DOWN = 9, PAST = 70;
/** Whoever is thrown on a stair had his foot in the edge of a step already while he walked: in his first moments off his feet, seconds, it comes out so slowly, radians a second, or his shin leaps up in one picture. */
const FIRST = 0.1, GENTLY = 3;
/** Which limb begins with this turn, or -1. */
const SWINGS = TURNS.map((_, i) => LIMBS.findIndex((l) => l[0] === i));
/** Of which limb this turn is; 4: of the trunk. */
const OF = TURNS.map((_, i) => (i < 2 ? 4 : Math.floor((i - 2) / 3)));
const v = new Float32Array(3), turn = new Float32Array(4), IN: boolean[][] = [];

export class Rests {
  private readonly bones: Bones; size = 1; /** Metres all of him is lifted now, and how each joint is turned: a turn about a level axis, axis times angle, x and z. */ lift = 0; readonly tips = new Float32Array(N * 2); private readonly swings = new Float32Array(4); private readonly aside = new Float32Array(4); /** Seconds each limb still counts as one that turning alone did not get out. */ private readonly stuck = new Float32Array(4); /** Whether a limb was still in the floor in the last picture. */ private readonly late = new Uint8Array(4);
  private readonly work: Pose = { p: new Float32Array(BONES * 3), q: new Float32Array(BONES * 4) }; private readonly goal = new Float32Array(N * 2); private sure = false; /** Seconds he has been off his feet. */ private lain = 0; private walls = Infinity; private atX = NaN; private atZ = NaN; /** Metres he is moved away from a wall. */ private awayX = 0; private awayZ = 0;
  constructor(bones: Bones, size = 1) { this.bones = bones; this.size = size; if (!IN.length) for (const [at] of TURNS) { const row = Array.from({ length: BONES }, (_, i) => i === at); for (let i = 0; i < BONES; i++) if (bones.parent[i] >= 0 && row[bones.parent[i]]) row[i] = true; IN.push(row); } }
  /** Nothing of it is left. */
  clear() { this.lain = this.lift = this.awayX = this.awayZ = 0; this.tips.fill(0); this.swings.fill(0); this.aside.fill(0); this.stuck.fill(0); this.late.fill(0); this.sure = false; }
  get on() { return this.sure; }

  /** Changes `o`, in the world, in place. `lies` is whether he is on the floor at all; `still` keeps his arms where they are, for they hold a gun that aims. */
  step(dt: number, o: Pose, ground: Ground, lies: boolean, still = false, /** Height of his feet in the game, and where he stands there. */ feet = Infinity, atX = NaN, atZ = NaN) {
    this.atX = atX; this.atZ = atZ;
    this.lain = lies ? this.lain + dt : 0; if (!lies && !this.sure) return false; const { goal, tips, work } = this; let lift = 0; goal.fill(0); this.walls = feet + WALL; const far = this.clears(dt, o.p, ground, lies);
    if (!lies) this.aside.fill(0); else {
      lift = Math.max(0, this.deep(ground, o.p, 0, HIPS)); // where his weight is
      for (let n = 0; n < 3; n++) { work.p.set(o.p); work.q.set(o.q); for (let i = 0; i < BONES; i++) work.p[i * 3 + 1] += lift; const left = this.limbs(work, ground, still); if (left < 0.004 || lift > 0.6) break; lift += left; }
      for (let k = 0; k < 4; k++) this.stuck[k] = !(still && k < 2) && this.deepest(ground, work.p, k, 0) > 0.03 ? 0.5 : Math.max(0, this.stuck[k] - dt);
    }
    const k = (up: boolean) => 1 - Math.exp(-dt * (up ? LIFTS : DOWN)); this.lift += (lift - this.lift) * k(lift > this.lift); let most = Math.max(far, Math.abs(this.lift));
    for (let i = 0; i < N * 2; i += 2) { const x = goal[i], z = goal[i + 1], l = Math.hypot(x, z), had = Math.hypot(tips[i], tips[i + 1]), a = 1 - Math.exp(-dt * (this.late[OF[i / 2]] ? PAST : l > had || (l > 0.02 && x * tips[i] + z * tips[i + 1] < 0.8 * l * had) ? UP : l > 0.02 ? OVER : DOWN)); const by = Math.hypot(x - tips[i], z - tips[i + 1]) * a, part = this.lain < FIRST && by > GENTLY * dt ? a * GENTLY * dt / by : a; tips[i] += (x - tips[i]) * part; tips[i + 1] += (z - tips[i + 1]) * part; most = Math.max(most, Math.abs(tips[i]) * 0.4, Math.abs(tips[i + 1]) * 0.4); }
    for (let i = 0; i < 4; i++) { const s = this.aside[i], had = this.swings[i]; this.swings[i] += (s - had) * (1 - Math.exp(-dt * (this.late[i] ? PAST : s ? UP : DOWN))); most = Math.max(most, Math.abs(this.swings[i]) * 0.4); }
    this.sure = most > 5e-4 || lies; if (most <= 5e-4) return false;
    for (let i = 0; i < BONES; i++) o.p[i * 3 + 1] += this.lift; for (let i = 0; i < N; i++) { const s = this.swings[SWINGS[i]]; if (s) this.tip(o, i, 0, s, 0); this.tip(o, i, tips[i * 2], 0, tips[i * 2 + 1]); }
    // On its way from one turn to another a limb may pass through an edge that neither of them touches. Then it goes there without delay.
    for (let k = 0; k < 4; k++) this.late[k] = lies && this.deepest(ground, o.p, k, 0) > 0.025 ? 1 : 0; return true;
  }
  /** How many of NEAR there are in this picture, and the way out of the one that was asked for last. */ private nears = 0; private readonly out = new Float32Array(2);
  /** Metres a point with so much round it is behind the face of a thing that the game's man has before him, or 0. Beside its end or over it he is past it and not in it. */
  private behind(t: Thing, X: number, y: number, Z: number, thick: number) {
    if (y > t.y + t.hy || y < t.y - t.hy) return 0; const w = closest(t, this.atX, y, this.atZ), { nx, nz } = w; if (w.d < 0 || Math.abs(w.ny) > 0.3) return 0;
    const by = thick - (X - w.x) * nx - (Z - w.z) * nz; if (by <= 0) return 0; const c = Math.cos(t.yaw), s = Math.sin(t.yaw);
    if ((Math.abs(nx * c - nz * s) > 0.7 ? Math.abs((X - t.x) * s + (Z - t.z) * c) - t.hz : Math.abs((X - t.x) * c - (Z - t.z) * s) - t.hx) > 0) return 0; this.out[0] = nx; this.out[1] = nz; return by;
  }
  /** The same for a place on an arm or a leg, and all of them. On to what is low it is lifted instead (`rises`). */
  private walled(x: number, y: number, z: number) { let d = 0; for (let i = 0; i < this.nears; i++) { const t = NEAR[i]; if (t.kind !== 'man' && !t.horse && t.y + t.hy > y + REACH) d = Math.max(d, this.behind(t, x, y, z, 0.03)); } return d; }
  /** His trunk is never inside of a wall: all of him moves out of it by the shortest way. Returns how far he is moved. */
  private clears(dt: number, p: Float32Array, ground: Ground, lies: boolean) {
    this.nears = 0; let x = 0, z = 0, most = 0; if (lies && this.walls < Infinity) for (const j of TRUNK) {
      const X = p[j * 3], y = p[j * 3 + 1], Z = p[j * 3 + 2]; if (!this.wall(ground, X, y, Z)) continue;
      search: for (let r = 0.04; r <= AWAY; r += 0.04) for (let k = 0; k < 8; k++) { const a = Math.sin(k * Math.PI / 4), b = Math.cos(k * Math.PI / 4); if (ground.floor(X + a * r, Z + b * r, y + 1) > Math.max(this.walls, y)) continue; const far = r + AIR; if (far > most) { most = far; x = a * far; z = b * far; } break search; }
    }
    // Always out on the side on which the game has him. Once through a thin wall, the nearest way out was the other one.
    if (lies && !Number.isNaN(this.atX) && this.walls < Infinity) {
      const n = (this.nears = ground.near(this.atX, this.walls + 0.3, this.atZ, 1.5, NEAR));
      for (let i = 0; i < n; i++) {
        const t = NEAR[i]; if (t.kind === 'man' || t.horse) continue;
        for (let j = 0; j < TRUNK.length; j++) {
          const a = TRUNK[j] * 3, by = this.behind(t, p[a] + x, p[a + 1], p[a + 2] + z, THICK[j] * this.size); if (by > 0) { x += this.out[0] * by; z += this.out[1] * by; most = Math.max(most, by); }
        }
      }
      const l = Math.hypot(x, z); if (l > MOVED) { x *= MOVED / l; z *= MOVED / l; }
    }
    const k = 1 - Math.exp(-dt * (most ? UP : DOWN)); this.awayX += (x - this.awayX) * k; this.awayZ += (z - this.awayZ) * k; const far = Math.hypot(this.awayX, this.awayZ); if (far > 5e-4) for (let i = 0; i < BONES; i++) { p[i * 3] += this.awayX; p[i * 3 + 2] += this.awayZ; } return far;
  }
  private wall(ground: Ground, x: number, y: number, z: number) { const f = ground.floor(x, z, y + 1); return Number.isFinite(f) && f > this.walls && f > y + 0.02 && this.cliff(ground, x, z, f); }
  /** Whether the floor ends within half a metre, and goes on lower by more than a step. */
  private cliff(ground: Ground, x: number, z: number, f: number) { for (let r = 0.25; r <= AWAY; r += 0.25) for (let k = 0; k < 8; k++) if (ground.floor(x + Math.sin(k * Math.PI / 4) * r, z + Math.cos(k * Math.PI / 4) * r, f + 0.1) < f - WALL) return true; return false; }
  /** Turns every limb of `w` out of the floor as far as it goes and writes down how. Returns by how much all of him has to go up because that was not enough. */
  private limbs(w: Pose, ground: Ground, still: boolean) {
    const { goal, aside } = this, { p } = w; let left = 0;
    for (let i = 0; i < N; i++) {
      goal[i * 2] = goal[i * 2 + 1] = 0; const [at, end, thick, most] = TURNS[i], arm = at >= J.armL && at < J.thighL; if (still && arm) continue; if (SWINGS[i] >= 0) { const s = (aside[SWINGS[i]] = this.goes(ground, p, SWINGS[i])); if (s) this.tip(w, i, 0, s, 0); }
      const a = at * 3, e = end * 3; let up = 0, g = 0;
      // Turned up it reaches further out, and on stairs the next step is higher: once more from there.
      for (let n = 0, had = 0; n < 3; n++) {
        const x = p[e] - p[a], y = p[e + 1] - p[a + 1], z = p[e + 2] - p[a + 2], flat = Math.hypot(x, z), l = Math.hypot(flat, y) || 1; up = this.rises(ground, p, a, x, y, z, l, thick, i < 2 ? this.walls : Infinity); g = 0; if (up <= 0.01) break;
        // A leg that nearly stands would have to swing far out for a few centimetres. An arm may.
        const steep = arm ? clamp(flat / l / 0.06) : clamp((flat / l - 0.12) / 0.25); g = Math.min(up, Math.max(0, most * steep - had)); if (g <= 1e-3) break; had += g;
        const X = -z / flat * g, Z = x / flat * g; goal[i * 2] += X; goal[i * 2 + 1] += Z; this.tip(w, i, X, 0, Z);
      }
      if (g < up - 0.01) { let bad = 0; for (let s = 1; s <= 3; s++) { const k = s / 3; bad = Math.max(bad, this.deepAt(ground, p[a] + (p[e] - p[a]) * k, p[a + 1] + (p[e + 1] - p[a + 1]) * k, p[a + 2] + (p[e + 2] - p[a + 2]) * k, thick, this.walls)); } left = Math.max(left, arm ? Math.min(bad, BY_ARM) : bad); }
    }
    return left;
  }
  /** How far a whole limb has to go aside about its first joint, 0 if it need not or cannot: where it was a picture ago if that still does, or by the smallest turn that does. */
  private goes(ground: Ground, p: Float32Array, k: number) {
    const was = this.aside[k], now = this.deepest(ground, p, k, 0); if (now < (was || this.stuck[k] > 0 ? 0.025 : SIDE)) return 0;
    if (was && this.deepest(ground, p, k, was) < 0.03) return was; let best = was, least = was ? this.deepest(ground, p, k, was) : now; for (const s of ASIDE) if (k < 2 || Math.abs(s) < 1) { const d = this.deepest(ground, p, k, s); if (d < 0.02) return s; if (d < least * 0.6) { least = d; best = s; } } return best;
  }
  private deepest(ground: Ground, p: Float32Array, k: number, s: number) {
    const L = LIMBS[k], a = L[1] * 3, c = Math.cos(s), n = Math.sin(s); let d = 0, X = p[a], Y = p[a + 1], Z = p[a + 2];
    for (let i = 2; i < L.length; i++) { const e = L[i] * 3, x = p[e] - p[a], z = p[e + 2] - p[a + 2], U = p[a] + x * c + z * n, W = p[a + 2] + z * c - x * n, V = p[e + 1]; d = Math.max(d, this.deepAt(ground, (X + U) / 2, (Y + V) / 2, (Z + W) / 2, 0), this.deepAt(ground, U, V, W, 0), this.walled(U, V, W)); X = U; Y = V; Z = W; } return d;
  }
  /** By what angle a limb has to turn up to be out of the floor, asked at its end and twice on the way there: an edge may lie between two joints. 0: it is out. */
  private rises(ground: Ground, p: Float32Array, a: number, x: number, y: number, z: number, l: number, thick: number, walls: number) {
    let up = 0; const now = Math.asin(clamp(y / l, -1, 1)); for (let s = 1; s <= 3; s++) { const k = s / 3, d = this.deepAt(ground, p[a] + x * k, p[a + 1] + y * k, p[a + 2] + z * k, thick, walls); if (d > 0) up = Math.max(up, Math.asin(clamp((y * k + d) / (l * k), -1, 1)) - now); } return up;
  }
  private deep(ground: Ground, p: Float32Array, i: number, thick: number) { return this.deepAt(ground, p[i * 3], p[i * 3 + 1], p[i * 3 + 2], thick, this.walls); }
  private deepAt(ground: Ground, x: number, y: number, z: number, thick: number, walls = Infinity) { const t = thick * this.size, f = ground.floor(x, z, y + REACH); return Number.isFinite(f) && f <= y + REACH && !(f > walls && this.cliff(ground, x, z, f)) ? f + t - y : 0; }
  /** One joint and all that hangs on it, turned about an axis through it, axis times angle. */
  private tip(w: Pose, i: number, ax: number, ay: number, az: number) {
    const g = Math.hypot(ax, ay, az); if (g < 1e-4) return; const at = TURNS[i][0], { p, q } = w, s = Math.sin(g / 2) / g, X = p[at * 3], Y = p[at * 3 + 1], Z = p[at * 3 + 2], inside = IN[i]; turn[0] = ax * s; turn[1] = ay * s; turn[2] = az * s; turn[3] = Math.cos(g / 2);
    for (let b = at; b < BONES; b++) if (inside[b]) { if (b !== at) { rotate(v, 0, turn, 0, p[b * 3] - X, p[b * 3 + 1] - Y, p[b * 3 + 2] - Z); p[b * 3] = X + v[0]; p[b * 3 + 1] = Y + v[1]; p[b * 3 + 2] = Z + v[2]; } qmul(q, b * 4, turn, 0, q, b * 4); }
  }
}

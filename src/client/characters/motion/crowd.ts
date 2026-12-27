// The same rule as feet.ts for a whole army: a foot that is down does not move. Everything about a man is 48 numbers in one array,
// nothing is an object, nothing is allocated, and every line is arithmetic that has its twin in crowd.wgsl.ts for the graphics chip.
// What it leaves out against feet.ts: no change of place in the second half of a step, and the hips do not lean over the standing foot.
import type { Ground } from './feet.ts';
import { cuts, share } from './span.ts';

/** Numbers per man that live from frame to frame. A foot has 16, the left one first. */
export const MAN = 48;
const X = 0, H = 1, Z = 2, YAW = 3, SX = 4, SH = 5, SZ = 6, SYAW = 7, TX = 8, TH = 9, TZ = 10, TYAW = 11, T = 12, TOOK = 13, TILT = 14, OWN = 15;
/** After both feet: which way the hips look, how fast that turns, whether they are turning on the spot, the height they ride on and its speed, whether any of this is set, how much his feet are his own, cosine and sine of the hips, and whether he has lost his footing. */
/** Metres below him where a foot still looks for the ground. */ const DEEP = 0.4;
export const HIPS = 32, SPIN = 33, TURNING = 34, LEVEL = 35, CLIMB = 36, SET = 37, LOCK = 38, COS = 39, SIN = 40, LOST = 41;

/** What is told about a man each frame. */
export const ORDER = 25;
export const O = {
  /** Where he is and which way he looks, as the snapshot has it. */ x: 0, y: 1, z: 2, yaw: 3,
  /** Metres per second. */ vx: 4, vz: 5,
  /** Height against the skeleton. */ size: 6,
  /** 1 while his feet are his own, 0 while a clip of the whole body has them: a lunge, a fall, a seat. */ lock: 7,
  /** How far through the clip he is, 0 to 1, and how long it takes at his speed. */ phase: 8, cycle: 9,
  /** Where in the clip each foot comes down and for which share it stays: left, then right. */ down: 10,
  /** Where the clip has both balls right now, in his own frame: x, z and height above the floor, left, then right. */ clip: 14,
  /** Where blows and neighbours have pushed his body against the snapshot. */ push: 20,
  /** Metres per second: how fast that push moves him just now. */ pushed: 22,
  /** How high the clip has his hips over the floor, in the skeleton's own size, when it bends his knees by itself; 0: as in a walk. */ hip: 24,
} as const;

/** What comes out for a man, in the units of the skeleton and in the frame of his hips, pushed as they are: for each foot x, z, height, turn. Then slope left and right under the shoes, how far the hips go down, where the hips look in the world, how far the chest has to turn against them, how high each foot is over its own floor, and how much of all this counts (1: feet are planted, 0: the clip has them). */
export const OUT = 16;

const TAU = Math.PI * 2;
const near = (a: number) => a - TAU * Math.floor(a / TAU + 0.5);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** He turns to look before he turns to stand: radians between eyes and hips until the feet go after them. */
export const SLACK = 0.45;
/** The hips are never further behind the eyes than this. What a soldier looks at is what he will hit: that may not lie. */
export const MOST = 0.75;

/** Shares of a way that a spring makes in one frame. The same for all men, so it is worked out once per length of a frame. */
let spanned = -1, follows = 0, turns = 0, spins = 0, locks = 0, frees = 0, cut = 1;
export function stepMan(men: Float32Array, m: number, orders: Float32Array, i: number, out: Float32Array, o: number, dt: number, ground: Ground): number {
  const x = orders[i] + orders[i + 20], y = orders[i + 1], z = orders[i + 2] + orders[i + 21], yaw = orders[i + 3], vx = orders[i + 4], vz = orders[i + 5], size = orders[i + 6], speed = Math.sqrt(vx * vx + vz * vz), walks = speed > 0.35 && orders[i + 11] > 0;
  if (dt !== spanned) { spanned = dt; follows = 1 - Math.exp(-13 * dt); turns = 1 - Math.exp(-8 * dt); spins = share(12, dt); locks = share(8, dt); frees = share(10, dt); cut = cuts(dt); }
  const fresh = men[m + SET] === 0; if (fresh) { men[m + SET] = 1; men[m + HIPS] = yaw; men[m + SPIN] = men[m + TURNING] = men[m + CLIMB] = 0; men[m + LEVEL] = y; men[m + LOCK] = orders[i + 7]; }

  // Hips. Walking they follow at once, standing they wait and then come round with steps.
  const off = near(yaw - men[m + HIPS]); let turn = 0;
  if (walks || orders[i + 7] < 0.5) { turn = off * follows; men[m + TURNING] = 0; }
  else { if (Math.abs(off) > SLACK) men[m + TURNING] = 1; else if (Math.abs(off) < 0.05) men[m + TURNING] = 0; if (men[m + TURNING] > 0) turn = off * turns; }
  if (Math.abs(off - turn) > MOST) turn = off - Math.sign(off) * MOST;
  // Straight ahead is straight ahead: a rest too small to see is not carried from frame to frame.
  if (Math.abs(off) < 0.0002) turn = off; const hips = turn === 0 ? men[m + HIPS] : near(men[m + HIPS] + turn); men[m + HIPS] = hips; men[m + SPIN] += (turn / Math.max(dt, 0.001) - men[m + SPIN]) * spins;
  if (fresh || turn !== 0) { men[m + COS] = Math.cos(hips); men[m + SIN] = Math.sin(hips); } const c = men[m + COS], s = men[m + SIN], part = 1 / size;

  // Half a metre between him and his feet: he has come down from a roof or up on one. The clip has them until he stands again, or they would stay behind until their next step.
  if (Math.abs(men[m + LEVEL] - y) > 0.52 || (men[m + T] >= 1 && Math.abs(men[m + H] - y) > 0.65) || (men[m + 16 + T] >= 1 && Math.abs(men[m + 16 + H] - y) > 0.65)) men[m + LOST] = 1; const own = men[m + LOST] ? 0 : orders[i + 7];
  const cycle = Math.max(orders[i + 9], 0.3); let carried = 0, weight = 0, top = y + 9;
  for (let n = 0; n < 2; n++) {
    const f = m + n * 16, g = m + 16 - n * 16, k = i + 14 + n * 3, side = n * 2 - 1, bx = orders[k] * size, bz = orders[k + 1] * size, hx = x + bx * c + bz * s, hz = z - bx * s + bz * c;
    if (fresh || (men[m + LOCK] < 0.02 && own < 0.5)) { // Nothing to keep: the clip has the feet, and the lock begins from there.
      men[f + X] = hx; men[f + Z] = hz; men[f + YAW] = hips; const h = ground(hx, hz, y + 0.45); men[f + H] = Math.abs(h - y) < 0.45 ? h : y; men[f + T] = 1; men[f + TILT] = 0; men[f + OWN] = 0; men[f + TOOK] = 0.3; }
    const down = men[f + T] >= 1, start = orders[i + 10 + n * 2], length = orders[i + 11 + n * 2], stay = Math.min(length * cycle, 0.9 / Math.max(speed, 0.5));
    if (down) {
      const dx = hx - men[f + X], dz = hz - men[f + Z], ax = x - men[f + X], az = z - men[f + Z]; let took = 0;
      if (walks) {
        let at = orders[i + 8] - start; at -= Math.floor(at); const behind = ((x - men[f + X]) * vx + (z - men[f + Z]) * vz) / speed, from = at * cycle;
        // The clip lifts it, or the leg is at its end. While walking one foot waits for the other, running it does not.
        if (((from > stay || behind > 0.52 * size) && (men[g + T] >= 1 || speed > 2.4 || men[g + T] > 0.8)) || behind > 0.64 * size || /* He has turned round, and the leg points somewhere else than his way: a step, or it would pull his hips down to the knees. */ ax * ax + az * az > 0.36 * size * size || dx * dx + dz * dz > 1) { took = Math.min(0.6, Math.max(0.16, (1 - at) * cycle)); men[f + OWN] = 0; }
      } else {
        // Standing: one foot after the other, the one that stands worse first.
        const far = Math.sqrt(dx * dx + dz * dz), turned = Math.abs(near(hips - men[f + YAW])), ox = orders[i + 17 - n * 3] * size, oz = orders[i + 18 - n * 3] * size, ex = x + ox * c + oz * s - men[g + X], ez = z - ox * s + oz * c - men[g + Z], worse = far + turned * 0.25, other = Math.sqrt(ex * ex + ez * ez) + Math.abs(near(hips - men[g + YAW])) * 0.25;
        if ((far > 0.1 || turned > 0.35) && men[g + T] >= 1 && (worse >= other || other < 0.1)) { took = far > 0.3 ? 0.22 : 0.3; men[f + OWN] = Math.min(0.09, 0.04 + far * 0.08); }
      }
      if (took > 0) { men[f + SX] = men[f + X]; men[f + SH] = men[f + H]; men[f + SZ] = men[f + Z]; men[f + SYAW] = men[f + YAW]; men[f + T] = 0; men[f + TOOK] = took; men[f + TX] = men[f + X]; men[f + TZ] = men[f + Z]; men[f + TH] = men[f + H]; }
    }
    let lift = 0;
    if (men[f + T] < 1) {
      let before = men[f + T];
      if (before >= 0.45 && before < 0.85) {
        // He has stopped or was thrown while the foot was on its way: it starts again from where it is, instead of landing far from him and coming back.
        const rest = (1 - before) * men[f + TOOK], ex = (walks ? x + vx * rest : hx) - men[f + TX], ez = (walks ? z + vz * rest : hz) - men[f + TZ], ahead = 0.42 * size * Math.min(1, speed / 1.5) + 0.3 * size;
        if (ex * ex + ez * ez > ahead * ahead) { men[f + SX] = men[f + X]; men[f + SZ] = men[f + Z]; men[f + SH] = men[f + H]; men[f + SYAW] = men[f + YAW]; before = 0.3; men[f + TOOK] = Math.max(men[f + TOOK], 0.3); }
      }
      const t = Math.min(1, before + dt / men[f + TOOK]); men[f + T] = t;
      if (before < 0.45) {
        // Where it lands: under him when it does, and ahead by half of the way he makes while it stands there. The floor is asked for twice in a step.
        const left = Math.max(0, 0.9 - before) * men[f + TOOK], reach = walks ? Math.min(speed * stay * 0.47, 0.42 * size) / speed : 0, wide = walks ? 0.095 * size * side : 0, tx = walks ? x + vx * (left + reach) + wide * c : hx + (vx + orders[i + 22] * 0.7) * left, tz = walks ? z + vz * (left + reach) - wide * s : hz + (vz + orders[i + 23] * 0.7) * left;
        men[f + TX] = tx; men[f + TZ] = tz; men[f + TYAW] = hips + Math.max(-0.5, Math.min(0.5, men[m + SPIN] * left)) - side * 0.1;
        if (before === 0 || t >= 0.45) {
          const sx = -Math.sin(men[f + TYAW]), sz = -Math.cos(men[f + TYAW]), top = y + 0.5 + Math.min(1, speed * left) * 0.7; let h = ground(tx, tz, top); /* Beside the edge of a stair or a ramp the ground is far below the height it has where he runs. His foot stays at that height, or it would pull his hips down and the other foot into the step. */ const then = y + Math.max(-2, Math.min(2, men[m + CLIMB])) * (left + reach); /* Who is thrown through the air has no such edge beside him. */ if (walks && h < then - DEEP && ground(x, z, y + 0.45) > y - DEEP) { /* His hips also rise when he gets up from the ground, so the ground on his own way decides, not they. */ const way = ground(x + vx * (left + reach), z + vz * (left + reach), top); if (h < way - DEEP) h = way; } const toe = ground(tx + sx * 0.09, tz + sz * 0.09, h + 0.3), heel = ground(tx - sx * 0.19, tz - sz * 0.19, h + 0.3);
          if (toe - h > 0.07) { men[f + TX] -= sx * 0.09; men[f + TZ] -= sz * 0.09; } else if (heel - h > 0.07) { men[f + TX] += sx * 0.09; men[f + TZ] += sz * 0.09; }
          if (Math.abs(h - y) > 0.85) h = y; men[f + TH] = h; const k2 = (toe - heel) / 0.28; men[f + TILT] = Math.abs(k2) < 0.55 && Math.abs(toe - h) < 0.07 && Math.abs(heel - h) < 0.1 ? Math.atan(k2) : 0;
        }
      }
      // A new place on the way does not move the foot: the start is put where the same curve leads through the point where it is.
      if (before > 0 && before < 0.45) { const w = Math.min(1, Math.max(0, (before - 0.07) / 0.77)), v = w * w * w * (10 - 15 * w + 6 * w * w); men[f + SX] = (men[f + X] - men[f + TX] * v) / (1 - v); men[f + SZ] = (men[f + Z] - men[f + TZ] * v) / (1 - v); }
      const q = Math.min(1, Math.max(0, (t - 0.07) / 0.77)), u = q * q * q * (10 - 15 * q + 6 * q * q), rise = men[f + TH] - men[f + SH], base = men[f + SH] + rise * (rise > 0 ? smooth(0, 0.5, t) : smooth(0.4, 0.97, t));
      const px = men[f + SX] + (men[f + TX] - men[f + SX]) * u, pz = men[f + SZ] + (men[f + TZ] - men[f + SZ]) * u; men[f + X] = px; men[f + Z] = pz; men[f + H] = base; men[f + YAW] = men[f + SYAW] + near(men[f + TYAW] - men[f + SYAW]) * smooth(0.05, 0.82, t);
      lift = Math.max(Math.abs(rise) > 0.07 ? 0.07 : 0.045, men[f + OWN] > 0 ? men[f + OWN] * 4 * t * (1 - t) : orders[k + 2] * size - Math.max(0, base - men[m + LEVEL])) * smooth(0, 0.2, t) * (1 - smooth(0.7, 0.97, t));
      if (t >= 1) { men[f + X] = men[f + TX]; men[f + Z] = men[f + TZ]; men[f + H] = men[f + TH]; men[f + YAW] = men[f + TYAW]; }
    }
    // He goes over an edge: his feet come down with him and do not wait up there for the next step.
    const roof = y + (men[m + LEVEL] - y > 0.1 ? 0.4 : 0.75); if (men[f + H] > roof) { men[f + H] = y + 0.4; men[f + SH] = Math.min(men[f + SH], y + 0.4); men[f + TH] = Math.min(men[f + TH], y + 0.4); }
    // Into the frame of the hips. Without the lock the clip's own place comes back.
    /* The left foot goes over to the clip first and comes back last, each in a small step: both at once, flat on the ground, are a slide. */ const whole = men[m + LOCK], lock = whole > 0.999 ? 1 : n === 0 ? smooth(0.4, 0.98, whole) : smooth(0.02, 0.4, whole), wx = men[f + X] - x, wz = men[f + Z] - z, a = o + n * 4, e = 1 - lock;
    out[a] = (wx * c - wz * s) * part * lock + orders[k] * e; out[a + 1] = (wx * s + wz * c) * part * lock + orders[k + 1] * e; const apart = (wx * c - wz * s) * part - orders[k], along = (wx * s + wz * c) * part - orders[k + 1]; out[a + 2] = (men[f + H] - y + lift) * part * lock + orders[k + 2] * e + (e > 0 && lock > 0 ? 4 * lock * e * Math.min(0.07, Math.max(0, Math.sqrt(apart * apart + along * along) - 0.03) * 0.5) : 0); out[a + 3] = near(men[f + YAW] - hips); out[o + 8 + n] = men[f + T] >= 1 ? men[f + TILT] * lock : men[f + TILT] * lock * smooth(0.5, 1, men[f + T]); out[o + 13 + n] = lift * part;
    const w = men[f + T] >= 1 ? 1 : 0.15 + 0.85 * smooth(0.5, 1, men[f + T]); carried += men[f + H] * w; weight += w;
    // How high the hips can be over this foot: a leg behind him ends in a raised heel, one before him in an ankle that is nearer than the ball.
    if (w > 0.6) { const ux = men[f + X] - x - side * 0.1 * size * c, uz = men[f + Z] - z + side * 0.1 * size * s, spread = ux * ux + uz * uz;
      // On level ground a leg that stands under him is long enough.
      if (spread < 0.07 * size * size && Math.abs(men[f + H] - men[g + H]) < 0.005) continue; const d = Math.sqrt(spread) * part, front = -(ux * s + uz * c) > 0, a = front ? Math.max(0, d - 0.13) : d; top = Math.min(top, men[f + H] + size * ((front ? 0.07 : 0) + Math.sqrt(Math.max(0.3, front ? 0.74 - a * a : 0.94 - a * a)) - (orders[i + 24] || HIP))); }
  }
  if (men[m + LOCK] < 0.02) men[m + LOST] = 0; men[m + LOCK] += (own - men[m + LOCK]) * (own > men[m + LOCK] ? locks : frees);
  out[o + 15] = men[m + LOCK];
  // The hips ride between both footholds, and not on the edges of the steps.
  const want = Math.max(y - 0.45, Math.min(y + 0.45, carried / weight, top)), h = Math.min(dt, 0.5) / cut; for (let j = 0; j < cut; j++) { men[m + CLIMB] += ((want - men[m + LEVEL]) * 196 - 28 * men[m + CLIMB]) * h; men[m + LEVEL] += men[m + CLIMB] * h; } if (Math.abs(men[m + LEVEL] - y) > 0.6) { men[m + LEVEL] = y; men[m + CLIMB] = 0; }
  const low = Math.min(men[m + H], men[m + 16 + H]); out[o + 10] = ((Math.min(men[m + LEVEL], low + 0.12 * size) - y) / size) * men[m + LOCK]; out[o + 11] = hips; out[o + 12] = near(yaw - hips); return hips;
}

/** One clip's feet at 16 places of its circle: x, z and height of both balls, and when each is down. Built once per clip, from any sampler. */
export interface Track { balls: Float32Array; down: [number, number, number, number]; /** Height of the hips over the floor at the same places. */ hips: Float32Array; /** He lies, swims, or hangs over an edge: a foot is further from his hips than anyone stands. */ lies: boolean; }
export const PLACES = 16;
export function track(ball: (phase: number, foot: 0 | 1, out: Float32Array) => void, stride: number): Track {
  const balls = new Float32Array(PLACES * 6), hips = new Float32Array(PLACES), p = new Float32Array(4), down: [number, number, number, number] = [0, 1, 0, 1]; let lowest = Infinity;
  for (let i = 0; i < PLACES; i++) for (let n = 0; n < 2; n++) { ball(i / PLACES, n as 0 | 1, p); balls.set([p[0], p[2], p[1]], i * 6 + n * 3); hips[i] = p[3] || HIP; lowest = Math.min(lowest, p[1]); }
  for (let i = 0; i < PLACES * 2; i++) balls[i * 3 + 2] = Math.max(0, balls[i * 3 + 2] - lowest);
  if (Math.abs(stride) > 0.05) for (let n = 0; n < 2; n++) {
    // Down is where it is low and goes back under him; the longest such piece of the circle, measured on a finer one.
    const N = 64, y: number[] = [], z: number[] = []; for (let i = 0; i < N; i++) { ball(i / N, n as 0 | 1, p); y.push(p[1]); z.push(p[2]); }
    const low = Math.min(...y), belt = stride / N, on = y.map((h, i) => h < low + 0.03 && Math.abs((z[(i + 1) % N] - z[(i + N - 1) % N]) / 2 - belt) < Math.abs(belt) * 0.5); let best = 0, from = 0; for (let i = 0; i < N; i++) { let l = 0; while (l < N && on[(i + l) % N]) l++; if (l > best) { best = l; from = i; } }
    down[n * 2] = from / N; down[n * 2 + 1] = Math.max(best / N, 0.2);
  } else down[1] = down[3] = 0;
  let far = 0; for (let i = 0; i < PLACES * 2; i++) far = Math.max(far, Math.hypot(balls[i * 3], balls[i * 3 + 1])); return { balls, down, hips, lies: !stride && far > 0.8 };
}
/** How high a clip has his hips at this moment, never higher than in a walk. */
export function hipOf(t: Track, phase: number, loops: boolean) { const at = (loops ? phase - Math.floor(phase) : Math.min(0.9999, Math.max(0, phase))) * (loops ? PLACES : PLACES - 1), a = Math.min(PLACES - 1, Math.floor(at)); return Math.min(HIP, t.hips[a] + (t.hips[(a + 1) % PLACES] - t.hips[a]) * (at - a)); }
/** Fills in what the clip says about the feet. `loops` is false for clips that end. */
export function feetOf(t: Track, phase: number, loops: boolean, orders: Float32Array, i: number) {
  const p = loops ? phase - Math.floor(phase) : Math.min(0.9999, Math.max(0, phase)), at = p * (loops ? PLACES : PLACES - 1), a = Math.floor(at), k = at - a, b = loops ? (a + 1) % PLACES : Math.min(a + 1, PLACES - 1); orders[i + 8] = p;
  for (let j = 0; j < 6; j++) orders[i + 14 + j] = t.balls[a * 6 + j] * (1 - k) + t.balls[b * 6 + j] * k; for (let j = 0; j < 4; j++) orders[i + 10 + j] = t.down[j];
}

/** Height of the hips over the floor in a walk, in the skeleton's own size. */
export const HIP = 0.915;
/** All men of a crowd that are near enough for their feet to matter. */
export class Ranks {
  readonly men: Float32Array; readonly orders: Float32Array; readonly out: Float32Array;
  constructor(slots: number) { this.men = new Float32Array(slots * MAN); this.orders = new Float32Array(slots * ORDER); this.out = new Float32Array(slots * OUT); }
  /** The next frame of this slot starts from nothing: another man took it, or he was out of sight, or he jumped. */
  forget(slot: number) { this.men[slot * MAN + SET] = 0; }
  step(slot: number, dt: number, ground: Ground) { stepMan(this.men, slot * MAN, this.orders, slot * ORDER, this.out, slot * OUT, dt, ground); }
}

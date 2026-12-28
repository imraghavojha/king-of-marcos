// A gun does not go into a wall, a car or a friend: before it gets there he takes it nearer and turns the muzzle up, or down if it hangs low, just as far as it needs.
// The gun asks the same walls the shots do (core/aim.ts), so where he can shoot through a window he can also hold the barrel through it.
import type { Vec3, VehicleState } from '../../../shared/types.ts';
import { handling, vehicleHeight } from '../../../shared/vehicle.ts';
import type { World } from '../../../sim/world.ts';
import { solidRay } from '../../core/aim.ts';

type Flat = Float32Array | Float64Array;
/** Air between the muzzle and what it gives way to, how much sooner he begins, and half the thickness of a friend. Metres. */
export const AIR = 0.04, SOON = 0.1, BROAD = 0.24;
/** Radians: straight up it would stand before his own face, straight down it would point at his foot. While he looks through the sights or has just shot, no more than the last. */
export const UP = 1.38, DOWN = -1.32, AIMS = 0.6;
/** Metres over his hand at which he still lays the barrel over a wall. */ const OVER = 0.3; /** Radians over level, there. */ const LEVEL = 0.12;
/** Seconds he sees ahead: about what the arms need. */ const AHEAD = 0.13;
/** Upright the gun would stand in his face: radians the muzzle leans out past his ear, metres the hand goes that way and down, and what he tries one after the other where there is no room, each with the metres it must gain: nearer to his face it has to be worth it. */
export const OUT = 0.26, ASIDE = 0.07, LOWER = 0.09; /** Metres from the grip to the hand under the barrel. */ export const FORE = 0.33; const LEANS = [1, 0.5, 0], WORTH = [0, 0.04, 0.12];
/** Metres between his hand and the wall. */ const HAND = 0.135;
const RISE = 16, FALL = 5, /** Seconds he keeps it so after the wall has gone: past the posts of a fence the muzzle does not nod. */ KEEP = 0.22;
const origin: Vec3 = [0, 0, 0], way: Vec3 = [0, 0, 0], there: Vec3 = [0, 0, 0], along: Vec3 = [0, 0, 0], clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Metres to a car that drives or stands about, or `limit`. The normal goes into `out`. A box for the body and a narrower one for the cabin; whatever is open has none. */
export function carRay(cars: readonly VehicleState[] | undefined, o: Vec3, d: Vec3, limit: number, out: Vec3): number {
  let best = limit; if (!cars) return best;
  for (const v of cars) {
    if (v.kind === 'horse' || v.kind === 'dirtBike' || v.kind === 'golfCart' || v.kind === 'glassBoat') continue; const g = handling[v.kind], x = o[0] - v.position[0], z = o[2] - v.position[2]; if (x * x + z * z > (g.length + limit + 0.5) ** 2) continue;
    const [qx, qy, qz, qw] = v.rotation, yaw = Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qx * qx + qy * qy)), c = Math.cos(yaw), s = Math.sin(yaw), H = vehicleHeight[v.kind], y = o[1] - v.position[1], px = x * c - z * s, pz = x * s + z * c, dx = d[0] * c - d[2] * s, dz = d[0] * s + d[2] * c, bus = v.kind === 'bus';
    for (let k = 0; k < (bus ? 1 : 2); k++) {
      const w = g.width * (k ? 0.84 : 1), low = k ? 0.62 * H : 0.3, high = k || bus ? H : 0.62 * H, front = k ? -0.42 * g.length : -g.length, back = k ? (v.kind === 'pickup' ? 0.2 : 0.7) * g.length : g.length; let near = 0, far = best, axis = -1, sign = 1;
      for (let a = 0; a < 3; a++) { const p = a === 0 ? px : a === 1 ? y : pz, q = a === 0 ? dx : a === 1 ? d[1] : dz, l = a === 0 ? -w : a === 1 ? low : front, h = a === 0 ? w : a === 1 ? high : back; if (Math.abs(q) < 1e-6) { if (p < l || p > h) far = -1; continue; } const t1 = (l - p) / q, t2 = (h - p) / q, i = Math.min(t1, t2); if (i > near) { near = i; axis = a; sign = q > 0 ? -1 : 1; } far = Math.min(far, Math.max(t1, t2)); }
      if (axis < 0 || near >= far || near >= best) continue; best = near; const nx = axis === 0 ? sign : 0, nz = axis === 2 ? sign : 0; out[0] = nx * c + nz * s; out[1] = axis === 1 ? sign : 0; out[2] = nz * c - nx * s;
    }
  }
  return best;
}

/** Metres to the first wall, ground, parked or driving car, or `limit`; its normal goes into `out`. */
export function wallAt(world: World | null, cars: readonly VehicleState[] | undefined, o: Vec3, d: Vec3, limit: number, n: Vec3): number {
  let best = limit; /* The courses the tests run on are only a floor. */ if (world?.ray) { best = solidRay(world, o, d, limit); if (best < limit) { if (world.normal && Math.abs(world.distance - best) < 1e-6) { n[0] = world.normal[0]; n[1] = world.normal[1]; n[2] = world.normal[2]; } else { const f = Math.hypot(d[0], d[2]) || 1; n[0] = -d[0] / f; n[1] = 0; n[2] = -d[2] / f; } } }
  return carRay(cars, o, d, best, n);
}
/** Radians from level a stick of this length must be turned to, so that it ends before a wall that is `room` metres from the hand. `flat` is how much of a level stick points at the wall, 0 to 1. */
export const slant = (room: number, length: number, flat: number) => (flat < 1e-3 ? 0 : Math.acos(clamp(room / (length * flat), 0, 1)));

/** Metres from the middle of him to a barrel before him, coat and all; and how far before the grip a barrel begins: nearer there is his fist. */ const BREAST = 0.17, PALM = 0.16;

/** Metres from the middle of a thigh to a barrel beside it. */ export const THIGH = 0.11;

export class Clear {
  /** With ?clear=0 he does as he did before, for comparing. */ off = false;
  /** On a floor that drives he is worked out in the frame of the floor: the world his walls are asked in, and how that floor lies in it just now, as a Matrix4 has it. The friends are told in his frame. */ floor: { world: World; e: ArrayLike<number> } | null = null;
  /** Radians the muzzle is turned up (more than nothing) or down, and metres the hand is drawn back. */ turn = 0; back = 0;
  private want = 0; private drawn = 0; private held = 0; private side = 1; private readonly normal: Vec3 = [0, 0, 0];
  forget() { this.turn = this.back = this.want = this.drawn = this.held = 0; this.leans = 1; this.was.fill(0); }
  /** Metres that are free from a point on, and the wall that ends them in `normal`. */
  private free(world: World | null, cars: readonly VehicleState[] | undefined, others: readonly Vec3[] | undefined, limit: number): number {
    const n = this.normal, o = origin, d = way, F = this.floor; let best: number;
    if (F) {
      const { e } = F; for (let k = 0; k < 3; k++) { there[k] = e[k] * o[0] + e[k + 4] * o[1] + e[k + 8] * o[2] + e[k + 12]; along[k] = e[k] * d[0] + e[k + 4] * d[1] + e[k + 8] * d[2]; }
      best = wallAt(F.world, cars, there, along, limit, n); const [x, y, z] = n; for (let k = 0; k < 3; k++) n[k] = e[k * 4] * x + e[k * 4 + 1] * y + e[k * 4 + 2] * z;
    } else best = wallAt(world, cars, o, d, limit, n);
    if (!others) return best; const f = d[0] * d[0] + d[2] * d[2]; if (f < 1e-6) return best;
    for (const p of others) { const x = p[0] - o[0], z = p[2] - o[2], t = (x * d[0] + z * d[2]) / f; /* He stands in the hand already: turning it helps nobody. */ if (x * x + z * z < BROAD * BROAD) continue; const off = (d[0] * t - x) ** 2 + (d[2] * t - z) ** 2; if (t < 0 || off > BROAD * BROAD) continue; const at = t - Math.sqrt((BROAD * BROAD - off) / f), y = o[1] + d[1] * Math.max(0, at) - p[1]; if (at >= best || y < 0.1 || y > 1.8) continue; best = Math.max(0, at); const l = Math.hypot(x, z) || 1; n[0] = -x / l; n[1] = 0; n[2] = -z / l; }
    return best;
  }
  /**
   * `axis` is the middle of his body, `hand` where the grip is, `muzzle` a direction, all in the world. `low`: the gun hangs, so it goes down. `aims`: it belongs to his eye just now. `most`: radians, no more than that.
   * Afterwards `turn` and `back` say what to do with the gun.
   */
  step(dt: number, world: World | null, axis: Vec3, hand: ArrayLike<number>, muzzle: ArrayLike<number>, length: number, low: boolean, aims: boolean, can: boolean, cars?: readonly VehicleState[], others?: readonly Vec3[], most = 9) {
    let want = 0, drawn = 0; const w = this.was, heading = Math.atan2(muzzle[0], muzzle[2]);
    // How he moves and turns, so that he sees the wall before the muzzle is there. A leap to another place or a flip of the barrel is no movement.
    let vx = 0, vz = 0, spin = 0; if (dt > 0 && w[3]) { vx = (axis[0] - w[0]) / dt; vz = (axis[2] - w[1]) / dt; if (Math.hypot(vx, vz) > 12) vx = vz = 0; let d = heading - w[2]; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 0.7) spin = clamp(d / dt, -6, 6); }
    const k = 1 - Math.exp(-20 * dt); w[4] += (vx - w[4]) * k; w[5] += (vz - w[5]) * k; w[6] += (spin - w[6]) * k; w[0] = axis[0]; w[1] = axis[2]; w[2] = heading; w[3] = 1;
    if (can && !this.off && length > 0.12) {
      const x = hand[0] - axis[0], z = hand[2] - axis[2]; this.look(world, cars, others, axis[0], hand[1], axis[2], x, z, muzzle[0], muzzle[1], muzzle[2], length, low, aims); want = this.wants; drawn = this.draws;
      const on = Math.hypot(w[4], w[5]) * AHEAD, round = w[6] * AHEAD;
      if (on > 0.03 || Math.abs(round) > 0.05) { const c = Math.cos(round), s = Math.sin(round); this.look(world, cars, others, axis[0] + w[4] * AHEAD, hand[1], axis[2] + w[5] * AHEAD, x * c + z * s, z * c - x * s, muzzle[0] * c + muzzle[2] * s, muzzle[1], muzzle[2] * c - muzzle[0] * s, length, low, aims); if (want * this.wants >= 0 && Math.abs(this.wants) > Math.abs(want)) want = this.wants; drawn = Math.max(drawn, Math.min(this.draws, 0.21)); }
      want = clamp(want, -most, most);
    }
    if (Math.abs(want) >= Math.abs(this.want) - 0.02 || want * this.want < 0) { this.want = want; if (want) this.held = KEEP; } else if ((this.held -= dt) <= 0) this.want = want;
    // The fingers cross the door frame first in a turn. Bring the grip in
    // ahead of the barrel, limiting how fast the hands can move in one draw.
    this.drawn = drawn;
    this.back += Math.min(2 * dt, (this.drawn - this.back) * (1 - Math.exp(-(this.drawn > this.back ? 28 : FALL) * dt)));
    this.turn += (this.want - this.turn) * (1 - Math.exp(-(Math.abs(this.want) > Math.abs(this.turn) ? RISE : aims ? RISE : FALL) * dt)); if (Math.abs(this.turn) < 1e-4 && !this.want) this.turn = 0;
  }
  private leans = 1; private wants = 0; private draws = 0; /** Where he was, the way the barrel pointed, whether that is known, and his speed and spin. */ private readonly was = [0, 0, 0, 0, 0, 0, 0];
  /** One place and one direction: `wants` radians from here, `draws` metres back. */
  private look(world: World | null, cars: readonly VehicleState[] | undefined, others: readonly Vec3[] | undefined, X: number, Y: number, Z: number, x: number, z: number, mx: number, my: number, mz: number, length: number, low: boolean, aims: boolean) {
    this.wants = this.draws = 0; const level = Math.hypot(mx, mz), pitch = Math.atan2(my, level), reach = Math.hypot(x, z);
    // First to the hand, then along the barrel. A hand that is in the wall itself is drawn back to where it is not.
    origin[0] = X; origin[1] = Y; origin[2] = Z;
    if (reach > 0.05) { way[0] = x / reach; way[1] = 0; way[2] = z / reach; const f = this.free(world, cars, others, reach + HAND); if (f < reach + HAND) this.draws = Math.min(0.24, reach + HAND - f); }
    const k = this.draws ? Math.max(0, reach - this.draws) / reach : 1; origin[0] = X + x * k; origin[2] = Z + z * k; way[0] = mx; way[1] = my; way[2] = mz; const long = length + AIR, f = this.free(world, cars, others, long + SOON), n = this.normal; if (f >= long + SOON) return;
    const across = Math.abs(mx * n[0] + my * n[1] + mz * n[2]), room = f * across;
    // Before the ground or a table he lifts it until it lies over them, before a wall he raises or lowers it until it fits.
    if (Math.abs(n[1]) > 0.7) { if (n[1] > 0) { this.side = 1; this.wants = Math.max(0, Math.asin(clamp(-room / long, -1, 0)) - pitch); } return; }
    const flat = Math.abs(mx * n[0] + mz * n[2]) / Math.max(1e-3, level), to = slant(Math.max(0, room), long + SOON * 0.5, flat);
    // Which way is decided once: a hanging gun goes down, unless the wall ends a hand's breadth higher and the barrel can lie over it.
    const begins = !aims && this.held <= 0 && Math.abs(this.want) < 0.02 && Math.abs(this.turn) < 0.1; if (aims) this.side = 1; else if (begins) { this.side = low ? -1 : 1; if (low) { origin[1] += OVER; way[1] = 0; way[0] /= level || 1; way[2] /= level || 1; if (this.free(world, cars, others, long) >= long) this.side = 1; origin[1] -= OVER; } }
    const turned = (side: number) => (side > 0 ? Math.max(0, Math.min(aims ? AIMS : UP, to) - pitch) : Math.min(0, Math.max(DOWN, -to) - pitch));
    /** Whether the barrel is free once it is turned so far. */ const fits = (turn: number) => { const p = pitch + turn, c = Math.cos(p) / (level || 1); way[0] = mx * c; way[1] = Math.sin(p); way[2] = mz * c; return this.free(world, cars, others, long) >= length; };
    // Down beside a wall there may be a step, a car or the ground. Then the other way, if that one is free; but only at the beginning, for later it would swing through the wall.
    this.wants = turned(this.side); if (begins && !fits(this.wants) && fits(turned(-this.side))) { this.side = -this.side; this.wants = turned(this.side); }
    // Over a low wall, the side of a truck or a railing, it is enough to hold it level: upright its stock would come into that wall.
    const over = LEVEL - pitch; if (this.side > 0 && over > 0 && over < this.wants - 0.15 && fits(over)) this.wants = over;
  }
  /**
   * How far a raised barrel may lean out past his ear, `side` 1 for his right: 1 all the way, less or even to the other side when the wall, a car or a friend is there. Call it after `step`, with the same hand and muzzle.
   */
  lean(dt: number, world: World | null, hand: ArrayLike<number>, muzzle: ArrayLike<number>, length: number, side: number, cars?: readonly VehicleState[], others?: readonly Vec3[]): number {
    const level = Math.hypot(muzzle[0], muzzle[2]) || 1, hx = muzzle[0] / level, hz = muzzle[2] / level, p = Math.asin(clamp(muzzle[1], -1, 1)) + this.turn, c = Math.cos(p), s = Math.sin(p), x = hand[0] - this.was[0], z = hand[2] - this.was[1], k = this.back / (Math.hypot(x, z) || 1), long = length + AIR; let most = -9, to = 1;
    for (let i = 0; i < LEANS.length; i++) {
      const a = LEANS[i], r = a * side, o = Math.sin(OUT * r) * s; origin[0] = hand[0] - x * k - hz * ASIDE * r; origin[1] = hand[1] - LOWER; origin[2] = hand[2] - z * k + hx * ASIDE * r; way[0] = hx * c - hz * o; way[1] = Math.cos(OUT * r) * s; way[2] = hz * c + hx * o;
      const f = this.free(world, cars, others, long) - WORTH[i]; if (f > most) { most = f; to = a; } if (f + WORTH[i] >= long) break;
    }
    return (this.leans += (to - this.leans) * (1 - Math.exp(-RISE * dt)));
  }
  /**
   * A gun that gives way is drawn back and stood up, while he himself leans to the wall: then the barrel would go through his own chest. It is put `BREAST` metres from the line between his hips `a` and his head `b`
   * (joints in `p`), the shortest way out, and rather to the side of the hand that holds it. All in his own frame; `on` is how much it gives way just now, 0 to 1. A gun that is lowered lies along his thigh instead: the same with hip, knee and `THIGH` for `breadth`.
   */
  static apart(gun: Vec3 | Flat, q: ArrayLike<number>, p: ArrayLike<number>, a: number, b: number, length: number, side: number, on: number, breadth = BREAST) {
    const [i, j, k, r] = [q[0], q[1], q[2], q[3]], fx = -2 * (i * k + r * j), fy = -2 * (j * k - r * i), fz = -(1 - 2 * (i * i + j * j)), l = length - PALM; if (on < 0.002 || l <= 0) return;
    // The two points where the barrel and his trunk come nearest to each other.
    const ox = gun[0] + fx * PALM - p[a * 3], oy = gun[1] + fy * PALM - p[a * 3 + 1], oz = gun[2] + fz * PALM - p[a * 3 + 2], tx = p[b * 3] - p[a * 3], ty = p[b * 3 + 1] - p[a * 3 + 1], tz = p[b * 3 + 2] - p[a * 3 + 2];
    const tt = tx * tx + ty * ty + tz * tz || 1, ft = fx * tx + fy * ty + fz * tz, fo = fx * ox + fy * oy + fz * oz, to = tx * ox + ty * oy + tz * oz, d = tt - ft * ft; let u = d > 1e-4 ? clamp((ft * to - fo * tt) / d, 0, l) : 0; const v = clamp((to + u * ft) / tt, 0, 1); u = clamp(v * ft - fo, 0, l);
    const x = ox + fx * u - tx * v, y = oy + fy * u - ty * v, z = oz + fz * u - tz * v, near = Math.hypot(x, y, z); if (near >= breadth) return;
    const wx = x + side * 0.04 * (1 - near / breadth), w = Math.hypot(wx, z) || 1, out = (breadth - near) * on; gun[0] += wx / w * out; gun[2] += z / w * out;
  }
  /** Turns a gun about its grip. `gun` and `q` are in his own frame, where he looks along -z turned by nothing; `aside` is the unit direction to the right of the barrel, level. */
  static tip(q: Flat, x: number, z: number, angle: number) { const h = Math.sin(angle / 2), w = Math.cos(angle / 2), a = x * h, c = z * h, [i, j, k, r] = q; q[0] = w * i + a * r - c * j; q[1] = w * j + c * i - a * k; q[2] = w * k + a * j + c * r; q[3] = w * r - a * i - c * k; }
}

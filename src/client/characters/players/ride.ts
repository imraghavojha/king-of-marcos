// Whoever stands on the bed feels the car, over what motion/deck.ts does to him in an ordinary bend: the kerb goes into his knees and not into his head, and
// a wall throws him. At a light blow he is thrown forward, takes a step and holds on to the roof of the cab or the side of the bed; at a hard one he goes down
// on a knee, stays there about a second, and gets up in two stages. Who aims, shoots or walks is up at once: nobody waits for a picture. Into a bend he leans
// while it is there, where motion/deck.ts comes half a second later. Only the picture: his place and his gun are the game's. No clock, no chance, no three.js: two pictures of the same
// drive are the same, and the two on one bed differ by who they are.
import { clamp, mix, smooth } from './maths.ts';
import type { Deck } from '../motion/deck.ts';

/** Metres a second lost within WITHIN seconds that throw him, and that put him on his knee (50 km/h). */
export const BLOW = [4.2, 13.9] as const, WITHIN = 0.075;
/** What stands on the pickup, metres in the frame of its floor: the rim of its sides over the floor, how far their middle lies outside the inner face; the edge of the roof over the floor, and how far it is ahead of the wall of the cab. */
export const RIM = [0.47, 0.05] as const, ROOF = [1.05, 0.14] as const;
/** Metres his hips are thrown, and what is left of it when he is down: there his knee would be in the cab; metres they go down; radians his trunk goes over. */
const THROWN = [0.17, 0.05] as const, DOWN = [0.13, 0.45] as const, OVER = [0.34, 0.31] as const;
/** The car stops, he does not: metres to the cab, how much of what the car lost his body has against it (his shoes hold on a little), and the shortest that may be, seconds. Radians his trunk goes over the edge of the roof there. */
const FLIES = [0.3, 0.26, 0.07, 0.11] as const, BENT = 0.78;
/** Seconds the second one hangs over the roof before he goes down as well. */ const HANGS = 0.3;
/** The free hand on the car, before he needs it: metres a second squared from which he takes hold, below which he lets go, and after how many seconds; how fast it goes there and back (1/s). */
const GRABS = [2.6, 1.3, 0.55, 9, 4] as const;
/** Seconds after a shot before a hand leaves the gun. */ const BUSY = 1.3;
/** Metres his middle stays from a wall, and from where the other one stands. */
const ROOM = 0.2;
/** Kerbs: how fast his knees answer (1/s), how soon that dies away, metres they give at most, and stretch. */
const KNEES = [10, 0.7, 0.34, 0.045] as const;
const LONG = 9;
/** Down on his knee: seconds he stays there after fifty and after ninety km/h, and how much longer the other one does. */
const STAYS = [0.9, 1.05, 0.08] as const;
/** Getting up: seconds until he has one foot under him, until he goes on from there, until he stands; how much of the way the first stage is. */
const RISES = [0.42, 0.52, 1.0, 0.46] as const;
/** Down there: radians his trunk sinks, and comes back beyond where it was; metres his hips give way to the back meanwhile; radians he leans over on that arm, turns to the other one, hangs his head. */
const SINKS = [0.3, 0.17, 0.05, 0.1, 0.2, 0.22] as const;
/** Seconds after the blow at which somebody who wants to do something comes up at the earliest, and seconds that takes him. */
const AWAKE = [0.22, 0.25] as const;
/** In a bend: radians he leans into it at most, metres a second squared at which that is two thirds there; metres his knees give; seconds over which the pull is taken; how fast he goes there (1/s). */
const BEND = [0.265, 2, 0.06, 0.14, 9] as const;
type Three = ArrayLike<number>;
/** 0 before `a`, 1 from `b` to `c`, 0 after `d`. */
/** From a run to a stop: full speed at once, there at 1. */
const dash = (t: number) => { const u = clamp(t); return u * (1.5 - 0.5 * u * u); };
const hill = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));

export class Ride {
  /** Metres his hips go down, and right and back in the frame of the floor. */ drop = 0; readonly hips = [0, 0];
  /** Radians of his trunk as in motion/shock.ts: forward, turned, over to the left; his chin goes down. */ tip = 0; turn = 0; roll = 0; nod = 0; /** Radians he turns his head, to the left. */ shake = 0;
  /** 0 to 1: how far he is on his knee, and on which: 0 left, 1 right. */ knee = 0; kneels = 1;
  /** 0 to 1: how much the hand that is free holds on, and where: right, up from the floor, back, in the frame of the floor. `side`: it lies over a side (1, -1) or on the cab (0). */ hand = 0; readonly hold = [0, 0, 0]; side = 0;
  /** 0 to 1: he takes the gun up before his chest; radians its muzzle lags behind him, up positive. */ port = 0; lag = 0;
  /** Radians he leans into a bend beyond what motion/deck.ts does, right and back in the frame of the floor. */ readonly lean = [0, 0]; /** Metres his hips go with all of that lean: that is no loss of balance. */ readonly sways = [0, 0];
  /** 1 to 0: what motion/deck.ts still has to say while he is thrown: it feels the same blow, later and softer. */ rest = 1;
  /** He has just been thrown and no leg holds him. */ get flies() { return this.since < 0.18; }
  /** Seconds since he was thrown, metres a second he lost, and which way he went, right and back on the floor. */ since = LONG; lost = 0; readonly way = [0, -1];
  /** His part of the floor, from and to on the right: beside him stands somebody. */ readonly half = [-Infinity, Infinity];
  /** What there is to hold on to where no cab and no side stands: the rail of a bus, the stern of a boat. Right, up from the floor, back. */ rails: readonly (readonly number[])[] | null = null;
  private on = false; private readonly old = [0, 0, 0]; private readonly v = [0, 0, 0]; private readonly was = new Float32Array(32); private n = 0; private clock = 0; private kick = 0; private count = 0;
  private up = 0; private upV = 0; private rise = 0; private lagV = 0; private holds = false; private readonly had = new Float32Array(9); private late = 0; private long = 1; private wake = LONG; private readonly pull = [0, 0]; private readonly tilt = [0, 0]; private curve = 0; private readonly stood = [0, 0]; private leans = 1; private front = 1; private aims = 0;
  forget() { this.on = false; this.drop = this.tip = this.turn = this.roll = this.nod = this.knee = this.hand = this.port = this.lag = this.lagV = this.up = this.upV = this.rise = this.lost = this.hard = this.n = this.aims = 0; this.hips[0] = this.hips[1] = 0; this.since = LONG; this.rest = 1; this.lifts = 0; this.holds = false; this.shake = this.busy = this.brace = this.braced = this.grip = this.calm = this.strain = this.air = 0; this.had.fill(0); this.pull.fill(0); this.lean[0] = this.lean[1] = this.sways[0] = this.sways[1] = this.tilt[0] = this.tilt[1] = this.curve = 0; this.wake = LONG; }
  /** He shoots, aims or walks: then he is on his feet. */ wakes() { this.busy = Math.max(this.busy, this.fires); if (this.wake === LONG && this.since < LONG) this.wake = Math.max(AWAKE[0], this.since); }
  /** `goes`: metres a second of the car as the simulation has it. Not from its place in two pictures: when the simulation answers late the picture stands and then catches up, and at ninety that looked like a wall, again and again.
   * What the floor did since the last picture. 0: nothing to tell yet, 1: it drives, 2: a blow, new or still growing. `this.kick`: metres a second it was thrown up. */
  private feels(dt: number, at: Three, X: Three, Z: Three, who: number, goes: Three) {
    const { old, v, was } = this; if (dt <= 0) return 0;
    if (!this.on || Math.hypot(at[0] - old[0], at[1] - old[1], at[2] - old[2]) > Math.max(3, dt * 60)) { this.forget(); this.on = true; for (let i = 0; i < 3; i++) { old[i] = at[i]; v[i] = NaN; } return 0; }
    this.clock += dt; const first = Number.isNaN(v[0]), rose = v[1], pace = Math.hypot(goes[0], goes[2]), went = Math.hypot(at[0] - old[0], at[2] - old[2]), stood = pace > 3 && went < pace * dt * 0.1; v[0] = goes[0]; v[2] = goes[2];
    /* How fast it rises: by the way it came, not by the clock. */ if (!stood) v[1] = (at[1] - old[1]) / (pace > 3 ? clamp(went / pace, dt * 0.25, dt * 4) : dt); else if (first) v[1] = 0; for (let i = 0; i < 3; i++) old[i] = at[i]; this.kick = first ? 0 : clamp(v[1] - rose, -5, 5);
    // What it lost within the last hundredths of a second. The brake takes at most two thirds of that.
    let lx = 0, lz = 0, fast = 0; for (let k = 0; k < Math.min(this.n, 8); k++) { const o = k * 4; if (this.clock - was[o] > WITHIN + dt) continue; const x = was[o + 1] - v[0], z = was[o + 3] - v[2]; if (x * x + z * z > lx * lx + lz * lz) { lx = x; lz = z; fast = Math.hypot(was[o + 1], was[o + 3]); } }
    { const o = (this.n++ % 8) * 4; was[o] = this.clock; was[o + 1] = v[0]; was[o + 3] = v[2]; }
    /* Thrown back from the wall it has not lost more than it had. */ this.since += dt; const lost = Math.min(Math.hypot(lx, lz), Math.max(fast, Math.hypot(v[0], v[2]))), wx = lx * X[0] + lz * X[2], wz = lx * Z[0] + lz * Z[2], flat = Math.hypot(wx, wz) || 1;
    if (!(lost > BLOW[0] && (this.since > 0.5 || (this.since < 0.14 && lost > this.lost)))) return 1;
    if (this.since > 0.5) this.starts(who); this.lost = lost; this.way[0] = wx / flat; this.way[1] = wz / flat; return 2;
  }
  /** The driver and whoever sits beside him: chest and head go on, the belt has them, and back they go, once. `X Z`: the right and the back of his seat. */
  sits(dt: number, at: Three, X: Three, Z: Three, who: number, goes: Three) {
    if (!this.feels(dt, at, X, Z, who, goes)) return; const t = this.since - this.late * 0.3, much = this.since < 1.5 ? mix(0.35, 1, clamp((this.lost - BLOW[0]) / 12)) : 0, on = much * (hill(t, 0, 0.13, 0.16, 0.42) - 0.3 * hill(t, 0.3, 0.48, 0.55, 0.95)); this.drop = this.turn = this.knee = this.hand = this.port = this.lag = 0;
    this.tip = -this.way[1] * on * 0.46; this.roll = -this.way[0] * on * 0.3; this.nod = -this.way[1] * much * 0.55 * (hill(t, 0.05, 0.19, 0.22, 0.46) - 0.35 * hill(t, 0.34, 0.52, 0.58, 1));
  }
  /** Once a picture, after the deck and with the same floor. `place`: where he stands on it; `yaw`: the way his hips face, in its frame; `who`: his number; `free`: which hand has no gun, -1 left, 1 right; `aims`: 0 to 1. */
  step(dt: number, deck: Deck, at: Three, X: Three, Z: Three, place: Three, yaw: number, who: number, free: number, aims: number, goes: Three, wants = false) {
    const grip = this.hand;
    const vx = this.v[0], vz = this.v[2], told = this.feels(dt, at, X, Z, who, goes); if (!told) return; if (told === 2) this.plans(deck, place, yaw, free, aims);
    { const o = this.stood, walks = Math.hypot(place[0] - o[0], place[2] - o[1]) > 0.5 * dt && dt > 0; o[0] = place[0]; o[1] = place[2]; if (wants || walks || aims > 0.05) { this.wakes(); this.busy = Math.max(this.busy, 0.4); } }
    this.aims = Math.max(aims, this.aims - dt * 2);
    // ---- kerbs: the floor comes up, his head stays where it is, and his knees are what is between
    { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, [w, damped, most, tall] = KNEES; this.rise += this.kick;
      for (let i = 0; i < n; i++) { const a = this.rise * (1 - Math.exp(-30 * h)); this.rise -= a; this.upV += a - (this.up * w * w + this.upV * 2 * damped * w) * h; this.up += this.upV * h; const l = clamp(0.3 * (deck.z * Math.cos(yaw) + deck.x * Math.sin(yaw)) - 0.3 * this.tip - 0.9 * this.up, -0.16, 0.1) - this.lag; this.lagV += (l * 110 - this.lagV * 12) * h; this.lag += this.lagV * h; }
      if (this.up > most) { this.up = most; this.upV = Math.min(0, this.upV); } else if (this.up < -tall) { this.up = -tall; this.upV = Math.max(0, this.upV); } }
    // ---- thrown
    this.hard += ((this.lost > BLOW[1] ? 1 : 0) - this.hard) * (1 - Math.exp(-40 * dt)); const t = this.since, hard = this.hard, kneels = hard * smooth(0.1, 0.6, this.front) * (1 - 0.8 * this.aims), k = 1 - smooth(0, 0.16, t), had = this.had, s = clamp((this.lost - BLOW[0]) / (BLOW[1] - BLOW[0])), much = mix(0.6, 1, s), late = this.late, falls = this.lost > BLOW[1], G = clamp(FLIES[0] / Math.max(1, this.lost * FLIES[1]), FLIES[2], FLIES[3]), hangs = falls && late > 0 ? HANGS : 0, /* His knees buckle at once; who aims goes no further down than that. */ early = mix(0.34, 0.7, this.aims);
    // Down, there, one foot under him, up. A light blow has no such stages.
    const down = 0.42 + late + hangs, E = down + mix(STAYS[0], STAYS[1], clamp((this.lost - BLOW[1]) / 11)) + (late > 0 ? STAYS[2] : 0), T = falls ? E + RISES[2] : this.long, away = 1 - smooth(this.wake, this.wake + AWAKE[1], t), live = t < T + 0.4 ? away : 0;
    const stages = 1 - RISES[3] * smooth(E, E + RISES[0], t) - (1 - RISES[3]) * smooth(E + RISES[1], T, t), effort = hill(t, E - 0.15, E + 0.2, E + RISES[1], T);
    const far = live * much * (mix(THROWN[0], 0.24, hard) * dash(t / G) * (1 - smooth(falls ? 0.2 + hangs : 0.5 * T, falls ? 0.44 + late + hangs : 0.97 * T, t)) + THROWN[1] * hard * hill(t, 0.16 + hangs, 0.44 + late + hangs, E, T)), low = live * much * mix(DOWN[0], mix(0.28, DOWN[1], kneels), hard) * (falls ? early * smooth(G * 0.6, 0.2, t) + (1 - early) * smooth(0.12 + hangs, down, t) : smooth(0.02 + late * 0.4, 0.27 + late, t)) * (falls ? stages : 1 - smooth(0.4 * T, T, t)), over = live * much * mix(OVER[0], OVER[1], hard) * (falls ? (BENT / OVER[1]) * dash(t / (G * 1.35)) * (1 - smooth(0.2 + hangs, 0.62 + late + hangs, t)) + 0.4 * hill(t, 0.2 + hangs, 0.5 + hangs, E, T) + 0.45 * effort : hill(t, 0.015, 0.2, 0.26, 0.62 * T) + 0.35 * hill(t, 0.2, 0.4, 0.6 * T, T) - 0.12 * hill(t, 0.7 * T, 0.9 * T, 0.95 * T, T + 0.35));
    /* Down there he gets his breath, and looks up before he gets up. */ const rests = falls ? live * hill(t, down + 0.1, down + 0.35, E - 0.15, E + 0.3) : 0, breath = Math.sin((t - down) * (late > 0 ? 6.6 : 8.2)), looks = falls ? live * hill(t, E - 0.55, E - 0.25, E + 0.3, T) : 0;
    /* First he sinks onto the arm that holds him, then he shoves himself off the cab and turns to the other one. */ const own = falls ? live * (1 - this.aims) * much : 0, w = t - down - (late > 0 ? 0.1 : 0), sinks = own * hill(w, -0.04, 0.3, 0.34, 0.68), shoves = own * hill(w, 0.42, 0.78, 0.84, 1.3);
    const c = Math.cos(yaw), n = Math.sin(yaw), right = this.way[0] * c - this.way[1] * n, ahead = -(this.way[0] * n + this.way[1] * c), stiff = 1 - 0.5 * this.aims;
    this.hips[0] = this.way[0] * far + had[0] * k; this.hips[1] = this.way[1] * far + had[1] * k; this.hips[0] -= this.way[0] * SINKS[2] * sinks; this.hips[1] -= this.way[1] * SINKS[2] * sinks; const fallen = low + had[2] * k; this.drop = Math.min(this.up * (1 - 0.6 * clamp(fallen * 5)) + fallen - rests * 0.02 * breath, DOWN[1] + 0.02);
    /* He shakes the blow out of his head, the other one looks what it was, and at him. */ { const u = t - down - 0.3; this.shake = rests * (1 - this.aims) * (late > 0 ? -0.55 * this.leans * hill(u, 0, 0.3, 0.5, 0.95) : 0.42 * Math.sin(u * 13) * hill(u, 0, 0.12, 0.34, 0.7) + (late > 0 ? 0 : 0.5 * hill(u, 0.75, 1.05, 1.2, 1.5))); this.hips[0] += rests * 0.045 * this.leans * smooth(0.25, 0.8, u); }
    this.tip = over * ahead * (ahead < 0 ? 0.55 : 1) * stiff + rests * (0.1 * breath + 0.06 * Math.sin((t - down) * 2.3 + this.leans)) + (SINKS[0] * sinks - SINKS[1] * shoves) * ahead + had[3] * k; this.roll = -over * right * 0.8 * stiff + had[4] * k + rests * 0.09 * this.leans * Math.sin((t - down) * 3.1) + this.leans * SINKS[3] * (sinks - shoves); this.turn = live * this.leans * 0.24 * hill(t, 0.05, 0.25 + late, falls ? E : 0.5 * T, T) * stiff + had[5] * k + this.leans * 0.1 * looks - this.leans * SINKS[4] * shoves;
    // The head is the last: it goes on when the trunk is stopped, and is up again before he is.
    this.nod = live * much * mix(0.3, 0.5, hard) * mix(-0.5, 1, clamp(ahead + 0.5)) * (hill(t, G * 0.7, G + 0.12, G + 0.2, 0.58) - 0.25 * hill(t, 0.45, 0.62, 0.7, falls ? E : T)) * (1 - 0.8 * this.aims) + had[6] * k + rests * (0.2 - 0.03 * breath) * (1 - this.aims) - 0.32 * looks + SINKS[5] * sinks;
    this.knee = live * kneels * hill(t, 0.12 + hangs, down, E, E + RISES[0]); this.hand = live && this.holds ? hill(t, 0.02, 0.13 + late, falls ? E + 0.68 : 0.6 * T, falls ? T : 0.9 * T) * (1 - smooth(0.2, 0.7, this.aims)) : 0; this.port = live * hard * hill(t, -0.02, 0.06, E, E + RISES[1]) * (1 - smooth(0.2, 0.7, this.aims));
    if (t < (falls ? E + RISES[1] : T * 0.8) && t > 0.01 && t < this.wake) { const m = hard > 0.5 && this.front > 0.35 ? -this.back : 0.19 * much; deck.foot = this.foots; deck.out[0] = this.way[0] * m; deck.out[1] = this.way[1] * m; } else if (t < T + 0.1 && deck.foot === this.foots) deck.out[0] = deck.out[1] = 0;
    this.rest = 1 - 0.9 * live * smooth(0, 0.05, t) * (1 - smooth(T * 0.9, T + 0.4, t)); this.bends(dt, deck, X, Z, Number.isNaN(vx) ? this.v[0] : vx, Number.isNaN(vz) ? this.v[2] : vz); this.room(deck.walls, place); this.takes(dt, deck, place, yaw, free, aims, falls ? live * rests : 0, t - down);
    // When he aims, the free hand still has to travel
    // from the rim back to the gun. A new blow can choose another hold.
    if (told !== 2 && (wants || this.aims > 0.05)) this.hand = Math.max(this.hand, grip - dt * 5.5);
    /* It lands hard: his trunk goes down with his knees. */ if (this.up > 0.08 && t > T) this.tip += (this.up - 0.08) * 1.3 * (1 - 0.6 * this.aims);
  }
  /** A bend pulls the floor aside under him: he leans into it, and his knees give. Across the way it goes, for along it motion/deck.ts and the wall have their say. */
  private bends(dt: number, deck: Deck, X: Three, Z: Three, vx: number, vz: number) {
    const { pull, v } = this, [most, two, , over, soon] = BEND, pace = Math.hypot(v[0], v[2]), nx = pace > 2 ? -v[2] / pace : 0, nz = pace > 2 ? v[0] / pace : 0, dx = v[0] - vx, dz = v[2] - vz, off = Math.exp(-dt / over);
    // Metres a second it was pushed aside since the last picture; a wall is no bend. The simulation goes in steps and the picture between them: smoothed twice.
    const aside = Math.hypot(dx, dz) < 1.5 && pace > 2 ? dx * nx + dz * nz : 0; pull[0] = (pull[0] + aside / over) * off; pull[1] += (pull[0] - pull[1]) * (1 - off);
    const a = Math.abs(pull[1]), goal = Math.sign(pull[1]) * most * (1 - Math.exp(-a / two)), lx = nx * X[0] + nz * X[2], lz = nx * Z[0] + nz * Z[2], k = 1 - Math.exp(-soon * dt), { tilt, lean } = this;
    tilt[0] += (goal * lx - tilt[0]) * k; tilt[1] += (goal * lz - tilt[1]) * k; /* It lets go slowly: motion/deck.ts leans on for a second after the bend. */ { const on = smooth(0.4, 1.5, a); this.curve += (on - this.curve) * (on > this.curve ? k : 1 - Math.exp(-1.3 * dt)); }
    // What motion/deck.ts says across the way does not count meanwhile, nor does it take a step for that: his feet stay.
    const on = this.curve * this.rest, more = (tilt[0] - deck.x * this.rest) * lx + (tilt[1] - deck.z * this.rest) * lz; lean[0] = more * lx * on; lean[1] = more * lz * on; const all = 0.5 * (tilt[0] * lx + tilt[1] * lz) * on; this.sways[0] = all * lx; this.sways[1] = all * lz;
    if (on > 0.05 && this.since > 0.5) { const o = deck.out[0] * lx + deck.out[1] * lz; deck.out[0] -= o * lx; deck.out[1] -= o * lz; if (Math.hypot(deck.out[0], deck.out[1]) < 0.06) deck.out[0] = deck.out[1] = 0; }
    this.drop = Math.min(this.drop + BEND[2] * a / (a + two) * on, DOWN[1] + 0.02);
  }
  /** He shoots: a hand that holds on comes back to the gun. */ fires = 0; private busy = 0; private air = 0; private brace = 0; private braced = 0; private calm = 0; private strain = 0; private grip = 0; private readonly from = [0, 0, 0]; private readonly next = [0, 0, 0]; private moved = false;
  /** The hand that has no gun: on the roof of the cab or the rim of the side while the car turns, brakes or jumps; and down on his knee it takes another hold once. */
  private takes(dt: number, deck: Deck, place: Three, yaw: number, free: number, aims: number, rests: number, down: number) {
    this.busy = Math.max(0, this.busy - dt); const { pull, hold } = this, flat = Math.max(Math.hypot(deck.pull[0], deck.pull[2]), Math.abs(pull[1]) * 1.1), force = this.since < 0.3 ? 0 : Math.max(flat, Math.abs(deck.pull[1]) * 0.6, this.up > 0.09 ? 5 : 0);
    this.strain += (force - this.strain) * (1 - Math.exp(-12 * dt)); this.calm = this.strain < GRABS[1] ? this.calm + dt : 0; const may = aims < 0.05 && this.busy <= 0;
    if (!this.braced && may && this.strain > GRABS[0] && this.hand < 0.01 && this.grip < 0.01) { this.braced = 1; const c = Math.cos(yaw), n = Math.sin(yaw), sx = place[0] + free * 0.19 * c - 0.12 * n, sz = place[2] - free * 0.19 * n - 0.12 * c; this.finds(deck.walls, place, sx, 1.3, sz, c, n, free, false); if (!this.holds) this.braced = 0; }
    if (this.braced && (!may || this.calm > GRABS[2])) this.braced = 0;
    this.grip += Math.sign(this.braced - this.grip) * Math.min(Math.abs(this.braced - this.grip), (this.braced ? GRABS[3] * 0.62 : may ? GRABS[4] * 0.6 : 9) * dt); const g = smooth(0, 1, this.grip); this.brace = g;
    // He leans to where his hand is, and stands lower.
    if (this.side === 0) this.tip += 0.13 * g * (1 - this.hand); this.drop = Math.min(this.drop + 0.035 * g * (1 - this.hand), DOWN[1] + 0.02); this.hand = Math.max(this.hand, g);
    /* The floor falls away under him: his legs grow long. */ this.air += ((deck.pull[1] < -5 ? 1 : 0) - this.air) * (1 - Math.exp(-14 * dt)); this.drop -= 0.03 * this.air;
    // Down there he takes hold once more, a hand's breadth further.
    if (rests > 0 && this.holds) { const u = smooth(0.42, 0.66, down - this.late); if (!this.moved) { this.moved = true; for (let i = 0; i < 3; i++) this.from[i] = this.next[i] = hold[i]; const w = deck.walls; if (this.side) this.next[2] = clamp(hold[2] + 0.11, w[2] + 0.1, w[3] - 0.1); else this.next[0] = clamp(hold[0] + 0.11 * Math.sign(place[0] - hold[0] || 1), w[0] + 0.12, w[1] - 0.12); }
      for (let i = 0; i < 3; i++) hold[i] = this.from[i] + (this.next[i] - this.from[i]) * u; hold[1] += Math.sin(Math.PI * u) * 0.05; }
  }
  private lifts = 0;
  /** Radians the gun has to come up so that it clears the roof of the cab: it is `z` back and `y` over the floor, goes `along` to the back for every metre and points up by `up`, and is `long`. */
  over(w: number[], z: number, y: number, along: number, up: number, long: number, dt: number) {
    const far = w[2] > -9 && along < -0.05 ? (z - w[2] + ROOF[1]) / -along : 9, high = ROOF[0] + 0.1 - y, /* All the way up a hand's breadth before it is there. */ there = clamp((long * Math.cos(up) - far) / 0.12 + 2), /* Past the edge already it is still over the roof. */ want = there > 0 ? Math.max(0, Math.atan2(high, Math.max(0.1, far)) - up, Math.asin(clamp(high / long, -1, 1)) - up) * there : 0;
    this.lifts += (Math.min(want, 1.3) - this.lifts) * (1 - Math.exp(-(want > this.lifts ? 70 : 8) * dt)); return this.lifts;
  }
  /** 0 or 1: on his knee or not, there is nothing between. */ private hard = 0; private foots = 0; private back = 0;
  /** A new blow, while he may still be on his way up from the last one: from where he is. The one is always quicker down, the other longer there. */
  private starts(who: number) { this.moved = false;
    const h = this.had; h[0] = this.hips[0]; h[1] = this.hips[1]; h[2] = this.drop - this.up; h[3] = this.tip; h[4] = this.roll; h[5] = this.turn; h[6] = this.nod; this.since = 0; this.wake = LONG; this.lost = this.hard = 0; this.count++;
    const odd = (who + this.count) & 1; this.late = odd ? 0.085 : 0; this.long = odd ? 1.2 : 1.0; this.leans = odd ? -1 : 1;
  }
  /** Which foot, and what is there for his hand: decided once, so that nothing slides afterwards. */
  private plans(deck: Deck, place: Three, yaw: number, free: number, aims: number) {
    const c = Math.cos(yaw), n = Math.sin(yaw), [wx, wz] = this.way, right = wx * c - wz * n, w = deck.walls, hard = this.lost > BLOW[1] ? 1 : 0; this.front = -(wx * n + wz * c); this.aims = aims;
    const falls = hard > 0.5 && this.front > 0.35; this.kneels = Math.abs(right) > 0.35 ? (right < 0 ? 1 : 0) : free < 0 ? 1 : 0; /* The knee of the foot that stands further back: with a rifle that is the one under it. */ this.back = clamp(0.27 - 0.25 * Math.abs(right), 0.06, 0.27); this.foots = !falls && Math.abs(right) > 0.45 ? (right > 0 ? 1 : 0) : this.kneels;
    // His shoulder on that side, where it will be.
    const over = mix(OVER[0], OVER[1], hard), go = THROWN[0] + 0.42 * Math.sin(over), sx = place[0] + wx * go + free * 0.19 * c, sz = place[2] + wz * go - free * 0.19 * n, sy = mix(1.22, 0.86, hard); /* Who holds on already keeps his hold. */ if (this.brace < 0.5 || !this.holds) this.finds(w, place, sx, sy, sz, c, n, free, hard > 0.5); this.braced = this.grip = this.brace = 0;
  }
  /** What is there for the free hand of a shoulder at `sx sy sz`. */
  private finds(w: number[], place: Three, sx: number, sy: number, sz: number, c: number, n: number, free: number, low: boolean) {
    let best = low ? 0.6 : 0.68; this.holds = false;
    const tries = (x: number, y: number, z: number, side: number) => { const dx = x - place[0], dz = z - place[2], out = (dx * c - dz * n) * free, d = Math.hypot(x - sx, y - sy, z - sz) + Math.max(0, 0.05 - out) * 1.5; if (d < best) { best = d; this.holds = true; this.side = side; this.hold[0] = x; this.hold[1] = y; this.hold[2] = z; } };
    const z = clamp(sz - 0.06, w[2] + 0.1, w[3] - 0.1); if (w[0] > -9) tries(w[0] - RIM[1], RIM[0], z, -1); if (w[1] < 9) tries(w[1] + RIM[1], RIM[0], z, 1);
    if (w[2] > -9) { const x = clamp(sx, w[0] + 0.12, w[1] - 0.12); tries(x, ROOF[0], w[2] - ROOF[1], 0); if (low) tries(x, RIM[0], w[2], 0); }
    else if (this.rails) for (const [x, y, z] of this.rails) tries(x, y, z, 0);
  }
  /** His hips stay on the bed, and on his half of it. */
  private room(w: number[], place: Three) {
    for (let i = 0; i < 2; i++) { const a = i ? w[2] : Math.max(w[0], this.half[0]), b = i ? w[3] : Math.min(w[1], this.half[1]); const p = place[i * 2], lo = Math.min(0, a + ROOM - p), hi = Math.max(0, b - ROOM - p); this.hips[i] = clamp(this.hips[i], lo, hi); }
  }
}

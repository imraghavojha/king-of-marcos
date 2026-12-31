// The lens while he is thrown, lies and gets up. The one for walking hangs at his shoulder and looks level: when he fell it sank to the ground behind him and
// saw his cap at the lower edge, or the world from below. This one goes after his hips over a soft spring, stands further off and higher, looks down on him,
// and goes round whatever is in the way. GTA V: about 4 m, 15 to 20 degrees down (refs/shots/bodies/critic-four.mp4, reports/critique/physical-4.md, point 1).
import type { Vec3 } from '../../shared/types.ts';

/** Metres from him, radians it looks down at least, metres it stays over the ground one sees, and metres over his hips it looks at. */
export const FAR = 4, DOWN = 0.31, OVER = 0.4, ABOVE = 0.15;
/** Seconds until it has taken over, and until the walking lens has him back. */
const TAKES = 0.4; export const GIVES = 0.7; const /** The same where the walking lens has lost him already, close at his shoulder before a wall. */ AT_ONCE = 0.16; /** Seconds it looks ahead when he flies or slides. */ const LATER = 0.45;
/** Ways round him and further down that it tries, radians, the easiest first. */
const ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1], STEEP = [0, 0.3, 0.65], STEEPEST = 1.3;
/** What the picture showed last: hips and head as seen from his feet, in the axes of the world. */
export interface Down { hips: Vec3; head: Vec3; /** He is thrown, lies or gets up. */ falls: boolean; /** Height of the ground as his hips take it while he walks, in the world; NaN or missing otherwise. */ floor?: number; /** How far he reaches as he is drawn, balls: x, y, z from his feet and radius, one after the other. */ outer?: number[] }
/** What hit him: a car by its number, or a soldier's horse by his. */
export interface Culprit { car: boolean; id: number; /** It is about to touch him, or the two are not apart yet: it stays whole, see near.ts. */ whole?: boolean; /** It has touched him. */ met?: boolean }
/** Where that is now, the middle of it, and metres a second. */
export interface Hit { at: Vec3; v: Vec3; car?: boolean }
/** Metres from him up to which the lens looks for a place that shows it too, radians to the side at which it is well in the picture and at which it is out of it, and radians the picture turns to it at most: his hips stay in the middle third. */
const REACHES = 7.5, /** What it is worth to have it in the picture. */ SHOWS = 1.4, WELL = 0.6, OUT = 1.05, LEANS = 0.27;
/** What it asks of the world: metres along a line until something solid is in the way, or a car or a horse, and the height of the ground one sees. */
export interface Around { ray(from: Vec3, to: Vec3, far: number): number; cars(from: Vec3, to: Vec3, far: number): number; /** Metres out of the car or horse he lies under or against, 0 beside it. */ under(from: Vec3, to: Vec3): number; top(x: number, z: number, below: number): number }
/** Metres from walls, and nearest to him when it goes over to his other side. */
const ROOMY = 0.2, NEAREST = 1.6;
/** Metres that a thin thing takes of the way at most, with the room the lens keeps from it. Seconds it may stand between them, and metres a second the lens then goes nearer. */
const THIN = 0.55, PASSES = 0.12, COMES = 12, /** Seconds it looks ahead for a wall that comes between them. */ SOON = 0.15;
/** Metres to both sides of it, or over and under it, at which one sees past a thing that is no wall. */
const BESIDE = 0.2;
/** Metres it tries to go up over a low edge between it and him, and over a car. */
const OVERS = [0.15, 0.3, 0.5, 0.7, 0.95, 1.2], ROOFS = [...OVERS, 1.5, 1.9];
/** How hard it goes up there: 1.9 m at 7 m/s at most, softly from the first picture on. At 30 it looked like a cut. And seconds from now at which it is asked where the car or the horse stands. */
const RISES = 10, /** Over a low edge, never more than 1.2 m, at once: behind it he is not to be seen at all. */ EDGE = 24, COMING = [0, 0.15, 0.3];
/** What it is worth to stay where it is while something strikes him. */
const KEEPS = 2, /** What it is worth to have it in the picture before it touches him. */ SOONER = 0.4;
/** Radians a second the picture turns at most by itself. */
export const TURNS = 5.2;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
/** A spring that never swings past, reckoned exactly: the same at any picture rate. Changes `v` and returns the new place. */
export function follow(x: number, to: number, v: { v: number }, w: number, dt: number): number { const d = x - to, b = v.v + w * d, e = Math.exp(-w * dt); v.v = (v.v - w * b * dt) * e; return to + (d + b * dt) * e; }
const still = () => [{ v: 0 }, { v: 0 }, { v: 0 }];

export class FallLens {
  /** 0 the walking lens has the picture, 1 this one. */
  much = 0; readonly place: Vec3 = [0, 0, 0]; yaw = 0; pitch = 0;
  /** What it looks at. */
  readonly at: Vec3 = [0, 0, 0];
  private ramp = 0; private readonly speed = still(); private readonly goes = still(); private to: [round: number, steep: number] = [0, 0]; private asked = 9;
  /** Where the lens is as seen from what it looks at, and metres it has at the place it goes to. */
  private readonly off: Vec3 = [0, 0, 0]; private has = FAR;
  /** Metres it has gone up to see him over a low edge. */
  private raise = 0; private readonly rises = { v: 0 };
  /** Seconds something thin has stood between them. */
  private shut = 0;
  /** Something is about to strike him, or has and he is not up again: the place once chosen is kept unless another is far better, or the picture swings to and fro as it goes by. */ keeps = false; /** It has not touched him yet: then that it shows counts little, at the touch it is beside him anyway, and the lens takes the shortest way out of its path. */ before = false;
  private quick = false; private hit: Hit | null = null; /** Radians the picture is turned from him to what hit him. */ private lean = 0;

  /** He is on his feet and another lens has him, see arm.ts. */
  rests() { this.much = this.ramp = 0; this.keeps = this.before = false; }
  /** `hand`: where the player looks, yaw and pitch. He keeps the view: the lens goes round with it, and looks at least DOWN. `from`: where the walking lens is; it sets off from there. */
  update(dt: number, down: Readonly<Down> | null, falls: boolean, shown: Readonly<Vec3>, hand: readonly [number, number], from: Readonly<Vec3>, world: Around, /** He aims or runs: the other lens has to be there at once. */ hurry = false, /** What hit him, as long as that is to be seen. */ hit: Hit | null = null): void {
    const on = falls && down !== null; if (!on && !this.ramp) { this.much = 0; return; } const { at, off } = this;
    // A slow car can crowd the whole way behind a standing player. Aim nearer his shoulders
    // and keep room for his head even if the predicted path of the car crosses the lens.
    const upright = this.keeps && hit?.car && !!down && !down.falls && down.hips[1] > 0.75 &&
      Math.hypot(hit.v[0], hit.v[2]) < 15 / 3.6; // Below the knockdown speed in sim/cars.ts.
    const aim: Vec3 = down ? [shown[0] + down.hips[0], shown[1] + down.hips[1] + ABOVE + (upright ? 0.25 : 0), shown[2] + down.hips[2]] : [shown[0], shown[1] + 1, shown[2]];
    // Where the game has him is never in a wall, an arm or a hip may be: what the lens looks at stays on his side of it.
    const on_ = (p: Vec3) => { const o: Vec3 = [shown[0], shown[1] + 0.45, shown[2]], x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2], l = Math.hypot(x, y, z); if (l < 0.2) return; const free = world.ray(o, [x / l, y / l, z / l], l + 0.12) - 0.12; if (free < l) { const k = Math.max(0, free) / l; p[0] = o[0] + x * k; p[1] = o[1] + y * k; p[2] = o[2] + z * k; } }; on_(aim);
    if (!this.ramp || Math.hypot(aim[0] - at[0], aim[1] - at[1], aim[2] - at[2]) > 6) { for (let i = 0; i < 3; i++) { at[i] = aim[i]; off[i] = from[i] - at[i]; this.speed[i].v = this.goes[i].v = 0; } this.to = [0, 0]; this.asked = 9; this.raise = this.rises.v = 0; const x = from[0] - aim[0], y = from[1] - aim[1], z = from[2] - aim[2]; this.quick = Math.abs(Math.atan2(-y, Math.hypot(x, z)) - hand[1]) > 0.45 || Math.abs(wrap(Math.atan2(x, z) - hand[0])) > 0.7; }
    this.ramp = clamp(this.ramp + (on ? dt / (this.quick ? AT_ONCE : TAKES) : -dt / (hurry ? TAKES : GIVES))); this.much = this.ramp * this.ramp * (3 - 2 * this.ramp);
    // Softly after him, and the harder the further he is thrown from the middle of the picture: a car takes him away at 10 m/s.
    const far = Math.hypot(aim[0] - at[0], aim[1] - at[1], aim[2] - at[2]), w = 8 + 14 * clamp(far / 1.2); for (let i = 0; i < 3; i++) at[i] = follow(at[i], aim[i], this.speed[i], w, dt); on_(at);
    const head: Vec3 = down ? [shown[0] + down.head[0], shown[1] + down.head[1], shown[2] + down.head[2]] : aim, pitch = clamp(hand[1], -1.2, -DOWN);
    if (hit && !this.hit) this.asked = 9; this.hit = hit; if ((this.asked += dt) > 0.1) { this.asked = 0; this.choose(world, hand[0], pitch, head); }
    // Straight to its place, not on a circle round him: before a wall, in a corner and in a room that way is free if both ends are.
    const d = back(hand[0] + this.to[0], Math.max(-STEEPEST, pitch - this.to[1])); for (let i = 0; i < 3; i++) off[i] = follow(off[i], d[i] * this.has, this.goes[i], 5.5, dt);
    let l = Math.hypot(...off) || 1; if (l < NEAREST && (this.has > NEAREST || upright)) { for (let i = 0; i < 3; i++) off[i] *= NEAREST / l; l = NEAREST; }
    let free = this.room(world, [off[0] / l, off[1] / l, off[2] / l], l, at, false);
    // A rail or a post that comes between them on the stairs is no wall: the lens stands free behind it and sees him past it. It does not jump over to him for that, it goes there, and only if the thing stays.
    if (free < l - 0.3 && l > NEAREST) { const o: Vec3 = [at[0] + off[0], at[1] + off[1], at[2] + off[2]], there = world.ray(o, [-off[0] / l, -off[1] / l, -off[2] / l], l); const d: Vec3 = [off[0] / l, off[1] / l, off[2] / l];
      if (there > 0.3 && l - free - there < THIN && (past(world, at, d, free) || /* The edge of the step he lies on: the lens sees him down to it. */ (there > l - 0.3 && past(world, at, d, free, true)))) { this.shut += dt; free = this.shut < PASSES ? l : Math.max(free, l - COMES * dt); } else this.shut = 0; } else this.shut = 0;
    // A wall that will be in the way in a moment, or the lens in it: it sets off now, and has no leap to make then.
    if (on && free > l - 0.02 && l > NEAREST) {
      const a = at.map((v, i) => v + this.speed[i].v * SOON) as Vec3, d = off.map((v, i) => v + this.goes[i].v * SOON) as Vec3, n = Math.hypot(...d) || 1, go = world.ray(a, [d[0] / n, d[1] / n, d[2] / n], n + ROOMY) - ROOMY;
      if (go < n - 0.3) { const e: Vec3 = [d[0] / n, d[1] / n, d[2] / n], there = world.ray([a[0] + d[0], a[1] + d[1], a[2] + d[2]], [-e[0], -e[1], -e[2]], n); if (n - go - there > THIN || !past(world, a, e, go)) free = Math.max(go, NEAREST, l - COMES * dt); }
    }
    if (free < l) {
      // Along what is in the way, not stuck to it: only the speed that goes into it is lost.
      const e: Vec3 = [off[0] / l, off[1] / l, off[2] / l], into = Math.max(0, e[0] * this.goes[0].v + e[1] * this.goes[1].v + e[2] * this.goes[2].v); for (let i = 0; i < 3; i++) { off[i] *= free / l; this.goes[i].v -= e[i] * into; }
    }
    for (let i = 0; i < 3; i++) this.place[i] = at[i] + off[i]; // Up over the ground one sees, but a ceiling right over the lens is no ground: only as far as there is room.
    const up = world.top(this.place[0], this.place[2], this.place[1] + 0.3) + OVER - this.place[1]; if (up > 0) this.place[1] += Math.max(0, Math.min(up, world.ray(this.place, [0, 1, 0], up + ROOMY) - ROOMY));
    // He drops faster than the look goes after him: over a parapet it still sees the place where he was. Then up, just as far as it takes to see his hips.
    const low: Vec3 = [aim[0], aim[1] - ABOVE + 0.1, aim[2]], sees = (up: number, t = 0) => { const p: Vec3 = [low[0] + this.speed[0].v * t, low[1] + this.speed[1].v * t, low[2] + this.speed[2].v * t], x = this.place[0] + this.speed[0].v * t - p[0], y = this.place[1] + up - p[1], z = this.place[2] + this.speed[2].v * t - p[2], l = Math.hypot(x, y, z); return l < 0.3 || world.ray(p, [x / l, y / l, z / l], l) > l - 0.05; };
    // Dropping, asked is also where he will be in a moment.
    let need = 0; const drops = this.speed[1].v < -1 && world.ray(low, [0, -1, 0], 0.6) > 0.55, free_ = (up: number) => sees(up) && (!drops || sees(up, SOON)); if (on && !free_(0)) for (const up of OVERS) if (free_(up)) { need = up; break; } const edge = need;
    // The same over a car or a horse that stands between them, or the lens would be on its way round it and see only that.
    // What hit him goes on: asked is also where it will be against him in a moment, so that the lens rises in time and need not leap.
    if (on) { const goes = hit && [0, 1, 2].map((i) => hit.v[i] - this.speed[i].v), clear = (up: number) => { const x = this.place[0] - low[0], y = this.place[1] + up - low[1], z = this.place[2] - low[2], l = Math.hypot(x, y, z), d: Vec3 = [x / l, y / l, z / l]; return l < 0.3 || (goes ? COMING : [0]).every((t) => world.cars(goes ? [low[0] - goes[0] * t, low[1], low[2] - goes[2] * t] : low, d, l) > l - 0.05); }; if (!clear(need)) for (const up of ROOFS) if (up > need && clear(up) && sees(up)) { need = up; break; } }
    this.raise = Math.max(0, follow(this.raise, need, this.rises, need > this.raise ? (edge > this.raise ? EDGE : RISES) : 3, dt)); if (this.raise > 0.005) this.place[1] += Math.max(0, Math.min(this.raise, world.ray(this.place, [0, 1, 0], this.raise + ROOMY) - ROOMY));
    const x = -off[0], y = at[1] - this.place[1], z = -off[2], flat = Math.hypot(x, z); this.yaw = flat > 0.05 ? Math.atan2(-x, -z) : hand[0]; {
      const a = hit && flat > 0.05 ? aside(this.place, at, hit.at) : 0, to = on && hit && Math.abs(a) < OUT + LEANS && Math.hypot(hit.at[0] - at[0], hit.at[2] - at[2]) < REACHES ? clamp(Math.abs(a) - 0.3, 0, LEANS) * Math.sign(a) : 0; this.lean += (to - this.lean) * (1 - Math.exp(-6 * dt));
      // The look comes a little after him, and with the turn to what hit him on top his hips would leave the middle third: never further than LEANS from the middle.
      if (on && flat > 0.8) { const h = aside(this.place, at, aim); this.lean = clamp(this.lean, h - LEANS, h + LEANS); } this.yaw = wrap(this.yaw + this.lean);
    } this.pitch = Math.atan2(y, Math.max(0.05, flat));
  }
  /** The hand took over what the picture shows, this much further round: the lens stays where it is. */
  handed(turn: number): void { this.to = [wrap(this.to[0] - turn), 0]; }
  /** Metres it may go that way, with room for the lens itself. */
  private room(world: Around, d: Vec3, want: number, at: Vec3, cars: boolean): number {
    const flat = Math.hypot(d[0], d[2]) || 1, x = (d[2] / flat) * 0.17, z = (-d[0] / flat) * 0.17; let far = want;
    for (const [side, up] of [[0, 0], [1, 0], [-1, 0], [0, 0.17]] as const) { const to: Vec3 = [d[0] * want + x * side, d[1] * want + up, d[2] * want + z * side], l = Math.hypot(...to); for (let i = 0; i < 3; i++) to[i] /= l; far = Math.min(far, world.ray(at, to, l + ROOMY) - ROOMY); if (cars && !side && !up) far = Math.min(far, world.cars(at, to, l + 0.4) - 0.4); }
    return Math.max(0.4, far);
  }
  private choose(world: Around, yaw: number, pitch: number, head: Vec3): void {
    // Asked of where he will be in a fifth of a second: he may be on his way to the wall.
    const ahead = (secs: number): Vec3 => { const p = this.at.map((v, i) => v + this.speed[i].v * secs) as Vec3, v: Vec3 = [p[0] - this.at[0], p[1] - this.at[1], p[2] - this.at[2]], go = Math.hypot(...v); if (go > 0.05) { const free = world.ray(this.at, [v[0] / go, v[1] / go, v[2] / go], go + 0.3) - 0.3; if (free < go) for (let i = 0; i < 3; i++) p[i] = this.at[i] + (v[i] / go) * Math.max(0, free); } return p; };
    // And a little later, if he is quick: thrown down a flight of stairs he is behind its side wall before the lens has got round.
    const soon = ahead(0.2), later = Math.hypot(this.speed[0].v, this.speed[1].v, this.speed[2].v) > 1.5 ? ahead(LATER) : null;
    const shows = this.hit ? (this.before ? SOONER : SHOWS) : 0; let best = -9, to = this.to, has_ = this.has; const now = Math.atan2(this.off[0], this.off[2]), ways: [number, number][] = [this.to]; for (const steep of STEEP) for (const round of ROUND) ways.push([round, steep]);
    for (const [i, [round, steep]] of ways.entries()) {
      // Far over to his other side is dear: the way there leads close over him, and the picture whips round.
      const costs = 0.4 * Math.abs(round) + 0.4 * steep + 0.2 * Math.abs(wrap(yaw + round - now)) + 1.2 * Math.max(0, Math.abs(wrap(yaw + round - now)) - 1.5) - (i ? 0 : this.keeps && (round || steep) ? KEEPS : 0.35); if (3 + shows - costs <= best) continue;
      const d = back(yaw + round, Math.max(-STEEPEST, pitch - steep)), has = this.room(world, d, FAR, soon, true); let worth = 3 * Math.min(1, has / FAR) - (has < 2.5 ? 1 : 0) - costs; const more = shows; if (worth + more <= best) continue;
      // Half under a car the short way out is the one he is seen from.
      worth -= Math.min(1.5, 1.5 * Math.max(0, world.under(soon, d) - 0.3)); if (worth + more <= best) continue;
      const x = soon[0] + d[0] * has - head[0], y = soon[1] + d[1] * has - head[1] - 0.1, z = soon[2] + d[2] * has - head[2], l = Math.hypot(x, y, z); if (l > 0.3) { const o: Vec3 = [head[0], head[1] + 0.1, head[2]], e: Vec3 = [x / l, y / l, z / l]; if (Math.min(world.ray(o, e, l), world.cars(o, e, l)) < l - 0.05) worth -= 0.8; }
      if (later) { worth -= 1.2 * clamp((has - this.room(world, d, has, later, false) - 0.3) / 1.5); if (worth + more <= best) continue; }
      // Him first, then what hit him: a place from which that is in the picture beside him or behind him is worth a way round.
      const { hit } = this; if (hit) { const T = hit.at.map((v, i) => v + hit.v[i] * 0.2) as Vec3, off = Math.hypot(T[0] - soon[0], T[2] - soon[2]); if (off < REACHES) worth += shows * clamp((OUT - Math.abs(aside([soon[0] + d[0] * has, 0, soon[2] + d[2] * has], soon, T))) / (OUT - WELL)) * clamp((REACHES - off) / 2); }
      if (worth > best) { best = worth; to = [round, steep]; has_ = has; }
    }
    this.to = to; this.has = has_;
  }
}
/** Does one see past a thing that begins `free` metres from there: over and under it, or on both sides of it? A wall is none of that. `over`: over it is enough. */
function past(world: Around, from: Readonly<Vec3>, d: Readonly<Vec3>, free: number, over = false): boolean {
  const flat = Math.hypot(d[0], d[2]) || 1, sees = (v: Vec3, k: number) => { const w: Vec3 = [d[0] * free + v[0] * k, d[1] * free + v[1] * k, d[2] * free + v[2] * k], m = Math.hypot(...w) || 1; return world.ray([...from] as Vec3, [w[0] / m, w[1] / m, w[2] / m], m + THIN) >= m + THIN - 0.05; }, up: Vec3 = [0, 1, 0], side: Vec3 = [-d[2] / flat, 0, d[0] / flat];
  return over ? sees(up, BESIDE) : (sees(up, BESIDE) && sees(up, -BESIDE)) || (sees(side, BESIDE) && sees(side, -BESIDE));
}
/** Radians between the two places as seen from there, over the ground, to the left more than nothing. */
const aside = (eye: Readonly<Vec3>, him: Readonly<Vec3>, it: Readonly<Vec3>): number => wrap(Math.atan2(eye[0] - it[0], eye[2] - it[2]) - Math.atan2(eye[0] - him[0], eye[2] - him[2]));
/** The way from him to a lens that looks there. */
const back = (yaw: number, pitch: number): Vec3 => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c]; };

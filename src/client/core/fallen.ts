// The lens while he is thrown, lies and gets up. The one for walking hangs at his shoulder and looks level: when he fell it sank to the ground behind him and
// saw his cap at the lower edge, or the world from below. This one goes after his hips over a soft spring, stands further off and higher, looks down on him,
// and goes round whatever is in the way. GTA V: about 4 m, 15 to 20 degrees down (refs/shots/bodies/critic-four.mp4, reports/critique/physical-4.md, point 1).
import type { Vec3 } from '../../shared/types.ts';

/** Metres from him, radians it looks down at least, metres it stays over the ground one sees, and metres over his hips it looks at. */
export const FAR = 4, DOWN = 0.31, OVER = 0.4, ABOVE = 0.15;
/** Seconds until it has taken over, and until the walking lens has him back. */
const TAKES = 0.4, GIVES = 0.7;
/** Ways round him and further down that it tries, radians, the easiest first. */
const ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1], STEEP = [0, 0.3, 0.65], STEEPEST = 1.3;
/** What the picture showed last: hips and head as seen from his feet, in the axes of the world. */
export interface Down { hips: Vec3; head: Vec3; /** He is thrown, lies or gets up. */ falls: boolean }
/** What it asks of the world: metres along a line until something solid is in the way, or a car or a horse, and the height of the ground one sees. */
export interface Around { ray(from: Vec3, to: Vec3, far: number): number; cars(from: Vec3, to: Vec3, far: number): number; /** Metres out of the car or horse he lies under or against, 0 beside it. */ under(from: Vec3, to: Vec3): number; top(x: number, z: number, below: number): number }
/** Metres from walls, and nearest to him when it goes over to his other side. */
const ROOMY = 0.2, NEAREST = 1.6;
/** Metres it tries to go up over a low edge between it and him. */
const OVERS = [0.15, 0.3, 0.5, 0.7, 0.95, 1.2];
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
  private raise = 0;

  /** `hand`: where the player looks, yaw and pitch. He keeps the view: the lens goes round with it, and looks at least DOWN. `from`: where the walking lens is; it sets off from there. */
  update(dt: number, down: Readonly<Down> | null, falls: boolean, shown: Readonly<Vec3>, hand: readonly [number, number], from: Readonly<Vec3>, world: Around, /** He aims or runs: the other lens has to be there at once. */ hurry = false): void {
    const on = falls && down !== null; if (!on && !this.ramp) { this.much = 0; return; } const { at, off } = this;
    const aim: Vec3 = down ? [shown[0] + down.hips[0], shown[1] + down.hips[1] + ABOVE, shown[2] + down.hips[2]] : [shown[0], shown[1] + 1, shown[2]];
    // Where the game has him is never in a wall, an arm or a hip may be: what the lens looks at stays on his side of it.
    const on_ = (p: Vec3) => { const o: Vec3 = [shown[0], shown[1] + 0.45, shown[2]], x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2], l = Math.hypot(x, y, z); if (l < 0.2) return; const free = world.ray(o, [x / l, y / l, z / l], l + 0.12) - 0.12; if (free < l) { const k = Math.max(0, free) / l; p[0] = o[0] + x * k; p[1] = o[1] + y * k; p[2] = o[2] + z * k; } }; on_(aim);
    if (!this.ramp || Math.hypot(aim[0] - at[0], aim[1] - at[1], aim[2] - at[2]) > 6) { for (let i = 0; i < 3; i++) { at[i] = aim[i]; off[i] = from[i] - at[i]; this.speed[i].v = this.goes[i].v = 0; } this.to = [0, 0]; this.asked = 9; this.raise = 0; }
    this.ramp = clamp(this.ramp + (on ? dt / TAKES : -dt / (hurry ? TAKES : GIVES))); this.much = this.ramp * this.ramp * (3 - 2 * this.ramp);
    // Softly after him, and the harder the further he is thrown from the middle of the picture: a car takes him away at 10 m/s.
    const far = Math.hypot(aim[0] - at[0], aim[1] - at[1], aim[2] - at[2]), w = 8 + 14 * clamp(far / 1.2); for (let i = 0; i < 3; i++) at[i] = follow(at[i], aim[i], this.speed[i], w, dt); on_(at);
    const head: Vec3 = down ? [shown[0] + down.head[0], shown[1] + down.head[1], shown[2] + down.head[2]] : aim, pitch = clamp(hand[1], -1.2, -DOWN);
    if ((this.asked += dt) > 0.1) { this.asked = 0; this.choose(world, hand[0], pitch, head); }
    // Straight to its place, not on a circle round him: before a wall, in a corner and in a room that way is free if both ends are.
    const d = back(hand[0] + this.to[0], Math.max(-STEEPEST, pitch - this.to[1])); for (let i = 0; i < 3; i++) off[i] = follow(off[i], d[i] * this.has, this.goes[i], 5.5, dt);
    let l = Math.hypot(...off) || 1; if (l < NEAREST && this.has > NEAREST) { for (let i = 0; i < 3; i++) off[i] *= NEAREST / l; l = NEAREST; }
    const free = this.room(world, [off[0] / l, off[1] / l, off[2] / l], l, at, false); if (free < l) {
      // Along what is in the way, not stuck to it: only the speed that goes into it is lost.
      const e: Vec3 = [off[0] / l, off[1] / l, off[2] / l], into = Math.max(0, e[0] * this.goes[0].v + e[1] * this.goes[1].v + e[2] * this.goes[2].v); for (let i = 0; i < 3; i++) { off[i] *= free / l; this.goes[i].v -= e[i] * into; }
    }
    for (let i = 0; i < 3; i++) this.place[i] = at[i] + off[i]; // Up over the ground one sees, but a ceiling right over the lens is no ground: only as far as there is room.
    const up = world.top(this.place[0], this.place[2], this.place[1] + 0.3) + OVER - this.place[1]; if (up > 0) this.place[1] += Math.max(0, Math.min(up, world.ray(this.place, [0, 1, 0], up + ROOMY) - ROOMY));
    // He drops faster than the look goes after him: over a parapet it still sees the place where he was. Then up, just as far as it takes to see his hips.
    const low: Vec3 = [aim[0], aim[1] - ABOVE + 0.1, aim[2]], sees = (up: number) => { const x = this.place[0] - low[0], y = this.place[1] + up - low[1], z = this.place[2] - low[2], l = Math.hypot(x, y, z); return l < 0.3 || world.ray(low, [x / l, y / l, z / l], l) > l - 0.05; };
    let need = 0; if (on && !sees(0)) for (const up of OVERS) if (sees(up)) { need = up; break; }
    this.raise += (need - this.raise) * (1 - Math.exp(-(need > this.raise ? 18 : 3) * dt)); if (this.raise > 0.005) this.place[1] += Math.max(0, Math.min(this.raise, world.ray(this.place, [0, 1, 0], this.raise + ROOMY) - ROOMY));
    const x = -off[0], y = at[1] - this.place[1], z = -off[2], flat = Math.hypot(x, z); this.yaw = flat > 0.05 ? Math.atan2(-x, -z) : hand[0]; this.pitch = Math.atan2(y, Math.max(0.05, flat));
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
    const soon = this.at.map((v, i) => v + this.speed[i].v * 0.2) as Vec3, v: Vec3 = [soon[0] - this.at[0], soon[1] - this.at[1], soon[2] - this.at[2]], go = Math.hypot(...v); if (go > 0.05) { const free = world.ray(this.at, [v[0] / go, v[1] / go, v[2] / go], go + 0.3) - 0.3; if (free < go) for (let i = 0; i < 3; i++) soon[i] = this.at[i] + (v[i] / go) * Math.max(0, free); }
    let best = -9, to = this.to, has_ = this.has; const now = Math.atan2(this.off[0], this.off[2]), ways: [number, number][] = [this.to]; for (const steep of STEEP) for (const round of ROUND) ways.push([round, steep]);
    for (const [i, [round, steep]] of ways.entries()) {
      // Far over to his other side is dear: the way there leads close over him, and the picture whips round.
      const costs = 0.4 * Math.abs(round) + 0.4 * steep + 0.2 * Math.abs(wrap(yaw + round - now)) + 1.2 * Math.max(0, Math.abs(wrap(yaw + round - now)) - 1.5) - (i ? 0 : 0.35); if (3 - costs <= best) continue;
      const d = back(yaw + round, Math.max(-STEEPEST, pitch - steep)), has = this.room(world, d, FAR, soon, true); let worth = 3 * Math.min(1, has / FAR) - (has < 2.5 ? 1 : 0) - costs; if (worth <= best) continue;
      // Half under a car the short way out is the one he is seen from.
      worth -= Math.min(1.5, 1.5 * Math.max(0, world.under(soon, d) - 0.3)); if (worth <= best) continue;
      const x = soon[0] + d[0] * has - head[0], y = soon[1] + d[1] * has - head[1] - 0.1, z = soon[2] + d[2] * has - head[2], l = Math.hypot(x, y, z); if (l > 0.3) { const o: Vec3 = [head[0], head[1] + 0.1, head[2]], e: Vec3 = [x / l, y / l, z / l]; if (Math.min(world.ray(o, e, l), world.cars(o, e, l)) < l - 0.05) worth -= 0.8; }
      if (worth > best) { best = worth; to = [round, steep]; has_ = has; }
    }
    this.to = to; this.has = has_;
  }
}
/** The way from him to a lens that looks there. */
const back = (yaw: number, pitch: number): Vec3 => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c]; };

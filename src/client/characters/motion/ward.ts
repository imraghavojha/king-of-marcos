// Somebody strikes at him. Under a blow from above he ducks with an arm over his head, from a thrust he leans away. Every time, not once in
// twenty seconds like the dangers of peril.ts: until walk-13 he stood like a post in a ring of five men who struck at him. Only the picture of him: where he stands, what he can hit
// and what hits him is the game's. No clock, no chance, no three.js.
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Metres from middle to middle: a blow from farther away is not for him. */
export const REACHES = 2.9;
/** How far a man has drawn back his arm, 0 to 1, when he begins to duck, and when he is down. A blow is on its way for 0.5 to 0.9 s. */
export const SEES = [0.52, 0.74] as const;
/** How quickly he goes down and comes up again, 1/s. */
const DOWN = 17, UP = 6.5;
/** One value that follows another and never jumps in place or speed: a critically damped spring, exact for a step of any length. */
class Follows { x = 0; v = 0; step(to: number, w: number, dt: number) { const e = Math.exp(-w * dt), d = this.x - to, c = this.v + w * d; this.x = to + (d + c * dt) * e; this.v = (this.v - w * c * dt) * e; return this.x; } }

export class Ward {
  /** The same as in peril.ts: metres the hips go down; radians the trunk tips forward, turns (left positive) and leans to the left; the head goes down and turns away; 0 to 1 the free arm goes up, and how far over the head. */
  drop = 0; tip = 0; turn = 0; roll = 0; nod = 0; away = 0; arm = 0; over = 0;
  /** 0 to 1: he gives ground with his whole body, see gives.ts, and this leaves him alone. */ yields = 0;
  private high = 0; private thrust = 0; private left = 0; private all = 0;
  private readonly ducks = new Follows(); private readonly leans = new Follows(); private readonly side = new Follows();
  /** One man who strikes at him, once for every picture: how far away, where (radians against where his hips face, left positive), how far the blow has come and whether it comes from above. */
  sees(far: number, at: number, phase: number, above: boolean) {
    // What comes from behind he only hears.
    const k = smooth(SEES[0], SEES[1], phase) * (1 - smooth(REACHES - 0.5, REACHES, far)) * (Math.abs(at) > 2 ? 0.6 : 1); if (k <= 0) return;
    if (above) this.high = Math.max(this.high, k); else this.thrust = Math.max(this.thrust, k); this.left += k * clamp(Math.sin(at) * 2.5, -1, 1); this.all += k;
  }
  /** 0 to 1: how much of him is busy with it. */ get much() { return Math.max(this.ducks.x, this.leans.x); }
  /** `aims`: 0 to 1. Then the gun stays where it was, and knees and shoulders do a part of it. */
  step(dt: number, aims: number) {
    const free = 1 - 0.55 * aims, D = clamp(this.ducks.step(this.high, this.high > this.ducks.x ? DOWN : UP, dt), 0, 1), L = clamp(this.leans.step(this.thrust, this.thrust > this.leans.x ? DOWN : UP, dt), 0, 1), s = this.side.step(this.all > 0 ? this.left / this.all : this.side.x, 12, dt);
    this.high = this.thrust = this.left = this.all = 0;
    const own = 1 - this.yields, d = D * own, l = L * own, lone = l * (1 - 0.6 * d);
    this.drop = (0.14 * d + 0.06 * lone) * (1 - 0.35 * aims); this.tip = (0.3 * d - 0.15 * lone) * free; this.turn = -0.2 * s * Math.max(d * 0.6, lone) * free; this.roll = -(0.07 * d + 0.2 * lone) * s * free;
    this.nod = 0.27 * d + 0.1 * lone; this.away = -s * (0.18 * d + 0.28 * lone); this.arm = Math.max(d, 0.45 * lone); this.over = d;
  }
}

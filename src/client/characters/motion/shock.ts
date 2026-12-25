// What goes through a body before it can think: a blast, somebody who stands on top of him, the blow of a heavy gun. Not chosen like the dangers of
// peril.ts and not once in twenty seconds, but every time, a little weaker when they come one after the other. It lies over whatever he does, running and
// aiming too, and takes nothing out of the player's hands. No clock, no chance, no three.js.
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Seconds: until it reaches him, until it is at its height, until it begins to go and until it is gone. */
export const BLAST = [0.04, 0.11, 0.17, 0.62] as const;
/** Metres: as strong as it gets, half of it, nothing. */
export const REACH = [12, 20, 34] as const;
/** Metres from middle to middle: from here on he makes room, and here he has made all he makes. How far that is. */
export const CLOSE = [0.95, 0.6] as const, YIELDS = 0.2;

export class Shock {
  /** Metres the hips go down and the shoulders up; radians the trunk tips forward, turns (left positive) and leans to the left; the head goes down and turns away. */
  drop = 0; shrug = 0; tip = 0; turn = 0; roll = 0; nod = 0; away = 0;
  private t = 9; private much = 0; private at = 0; private side = 1; private weary = 0; private had = 0;
  private blow = 0; private blowV = 0; private near = 0; private nearSide = 1; private nearBack = 1;
  /** Metres away, and where: radians against where his hips face, left positive. `less`: he ducks for it besides. */
  blast(far: number, at: number, less = 1) {
    const much = (far < REACH[1] ? 1 - 0.5 * smooth(REACH[0], REACH[1], far) : 0.5 * (1 - smooth(REACH[1], REACH[2], far))) * (1 - 0.6 * this.weary) * less; if (much < 0.06) return;
    // Another one while the first still shakes him: from where he is, not from the beginning.
    this.had = this.now(); this.t = 0; this.much = much; this.at = at; if (Math.abs(at) > 0.2) this.side = at > 0 ? 1 : -1; this.weary = clamp(this.weary + 0.4);
  }
  /** Radians the weapon throws the muzzle up: 0.011 a carbine, 0.065 a pump gun, 0.1 the fifty. It comes on top of what combat/handling.ts does to him: the trunk is thrown back at once, and the chin goes in. */
  shot(kick: number) { const k = clamp((kick - 0.018) / 0.055, 0, 1.3); this.blowV += k * 3.2; }
  /** 0 to 1: how much of the room he makes for somebody, who stands there. */
  press(much: number, at: number) { if (much > 0.05 && this.near < 0.1) { this.nearSide = at >= 0 ? 1 : -1; this.nearBack = Math.cos(at) >= 0 ? 1 : -1; } this.wants = much; }
  private wants = 0;
  private now() { const [from, high, stays, gone] = BLAST; return Math.max(this.much * smooth(from, high, this.t) * (1 - smooth(stays, gone, this.t)), this.had * (1 - smooth(0, 0.12, this.t))); }
  step(dt: number, aims: number) {
    this.t += dt; this.weary = Math.max(0, this.weary - dt / 5); const k = this.now(), s = this.side, front = Math.cos(this.at), n = Math.max(1, Math.ceil(dt * 240)), h = Math.min(dt, 0.05) / n;
    for (let i = 0; i < n; i++) { this.blowV += (-this.blow * 420 - this.blowV * 26) * h; this.blow += this.blowV * h; } this.near += (this.wants - this.near) * (1 - Math.exp(-(this.wants > this.near ? 11 : 5) * dt));
    // Aiming the trunk stays behind the gun, and shoulders, head and knees take it all.
    const free = 1 - 0.55 * aims, b = this.blow, p = this.near;
    this.drop = 0.055 * k + 0.012 * p; this.shrug = 0.04 * k + 0.012 * p; this.tip = (0.13 - 0.08 * front) * k * free - b * 0.8; this.turn = -0.23 * s * k * free + 0.3 * this.nearSide * this.nearBack * p * (1 - 0.6 * aims);
    this.roll = -0.1 * s * k * free - 0.09 * this.nearSide * p; this.nod = 0.27 * k * (1 - 0.4 * aims) + b; this.away = -0.3 * s * k * free;
  }
}

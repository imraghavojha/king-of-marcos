// What a man does with himself while he waits: he lets his weight down on one leg and after a few seconds on the other, looks
// at what is near, and now and then puts a hand to a strap or to his head. Only the order and the times; the animator moves him.
export type Small = 'near' | 'glance' | 'strap' | 'cap' | 'roll' | 'look' | 'nod' | 'check' | 'stamp';
export const LASTS: Record<Small, number> = { near: 1.6, glance: 1.5, strap: 2.3, cap: 2.2, look: 2.2, nod: 1.7, check: 2.6, stamp: 2.4, roll: 2 };
/** So long after the last thing the player did nothing of this begins. */
export const LEFT_ALONE = 1.5;
/** How long he stays on one leg, and how long the weight takes to go over to the other. */
export const ON_ONE = [4, 7] as const, OVER = 1.1;
const HANDS: readonly Small[] = ['strap', 'cap', 'check', 'roll'];
const smooth = (x: number) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * t * (t * (t * 6 - 15) + 10); };

export class Quiet {
  /** Seconds since anybody last asked something of him. */ alone = 0;
  /** Which leg has the weight: 0 the right, 1 the left, and everything between while it goes over. */ weight = 0;
  now: { kind: Small; t: number } | null = null;
  /** Where he looks, against where he faces, for a glance at nothing in particular. */ yaw = 0; pitch = 0;
  private from = 0; private to = 0; private going = 1; private stays = 4; private wait = 0.6; private hands = 3.5; private last: Small | null = null;
  private readonly after = new Map<Small | null, Small>(); private sound: readonly [number, number, number] | null = null; private heard = 9;
  private readonly chance: () => number;
  constructor(chance: () => number) { this.chance = chance; }

  /** He came to a stop on this leg: 0 the right, 1 the left. */
  stands(leg: number) { this.from = this.weight = this.to = leg; this.going = 1; this.stays = this.long(); }
  hears(x: number, y: number, z: number) { this.sound = [x, y, z]; this.heard = 0; }
  /** What he heard a moment ago, if he turns his head for it now. */
  get noise() { return this.now?.kind === 'near' ? this.sound : null; }
  stop() { this.now = null; this.alone = 0; }
  private long() { return ON_ONE[0] + this.chance() * (ON_ONE[1] - ON_ONE[0]); }

  /** asked: the player did something in this picture. can: what he could do here, a kind as often as it is likely. */
  step(dt: number, asked: boolean, can: readonly Small[]) {
    this.heard += dt; if (this.going < 1) { this.going = Math.min(1, this.going + dt / OVER); this.weight = this.from + (this.to - this.from) * smooth(this.going); }
    if (asked) { this.alone = 0; this.now = null; this.wait = Math.max(this.wait, 0.4); return; }
    this.alone += dt; if (this.now && (this.now.t += dt) > LASTS[this.now.kind]) this.now = null;
    this.stays -= dt; this.hands -= dt; if (this.alone < LEFT_ALONE) return;
    if (this.stays <= 0) { this.from = this.weight; this.to = 1 - this.to; this.going = 0; this.stays = this.long(); }
    if (this.now) return; if (this.heard < 1.2) { this.heard = 9; this.begin('near'); return; }
    if ((this.wait -= dt) > 0) return;
    // Never what he did last, and never what followed on it the time before. A hand goes up now and then, not every time.
    let of = can.filter((k) => k !== this.last && this.after.get(this.last) !== k && (this.hands <= 0 || !HANDS.includes(k))); if (!of.length) of = can.filter((k) => k !== this.last && this.after.get(this.last) !== k);
    if (!of.length) { this.wait = 1; this.last = null; return; } this.begin(of[Math.min(of.length - 1, Math.floor(this.chance() * of.length))]);
  }
  private begin(kind: Small) {
    this.after.set(this.last, kind); this.last = kind; this.now = { kind, t: 0 }; this.wait = 1.2 + this.chance() * 2.8; if (HANDS.includes(kind)) this.hands = 9 + this.chance() * 8;
    const way = this.yaw > 0 ? -1 : 1; this.yaw = way * (0.35 + this.chance() * 0.4); this.pitch = -0.16 + this.chance() * 0.2;
  }
}

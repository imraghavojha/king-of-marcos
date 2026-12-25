// What a body does by itself when it is in danger: the arm goes up against heat, he looks back over a shoulder at what comes after him, ducks when
// something blows up, loses half a step when the ground shakes. Only what, when and how much; the animator moves him. Nothing here knows the
// player's keys or his place in the world: he keeps going exactly where he is sent.
import { Ward } from './ward.ts';

export type Fear = 'over left' | 'over right' | 'glance up' | 'shield' | 'turn away' | 'duck' | 'flinch' | 'dodge left' | 'dodge right' | 'stumble' | 'stagger';
/** Seconds until the same thing may be seen again. Something else may come before that. */
export const AGAIN = 20;
/** Metres from his middle to the one with the spear: from here on the point is at his chest. */
export const POINT = 2.6;
/** Seconds between two looks back, and between two reactions of the trunk. */
export const LOOKS = [5, 7.5] as const, REST = 1.4;
/** Seconds: rises, stays, goes. What has no `stays` of its own stays for as long as its reason does, within these bounds. */
const TIMES: Record<Fear, readonly [rise: number, stay: number, most: number, fall: number]> = {
  'over left': [0.16, 0.5, 0.5, 0.26], 'over right': [0.16, 0.42, 0.42, 0.26], 'glance up': [0.2, 0.34, 0.34, 0.3],
  shield: [0.2, 0.75, 2.4, 0.4], 'turn away': [0.18, 0.5, 1.5, 0.45], duck: [0.19, 0.2, 0.2, 0.5], flinch: [0.13, 0.1, 0.1, 0.42], 'dodge left': [0.15, 0.2, 0.2, 0.5], 'dodge right': [0.15, 0.2, 0.2, 0.5], stumble: [0.12, 0.06, 0.06, 0.46], stagger: [0.14, 0.1, 0.1, 0.5],
};
/** Which of these is a look, and leaves the trunk alone. */
const LOOK: readonly Fear[] = ['over left', 'over right', 'glance up'];
const smooth = (x: number) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); }, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export interface Danger {
  /** 0 to 1: how hot it is on his skin, and where the fire is against where he faces: radians, left positive. */ heat: number; heatAt: number;
  /** Something is after him or comes down behind him, and where; how high above his eyes it is, in radians. */ chased: boolean; chaseAt: number; chaseUp: number;
  /** 0 to 1: how much the ground shakes. */ quake: number;
  /** He runs. */ runs: boolean;
  /** Metres to the nearest one who may stab him, and where, as above. Nothing: nobody. */ point?: number; pointAt?: number;
  /** Head and trunk are his own: he neither aims nor shoots, climbs, reloads. */ free: boolean;
}

/** Numbers from 0 to 1 that look like chance and are the same in every game: the picture may not know the simulation, nor roll dice of its own. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** How hot it is where the arm goes up: about five metres from the middle of a fire as big as a man, as Joel does. */
const SCORCHES = 0.1;
export class Peril {
  /** What he does now with the trunk and with the head. */
  now: { kind: Fear; t: number; /** 0 to 1, how far it has come. */ k: number; much: number; side: number; until: number } | null = null; look: { kind: Fear; t: number; k: number; until: number } | null = null;
  /** For the animator. Metres the hips go down; radians the trunk tips forward, turns (left positive) and leans to the left; the same for the head; 0 to 1 the free arm goes up, and how far over the head instead of before the face; 0 to 1 it is thrown out for balance. */
  drop = 0; tip = 0; turn = 0; roll = 0; nod = 0; away = 0; arm = 0; over = 0; fling = 0;
  /** Which shoulder he looks over: 1 left, -1 right, 0 none; and how high. */ back = 0; up = 0;
  /** Those who strike at him, and what hits him. */ readonly ward = new Ward();
  private time = 0; private readonly last = new Map<Fear, number>(); private rested = 0; private looks = 0.7; private felt = 0; private scorched = 0;
  private readonly chance: () => number;
  constructor(chance: () => number = dice(1)) { this.chance = chance; }
  /** Seconds since he last did this. */
  since(kind: Fear) { return this.time - (this.last.get(kind) ?? -1e3); }
  private may(...kinds: Fear[]) { return kinds.find((k) => this.since(k) >= AGAIN) ?? null; }
  private begin(kind: Fear, much: number, at: number) {
    const [rise, stay, , fall] = TIMES[kind]; this.last.set(kind, this.time);
    if (LOOK.includes(kind)) { this.look = { kind, t: 0, k: 0, until: rise + stay }; this.looks = LOOKS[0] + this.chance() * (LOOKS[1] - LOOKS[0]); }
    else { if (this.now) this.carry(); this.now = { kind, t: 0, k: 0, much, side: at >= 0 ? 1 : -1, until: rise + stay }; this.rested = rise + stay + fall + REST; }
  }
  /** What the trunk and the arm were doing when something else took over: it dies away while the new one comes. */
  private readonly left = new Float64Array(9); private leaves = 0;
  private carry() { [this.drop, this.tip, this.turn, this.roll, this.nod, this.away, this.arm, this.over, this.fling].forEach((v, i) => { this.left[i] = v; }); this.leaves = 1; }
  /** Something blew up: metres away, how far it reaches, and where. The nearer, the more. */
  blast(far: number, radius: number, at: number, free: boolean) {
    const much = clamp(1.25 - far / Math.max(6, radius * 4.5)); if (much < 0.12) return;
    // Whoever aims keeps his aim. The blow goes through him all the same.
    const kind = much > 0.45 ? this.may('duck', 'flinch') : this.may('flinch'); if (kind) this.begin(kind, much * (free ? 1 : 0.35), at);
  }
  step(dt: number, d: Danger) {
    this.time += dt; this.rested -= dt; this.felt = d.quake > 0.25 ? this.felt + dt : 0; this.scorched = d.heat > SCORCHES ? this.scorched + dt : d.heat < SCORCHES * 0.6 ? 0 : this.scorched;
    if (d.free && this.rested <= 0 && !this.now) {
      // A jolt, not every tremble: it has to last for two pictures and he has to be on his way. Standing he staggers.
      const shaken = this.felt > 0.03 ? this.may(d.runs ? 'stumble' : 'stagger') : null, hot = this.scorched > 0.12 ? this.may('shield', 'turn away') : null;
      if (shaken) this.begin(shaken, clamp(d.quake * 1.3, 0.4, 1), this.chance() < 0.5 ? 1 : -1); else if (hot) this.begin(hot, clamp(0.8 + d.heat * 0.3), d.heatAt);
    }
    // A spear before his chest: he leans back and aside, away from it, once to each side. Aiming too, but then it is chest and hips and the gun stays where it was.
    if (!this.now && this.rested <= 0 && d.point !== undefined && d.point < POINT && Math.abs(d.pointAt ?? 0) < 1.5) { const at = d.pointAt ?? 0, kind = Math.abs(at) < 0.12 ? (this.chance() < 0.5 ? this.may('dodge left', 'dodge right') : this.may('dodge right', 'dodge left')) : at < 0 ? this.may('dodge left', 'dodge right') : this.may('dodge right', 'dodge left'); if (kind) this.begin(kind, d.free ? 1 : 0.7, kind === 'dodge left' ? -1 : 1); }
    // While he runs from it, one look at a time and never over the same shoulder twice running. What is high above him he looks up to.
    if (!d.chased || !d.runs || !d.free) this.looks = Math.max(this.looks, 0.7); else if ((this.looks -= dt) <= 0 && !this.look && !this.now) {
      const left = d.chaseAt > 0 || d.chaseAt < -2.7, kind = d.chaseUp > 0.45 && this.since('glance up') >= AGAIN ? 'glance up' : left ? this.may('over left', 'over right') : this.may('over right', 'over left');
      if (kind) this.begin(kind, 1, d.chaseAt); else this.looks = 0.5;
    }
    this.drop = this.tip = this.turn = this.roll = this.nod = this.away = this.arm = this.over = this.fling = this.back = this.up = 0;
    const m = this.now; if (m) {
      const [rise, , most, fall] = TIMES[m.kind]; m.t += dt;
      if (!d.free && m.t < m.until && m.kind !== 'duck' && m.kind !== 'flinch' && !m.kind.startsWith('dodge')) m.until = m.t; else if ((m.kind === 'shield' || m.kind === 'turn away') && d.heat > SCORCHES * 0.8 && m.t < rise + most) { m.until = Math.max(m.until, m.t + dt); if (Math.abs(d.heatAt) > 0.25) m.side += clamp((d.heatAt > 0 ? 1 : -1) - m.side, -dt * 6, dt * 6); }
      m.k = clamp(m.k + (m.t < m.until ? dt / rise : -dt / fall)); const k = smooth(m.k) * m.much, s = m.side;
      if (m.t >= m.until && m.k <= 0) this.now = null;
      if (m.kind === 'duck') { this.drop = 0.17 * k; this.tip = 0.38 * k; this.nod = 0.3 * k; this.away = -0.2 * s * k; this.arm = k; this.over = 1; }
      else if (m.kind === 'flinch') { this.drop = 0.06 * k; this.tip = 0.13 * k; this.turn = -0.24 * s * k; this.roll = -0.07 * s * k; this.nod = 0.14 * k; this.away = -0.4 * s * k; this.arm = 0.55 * k; this.over = 0.35; }
      else if (m.kind === 'dodge left' || m.kind === 'dodge right') { this.drop = 0.07 * k; this.tip = -0.2 * k; this.roll = -0.2 * s * k; this.turn = -0.2 * s * k; this.nod = 0.12 * k; this.away = -0.3 * s * k; this.arm = 0.45 * k; }
      else if (m.kind === 'shield') { this.drop = 0.03 * k; this.tip = 0.09 * k; this.turn = -0.16 * s * k; this.roll = -0.08 * s * k; this.nod = 0.16 * k; this.away = -0.34 * s * k; this.arm = k; }
      else if (m.kind === 'turn away') { this.drop = 0.045 * k; this.tip = 0.14 * k; this.turn = -0.3 * s * k; this.roll = -0.12 * s * k; this.nod = 0.22 * k; this.away = -0.5 * s * k; }
      // The knee gives, the trunk pitches after it and is caught again; the free arm looks for something to hold.
      else { const falls = m.t < 0.62 ? Math.sin(Math.PI * clamp(m.t / 0.62)) : 0, runs = m.kind === 'stumble'; this.drop = (runs ? 0.12 : 0.09) * k; this.tip = (runs ? 0.3 : 0.1) * falls * m.much; this.roll = (runs ? 0.09 : 0.16) * s * falls * m.much; this.turn = 0.12 * s * falls * m.much; this.nod = -0.12 * k; this.fling = k; }
    }
    if (this.leaves > 0) {
      const k = smooth(this.leaves = Math.max(0, this.leaves - dt / 0.22)), w = this.left; this.drop += w[0] * k; this.tip += w[1] * k; this.turn += w[2] * k; this.roll += w[3] * k; this.nod += w[4] * k; this.away += w[5] * k; this.over = Math.max(this.over, w[7] * k); this.fling = Math.max(this.fling, w[8] * k); this.arm = Math.max(this.arm, w[6] * k);
    }
    // Blows come on top of it, but nobody ducks twice at once.
    { const w = this.ward, k = 1 - (this.now?.k ?? 0) * 0.8; w.step(dt, d.free ? 0 : 1); this.drop += w.drop * k; this.tip += w.tip * k; this.turn += w.turn * k; this.roll += w.roll * k; this.nod += w.nod * k; this.away += w.away * k; if (w.arm * k > this.arm) { this.arm = w.arm * k; this.over = Math.max(this.over, w.over); } }
    const l = this.look; if (l) {
      const [rise, , , fall] = TIMES[l.kind]; l.t += dt; if (!d.free || !d.runs) l.until = Math.min(l.until, l.t); l.k = clamp(l.k + (l.t < l.until ? dt / rise : -dt / fall)); const k = smooth(l.k); if (l.t >= l.until && l.k <= 0) this.look = null;
      if (l.kind === 'glance up') { this.up = k; this.back = d.chaseAt >= 0 ? 0.55 * k : -0.55 * k; } else this.back = (l.kind === 'over left' ? 1 : -1) * k;
    }
  }
}

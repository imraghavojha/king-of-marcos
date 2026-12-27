import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { CONTINGENT, NAMES } from './host.ts';
import { OPEN } from './mixer.ts';
import { BEAT } from './tide.ts';

const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const LOOSE = new Set(['dog', 'cavalry', 'drummer', 'lantern'].map((u) => UNITS.indexOf(u as (typeof UNITS)[number])));
/** A block of men who walk in step: at least so many, and no further from their middle than this. */
const BLOCK = 8, TIGHT = 9;
type Kind = 'wounded' | 'shout' | 'shield';
const KINDS: readonly Kind[] = ['wounded', 'shout', 'shield'];

/**
 * A crowd that is equally loud all the time is surf. This one comes and goes like breath, each part of it at its own time, and out of
 * it stand single things that one can point at: a man who lies there, a voice, a shield, a block of men in step that gets nearer.
 */
export class Solo {
  /** 0 to 1: how far everybody else steps back for the one who is heard. */
  room = 0;
  private readonly scene: Scene; private until = 0; private next = 0; private last: Kind | '' = '';
  /** Those who fell and are not quite dead, in a ring. */
  private readonly down = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0, at: -99 })); private turn = 0;
  private readonly n = new Uint16Array(6); private readonly sx = new Float64Array(6); private readonly sy = new Float64Array(6); private readonly sz = new Float64Array(6); private readonly sq = new Float64Array(6);
  /** Men in step, 0 when there is no block. */
  block = 0; private bx = 0; private by = 0; private bz = 0; private done = -1;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.room = this.until = this.next = this.block = 0; this.last = ''; this.done = -1; for (const d of this.down) d.at = -99; }

  /**
   * Decibels for one part of the crowd: slow waves that never line up, from about -12 to +1. `k` is any number of its own.
   * What a single sound needs is on top of that.
   */
  swell(k: number) {
    const t = this.scene.mixer.now, w = Math.sin(t * 0.41 + k * 2.1) + 0.7 * Math.sin(t * 0.173 + k * 4.4 + 1) + 0.45 * Math.sin(t * 0.87 + k * 1.3);
    return -5.5 + 3.1 * w - 5 * Math.max(this.room, this.scene.riders.danger);
  }

  fell(x: number, y: number, z: number) { const d = this.down[(this.turn = (this.turn + 1) % this.down.length)]; d.x = x; d.y = y; d.z = z; d.at = this.scene.mixer.now; }

  /** Ten times a second, after mass.ts and tide.ts. */
  survey(s: SoldierView) {
    const { mixer, mass, tide, host } = this.scene, now = mixer.now;
    this.room += ((now < this.until ? 1 : 0) - this.room) * 0.3;
    this.gather(s);
    if (now < this.next || !(mass.active || tide.size > 15 || host.strength > 8) || mass.held(0)) return;
    // Whoever had the word last has to wait. If nobody has anything to say, it is quiet, and that is good as well.
    let k = Math.floor(Math.random() * 3), length = 0;
    for (let n = 0; n < 3 && !length; n++, k++) { const kind = KINDS[k % 3]; if (kind === this.last) continue; length = this[kind](s); if (length) this.last = kind; }
    this.next = now + (length ? length + 0.7 + Math.random() * 2.4 : 0.5);
    if (length) this.until = now + Math.min(1.8, length);
  }

  /** He lies where he fell, and it is not over for him. Once. */
  private wounded() {
    const { mixer, voices } = this.scene, now = mixer.now; let best: (typeof this.down)[number] | null = null, near = 42;
    for (const d of this.down) { const age = now - d.at, far = mixer.distance(d.x, d.y, d.z); if (age > 1.4 && age < 15 && far < near) { near = far; best = d; } }
    const id = best && voices.pick('any.pain'); if (!best || !id) return 0;
    best.at = -99;
    return mixer.play(id, best.x, best.y - 0.5, best.z, 4, 0, 0.94);
  }
  private who(s: SoldierView, from: number, to: number) {
    const e = this.scene.mixer.ear; let seen = 0, one = -1;
    for (let i = 0; i < s.count; i++) { if (s.anim[i] === A.death || s.anim[i] === A.flee || LOOSE.has(s.unit[i]) || s.engine?.[i]) continue; const d = Math.hypot(s.x[i] - e.x, s.z[i] - e.z); if (d > from && d < to && Math.random() * ++seen < 1) one = i; }
    return one;
  }
  private shout(s: SoldierView) {
    if (this.scene.cues.speaks || this.scene.mixer.now < this.scene.friends.until) return 0;
    const { mixer, voices } = this.scene, i = this.who(s, 9, 48); if (i < 0) return 0;
    const c = CONTINGENT[(s.look[i] >> 10) & 15]; if (c === 4) return 0;
    const id = voices.pick(`${NAMES[c]}.${Math.random() < 0.5 ? 'order' : 'rally'}`) ?? voices.pick(`${NAMES[c]}.taunt`) ?? voices.pick('any.cry');
    return id ? mixer.play(id, s.x[i], s.y[i] + 1.7, s.z[i], 4, OPEN) : 0;
  }
  private shield(s: SoldierView) {
    const { mixer } = this.scene, i = this.who(s, 5, 26); if (i < 0) return 0;
    const x = s.x[i], y = s.y[i] + 1.1, z = s.z[i], first = mixer.play('shield.hit', x, y, z, 7);
    // Twice or three times, as somebody does who wants to be looked at.
    if (first) for (let k = 1, t = 0; k < 3 && Math.random() < 0.7; k++) mixer.play('shield.clack', x, y, z, 6 - k, 0, 1, (t += 0.26 + Math.random() * 0.1));
    return first ? 0.9 : 0;
  }

  /** Is somebody out there marching together? The nearest block counts. */
  private gather(s: SoldierView) {
    const e = this.scene.mixer.ear, { n, sx, sy, sz, sq } = this; n.fill(0); sx.fill(0); sy.fill(0); sz.fill(0); sq.fill(0);
    for (let i = 0; i < s.count; i++) {
      if ((s.anim[i] !== A.walk && s.anim[i] !== A.shieldWall) || LOOSE.has(s.unit[i]) || s.engine?.[i]) continue;
      const dx = s.x[i] - e.x, dz = s.z[i] - e.z; if (dx * dx + dz * dz > 8100) continue;
      const c = CONTINGENT[(s.look[i] >> 10) & 15]; n[c]++; sx[c] += dx; sy[c] += s.y[i]; sz[c] += dz; sq[c] += dx * dx + dz * dz;
    }
    let best = 1e9; this.block = 0;
    for (let c = 0; c < 6; c++) {
      if (n[c] < BLOCK || c === 4) continue;
      const x = sx[c] / n[c], z = sz[c] / n[c], d = Math.hypot(x, z), wide = Math.sqrt(Math.max(0, sq[c] / n[c] - d * d));
      if (wide < TIGHT && d < best) { best = d; this.block = n[c]; this.bx = x + e.x; this.by = sy[c] / n[c]; this.bz = z + e.z; }
    }
  }
  /** Every frame: their step falls on the ticks of the drum, and it is one step, not eight. */
  beat() {
    const { ctx, tide, mixer, mass } = this.scene; if (!this.block || tide.walks || mass.held(0)) return;
    const at = (ctx.snapshot?.tick ?? 0) + ctx.alpha - 1, next = Math.ceil(at / BEAT), wait = (next * BEAT - at) / 30;
    if (next === this.done || wait > 0.16) return;
    this.done = next;
    mixer.play('wall.step', this.bx, this.by + 0.3, this.bz, 5 + Math.min(4, this.block / 8), OPEN, next & 1 ? 1 : 0.95, wait);
  }
}

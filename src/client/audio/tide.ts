import { ANIMS, UNITS } from '../../shared/constants.ts';
import { HOUSES } from '../../shared/look.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { OPEN, travel } from './mixer.ts';

const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const LANTERN = HOUSES.map((h) => h.contingent === 'lantern'), DOG = UNITS.indexOf('dog'), DRUMMER = UNITS.indexOf('drummer');
/** From here on a man belongs to the far layer, a little at first and wholly at the second distance. */
const FROM = 26, WHOLE = 66, REACH = 260, MANY = 30;
const MOODS = ['mass.far.hush', 'mass.far.murmur', 'mass.far.roar', 'mass.far.panic'] as const;
const KEYS = MOODS.map((m) => [`${m}:l`, `${m}:r`]);
/** Ticks between two strokes. The shield wall of sim/walls.ts takes its steps on the same ticks, so boots and drum fall together. */
export const BEAT = 24;
/** What the drummer beats and where the ranks answer, eight strokes long. X hard, x soft, H hard with the ranks on it. */
const PHRASES = ['HxXxHxXx', 'HxXxHxHx', 'HxHxHxXX', 'XxHxXxHx', 'HHxxHHxx', 'HxXxXxXx'], PRESSING = ['HxHxHxHx', 'HxHxHHHx', 'HHxHHxHx'];
const mix = (k: number) => 10 * Math.log10(Math.max(1e-4, Math.min(1, k))), clamp = (v: number) => Math.max(0, Math.min(1, v));

/**
 * What stands behind the first rows, up to 260 m away: one body with one mood. mass.ts gives the men in front of you their single
 * voices, and as you come nearer the same man passes from this layer into that one, so nothing ever switches.
 *
 * They hush, they murmur, they roar, they run. The mood is read from what they do and never jumps: it rises in a second and sinks in five.
 * And there is the drum. While it beats the ranks answer it, on ticks, so everybody in the game hears the same stroke.
 */
export class Tide {
  /** Men in the far layer, each counted by how far he belongs to it. */
  size = 0;
  /** Hush, murmur, roar and panic, together about 1. */
  readonly mood = new Float64Array([0, 1, 0, 0]);
  /** The drum has the ranks. No chant and no drum loop beside it. */
  beating = false;
  private readonly scene: Scene;
  x = 0; y = 0; z = 0; private wide = 0;
  private drum = -1; private drumX = 0; private drumY = 0; private drumZ = 0; private drumAt = -1; private silent = false;
  private done = -1; private phrase = ''; private last = ''; private grown = 0; private wall = 0; private wallX = 0; private wallY = 0; private wallZ = 0; private ranks = 0;
  private surgeAt = 0; private lateUntil = 0;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.size = this.grown = this.surgeAt = this.wall = this.ranks = this.lateUntil = 0; this.mood.set([0, 1, 0, 0]); this.drum = this.drumAt = this.done = -1; this.beating = false; this.phrase = this.last = ''; }

  /** The shield wall has the step. */
  get walks() { return this.wall >= 5; }
  /** Ten times a second, after mass.ts. */
  survey(s: SoldierView) {
    const { mixer, mass, fight, ctx, solo } = this.scene, e = mixer.ear, now = mixer.now;
    let n = 0, all = 0, sx = 0, sy = 0, sz = 0, flee = 0, loud = 0, still = 0, drum = -1, best = 150 * 150, wall = 0, wx = 0, wy = 0, wz = 0, vows = 0;
    for (let i = 0; i < s.count; i++) {
      const anim = s.anim[i], unit = s.unit[i], pose = s.pose?.[i] ?? 0;
      if (anim === A.death || unit === DOG || s.engine?.[i] || pose === 6) continue;
      const dx = s.x[i] - e.x, dz = s.z[i] - e.z, d2 = dx * dx + dz * dz;
      if (d2 > REACH * REACH) continue;
      if (unit === DRUMMER && d2 < best && anim !== A.flee && anim !== A.knockdown && Math.abs(s.y[i] - e.y) < 25) { best = d2; drum = i; }
      if (anim === A.shieldWall && d2 < 900) { wall++; wx += s.x[i]; wy += s.y[i]; wz += s.z[i]; }
      if (d2 < FROM * FROM) continue;
      const k = clamp((Math.sqrt(d2) - FROM) / (WHOLE - FROM)), w = k * k * (3 - 2 * k);
      if (LANTERN[(s.look[i] >> 10) & 15]) { vows += w; continue; }
      n += w; all++; sx += s.x[i] * w; sy += s.y[i] * w; sz += s.z[i] * w;
      if (anim === A.flee || pose === 7) flee += w;
      else if (anim === A.cheer || anim === A.run || anim === A.mountedCharge || anim === A.attackHigh || anim === A.attackLow || anim === A.thrust) loud += w;
      else if (anim === A.idle || anim === A.kneel) still += w;
    }
    this.size = n; this.ranks = n + mass.size;
    this.wall = wall; if (wall) { this.wallX = wx / wall; this.wallY = wy / wall; this.wallZ = wz / wall; }
    if (all >= MANY && n > 6) {
      const far = this.x === 0 && this.z === 0 ? 1 : 0.15;
      this.x += (sx / n - this.x) * far; this.y += (sy / n + 1.5 - this.y) * far; this.z += (sz / n - this.z) * far;
      const d = Math.hypot(this.x - e.x, this.z - e.z) || 1;
      // The men in the far rows hear the shot later than those in front, and fall silent later.
      const held = mass.held(d / 343), panic = held ? 0 : clamp((flee / n - 0.12) / 0.35), roar = held ? 0 : clamp(1.25 * (loud / n) + 0.3 * fight.heat + 0.35 * mass.heat - 0.08) * (1 - panic);
      const hush = held ? 1 : clamp((still / n - 0.9) * 10) * 0.55 * (1 - roar) * (1 - panic), want = [hush, Math.max(0, 1 - hush - roar - panic), roar, panic], was = this.mood[2];
      for (let k = 0; k < 4; k++) { const w = want[k], m = this.mood[k]; this.mood[k] = m + (w - m) * (held ? 0.5 : w > m ? 0.11 : 0.05); }
      if (was < 0.42 && this.mood[2] >= 0.42) this.surge(now, this.x, this.y, this.z, n);
      this.wide += (clamp(n / 260) * 26 - this.wide) * 0.1;
      const db = 3 * Math.log2(Math.max(8, n) / 100), px = (this.z - e.z) / d * this.wide, pz = -(this.x - e.x) / d * this.wide, one = ctx.tier === 'low';
      for (let k = 0; k < 4; k++) {
        const m = this.mood[k];
        if (m < 0.04) continue;
        if (one) { mixer.hold(KEYS[k][0], MOODS[k], this.x, this.y, this.z, db + mix(m) + solo.swell(k), OPEN); continue; }
        mixer.hold(KEYS[k][0], MOODS[k], this.x + px, this.y, this.z + pz, db - 3 + mix(m) + solo.swell(k), OPEN, 0.985); mixer.hold(KEYS[k][1], MOODS[k], this.x - px, this.y, this.z - pz, db - 3 + mix(m) + solo.swell(k + 4), OPEN, 1.02);
      }
    } else { this.x = this.z = 0; this.size = 0; }

    // Somebody silenced the drum when it was there a moment ago. down() says whether it was a shot that did it.
    this.drum = drum;
    if (drum >= 0) { this.drumX = s.x[drum]; this.drumY = s.y[drum] + 1.1; this.drumZ = s.z[drum]; this.drumAt = now; this.silent = LANTERN[(s.look[drum] >> 10) & 15]; }
    this.beating = drum >= 0 && !this.silent && this.ranks + vows >= 24;
    if (!this.beating && !(wall >= 5)) this.grown = 0;
  }

  /** The whole field stands up. Once, and then not again for a while. */
  private surge(now: number, x: number, y: number, z: number, n: number) {
    if (now < this.surgeAt) return;
    this.surgeAt = now + 16;
    this.scene.mixer.play('mass.surge', x, y, z, 3 * Math.log2(Math.max(20, n) / 100), OPEN);
  }
  /** For the front rows, which have no tide of their own. */
  rise(n: number, x: number, y: number, z: number) { this.surge(this.scene.mixer.now, x, y, z, n); }

  /** The drummer is dead. The last stroke tumbles, some shout "Ho!" anyway, and then nobody does anything. */
  down(x: number, y: number, z: number) {
    const { mixer, mass } = this.scene;
    if (!this.beating || (x - this.drumX) ** 2 + (z - this.drumZ) ** 2 > 16) return;
    mixer.cut('drum.', 0.03); mixer.cut('mass.ho', 0.05);
    mixer.play('drum.falls', x, y + 0.8, z, 0, OPEN);
    this.beating = false; this.grown = 0; this.lateUntil = mixer.now + 3;
    mass.still(2.2, 0.6);
  }

  /** Every frame: the next stroke is said a little ahead, for the exact sample of its tick. */
  beat() {
    const { mixer, mass, ctx, fight } = this.scene, tick = ctx.snapshot?.tick ?? 0, now = mixer.now, walks = this.wall >= 5;
    if ((!this.beating && !walks) || now < this.lateUntil) return;
    const at = tick + ctx.alpha - 1, next = Math.ceil(at / BEAT), wait = (next * BEAT - at) / 30;
    if (next === this.done || wait > 0.16) return;
    this.done = next;
    const pressing = mass.heat > 0.55 || this.mood[2] > 0.5, i = next & 7, held = mass.held(0);
    if (!i || !this.phrase) {
      const from = pressing ? PRESSING : PHRASES; let p = this.last;
      // Never the same phrase twice in a row.
      while (p === this.last) p = from[Math.floor(Math.random() * from.length)];
      this.phrase = this.last = p;
    }
    const c = this.phrase[i];
    if (walks) mixer.play('wall.step', this.wallX, this.wallY + 0.4, this.wallZ, Math.min(4, this.wall / 5 - 2), OPEN, 1, wait);
    if (this.beating) {
      mixer.play(c === 'x' ? 'drum.stroke.weak' : 'drum.stroke.strong', this.drumX, this.drumY, this.drumZ, held ? -4 : 0, OPEN, 1, wait);
      // Under fire the drummer hurries: a soft stroke between the hard ones.
      if (pressing && c !== 'x') mixer.play('drum.stroke.weak', this.drumX, this.drumY, this.drumZ, -3, OPEN, 1.03, wait + BEAT / 60);
    }
    if (held) { this.grown = 0; return; }
    const calls = this.beating ? c === 'H' : c === 'H' && i % 4 === 0;
    if (!calls || mass.broken || this.mood[3] > 0.4 || (this.silent && this.beating)) return;
    // Few begin it. After four calls it is all of them, and that is when it gets frightening. A fight thins it out again.
    this.grown = Math.min(1, this.grown + 0.25);
    const db = 20 * Math.log10(0.3 + 0.7 * this.grown) - 5 * fight.heat;
    if (mass.active || walks) {
      const x = mass.active ? mass.x : this.wallX, y = mass.active ? mass.y : this.wallY, z = mass.active ? mass.z : this.wallZ, n = mass.active ? mass.size : this.wall * 2;
      mixer.play('mass.ho.near', x, y + 1.5, z, db + 3 * Math.log2(Math.max(12, n) / 60), OPEN, 1, wait);
    }
    // The rows behind are a street further away, and you hear the street.
    if (this.size > 15) mixer.play('mass.ho.far', this.x, this.y, this.z, db + 3 * Math.log2(this.size / 100), OPEN, 1, wait + 0.03 + Math.max(0, travel(FROM)));
  }
}

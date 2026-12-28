import { ANIMS, UNITS } from '../../shared/constants.ts';
import { HOUSES } from '../../shared/look.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { OPEN } from './mixer.ts';

const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const NAMES = ['pilgrims', 'boar', 'orsola', 'guild', 'lantern', 'household'] as const, ORDER: Record<string, number> = { pilgrims: 0, redBoar: 1, orsola: 2, guild: 3, lantern: 4, household: 5 };
const CONTINGENT = HOUSES.map((h) => ORDER[h.contingent]), DOG = UNITS.indexOf('dog'), HORSE = UNITS.indexOf('cavalry');
/** Fewer than this is a group, and host.ts gives a group its voice. */
const MANY = 24, REACH = 62;
const SPOTS = [0, 1, 2], WAIT = ['mass:w0', 'mass:w1', 'mass:w2'], STIR = ['mass:s0', 'mass:s1', 'mass:s2'], RAGE = ['mass:r0', 'mass:r1', 'mass:r2'], GEAR = ['mass:g0', 'mass:g1', 'mass:g2'];
const GROUND: Record<string, string> = { 'foot.concrete': 'hard', 'foot.tile': 'hard', 'foot.metal': 'hard', 'foot.wood': 'boards', 'foot.carpet': 'boards', 'foot.wet': 'wet', 'foot.mud': 'wet', 'foot.water': 'wet', 'foot.snow': 'snow' };
const mix = (k: number) => 10 * Math.log10(Math.max(1e-4, Math.min(1, k)));

/**
 * The host in front of the player: sixty to three hundred men who do not queue up to be shot. Single voices in the first
 * rank, a body of sound behind them that is as wide as they stand, and under it cloth, mail and feet on whatever they stand on.
 *
 * They wait, and after a while they find a rhythm, each contingent its own. When a man falls it breaks off in the middle of
 * the word, a groan runs through them, and it takes them a while to begin again.
 */
export class Mass {
  /** Men in it, 0 when there is no mass. */
  size = 0;
  /** 0 they wait, 1 they roar. */
  heat = 0;
  /** 0 to 1 while they chant. */
  chanting = 0;
  /** In a rout. */
  broken = false;
  private readonly scene: Scene;
  /** Left, middle and right of the mass: position, men, and how long ago somebody stood there. */
  private readonly px = new Float64Array(3); private readonly py = new Float64Array(3); private readonly pz = new Float64Array(3); private readonly pn = new Float64Array(3);
  private readonly sx = new Float64Array(3); private readonly sy = new Float64Array(3); private readonly sz = new Float64Array(3); private readonly sn = new Float64Array(3);
  private readonly tribe = new Float64Array(6);
  private readonly lastAnim = new Uint8Array(65536);
  private lead = 0; private ground = 'hard'; private vote = 0;
  private calmSince = 0; private hushFrom = 0; private hushUntil = 0; private groanAt = 0; private weary = 0; private fallen = 0; private fellAt = -1; private fx = 0; private fy = 0; private fz = 0;
  private chantUntil = 0; private chantAgain = 0;
  private shotAt = -99; private breakAt = 0; private routUntil = 0; private talkAt = 0; private shoutAt = 0; x = 0; y = 0; z = 0; private angle = 0; private spread = 0.4;

  constructor(scene: Scene) { this.scene = scene; }
  get active() { return this.size > 0; }
  reset() { this.chantUntil = this.chantAgain = 0; this.size = this.heat = this.chanting = this.weary = this.fallen = 0; this.broken = false; this.shotAt = -99; this.calmSince = this.hushFrom = this.hushUntil = this.groanAt = this.breakAt = this.routUntil = this.talkAt = this.shoutAt = 0; this.sn.fill(0); this.lastAnim.fill(0); }

  /** They stop, all of them, and draw breath. `depth` 0 to 1: how much of the breath you hear. */
  still(seconds: number, wait = 0, depth = 1) {
    const { mixer, tide } = this.scene, now = mixer.now;
    if (now + wait + seconds < this.hushUntil) return;
    this.hushFrom = now + wait; this.hushUntil = now + wait + seconds; this.chanting = 0; this.calmSince = now;
    mixer.cut('mass.chant', 0.04);
    const near = this.active, n = near ? this.size : tide.size;
    if (n > 20 && depth > 0) mixer.play('mass.still', near ? this.x : tide.x, (near ? this.y : tide.y) + 1.4, near ? this.z : tide.z, 3 * Math.log2(n / 60) + 20 * Math.log10(depth), OPEN, 1, wait);
  }
  /** Whether they are silent where sound takes this long to arrive. */
  held(late: number) { const t = this.scene.mixer.now - late; return t >= this.hushFrom && t < this.hushUntil; }
  /** A shot or a blast. Nobody chants through that for long. */
  startle(size: number) {
    const { now } = this.scene.mixer;
    // The first shot after a quiet time. For a moment nobody believes it.
    if (now - this.shotAt > 14) this.still(0.9, 0.12, 0.7);
    this.shotAt = now;
    if (size > 0.5) this.silence(0.05);
    this.calmSince = Math.max(this.calmSince, now - 4 + size * 4);
  }
  /** One of them is down. The groan waits a moment, so a burst makes one groan and not nine. */
  fell(x: number, y: number, z: number) {
    const { now } = this.scene.mixer;
    if (!this.active || (x - this.x) ** 2 + (z - this.z) ** 2 > REACH * REACH) return;
    if (!this.fallen) { this.fellAt = now; this.fx = this.fy = this.fz = 0; }
    this.fallen++; this.fx += x; this.fy += y; this.fz += z;
    this.silence(0.035);
  }
  private silence(fade: number) {
    const { mixer } = this.scene;
    this.calmSince = mixer.now;
    if (this.chanting <= 0) return;
    // The word stays unfinished. For most of a second there is only gear and breath.
    mixer.cut('mass.chant', fade);
    if (this.chanting > 0.35) { this.hushFrom = mixer.now; this.hushUntil = Math.max(this.hushUntil, mixer.now + 0.9); }
    this.chanting = 0;
  }

  /** Ten times a second, from the army survey. */
  survey(s: SoldierView) {
    const { mixer, fight } = this.scene, e = mixer.ear, now = mixer.now;
    this.px.fill(0); this.py.fill(0); this.pz.fill(0); this.pn.fill(0); this.tribe.fill(0);
    let n = 0, shout = 0, come = 0, step = 0, flee = 0, rx = 0, ry = 0, rz = 0, cos = 0, sin = 0, near = 0, wide = 0, close = -1, seen = 0, crier = -1, criers = 0;
    for (let i = 0; i < s.count; i++) {
      const anim = s.anim[i], unit = s.unit[i], pose = s.pose?.[i] ?? 0;
      if (anim === A.death || s.engine?.[i] || unit === DOG || (pose && pose !== 3 && pose !== 7)) continue;
      const x = s.x[i], z = s.z[i], dx = x - e.x, dz = z - e.z, d2 = dx * dx + dz * dz;
      if (d2 > REACH * REACH || Math.abs(s.y[i] - e.y) > 14) continue;
      if (anim === A.flee || pose === 7) { flee++; rx += x; ry += s.y[i]; rz += z; continue; }
      const id = s.id[i], before = this.lastAnim[id], d = Math.sqrt(d2) || 1, a = Math.atan2(dx, dz);
      this.lastAnim[id] = anim;
      n++; near += d; cos += dz / d; sin += dx / d;
      this.tribe[CONTINGENT[(s.look[i] >> 10) & 15]]++;
      if (anim === A.cheer) { shout++; if (before !== A.cheer && d < 34 && Math.random() * ++criers < 1) crier = i; }
      if (anim === A.run || anim === A.attackHigh || anim === A.thrust) come++;
      if (anim === A.walk || anim === A.run) step++;
      // Which part of the mass he stands in, seen from the player.
      let off = a - this.angle; off = Math.atan2(Math.sin(off), Math.cos(off)); wide += off * off;
      const k = off < -this.spread * 0.45 ? 0 : off > this.spread * 0.45 ? 2 : 1;
      this.px[k] += x; this.py[k] += s.y[i]; this.pz[k] += z; this.pn[k]++;
      if (d < 23 && unit !== HORSE && Math.random() * ++seen < 1) close = i;
    }
    this.rout(n, flee, rx, ry, rz, now);
    if (n < (this.active ? MANY * 0.7 : MANY)) { this.size = 0; this.chanting = 0; this.fallen = 0; return; }
    if (!this.active) { this.calmSince = now; this.sn.fill(0); }
    this.size = n;
    this.angle = Math.atan2(sin, cos); this.spread += (Math.max(0.25, Math.min(1.3, Math.sqrt(wide / n))) - this.spread) * 0.2;
    this.x = this.y = this.z = 0;
    for (const k of SPOTS) {
      const m = this.pn[k];
      if (m) {
        const g = this.sn[k] ? 0.18 : 1;
        this.sx[k] += (this.px[k] / m - this.sx[k]) * g; this.sy[k] += (this.py[k] / m + 1.4 - this.sy[k]) * g; this.sz[k] += (this.pz[k] / m - this.sz[k]) * g;
      }
      this.sn[k] += (m - this.sn[k]) * 0.15;
      this.x += this.px[k] / n; this.y += this.py[k] / n; this.z += this.pz[k] / n;
    }
    for (let c = 0; c < 6; c++) if (this.tribe[c] > this.tribe[this.lead] * 1.2) this.lead = c;

    // How roused they are: what they do, how near they dare to stand, and what has just been fired at them.
    const lean = Math.max(0, Math.min(1, (19 - near / n) / 8)), want = Math.min(1, 0.08 + 1.5 * (shout / n) + 0.9 * (come / n) + 0.4 * fight.heat + 0.25 * lean);
    const was = this.heat;
    this.heat += (want - this.heat) * (want > this.heat ? 0.12 : 0.04);
    if (was < 0.6 && this.heat >= 0.6 && come / n > 0.25) this.scene.tide.rise(n, this.x, this.y + 1.4, this.z);
    if (fight.heat > 0.3 || come / n > 0.4) this.calmSince = Math.max(this.calmSince, now - 3);
    this.fall(now);
    this.sound(now, step / n);
    this.speak(s, close, crier, now);
    const i = close >= 0 ? close : 0, foot = GROUND[this.scene.ground(s.x[i], s.y[i], s.z[i])] ?? 'soft';
    this.vote = foot === this.ground ? 0 : this.vote + 1;
    if (this.vote > 6) { this.ground = foot; this.vote = 0; }
  }

  private sound(now: number, moving: number) {
    const { mixer, solo } = this.scene, low = this.scene.ctx.tier === 'low', h = this.heat, silent = this.lead === 4, hush = this.held(0) ? -13 : 0;
    const wait = Math.max(0.12, 1 - h * 1.5), stir = h < 0.5 ? h * 2 : 2 - h * 2, rage = Math.max(0, h * 2 - 1);
    for (const k of SPOTS) {
      if (low && k === 1 && this.sn[0] > 6 && this.sn[2] > 6) continue;
      if (this.sn[k] < 3) continue;
      const db = 3.2 * Math.log2(this.sn[k] / 25) + hush, wave = solo.swell(k + 8), x = this.sx[k], y = this.sy[k], z = this.sz[k];
      if (!silent) {
        mixer.hold(WAIT[k], 'mass.wait', x, y, z, db + mix(wait) - 8 * this.chanting + wave, OPEN, 0.97 + k * 0.03);
        if (stir > 0.05) mixer.hold(STIR[k], 'mass.stir', x, y, z, db + mix(stir) - 9 * this.chanting + wave, OPEN, 1.03 - k * 0.03);
        if (rage > 0.05) mixer.hold(RAGE[k], 'mass.rage', x, y, z, db + mix(rage) + wave, OPEN, 0.98 + k * 0.02);
      }
      if (k !== 1) mixer.hold(GEAR[k], 'mass.gear', x, y - 0.4, z, db - hush * 0.6 + mix(0.35 + moving) + solo.swell(k + 11) * 0.6, OPEN, 1.02 - k * 0.02);
    }
    const n = 3 * Math.log2(this.size / 60);
    mixer.hold('mass:feet', `mass.feet.${this.ground}`, this.x, this.y, this.z, n + mix(0.12 + moving * 1.2) + solo.swell(14) * 0.5, OPEN);
    // Eight seconds without a dead man, and somebody begins.
    // One phrase, then breath and scattered movement. No continuous chant under a conversation.
    const quiet = !this.scene.cues.speaks && now >= this.scene.friends.until;
    const ready = quiet && this.size > 28 && !this.broken && !this.scene.tide.beating && now - this.calmSince > 8 && now > this.hushUntil;
    if (ready && now >= this.chantAgain) {
      this.chantUntil = now + 5 + Math.random() * 3;
      this.chantAgain = this.chantUntil + 9 + Math.random() * 12;
    }
    this.chanting = ready && now < this.chantUntil ? Math.min(0.78, this.chanting + 0.025) : Math.max(0, this.chanting - 0.06);
    if (this.chanting > 0) mixer.hold('mass:chant', `mass.chant.${NAMES[this.lead]}`, this.x, this.y + 1.4, this.z, n + (this.chanting < 1 ? 20 * Math.log10(0.12 + 0.88 * this.chanting) : 0), OPEN);
  }

  private fall(now: number) {
    this.weary = Math.max(0, this.weary - 0.012);
    if (!this.fallen || now - this.fellAt < 0.16) return;
    const { mixer } = this.scene, m = this.fallen, x = this.fx / m, y = this.fy / m, z = this.fz / m;
    this.fallen = 0;
    if (now < this.groanAt) return;
    // They get used to it. The first death of a fight is the loudest.
    mixer.play('mass.groan', x + (this.x - x) * 0.55, y + 1.4, z + (this.z - z) * 0.55, 3 * Math.log2(this.size / 60) + Math.min(4, m) - this.weary * 9, OPEN);
    this.weary = Math.min(1, this.weary + 0.3);
    this.groanAt = now + 1.6 + this.weary * 5;
  }

  private rout(n: number, flee: number, x: number, y: number, z: number, now: number) {
    const { mixer } = this.scene;
    if (flee > 9 && flee > (n + flee) * 0.4) {
      if (!this.broken && now > this.breakAt) {
        this.breakAt = now + 14;
        mixer.cut('mass.chant', 0.05);
        mixer.play('mass.break', x / flee, y / flee + 1.4, z / flee, 3 * Math.log2(flee / 40), OPEN);
      }
      this.broken = true; this.routUntil = now + 2.5; this.chanting = 0;
    } else if (now > this.routUntil) this.broken = false;
    if (flee > 7) mixer.hold('mass:flee', 'mass.flee', x / flee, y / flee + 1, z / flee, 3 * Math.log2(flee / 35), OPEN);
  }

  // An individual voice follows the same walls as the shield beside it. Only whole crowds use the building shell.
  /** The faces you can see. A man who raises his arm shouts in that moment. The others mutter to each other. */
  private speak(s: SoldierView, close: number, crier: number, now: number) {
    const { mixer, voices } = this.scene;
    if (this.scene.cues.speaks || now < this.scene.friends.until) return;
    if (crier >= 0 && now > this.shoutAt) {
      const c = CONTINGENT[(s.look[crier] >> 10) & 15], who = NAMES[c];
      this.shoutAt = now + 0.7 + Math.random() * 1.1 + this.chanting * 1.5;
      const id = c === 4 ? null : voices.pick(Math.random() < 0.55 ? `${who}.taunt` : Math.random() < 0.6 ? 'any.cry' : `${who}.rally`) ?? voices.pick('any.cry');
      if (id) mixer.play(id, s.x[crier], s.y[crier] + 1.6, s.z[crier], 1);
    }
    if (close >= 0 && now > this.talkAt) {
      const c = CONTINGENT[(s.look[close] >> 10) & 15];
      this.talkAt = now + 1.3 + Math.random() * 2.2 + this.heat * 3;
      const id = c === 4 ? null : voices.pick(Math.random() < 0.8 ? `${NAMES[c]}.wait` : `${NAMES[c]}.pray`) ?? voices.pick(`${NAMES[c]}.wait`);
      if (id) mixer.play(id, s.x[close], s.y[close] + 1.5, s.z[close], 0);
      if (Math.random() < 0.4) mixer.play(Math.random() < 0.5 ? 'shield.clack' : 'mail.move', s.x[close], s.y[close] + 1, s.z[close], 1);
    }
  }
}

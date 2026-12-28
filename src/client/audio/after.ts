import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { Scene } from './engine.ts';
import { BARE, FLAT, NOW, OPEN } from './mixer.ts';

const DEATH = ANIMS.indexOf('death'), MUTE = new Set([UNITS.indexOf('dog'), UNITS.indexOf('lantern')]);
/** Seconds until one hears as before. */
export const OPENS = 6;
/** Seconds without any bird after something enormous: at least, and at most. And after the last blow of a fight. */
export const SILENT = [60, 90] as const, FOUGHT = 45;
const PIECES = ['fall.stone', 'fall.brick', 'fall.plaster', 'fall.wood', 'fall.metal', 'fall.glass'], BEAMS = ['heave.creak.stone', 'heave.creak.wood', 'heave.creak.metal'];

/** The roar itself, then nearly nothing for so many seconds: at least, and at most. In a fight it is a held breath. */
export const ROAR = 2.6, NOTHING = [4.6, 6] as const, BREATH = 2;
/** No alarm before this. */
export const ALARM = 20;

/**
 * After a building, a tower or a wave. The roar, and then nothing: the ears ring, the heart goes, a little dust runs down. Several seconds
 * of that, because it is the silence that frightens. Then ONE thing, far away: somebody is alive in there. Only after that, one by one and
 * never two together, what still falls, what gives way, somebody who coughs, somebody who calls. Much later a car far away that thinks
 * it is being stolen, until its battery has had enough. And no bird, for a long time.
 */
export class Aftermath {
  private readonly scene: Scene;
  private at = -999; private x = 0; private y = 0; private z = 0; private size = 0; private hit = -999; private shut = 0; private birdsAt = 0;
  /** When the silence begins and ends. */
  private from = -999; private until = -999; private deep = 0.04;
  private piece = 0; private next = 0; private turn = 0; private first = false; private dust = false; private trickled = false; private dies = 0; private alarm = 0; private rings = 0; private side = 1;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.at = this.hit = this.from = this.until = -999; this.shut = this.size = 0; this.scene.mixer.still = 1; this.birdsAt = this.scene.mixer.now + 15; }

  /** Something enormous has happened here. `size` 0 to 1. More of the same within a short time adds, and does not begin again. `over`: false while worse is still to come. */
  big(x: number, y: number, z: number, size = 1, over = true) {
    const { mixer, host, music } = this.scene, now = mixer.now, d = mixer.distance(x, y, z), again = now - this.at < 20, r = Math.random;
    this.birdsAt = Math.max(this.birdsAt, now + SILENT[0] + r() * (SILENT[1] - SILENT[0]));
    if (again && size < this.size * 0.8) return;
    // None of it may still be decoding when its one moment comes.
    if (!again) void this.scene.bank.prepare(['rubble.trickle', 'cough.dust', 'alarm.car', 'heart', ...PIECES, ...BEAMS]);
    mixer.still = 1; this.at = now; this.x = x; this.y = y; this.z = z; this.size = size;
    const hard = size * Math.max(0, Math.min(1, (75 - d) / 55));
    // The second one within a few seconds meets ears that are shut already.
    if (hard > 0.15 && now - this.hit > (again ? 5 : 2)) { this.hit = now; this.shut = hard * (again ? 0.6 : 1); mixer.play('ring.after', 0, 0, 0, 20 * Math.log10(this.shut) + 2, FLAT, 1, 0.12); }
    if (hard <= 0.15) { this.from = this.until = now + ROAR; if (!again) this.plan(now + ROAR); return; }
    const fight = !over || host.peace < 4;
    this.from = now + ROAR * (0.7 + 0.3 * size); this.until = this.from + (fight ? BREATH : NOTHING[0] + r() * (NOTHING[1] - NOTHING[0])); this.deep = fight ? 0.2 : 0.035;
    if (over) music.hush(this.until - now + (fight ? 0.3 : 3), 0.3, 'impact');
    this.plan(this.until);
  }
  private plan(end: number) { const r = Math.random; this.first = this.dust = this.trickled = false; this.dies = 0; this.piece = end + 2.5 + r() * 2; this.next = end; this.turn = Math.floor(r() * 3); this.alarm = this.at + ALARM + r() * 6; this.rings = 2 + Math.floor(r() * 2); this.side = r() < 0.5 ? -1 : 1; }

  /** 1 normally. Right after it far less, and open again after six seconds, first quickly and then slowly. */
  get hearing() {
    const t = (this.scene.mixer.now - this.hit) / OPENS; if (t < 0 || t >= 1 || !this.shut) return 1;
    return 1 - this.shut * 0.7 * (1 - t) ** 1.25;
  }
  /** Nearly nothing is heard now. */
  get silent() { const { now } = this.scene.mixer; return now >= this.from && now < this.until; }
  /** Decibels of one's own heart, and how fast it goes. It is loudest in the silence, and calms down after it. */
  get heart(): readonly [db: number, rate: number] {
    const { now } = this.scene.mixer; if (now < this.from || now > this.until + 5 || !this.shut) return [-Infinity, 1];
    const gone = Math.max(0, now - this.until) / 5; return [-1 - 14 * gone, 1.25 - 0.2 * gone];
  }
  /** Whether a bird would sing here now. Not after that, not in a fight or soon after one, and not beside a fire. */
  get birds() { const { mixer, host } = this.scene; return mixer.now >= this.birdsAt && host.peace > FOUGHT && !this.burning(80); }
  /** Nobody talks about soup and pay yet. */
  get stunned() { return this.scene.mixer.now - this.at < 50; }
  /** Crickets forget sooner. */
  get crickets() { return this.scene.mixer.now - this.at > 35 && this.scene.host.peace > 20; }
  private burning(reach: number) { const { ctx, mixer } = this.scene; for (const f of ctx.snapshot?.fires ?? []) if (mixer.distance(...f.position) < reach) return true; return false; }

  update(dt: number) {
    const { scene } = this, { mixer, space } = scene, now = mixer.now, t = now - this.at, r = Math.random;
    // Down within half a second when the roar is over, open again within two.
    const want = this.silent && !scene.film.clear ? this.deep : 1, slow = want < mixer.still ? 0.14 : 0.9;
    if (mixer.still !== want) { mixer.still += (want - mixer.still) * (1 - Math.exp(-dt / slow)); if (Math.abs(mixer.still - want) < 0.004) mixer.still = want; }
    if (t > 60 || scene.film.clear) return;
    if (this.silent) {
      if (!this.dust && now > this.from + 0.5) { this.dust = true; mixer.cut('collapse.', 0.7); mixer.cut('rubble.', 0.5); }
      // One handful of dust, somewhere to the side, in the middle of it.
      if (!this.trickled && now > this.from + (this.until - this.from) * 0.55) { this.trickled = true; mixer.play('rubble.trickle', mixer.ear.x + 6 * this.side, mixer.ear.y - 1, mixer.ear.z + 3, -8, BARE | OPEN); }
      return;
    }
    if (now < this.until || mixer.distance(this.x, this.y, this.z) > 130) return;
    const past = now - this.until, left = Math.max(0, 1 - past / 40);
    if (past < 24) mixer.hold('after', 'after.air', this.x, this.y, this.z, 5 * left - 6 - 8 * Math.max(0, 1 - past / 4), OPEN);
    // Somebody is alive. Once, far off, and then nobody for a while.
    if (!this.first) { this.first = true; this.voice(true); this.next = now + 5 + r() * 3; return; }
    if (now > this.piece) {
      const n = 1 + Math.floor(r() * 2.4 * left), a = r() * 6.283, far = 2 + r() * 9;
      for (let k = 0, w = 0; k < n; k++, w += 0.07 + r() * 0.24) mixer.play(PIECES[Math.floor(r() ** 1.6 * PIECES.length)], this.x + Math.cos(a) * far + r(), this.y, this.z + Math.sin(a) * far + r(), 1 - k * 2, 0, 0.85 + r() * 0.3, w);
      this.piece = now + 1.6 + (0.5 + r()) * (1.5 + past * 0.12);
    }
    if (now > this.next && past < 45) {
      // One at a time: somebody who coughs, something that gives way, somebody who calls.
      this.next = now + 4 + r() * 4 + past * 0.06; const kind = this.turn++ % 3;
      if (kind === 0) { const p = this.somebody(28); if (p) mixer.play('cough.dust', p[0], p[1] + 1.3, p[2], 0, 0, 0.94 + r() * 0.12); }
      else if (kind === 1) mixer.play(BEAMS[Math.floor(r() * 3)], this.x + (r() - 0.5) * 10, this.y + 2 + r() * 4, this.z + (r() - 0.5) * 10, -6 - 5 * (1 - left), OPEN, 0.85 + r() * 0.2);
      else this.voice(false);
    }
    if (this.rings && now > this.alarm && space.indoors < 0.5 && !/^(05|12)/.test(scene.mission)) {
      const last = --this.rings === 0; this.alarm = now + 4.4 + r() * 1.2;
      mixer.play('alarm.car', this.x + 85 * this.side, this.y + 1, this.z + 30, last ? -5 : -1, OPEN | NOW, last ? 0.9 : 1);
      if (last) this.dies = now + 0.9;
    }
    if (this.dies && now > this.dies) { this.dies = 0; mixer.cut('alarm.car', 0.35); }
  }
  /** A living voice out of it. The first one comes from behind the heap, whether one sees anybody there or not. */
  private voice(far: boolean) {
    const { mixer, voices } = this.scene, id = voices.pick(far || Math.random() < 0.6 ? 'any.pain' : 'any.cry'); if (!id) return;
    const e = mixer.ear, dx = this.x - e.x, dz = this.z - e.z, d = Math.hypot(dx, dz) || 1;
    if (far) { const at = Math.max(26, d + 9) / d; mixer.play(id, e.x + dx * at + 6 * this.side, this.y + 0.6, e.z + dz * at, 2, OPEN | BARE, 0.93); return; }
    const p = this.somebody(45); if (p) mixer.play(id, p[0], p[1] + 1.4, p[2], 0, 0, 0.96);
  }
  /** Anybody near the place who could cough or call: a soldier who has got away with it, or a friend. */
  private somebody(reach: number): readonly number[] | null {
    const { ctx, me } = this.scene, s = ctx.snapshot?.soldiers; let seen = 0, x = 0, y = 0, z = 0;
    for (let i = 0; i < (s?.count ?? 0); i++) { if (s!.anim[i] === DEATH || MUTE.has(s!.unit[i])) continue; const q = Math.hypot(s!.x[i] - this.x, s!.z[i] - this.z); if (q < reach && Math.random() * ++seen < 1) { x = s!.x[i]; y = s!.y[i]; z = s!.z[i]; } }
    for (const p of ctx.snapshot?.players ?? []) if (p.id !== me && p.health > 0 && Math.hypot(p.position[0] - this.x, p.position[2] - this.z) < reach + 10 && Math.random() * ++seen < 1) [x, y, z] = p.position;
    return seen ? [x, y, z] : null;
  }
}

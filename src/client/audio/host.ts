import { ANIMS, UNITS } from '../../shared/constants.ts';
import { BOSSES, HOUSES } from '../../shared/look.ts';
import type { SoldierView, UnitId } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { OPEN, URGENT } from './mixer.ts';

const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const U = Object.fromEntries(UNITS.map((u, i) => [u, i])) as Record<UnitId, number>;
/** Sound names of the contingents, in the order of CONTINGENTS. */
export const NAMES = ['pilgrims', 'boar', 'orsola', 'guild', 'lantern', 'household'] as const;
type Name = (typeof NAMES)[number];
const SOUND_OF: Record<string, number> = { pilgrims: 0, redBoar: 1, orsola: 2, guild: 3, lantern: 4, household: 5 };
export const CONTINGENT = HOUSES.map((h) => SOUND_OF[h.contingent]);
export const MOVE_FEW = NAMES.map((n) => `move.${n}.few`), MOVE_MANY = NAMES.map((n) => `move.${n}.many`), DRUM = NAMES.map((n) => `drum.${n}`), HORN = NAMES.map((n) => (n === 'lantern' ? 'warn.lantern' : `horn.${n}`));
const KEY_MOVE = NAMES.map((n) => `move:${n}`), KEY_DRUM = NAMES.map((n) => `drum:${n}`);

/** Units you should know about before you see them: sound, seconds between calls, reach in metres, only while moving. */
const TELLS: [unit: UnitId, id: string, every: number, reach: number, moving: boolean][] = [
  ['siphoneer', 'warn.siphoneer', 2.1, 32, false], ['porter', 'warn.porter', 0.82, 30, true], ['censer', 'warn.censer', 1.9, 30, false], ['hookman', 'warn.hookman', 3.1, 24, true],
  ['netter', 'warn.netter', 2.6, 22, false], ['sapper', 'warn.sapper', 3.4, 26, false], ['lantern', 'warn.lantern', 3.6, 15, false], ['surgeon', 'warn.surgeon', 5.5, 18, false],
  ['looter', 'warn.looter', 4.2, 18, true], ['falconer', 'warn.falconer', 6.5, 48, false], ['pavise', 'warn.pavise', 5.5, 26, true], ['climber', 'warn.climber', 2.4, 26, false],
  ['duelist', 'warn.duelist', 5, 22, false], ['firePot', 'warn.firePot', 3.6, 24, false],
];
const TELL_OF = new Int8Array(UNITS.length).fill(-1);
TELLS.forEach(([unit], i) => { TELL_OF[U[unit]] = i; });
const BOSS_SOUND: Record<string, string> = { quartermaster: 'boss.quartermaster', champion: 'boss.champion', herald: 'boss.herald', archivist: 'boss.archivist', king: 'boss.king' };
const NEAR = 6;

/** Reads the army ten times a second and keeps its noise going: feet, drums, horses, crowds and warnings. */
export class Host {
  /** Soldiers who mean harm within 45 m, weighted by distance. The score listens to these. */
  threat = 0;
  /** All who fight within 140 m. */
  strength = 0;
  fleeing = 0;
  boss: string | null = null;
  bossDistance = Infinity;
  private readonly scene: Scene;
  private wait = 0;
  private readonly weight = new Float64Array(6);
  private readonly cx = new Float64Array(6); private readonly cy = new Float64Array(6); private readonly cz = new Float64Array(6);
  private readonly count = new Uint16Array(6);
  private lantern = -1;
  private lanternDistance = Infinity;
  private readonly tellAt = new Float64Array(TELLS.length);
  private readonly tellBest = new Float64Array(TELLS.length); private readonly tellWho = new Int32Array(TELLS.length);
  private readonly drumBest = new Float64Array(6); private readonly drumWho = new Int32Array(6);
  private readonly nearD = new Float64Array(NEAR); private readonly nearWho = new Int32Array(NEAR);
  private readonly horseD = new Float64Array(3); private readonly horseWho = new Int32Array(3);
  private readonly lastAnim = new Uint8Array(65536);
  private readonly stride = new Float32Array(65536);
  private readonly lastX = new Float32Array(65536); private readonly lastZ = new Float32Array(65536);
  /** Last moment anyone near fought. */
  private truce = false;
  private foughtAt = -100; private unaware = 0; private birdAt = 0;
  private bossAt = 0; private neighAt = 0; private dogAt = 0; private gaspAt = 0; private wasFighting = 0;

  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.truce = false; this.lastAnim.fill(0); this.threat = 0; this.strength = 0; this.boss = null; this.lantern = -1; this.tellAt.fill(0); this.bossAt = 0; this.birdAt = 0; this.foughtAt = -100; }

  /** Seconds since anybody near fought. */
  get peace() { return this.scene.mixer.now - this.foughtAt; }
  /** Men are near who do not know that you are there. Everybody keeps his voice down. */
  get secret() { return this.unaware > 0 && this.strength < 1 && this.threat < 0.05 && this.peace > 8; }

  update(dt: number) {
    const s = this.scene.ctx.snapshot?.soldiers;
    if (!s) return;
    this.feet(s, dt);
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.1;
    // The army is still below the boards after it lays down its weapons.
    // Keep the king's footfalls without picking battle cries from that crowd.
    const truce = this.scene.mission === '16-first-day' && (this.scene.act === 'king' || this.scene.act === 'class');
    if (truce && !this.truce) {
      this.scene.mass.reset(); this.scene.solo.reset(); this.scene.tide.reset(); this.scene.voices.quiet();
      this.threat = this.strength = this.fleeing = this.unaware = this.wasFighting = 0;
      this.boss = null;
    }
    this.truce = truce;
    if (truce) {
      const e = this.scene.mixer.ear;
      this.nearD.fill(1e9); this.nearWho.fill(-1);
      for (let i = 0; i < s.count; i++) {
        if (s.unit[i] !== U.boss || s.anim[i] === A.death) continue;
        const d = (s.x[i] - e.x) ** 2 + (s.y[i] - e.y) ** 2 + (s.z[i] - e.z) ** 2;
        if (d < 260) this.insert(this.nearD, this.nearWho, d, i);
      }
      return;
    }
    if (this.scene.film.clear) { this.threat = this.strength = this.fleeing = 0; return; }
    this.survey(s);
  }

  /** Steps of the few men close by, one at a time and on the surface they walk on. */
  private feet(s: SoldierView, dt: number) {
    const { mixer, ground } = this.scene;
    for (let k = 0; k < NEAR; k++) {
      const i = this.nearWho[k];
      if (i < 0 || i >= s.count || this.nearD[k] > 260) continue;
      const id = s.id[i], x = s.x[i], z = s.z[i], step = Math.hypot(x - this.lastX[id], z - this.lastZ[id]);
      this.lastX[id] = x; this.lastZ[id] = z;
      // Men lifted by a flood and bodies sliding on the ground are not running.
      if (step > 1.2 || step === 0 || s.anim[i] === A.death || s.anim[i] === A.knockdown) continue;
      if (this.scene.mission.startsWith('07') && (this.scene.ctx.snapshot?.flood?.crest ?? 0) > 0.4 &&
          this.scene.ground(x, s.y[i], z) === 'foot.water') continue;
      const run = step / Math.max(dt, 0.001) > 2.6, unit = s.unit[i];
      if ((this.stride[id] += step) < (run ? 1.15 : 0.72)) continue;
      this.stride[id] = 0;
      if (unit === U.cavalry || unit === U.dog || unit === U.lantern || unit === U.porter) continue;
      const y = s.y[i], c = CONTINGENT[(s.look[i] >> 10) & 15];
      mixer.play(c === 0 && (s.look[i] & 3) === 0 ? 'foot.bare' : ground(x, y, z), x, y, z, run ? 1 : -3);
      if (unit === U.knight || unit === U.boss) mixer.play('plate.move', x, y + 1, z, 1);
      else if (unit === U.manAtArms || unit === U.sergeant) mixer.play('mail.move', x, y + 1, z);
    }
  }

  private survey(s: SoldierView) {
    const { mixer, voices, ctx } = this.scene, e = mixer.ear, now = mixer.now;
    this.weight.fill(0); this.cx.fill(0); this.cy.fill(0); this.cz.fill(0); this.count.fill(0);
    this.tellBest.fill(1e9); this.tellWho.fill(-1); this.drumBest.fill(1e9); this.nearD.fill(1e9); this.nearWho.fill(-1); this.horseD.fill(1e9); this.horseWho.fill(-1);
    let threat = 0, fighting = 0, flee = 0, calm = 0, all = 0, riders = 0, silent = 0, marching = 0, hostile = 0, hx = 0, hy = 0, hz = 0, ax = 0, ay = 0, az = 0, aw = 0, watchers = 0, wx = 0, wy = 0, wz = 0, dog = -1, dogD = 900, boss = -1, bossD = 1e9;
    for (let i = 0; i < s.count; i++) {
      const anim = s.anim[i];
      if (anim === A.death || s.engine?.[i]) continue;
      const x = s.x[i], y = s.y[i], z = s.z[i], dx = x - e.x, dy = y - e.y, dz = z - e.z, d2 = dx * dx + dy * dy + dz * dz;
      const unit = s.unit[i], c = CONTINGENT[(s.look[i] >> 10) & 15], pose = s.pose?.[i] ?? 0;
      if (pose === 6) { watchers++; wx += x; wy += y; wz += z; continue; }
      const moving = anim === A.walk || anim === A.run || anim === A.flee || anim === A.mountedCharge || anim === A.carry;
      if (moving) marching++;
      if (d2 > 90000) continue;
      const w = 1 / (1 + d2 / 300);
      if (moving) { this.count[c]++; this.weight[c] += w; this.cx[c] += x * w; this.cy[c] += y * w; this.cz[c] += z * w; }
      const id = s.id[i], before = this.lastAnim[id];
      this.lastAnim[id] = anim;
      all++;
      if (d2 < 19600) {
        ax += x * w; ay += y * w; az += z * w; aw += w;
        if (anim === A.flee || pose === 7) flee++;
        // A patrol that walks is at peace. One that runs has heard you.
        else if ((pose >= 1 && pose <= 5) || (pose === 8 && (anim === A.walk || anim === A.idle))) calm++;
        else if (anim !== A.idle) {
          fighting++;
          if (anim !== A.walk && anim !== A.kneel && anim !== A.carry && anim !== A.operate && anim !== A.climb && anim !== A.mounted && anim !== A.cheer) hostile++;
          if (c === 4) silent++; threat += 1 / (1 + d2 / 500); }
        voices.consider(i, unit, c, anim, d2, s);
      }
      const tell = TELL_OF[unit];
      if (tell >= 0 && d2 < this.tellBest[tell] && (!TELLS[tell][4] || moving) && !(unit === U.climber && anim !== A.climb)) { this.tellBest[tell] = d2; this.tellWho[tell] = i; }
      if (unit === U.drummer && d2 < this.drumBest[c]) { this.drumBest[c] = d2; this.drumWho[c] = i; }
      if (unit === U.boss && d2 < bossD) { bossD = d2; boss = i; }
      if (unit === U.dog && d2 < dogD && anim !== A.idle) { dogD = d2; dog = i; }
      if (unit === U.cavalry && moving) {
        riders++; hx += x; hy += y; hz += z;
        this.insert(this.horseD, this.horseWho, d2, i);
      } else if (d2 < 260) this.insert(this.nearD, this.nearWho, d2, i);
      if (unit === U.hornblower && d2 < 14400) {
        // The breath is the last moment to stop him. The horn itself comes when the sim says he made it.
        if (anim === A.cheer && before !== A.cheer) mixer.play('warn.hornblower', x, y + 1.6, z, 5, URGENT);
        if (before === A.cheer && anim !== A.cheer && anim !== A.stagger && anim !== A.knockdown) mixer.play(HORN[c === 4 ? 5 : c], x, y + 1.6, z, 0, OPEN);
      }
      if (unit === U.siphoneer && anim === A.operate && before !== A.operate) mixer.play('siphon.fire', x, y + 1, z);
    }
    // Men who only stand or stroll make no battle. It takes a few seconds of peace before anyone talks.
    if (hostile > 1 || this.scene.fight.heat > 0.12) this.foughtAt = now;
    this.threat = threat; this.strength = fighting; this.fleeing = flee; this.unaware = calm;

    // A mass has a sound of its own. The loops below are for groups, and for armies further off.
    const { mass, tide, solo } = this.scene;
    mass.survey(s); tide.survey(s); solo.survey(s);
    for (let c = 0; c < 6; c++) {
      const n = this.count[c], w = this.weight[c];
      if (n && w > 0.02 && !(mass.active && n > 8)) {
        const db = Math.min(6, 3 * Math.log2(n) - 6);
        mixer.hold(KEY_MOVE[c], n > 9 ? MOVE_MANY[c] : MOVE_FEW[c], this.cx[c] / w, this.cy[c] / w + 0.8, this.cz[c] / w, db);
      }
      const k = this.drumWho[c];
      if (this.drumBest[c] < 1e8 && !tide.beating) mixer.hold(KEY_DRUM[c], DRUM[c], s.x[k], s.y[k] + 1, s.z[k], 0, OPEN);
    }
    // Only marching feet make the great rumble. An army that stands is silent.
    if (marching > 60 && !mass.active && tide.mood[3] < 0.3) mixer.hold('host', 'move.host', aw ? ax / aw : e.x, e.y, aw ? az / aw : e.z - 60, Math.min(6, Math.log2(marching / 60) * 2.5), OPEN);

    // The feet of the nearest are counted one by one in ride.ts. This is the thunder of the rest.
    if (riders > this.scene.riders.count + 2) mixer.hold('charge', 'horse.charge', hx / riders, hy / riders, hz / riders, Math.min(2, riders / 8 - 4) - 5 * this.scene.riders.danger);
    if (riders && now > this.neighAt) { this.neighAt = now + 3 + Math.random() * 6; const i = this.horseWho[0]; if (i >= 0) mixer.play(Math.random() < 0.5 ? 'horse.snort' : 'horse.neigh', s.x[i], s.y[i] + 1.6, s.z[i]); }
    if (dog >= 0 && now > this.dogAt) { this.dogAt = now + 0.35 + Math.random() * 0.9; mixer.play(dogD < 30 && Math.random() < 0.5 ? 'dog.growl' : 'dog.bark', s.x[dog], s.y[dog] + 0.5, s.z[dog]); }

    for (let t = 0; t < TELLS.length; t++) {
      const [, id, every, reach] = TELLS[t], i = this.tellWho[t];
      if (i < 0 || this.tellBest[t] > reach * reach) {
        if (id === 'warn.lantern') this.lantern = -1;
        continue;
      }
      if (now < this.tellAt[t]) continue;
      if (id === 'warn.lantern') {
        const distance = Math.sqrt(this.tellBest[t]);
        if (this.lantern === s.id[i] && distance >= this.lanternDistance - 3) continue;
        this.lantern = s.id[i]; this.lanternDistance = distance;
      }
      // A man who walks up and down in peace is no clock.
      this.tellAt[t] = now + every * (this.secret ? 1.3 + Math.random() * 2.6 : 0.8 + Math.random() * 0.45);
      mixer.play(id, s.x[i], s.y[i] + 1, s.z[i], id === 'warn.lantern' ? -5 : 0, URGENT);
    }

    if (aw > 0) {
      const x = ax / aw, y = ay / aw + 1.2, z = az / aw;
      // The Lantern Brothers have taken a vow. A crowd of them is only cloth and breath.
      const loud = fighting - silent;
      if (mass.active || (tide.size > 20 && Math.hypot(x - e.x, z - e.z) > 40)) { /* mass.ts and tide.ts */ }
      else if (loud > 7) mixer.hold('crowd', loud > 170 ? 'crowd.fight.host' : loud > 34 ? 'crowd.fight.large' : 'crowd.fight.small', x, y, z, Math.min(5, 1.6 * Math.log2(loud) - 6) + solo.swell(16));
      else if (calm > 5 && !silent) mixer.hold('crowd', calm > 30 ? 'crowd.murmur.large' : 'crowd.murmur.small', x, y, z, Math.min(3, calm / 12 - 3));
      if (!mass.active && !mass.broken && flee > 8 && flee > fighting * 0.6 && this.wasFighting > 8 && now > this.gaspAt) { this.gaspAt = now + 14; mixer.play('crowd.break', x, y, z); }
      this.wasFighting = Math.max(fighting, this.wasFighting * 0.9);
    }
    if (watchers > 20 && this.scene.mission.startsWith('04')) mixer.hold('stands', 'crowd.stadium', e.x, e.y + 12, e.z - 45, Math.min(6, Math.log2(watchers / 20) * 1.4), OPEN);
    else if (watchers > 5 && fighting < 8) mixer.hold('stands', watchers > 40 ? 'crowd.murmur.large' : 'crowd.murmur.small', wx / watchers, wy / watchers + 1.2, wz / watchers, -5);

    this.bossDistance = Math.sqrt(bossD);
    this.boss = boss < 0 ? null : BOSSES[(s.look[boss] & 1023) % BOSSES.length];
    if (boss >= 0 && now > this.bossAt && bossD < 14400) {
      // Heard before seen: often while he is out of sight, seldom once you are fighting him.
      const hidden = this.scene.space.muffle(s.x[boss], s.y[boss] + 1.5, s.z[boss]) > 0;
      this.bossAt = now + (hidden ? 7 : 19) + Math.random() * 5;
      mixer.play(BOSS_SOUND[this.boss!] ?? HORN[CONTINGENT[(s.look[boss] >> 10) & 15]], s.x[boss], s.y[boss] + 1.5, s.z[boss], hidden ? 0 : -5, URGENT);
    }
    for (const bird of ctx.snapshot!.birds ?? []) if (now > this.birdAt) { this.birdAt = now + 6 + Math.random() * 4; this.tellAt[9] = Math.max(this.tellAt[9], now + 4); mixer.play('falcon.wing', ...bird.position); mixer.play('warn.falconer', ...bird.position, 0, URGENT); }
    if (mass.active) voices.quiet(); else voices.speak(s, fighting, flee, now - this.foughtAt > 6);
  }

  private insert(best: Float64Array, who: Int32Array, d: number, i: number) {
    for (let k = 0; k < best.length; k++) if (d < best[k]) {
      for (let j = best.length - 1; j > k; j--) { best[j] = best[j - 1]; who[j] = who[j - 1]; }
      best[k] = d; who[k] = i;
      return;
    }
  }
}

/** What a soldier would shout right now. Lantern Brothers keep their vow. */
export class Voices {
  private readonly scene: Scene;
  private readonly groups = new Map<string, string[]>();
  private next = 0; private painAt = 0; private fleeing = 0; private ranksAt = new Map<string, number>();
  private readonly words = new Map<string, string>();
  private readonly said = new Map<string, number>();
  private readonly picked = new Int32Array(5).fill(-1); private readonly seen = new Uint16Array(5);
  private readonly pickedC = new Uint8Array(5);

  constructor(scene: Scene) { this.scene = scene; }

  open() {
    this.groups.clear(); this.words.clear();
    for (const [id, v] of Object.entries(this.scene.bank.manifest.voice ?? {})) { // All takes of the same sentence share one rest. Wordless cries keep their own.
      if (v.text) this.words.set(id, v.text.toLowerCase().replace(/[\s.,!?…]+/g, ' ').trim());
      const g = this.groups.get(v.group); if (g) g.push(id); else this.groups.set(v.group, [id]); }
  }
  reset() { this.next = 0; this.ranksAt.clear(); this.said.clear(); this.fleeing = 0; }
  /** One recording from a group, or null when that contingent has none. */
  pick(group: string): string | null {
    const g = this.groups.get(group);
    if (!g) return null;
    // Pick the least recent sentence, starting at a random take to vary tied readings.
    const now = this.scene.mixer.now, start = Math.floor(Math.random() * g.length);
    let best = '', word = '', oldest = now - 8;
    for (let i = 0; i < g.length; i++) {
      const id = g[(start + i) % g.length], key = this.words.get(id) || id, heard = this.said.get(key);
      if (heard === undefined) { best = id; word = key; break; }
      if (heard <= oldest) { oldest = heard; best = id; word = key; }
    }
    if (!best) return null;
    this.said.set(word, now);
    return best;
  }

  /** Offered every soldier in range during a survey. Keeps one at random for each kind of shout. */
  consider(i: number, unit: number, c: number, anim: number, d2: number, s: SoldierView) {
    if (c === 4 || unit === U.dog || d2 > 6400) return;
    const pose = s.pose?.[i] ?? 0;
    const kind = anim === A.flee ? 0 : unit === U.sergeant || unit === U.bearer || unit === U.priest || unit === U.drummer ? 1 : anim === A.run || anim === A.mountedCharge || anim === A.attackHigh ? 2 : pose === 0 ? 3 : -1;
    // Slot 4: anyone close enough for a low voice to carry.
    if (d2 < 480 && pose !== 7 && anim !== A.flee && Math.random() * ++this.seen[4] < 1) { this.picked[4] = i; this.pickedC[4] = c; }
    if (kind < 0) return;
    if (Math.random() * ++this.seen[kind] < 1) { this.picked[kind] = i; this.pickedC[kind] = c; }
  }

  /** The mass does the talking. */
  quiet() { this.picked.fill(-1); this.seen.fill(0); }
  speak(s: SoldierView, fighting: number, flee: number, calm: boolean) {
    const { mixer } = this.scene;
    if (this.scene.cues.speaks || mixer.now < this.scene.friends.until) { this.quiet(); return; }
    if (calm) this.talk(s);
    else if (mixer.now >= this.next) {
      const total = fighting + flee;
      // Sixty men do not shout sixty times as often as one.
      this.next = mixer.now + (total > 60 ? 0.6 : total > 15 ? 0.85 : total > 4 ? 1.3 : 2.6) * (0.6 + Math.random());
      // Men who run save their breath after the first shouts.
      this.fleeing = flee > fighting ? this.fleeing + 1 : 0;
      if (this.fleeing > 6) this.next += 1.5 + this.fleeing * 0.15;
      const r = Math.random(), kind = flee > fighting && this.picked[0] >= 0 ? 0 : r < 0.28 && this.picked[1] >= 0 ? 1 : r < 0.8 && this.picked[2] >= 0 ? 2 : 3, i = this.picked[kind];
      if (i >= 0 && i < s.count && total > 0) {
        const who = NAMES[this.pickedC[kind]];
        this.say(kind === 0 ? [who, 'flee'] : kind === 1 ? [who, s.unit[i] === U.priest ? 'pray' : Math.random() < 0.5 ? 'order' : 'rally'] : kind === 2 ? [who, 'charge'] : [who, 'spot'], s.x[i], s.y[i] + 1.6, s.z[i]);
      }
    }
    this.picked.fill(-1); this.seen.fill(0);
  }

  /** Low voices, close by, with long gaps: soup, horses, pay, the cold. Heard only if you stand still and listen. */
  private talk(s: SoldierView) {
    const { mixer } = this.scene, i = this.picked[4], c = this.pickedC[4];
    if (mixer.now < this.next || i < 0 || i >= s.count || this.scene.after.stunned) return;
    this.next = mixer.now + 4 + Math.random() * 7;
    const who = NAMES[c], pose = s.pose?.[i] ?? 0, id = this.pick(s.unit[i] === U.priest ? `${who}.pray` : pose === 4 && Math.random() < 0.4 ? `${who}.work` : Math.random() < 0.3 && this.company(s, i, c) ? `${who}.argue` : `${who}.calm`) ?? this.pick(`${who}.calm`);
    if (id) mixer.play(id, s.x[i], s.y[i] + 1.5, s.z[i]);
  }

  /** Nobody quarrels alone: another of his own within three metres. Asked once in several seconds. */
  private company(s: SoldierView, i: number, c: number) {
    for (let k = 0; k < s.count; k++) if (k !== i && CONTINGENT[(s.look[k] >> 10) & 15] === c && s.unit[k] !== U.dog && Math.hypot(s.x[k] - s.x[i], s.z[k] - s.z[i]) < 3 && Math.abs(s.y[k] - s.y[i]) < 1.5 && s.anim[k] !== A.death) return true;
    return false;
  }

  private say([who, kind]: [Name, string], x: number, y: number, z: number, db = 0) {
    // Words are only half of it. Real men's cries, shared by all, carry the rest.
    const cry = kind === 'pain' ? Math.random() < 0.68 : kind === 'charge' ? Math.random() < 0.35 : false;
    const id = (cry ? this.pick(kind === 'pain' ? 'any.pain' : 'any.cry') : null) ?? this.pick(`${who}.${kind}`) ?? (kind === 'pain' ? this.pick('any.pain') : null);
    if (!id) return;
    const length = this.scene.mixer.play(id, x, y, z, db, 0, 1);
    if (kind !== 'pain') this.next = Math.max(this.next, this.scene.mixer.now + (length || this.scene.bank.seconds(id)) + 0.35);
  }
  order(x: number, y: number, z: number) { const id = this.pick('household.order'); if (id) this.scene.mixer.play(id, x, y, z, 2); }

  /** Somebody gives up (src/sim/mercy.ts): steel on the ground, and then he asks for his life until it is over. */
  mercy(what: string, at?: readonly number[]) {
    if (!at) return;
    const [x, y, z] = at, { mixer } = this.scene;
    if (what === 'beg' || what === 'drops') mixer.play('drop.weapon', x, y + 0.1, z, 4);
    if (!what.startsWith('pleads/')) return;
    const who = NAMES[Math.max(0, Number(what.slice(7)) - 1)] ?? 'pilgrims',
      id = this.pick(`${who}.beg`) ?? this.pick(`${who}.pray`) ?? this.pick(`${who}.pain`) ?? this.pick('any.pain');
    if (id) mixer.play(id, x, y + 1.1, z, 4, 0, 1);
    // For a moment nobody shouts over him.
    this.next = Math.max(this.next, mixer.now + 1.6);
  }
  /** What a rank does when one of them falls (src/sim/ranks.ts): the sergeant holds them in his own language, or they take a step back behind their shields. */
  ranks(what: string, at?: readonly number[]) {
    const { mixer, ctx } = this.scene, s = ctx.snapshot?.soldiers;
    // A long fight does this again and again. It is news every five seconds at most, and the shields every twelve.
    if (!at || mixer.now < (this.ranksAt.get(what) ?? 0)) return;
    const [x, y, z] = at;
    this.ranksAt.set(what, mixer.now + (what === 'shout' ? 5 : 12));
    if (what === 'back') { mixer.play('shield.clack', x, y + 1, z, -2); mixer.play('shield.clack', x, y + 1, z, -5, 0, 0.92, 0.24); return; }
    let c = 0, best = 4;
    for (let i = 0; i < (s?.count ?? 0); i++) { const d = Math.hypot(s!.x[i] - x, s!.z[i] - z); if (d < best) { best = d; c = CONTINGENT[(s!.look[i] >> 10) & 15]; } }
    const id = this.pick(`${NAMES[c]}.rally`);
    if (!id) return;
    mixer.play(id, x, y, z, 2, 0, 1);
    this.next = Math.max(this.next, mixer.now + 1.2);
  }
  pain(x: number, y: number, z: number, dying = false, look = -1, unit = '') {
    const { mixer } = this.scene;
    if (mixer.now < this.painAt || unit === 'lantern') return;
    const c = look < 0 ? Math.floor(Math.random() * 4) : CONTINGENT[(look >> 10) & 15];
    if (c === 4 || (!dying && Math.random() < 0.6)) return;
    this.painAt = mixer.now + 0.22;
    this.say([NAMES[c], 'pain'], x, y, z, dying ? 1 : -3);
  }
}

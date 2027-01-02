import type { Vec3 } from '../../shared/types.ts';
import type { Sound } from '../stage/lines.ts';
import type { Scene } from './engine.ts';
import { slug } from './cues.ts';
import { FLAT, NOW, OPEN } from './mixer.ts';

/** Scenes whose sound is one recording, cut to the picture. What a scene plays next is decoded when it plays the one before. */
const CLIPS: Record<string, string[]> = {
  'engine/dies': ['film.engine.dies'], 'host/still': ['film.host.still'], 'host/among': ['film.host.among'], 'title/drum': ['film.title.drum'], 'title/horn': ['film.title.horn'],
  'net/falls': ['film.net.falls'], 'boots/gravel': ['film.boots.gravel'], 'net/drag': ['film.net.drag'], 'stand/stomp': ['film.stand.stomp'], 'straw/rustle': ['film.straw.rustle'], 'chain/drag': ['film.chain.drag'],
  'film/tunnel': ['tunnel.dark'], 'mouth/opens': ['film.mouth', 'film.ringing'], 'pen/writes': ['film.pen.writes'],
  'bulb/turn': ['film.bulb.turn'], 'bulb/on': ['film.bulb.on'], 'glove/creak': ['film.glove.creak'], 'stacks/ledger': ['film.ledger'], 'bus/horn': ['film.bus.horn'],
};
// Foreground details tied to the cuts. Play at camera distance even when the
// listener is still being placed at the player spawn during the opening.
const DETAILS: Record<string, [sample: string, trim: number, speed: number]> = {
  'court/sweep': ['film.straw.rustle', -11, 1.08],
  'court/return': ['film.straw.rustle', -15, 1.27],
  'court/stop': ['film.straw.rustle', -17, 1.14],
  'court/mare': ['horse.snort', -5, 1],
  'court/breath': ['horse.breath', -8, 0.91],
  'soup/spoon': ['spoon', -3, 0.92],
  'soup/bowl': ['spoon', 0, 0.75],
};
/** The ids of each scene in their order. The first must be ready when the mission is. */
const REELS: Record<string, string[][]> = {
  '01': [['engine/dies', 'host/still', 'host/among', 'title/drum', 'title/horn']], '03': [['net/falls', 'boots/gravel', 'net/drag']], '04': [['stand/stomp', 'straw/rustle', 'chain/drag', 'film/tunnel', 'mouth/opens']],
  '09': [['stacks/ledger']], '10': [['bulb/turn', 'bulb/on', 'glove/creak']], '12': [['pen/writes']], '13': [['bus/horn']],
};
/** Scenes are mixed at the level of a spoken line. The recordings carry how far below it they belong. */
const LIKE_VOICE = 4;
/** Metres around the tunnel in which its boards are between you and the crowd, and how much of the crowd they take. */
const TUNNEL = 34, BOARDS = -10, ROAR = 6;

/** Seconds of almost nothing after the dogs stop. */
const STILL = 3.7;
const near = (a: Vec3, b: Vec3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 2.5;

/**
 * Sound for the short scenes that src/client/stage/film plays with its own camera. The scene picks the moment, this
 * picks the sample. While one runs, weather, crowds and score stay out of its way.
 */
export class Film {
  private readonly scene: Scene;
  private stillUntil = 0;
  private phone: Vec3 | null = null;
  /** Behind the boards of the tunnel, and the moment they came up. */
  private dark = false; private torn = -99;
  constructor(scene: Scene) { this.scene = scene; }

  /** What has to be decoded before the mission may begin. */
  opening(): string[] {
    const m = this.scene.mission.slice(0, 2), { bank } = this.scene;
    const close = m === '15' ? ['film.straw.rustle', 'horse.snort', 'horse.breath', 'horse.herd.far'] : m === '16' ? ['fire.small', 'spoon'] : [];
    return ['tone.outside', 'wind.light', 'rain.heavy', 'rain.open', 'rain.street', 'rain.inside', ...close, ...(m === '01' ? bank.ids('film.').filter((id) => /^film\.(buzz|take|line|call|dead|rustle|dogs)/.test(id)) : []), ...(REELS[m] ?? []).flatMap(([first]) => CLIPS[first])];
  }
  reset() { this.stillUntil = 0; this.phone = null; this.dark = false; this.torn = -99; this.scene.mixer.wood(0, 0); }
  get playing() { return this.scene.ctx.film?.active ?? false; }
  /** The held breath. Steps, shots and anything the player does are still heard. */
  get still() { return this.scene.mixer.now < this.stillUntil; }
  /** Birds, wind, armies and music wait. */
  get clear() { return this.playing || this.still; }
  /** Room tone, in decibels below normal: low under the scene, nearly gone after it, then slowly back. */
  get tone() { const left = this.stillUntil - this.scene.mixer.now; return left > 0 ? -26 : left > -4 ? -26 * (1 + left / 4) : this.playing ? -7 : 0; }
  /** Danger ends the silence at once. */
  startle() { this.stillUntil = Math.min(this.stillUntil, this.scene.mixer.now); }

  /** A recording that belongs to the picture, and the next one of its scene made ready. */
  private readonly dialogue = new Set<string>();
  private clip(id: string): boolean {
    const clips = CLIPS[id]; if (!clips) return false;
    const { bank, mixer, mission } = this.scene, reel = REELS[mission.slice(0, 2)]?.find((r) => r.includes(id)), next = reel?.[reel.indexOf(id) + 1];
    if (next) void bank.prepare(CLIPS[next]);
    if (!bank.has(clips[0])) return false;
    for (const c of clips) if (c !== 'tunnel.dark') mixer.play(c, 0, 0, 0, LIKE_VOICE, FLAT, 1, 0, c === 'film.title.horn' ? 0.6 : 0);
    return true;
  }

  /** Moments that the simulation calls and the camera of a scene answers. True: nobody else has to find a sound for it. */
  signal(name: string): boolean {
    if (name !== 'film/tunnel' && name !== 'mouth/opens') return false;
    this.clip(name === 'film/tunnel' || this.beside() ? name : '');
    if (name === 'film/tunnel') this.dark = true; else { this.torn = this.dark && this.beside() ? this.scene.mixer.now : -99; this.dark = false; }
    return name === 'film/tunnel' || this.torn > 0;
  }
  private beside() { const at = this.scene.ctx.level?.mission.areas.tunnelStart?.center, to = this.scene.ctx.level?.mission.areas.tunnelMouth?.center, { mixer } = this.scene; return !!at && !!to && mixer.distance((at[0] + to[0]) / 2, (at[1] + to[1]) / 2, (at[2] + to[2]) / 2) < TUNNEL; }
  /** Every frame. In the tunnel the crowd is only heard through wood, and then all at once. */
  update() {
    const { mixer } = this.scene, since = mixer.now - this.torn;
    if (this.playing && this.scene.mission === '15-open-gym' && this.scene.act === 'stable') {
      mixer.hold('film:stable', 'horse.herd.far', 0, 0, 0, -17, FLAT);
    }
    if (this.playing && this.scene.mission === '16-first-day' && this.scene.act === 'wall') {
      mixer.hold('film:hearth', 'fire.small', 0, 0, 0, -13, FLAT);
    }
    // Below the stand they are heard from the first second, from where the tunnel comes out, and louder with every step towards it. By the boards the clip has them.
    const out = this.scene.mission === '04-new-year' && this.scene.act === 'Below' && !(this.dark && this.beside()) ? this.scene.ctx.level?.mission.areas.tunnelMouth?.center : undefined;
    if (out) mixer.hold('behind', 'crowd.stadium', out[0], out[1] + 3, out[2], this.torn > 0 ? 2 : -5, OPEN);
    if (this.dark && this.beside()) { mixer.wood(BOARDS, 500); mixer.hold('tunnel', 'tunnel.dark', 0, 0, 0, LIKE_VOICE, FLAT); }
    else if (this.torn > 0 && since < 6) mixer.wood(ROAR * Math.min(1, (6 - since) / 4), 0);
    else mixer.wood(0, 0);
  }

  /** Null: skipped. Everything still sounding from the scene goes within a few hundredths of a second. */
  hear(sound: Sound | null) {
    const { mixer } = this.scene;
    // A skip cancels only the dialogue owned by this shot. An ordinary
    // handover lets the last word carry across the camera cut.
    if (!sound || sound.id === 'film/end') {
      if (!sound) { mixer.cut('film.', .04); for (const key of this.dialogue) mixer.cut(key, .04); }
      this.dialogue.clear(); this.reset(); return;
    }
    const { id, position, seconds = 0, text = '' } = sound, [x, y, z] = position;
    if (DETAILS[id]) {
      const [sample, trim, speed] = DETAILS[id];
      mixer.play(sample, x, y, z, trim, FLAT, speed);
    } else if (id === 'phone/buzz') { this.phone = position; mixer.play('film.buzz', x, y, z, 0, OPEN); }
    else if (id === 'phone/take') { this.phone = position; mixer.play('film.take', x, y, z, 0, OPEN); mixer.play('film.line', x, y + 0.4, z, 0, OPEN, 1, 0.5); }
    else if (id === 'phone/dead') { this.phone = position; mixer.cut('film.call', 0.003); mixer.cut('film.line', 0.003); mixer.play('film.dead', x, y, z, 0, OPEN); }
    else if (id === 'bed/rustle') { if (this.phone) this.phone = [x, y + 0.5, z]; mixer.play('film.rustle', x, y, z, 0, OPEN); }
    else if (id.startsWith('voice/phone/')) {
      const clip = `film.call.${id.slice(12)}`, length = this.scene.bank.seconds(clip), at = this.phone && !near(position, this.phone) ? this.phone : position;
      // A word that is cut off has to end when the line does, so it starts a moment later if the recording is short.
      mixer.play(clip, at[0], at[1], at[2], 0, OPEN, 1, text.endsWith('—') ? Math.max(0, seconds - length) : 0);
    } else if (id === 'dogs/bark') {
      // Outside the window and all around it.
      mixer.play('film.dogs.near', x, y, z, 0, OPEN | NOW); mixer.play('film.dogs.far', x, y, z, 0, FLAT);
    } else if (id === 'dogs/stop') {
      mixer.cut('film.dogs', 0.06);
      this.stillUntil = mixer.now + STILL;
    } else if (id.startsWith('voice/')) {
      // Whoever speaks in a scene is the one whose lines they are. `player` is you.
      const { ctx, bank, me } = this.scene, [, who] = id.split('/'), speaker = who === 'player' ? ctx.snapshot?.players.find((p) => p.id === me)?.character : who, clip = `line.${speaker}.${slug(text)}`;
      if (bank.has(clip)) { this.dialogue.add(clip); mixer.play(clip, x, y, z, 0, who === 'player' ? FLAT : OPEN | NOW); }
    } else if (!this.clip(id)) this.scene.cues.at(id, position);
  }
}

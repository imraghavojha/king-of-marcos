import type { Vec3 } from '../../shared/types.ts';
import type { Sound } from '../stage/lines.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW, OPEN } from './mixer.ts';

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
  constructor(scene: Scene) { this.scene = scene; }

  reset() { this.stillUntil = 0; this.phone = null; }
  get playing() { return this.scene.ctx.film?.active ?? false; }
  /** The held breath. Steps, shots and anything the player does are still heard. */
  get still() { return this.scene.mixer.now < this.stillUntil; }
  /** Birds, wind, armies and music wait. */
  get clear() { return this.playing || this.still; }
  /** Room tone, in decibels below normal: low under the scene, nearly gone after it, then slowly back. */
  get tone() { const left = this.stillUntil - this.scene.mixer.now; return left > 0 ? -26 : left > -4 ? -26 * (1 + left / 4) : this.playing ? -7 : 0; }
  /** Danger ends the silence at once. */
  startle() { this.stillUntil = Math.min(this.stillUntil, this.scene.mixer.now); }

  /** Null: skipped. Everything still sounding from the scene goes within a few hundredths of a second. */
  hear(sound: Sound | null) {
    const { mixer } = this.scene;
    if (!sound) { mixer.cut('film.', 0.04); this.reset(); return; }
    const { id, position, seconds = 0, text = '' } = sound, [x, y, z] = position;
    if (id === 'phone/buzz') { this.phone = position; mixer.play('film.buzz', x, y, z, 0, OPEN); }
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
    } else this.scene.cues.at(id, position);
  }
}

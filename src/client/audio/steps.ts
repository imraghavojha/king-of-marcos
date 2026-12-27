import type { PlayerState } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { FLAT } from './mixer.ts';

/** 0 the left one, 1 the right one. `x, y, z`: where the sole touches, in the world. */
export type Footfall = (player: number, foot: 0 | 1, x: number, y: number, z: number) => void;
const ears = new Set<Footfall>();
/**
 * Whoever draws the players calls this at the moment a foot begins to carry him, once for each time, whatever he does: walking, turning on the spot,
 * the last short step of a stop. Nothing has to be asked first and nothing sorted out: what is no step is left out below. It costs nothing without sound.
 */
export const footfall: Footfall = (player, foot, x, y, z) => { for (const hear of ears) hear(player, foot, x, y, z); };
/** For the sound, and for tests. */
export const onFootfall = (hear: Footfall) => { ears.add(hear); return () => { ears.delete(hear); }; };

/** Steps a second at a speed, from docs/LOCOMOTION.md: walking 1.9, jogging 2.7, sprinting 3.6. */
export const rhythm = (speed: number) => Math.max(1.5, Math.min(4, speed < 3.5 ? 1.9 + (speed - 1.6) * 0.42 : 2.7 + (speed - 3.5) * 0.36));
/** Metres from one foot to the other. Crouched they stay short. */
export const reach = (speed: number, crouched: boolean) => (crouched ? 0.62 : Math.max(0.55, speed / rhythm(speed)));
/** Decibels: a walk sets the foot down, a sprint throws the whole man on it. */
export const weight = (speed: number, crouched: boolean) => (crouched ? -11 : -3 + 6 * Math.max(0, Math.min(1, (speed - 1.6) / 4.4)));

/** Metres somebody goes without a word from his feet before the distance counts again: nobody draws him, or whoever does says nothing yet. */
const PATIENCE = 2.6;
interface Walker { kitAt: number; x: number; z: number; speed: number; best: number; way: number; silent: number; told: boolean; landed: number; feet: [Print, Print] }
interface Print { x: number; z: number; at: number }

/** Steps of the four players. Each belongs to the foot that comes down, and lies where it does. */
export class Steps {
  private readonly scene: Scene;
  private readonly all = new Map<number, Walker>();
  constructor(scene: Scene) { this.scene = scene; onFootfall(this.fall); }
  reset() { this.all.clear(); }

  /** Is he told by his feet, or only by the way he makes? */
  led(player: number) { return this.all.get(player)?.told ?? false; }

  /** Every frame. `walks`: he is on his feet, and nothing else speaks for them. */
  update(p: PlayerState, x: number, y: number, z: number, own: boolean, dt: number, walks: boolean) {
    const now = this.scene.mixer.now;
    let w = this.all.get(p.id);
    if (!w) this.all.set(p.id, (w = { kitAt: 0, x, z, speed: 0, best: 0, way: 0, silent: 0, told: false, landed: -1, feet: [{ x: 1e9, z: 0, at: now }, { x: 1e9, z: 0, at: now }] }));
    const moved = Math.hypot(x - w.x, z - w.z);
    w.x = x; w.z = z;
    if (moved > 1) {
      // A correction, checkpoint or teleport is neither a sprint nor a hard stop.
      w.best = w.way = w.silent = w.speed = 0; w.told = false;
      w.feet[0].x = w.feet[1].x = 1e9;
      return;
    }
    w.speed += (moved / Math.max(dt, 0.001) - w.speed) * Math.min(1, dt * 14);
    if (!walks) { w.best = w.way = w.silent = w.speed = 0; return; }
    // Whoever stops hard has his mail arrive after him. `best`: how fast he was just now.
    w.best = Math.max(w.speed, w.best - 3 * dt);
    if (w.best - w.speed > 2) { w.best = w.speed; this.scene.mixer.play('mail.move', x, y + 1, z, (own ? -3 : 0) - 6, own ? FLAT : 0, 1, 0.12); }
    if ((w.silent += moved) > PATIENCE) w.told = false;
    if (w.told || now - w.landed < 0.18) return;
    const crouched = p.stance === 'crouch';
    if ((w.way += moved) > reach(w.speed, crouched)) { w.way = 0; this.sound(p, w, x, y, z, own); }
  }

  /** He has come down from a jump, which is heard as a whole. The feet belong to it. */
  land(player: number) { const w = this.all.get(player); if (w) w.landed = this.scene.mixer.now; }

  private readonly fall: Footfall = (player, foot, x, y, z) => {
    const { ctx, me, mixer } = this.scene, w = this.all.get(player), own = player === me;
    const p = (own ? ctx.local?.state : undefined) ?? ctx.snapshot?.players.find((q) => q.id === player);
    if (!w || !p) return;
    const print = w.feet[foot], now = mixer.now, far = Math.hypot(x - print.x, z - print.z), fresh = print.x > 1e8, since = now - print.at;
    print.x = x; print.z = z;
    w.told = true; w.silent = w.way = 0;
    // The first time he is drawn he only stands there. The same foot in the same place was never lifted, and no leg is quicker than that.
    if (fresh || far < 0.05 || since < 0.14) return;
    print.at = now;
    if (now - w.landed < 0.18 || p.vehicle !== null || p.under || p.swimming || p.health <= 0 || (p.stance !== 'stand' && p.stance !== 'crouch')) return;
    this.sound(p, w, x, y, z, own, w.speed < 0.6 ? -5 : 0);
  };

  private sound(p: PlayerState, w: Walker, x: number, y: number, z: number, own: boolean, less = 0) {
    const { mixer, ground } = this.scene, f = own ? FLAT : 0, trim = (own ? -3 : 0) + less;
    const low = p.stance === 'crouch', effort = Math.min(1, w.speed / 6);
    // Weight settles through the heel. A walking shoe rolls off a little more quickly.
    mixer.play(ground(x, y, z), x, y, z, trim + weight(w.speed, low) - 0.8, f, 1.035 - 0.105 * effort);
    if (low || w.speed < 1.1 || mixer.now < w.kitAt || (!own && mixer.distance(x, y, z) > 8)) return;
    // Fabric and the sling catch up after the foot. No bright ring of armour on a civilian.
    w.kitAt = mixer.now + (0.51 + Math.random() * 0.43) / (0.55 + effort);
    const cloth = Math.random() < 0.65;
    mixer.play(cloth ? 'duck' : 'gear', x, y + 1.2, z, trim + (cloth ? -20 : -14) + 6 * effort, f, 0.86 + 0.15 * Math.random(), 0.06 + Math.random() * 0.055);
  }
}
